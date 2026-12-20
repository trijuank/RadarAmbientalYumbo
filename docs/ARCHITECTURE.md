# Arquitectura: Alertas Ambientales Yumbo — v2

## Stack
| Capa | Tecnología | Hosting gratuito |
|---|---|---|
| Frontend | React + Vite + React Router + Tailwind + React Hook Form + Zod | Vercel |
| Backend | Node.js + Express + Zod + Helmet + express-rate-limit + bcrypt + jsonwebtoken | Render (Web Service) |
| Base de datos | PostgreSQL + Prisma | Neon o Supabase (NO el Postgres gratis de Render: expira) |
| Correo | API HTTPS de Brevo (remitente verificado por correo, sin dominio) | Brevo free |
| Anti-bot | Cloudflare Turnstile | Cloudflare free |
| Video | Embed de YouTube (`youtube-nocookie.com`) | YouTube |
| Despertar backend | UptimeRobot (ping a `/api/health` cada 5 min) | UptimeRobot free |

## Estructura de carpetas
```
yumbo-alertas/
├── AGENTS.md
├── README.md
├── docs/                  (PRD, ARCHOTECTURE, PROMPTS_ANTIGRAVITY y fixtures/validation-cases.json)
├── frontend/
│   ├── public/logos/
│   ├── src/
│   │   ├── components/   (Header, Footer, ReportForm, ...)
│   │   ├── pages/        (Home, Reportar, AdminLogin, AdminReportes, AdminDetalle)
│   │   ├── lib/          (api.ts, schemas.ts, auth.ts)
│   │   └── config/       (site.ts: textos, video, contacto, logos)
│   └── .env.example
└── backend/
    ├── prisma/           (schema.prisma, seed.ts)
    ├── src/
    │   ├── routes/       (reports, auth, admin)
    │   ├── services/     (reportService, mailService, notificationService, turnstileService)
    │   ├── middleware/   (auth, rateLimit, errorHandler, validate)
    │   ├── schemas/      (zod)
    │   └── server.ts
    └── .env.example
```

## Modelo de datos (Prisma)
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")   // conexión pooled (Neon: host con "-pooler")
  directUrl = env("DIRECT_URL")     // conexión directa, la usa `prisma migrate`
}

enum TipoDocumento { CC CE TI PPT PEP PASAPORTE }
enum TipoAlerta { QUEMA VERTIMIENTO RUIDO OLORES RESIDUOS TALA OTRO }
enum Duracion { MENOS_1_HORA HOY VARIOS_DIAS SEMANAS MAS_1_MES }
enum EstadoReporte { NUEVO EN_REVISION ATENDIDO }
enum EstadoCorreo { PENDIENTE ENVIADO FALLIDO }

// Un contador por año: permite el consecutivo que reinicia cada 1 de enero
model Counter {
  year  Int @id
  value Int @default(0)
}

model Report {
  id                  String         @id @default(uuid())
  anio                Int
  consecutivo         Int
  code                String         @unique            // YUM-2026-0001
  nombre              String
  celular             String                             // 10 dígitos
  correo              String
  tipoDocumento       TipoDocumento
  numeroDocumento     String
  tipoAlerta          TipoAlerta
  descripcion         String
  direccion           String
  barrio              String
  duracion            Duracion
  duracionDetalle     String?
  latitud             Float?                             // futuro: mapa
  longitud            Float?                             // futuro: mapa
  estado              EstadoReporte  @default(NUEVO)
  consentimientoAt    DateTime                           // cuándo aceptó el tratamiento de datos
  politicaVersion     String                             // versión de la política aceptada
  correoAdminEstado   EstadoCorreo   @default(PENDIENTE)
  correoUsuarioEstado EstadoCorreo   @default(PENDIENTE)
  createdAt           DateTime       @default(now())
  updatedAt           DateTime       @updatedAt

  @@unique([anio, consecutivo])
  @@index([createdAt])
  @@index([barrio])
  @@index([tipoAlerta])
  @@index([estado])
}

model Admin {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  createdAt    DateTime @default(now())
}
```

### Generación del radicado
El consecutivo sale de `Counter` dentro de la misma transacción que crea el reporte. Si la creación falla, la
transacción revierte el contador (no quedan huecos). El año se calcula en `America/Bogota`.
```ts
const year = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric' }).format(new Date()));
const report = await prisma.$transaction(async (tx) => {
  const c = await tx.counter.upsert({
    where: { year }, update: { value: { increment: 1 } }, create: { year, value: 1 },
  });
  const code = `YUM-${year}-${String(c.value).padStart(4, '0')}`;
  return tx.report.create({ data: { ...datos, anio: year, consecutivo: c.value, code } });
});
```
Con más de 9999 reportes en un año el código tendría 5 dígitos (aceptado para el MVP).

## API
| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/api/health` | Público | Liveness simple, **sin tocar la BD** (para UptimeRobot) |
| GET | `/api/health/db` | Público | Ejecuta `SELECT 1`; 503 si la BD falla. Uso manual para "calentar" Neon antes de la demo |
| POST | `/api/reports` | Público | Crea reporte. Orden: rate limit → honeypot → Zod → Turnstile → guardar → correos |
| POST | `/api/auth/login` | Público + rate limit | Devuelve JWT (8 h) |
| GET | `/api/admin/reports` | Admin | Lista con filtros `q, desde, hasta, barrio, tipoAlerta, estado, page, pageSize` (semántica en PRD RF-08) |
| GET | `/api/admin/reports/export` | Admin | CSV con los mismos filtros. **Declarar ANTES de `/:id`** |
| GET | `/api/admin/reports/:id` | Admin | Detalle |
| PATCH | `/api/admin/reports/:id/status` | Admin | Cambia el estado |

Formato de error uniforme: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }`.

## Flujo de creación de reporte
1. Frontend valida (Zod) y envía con el token de Turnstile.
2. Backend, en este orden: rate limit (5/hora/IP) → honeypot (si trae valor: 400 genérico, no se guarda; cuenta contra el límite)
   → Zod → Turnstile (timeout 8 s, fail-closed).
3. Transacción: contador del año + creación del reporte (genera el `code`).
4. Envía los dos correos en paralelo con `await` y timeout de 8 s cada uno (`Promise.allSettled`) y actualiza
   `correoAdminEstado` / `correoUsuarioEstado` a `ENVIADO` o `FALLIDO`. **No hay reintentos automáticos**; el admin ve el estado en el panel.
   Con `MAIL_DISABLED=true` no se envía nada y los estados quedan en `PENDIENTE`.
5. Responde 201 con `{ code }` siempre que el guardado haya sido exitoso, aunque los correos hayan fallado.
6. Frontend muestra confirmación con el radicado y redirige a `/` tras unos segundos.

## Notificaciones (preparado para WhatsApp)
```ts
type SendResult = { success: boolean; error?: string };
interface NotificationChannel {
  // No lanza excepciones: informa el resultado de cada destinatario.
  notifyNewReport(report: Report): Promise<{ admin: SendResult; citizen?: SendResult }>;
}
// Hoy: EmailChannel. Futuro: WhatsAppChannel sin tocar la ruta de reportes.
```
Los correos incluyen `replyTo`: el del admin responde al ciudadano y el del ciudadano responde al admin.

## Autenticación admin
- Login devuelve JWT (expiración corta, p. ej. 8 h). El frontend lo guarda en memoria/sessionStorage y lo envía en `Authorization: Bearer`.
- Rutas `/admin/*` del frontend protegidas con un guard; el backend valida el token en cada ruta admin.
- Admin creado con `npm run seed` usando `ADMIN_SEED_EMAIL` y `ADMIN_SEED_PASSWORD`.

## Variables de entorno
**Backend (`backend/.env.example`)**
```
NODE_ENV=development
PORT=4000
# Neon: DATABASE_URL = conexión pooled (host con -pooler); DIRECT_URL = conexión directa
DATABASE_URL=postgresql://usuario:clave@host-pooler/db?sslmode=require
DIRECT_URL=postgresql://usuario:clave@host/db?sslmode=require
JWT_SECRET=cambia-esto-por-un-secreto-largo
JWT_EXPIRES_IN=8h
FRONTEND_URL=http://localhost:5173
BREVO_API_KEY=
MAIL_FROM_EMAIL=
MAIL_FROM_NAME=Alertas Ambientales Yumbo
ADMIN_NOTIFY_EMAIL=
MAIL_DISABLED=false
TURNSTILE_SECRET_KEY=
POLITICA_VERSION=1.0
ADMIN_SEED_EMAIL=
ADMIN_SEED_PASSWORD=
```
`FRONTEND_URL` se normaliza (sin slash final) antes de usarla en CORS.

**Frontend (`frontend/.env.example`)**
```
VITE_API_URL=http://localhost:4000
VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA
VITE_VIDEO_URL=https://www.youtube-nocookie.com/embed/ID_DEL_VIDEO
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
```

## Decisiones cerradas (vinculantes para el agente)
| Tema | Decisión |
|---|---|
| Base de datos | **Neon** (Supabase free pausa proyectos inactivos; verificar condiciones vigentes) |
| Radicado | `Counter` por año + transacción; año en `America/Bogota` |
| bcrypt / JWT | cost 12 / expiración 8 h, header `Authorization: Bearer` |
| Rate limits | reportes 5/hora/IP; login 10/15 min/IP |
| Orden en `POST /api/reports` | rate limit → honeypot → Zod → Turnstile → guardar → correos |
| Honeypot | 400 genérico, no se guarda |
| Turnstile | fail-closed con mensaje claro; el frontend reinicia el widget al expirar (~5 min) |
| Correos | `await` con timeout 8 s; fallo → `FALLIDO`; sin reintento; `replyTo` cruzado |
| Paginación | 20 por defecto, máximo 50 |
| Export CSV | máximo 5000 filas, escape de fórmulas, UTF-8 con BOM, declarado antes de `/:id` |
| Zona horaria | `America/Bogota` para radicado y filtros de fecha |
| Esquemas Zod | duplicados en frontend y backend (sin workspace); ambos deben pasar `docs/fixtures/validation-cases.json` |
| Health | `/api/health` sin BD (UptimeRobot) y `/api/health/db` con `SELECT 1` (manual) |
| Pruebas | unitarias de Zod + integración (supertest): rate limit (6.ª petición → 429), honeypot, fallo de Turnstile, fallo de Brevo (reporte guardado y `FALLIDO`), radicados concurrentes sin duplicados, CSV con fórmulas, filtros de fecha en Bogotá, acceso sin token |
| Contraseña admin | se restablece re-ejecutando el seed (hace upsert y actualiza el hash) |

## Despliegue
1. **BD:** crear proyecto en Neon y copiar la cadena pooled (`DATABASE_URL`) y la directa (`DIRECT_URL`).
2. **Backend en Render:** Web Service con Root Directory `backend`; Build: `npm install && npx prisma generate && npm run build && npx prisma migrate deploy`;
   Start: `npm start`. `package.json` con `engines.node >= 20` y `postinstall: prisma generate`. Cargar las variables de entorno.
   Ejecutar el seed (idempotente: crea o actualiza el admin).
3. **Frontend en Vercel:** Root Directory `frontend`; variables `VITE_*`; `vercel.json` con rewrite a `index.html` para React Router.
4. Actualizar `FRONTEND_URL` en Render con la URL de Vercel (CORS).
5. **UptimeRobot:** monitor HTTP a `https://TU-BACKEND.onrender.com/api/health` cada 5 minutos (mantiene despierto a Render).
   No apuntar el monitor a `/api/health/db`: mantendría la BD siempre activa y podría agotar las horas de cómputo gratuitas de Neon (verificar el límite vigente).
6. **Antes de la demo:** abrir `/api/health/db` para despertar la BD y probar el flujo completo en producción.
7. Revisar los límites vigentes del plan gratuito de cada plataforma (Render, Neon, Brevo, Vercel, Turnstile, UptimeRobot) y anotarlos en el README.
