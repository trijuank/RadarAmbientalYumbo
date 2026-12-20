# Alertas Ambientales Yumbo (MVP)

Aplicación web para que habitantes de Yumbo (Valle del Cauca, Colombia) reporten alertas ambientales mediante un formulario público con radicado único, confirmación por correo electrónico y un panel administrativo protegido para consultar, filtrar, actualizar estados y exportar reportes a CSV.

## Arquitectura

- **Frontend** (`/frontend`): React + Vite + TypeScript + Tailwind CSS + React Hook Form + Zod. Desplegado en **Vercel**.
- **Backend** (`/backend`): Node.js >= 20 + Express + TypeScript + Prisma + PostgreSQL. Desplegado en **Render**.
- **Base de datos**: PostgreSQL en **Neon** (también compatible con Supabase).
- **Correo transaccional**: API HTTPS de **Brevo** (sin SMTP, timeout de 8 s).
- **Antispam**: **Cloudflare Turnstile** (fail-closed) + honeypot + rate limit.
- **Monitoreo**: **UptimeRobot** apuntando a `GET /api/health` cada 5 minutos.

---

## Ejecución local (Windows PowerShell)

### Requisitos
- Node.js >= 20
- PostgreSQL (o base de datos en Neon/Supabase)
- PowerShell 5.1 o superior

### 1. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edita backend\.env con tus valores (DATABASE_URL, DIRECT_URL, JWT_SECRET, etc.)
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

El backend quedará disponible en `http://localhost:4000`.
Puedes verificar el estado en:
- `http://localhost:4000/api/health`
- `http://localhost:4000/api/health/db`

### 2. Frontend

En otra ventana de PowerShell:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
# Edita frontend\.env con VITE_API_URL=http://localhost:4000 y las claves de prueba de Turnstile
npm run dev
```

El frontend quedará disponible en `http://localhost:5173`.

> Para pruebas locales sin enviar correos reales, configura `MAIL_DISABLED=true` en `backend\.env`. Los estados de correo quedarán en `PENDIENTE`.

---

## Guía de despliegue paso a paso

### 1. Base de datos (Neon o Supabase)

#### Opción A: Neon (recomendada)
1. Crea un proyecto en [Neon](https://neon.tech/) (plan gratuito, región cercana como `us-east-1`).
2. Obtén dos cadenas de conexión:
   - **Pooled connection** (host con `-pooler`) → úsala en `DATABASE_URL` con `?sslmode=require`.
   - **Direct connection** (sin `-pooler`) → úsala en `DIRECT_URL` con `?sslmode=require`.

#### Opción B: Supabase
1. Crea un proyecto en [Supabase](https://supabase.com/).
2. Ve a **Settings → Database → Connection string** y copia:
   - La conexión de **Transaction pooler** (puerto `6543`, con `?pgbouncer=true`) → `DATABASE_URL`.
   - La conexión **Direct** (puerto `5432`) → `DIRECT_URL`.

### 2. Brevo (correos por API HTTPS)
1. Crea una cuenta en [Brevo](https://www.brevo.com/).
2. Verifica el correo o dominio remitente que usarás en `MAIL_FROM_EMAIL`.
3. Ve a **SMTP & API → API Keys** y crea una clave nueva → `BREVO_API_KEY`.
4. No se usa SMTP; el backend consume `https://api.brevo.com/v3/smtp/email` con timeout de 8 s.

### 3. Cloudflare Turnstile
1. Ve a **Cloudflare Dashboard → Turnstile** y crea un sitio nuevo.
2. Agrega el dominio de Vercel (y `localhost` si quieres probar con la clave real).
3. Copia:
   - **Site Key** → `VITE_TURNSTILE_SITE_KEY` (frontend).
   - **Secret Key** → `TURNSTILE_SECRET_KEY` (backend).

### 4. Backend en Render
1. Crea un **Web Service** conectado al repositorio.
2. Configura:
   - **Root Directory**: `backend`
   - **Runtime**: `Node` (>= 20)
   - **Build Command**: `npm install && npx prisma generate && npm run build && npx prisma migrate deploy`
   - **Start Command**: `npm start`
3. Carga las variables de entorno listadas en la sección siguiente.
4. Una vez desplegado, crea el usuario administrador ejecutando el seed desde el **Shell** de Render (o localmente apuntando a la BD de producción):
   ```bash
   npm run seed
   ```

### 5. Frontend en Vercel
1. Importa el repositorio en [Vercel](https://vercel.com/).
2. Configura:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. El archivo `frontend/vercel.json` ya incluye el rewrite a `index.html` para las rutas SPA (`/reportar`, `/politica-datos`, `/admin/*`).
4. Carga las variables de entorno del frontend y despliega.
5. Asegúrate de que `FRONTEND_URL` en Render coincida exactamente con la URL pública de Vercel (sin slash final).

### 6. UptimeRobot
1. Crea un monitor HTTP(s) en [UptimeRobot](https://uptimerobot.com/).
2. Configura la URL: `https://<tu-backend-en-render>.onrender.com/api/health`
3. Intervalo: **5 minutos**.
4. **IMPORTANTE:** UptimeRobot debe apuntar a `/api/health` y **NO** a `/api/health/db`, para no mantener despierta la base de datos innecesariamente ni consumir cuota de cómputo en Neon.

---

## Variables de entorno por plataforma

### Backend (Render / `backend/.env`)

| Variable | Requerida | Descripción / ejemplo |
| --- | --- | --- |
| `NODE_ENV` | Sí | `production` en Render, `development` en local |
| `PORT` | Sí (local) | `4000` (Render asigna el puerto automáticamente) |
| `DATABASE_URL` | Sí | Cadena PostgreSQL pooled (`?sslmode=require`) |
| `DIRECT_URL` | Sí | Cadena PostgreSQL directa (usada por Prisma migrate) |
| `JWT_SECRET` | Sí | Secreto largo y aleatorio |
| `JWT_EXPIRES_IN` | No | Por defecto `8h` |
| `FRONTEND_URL` | Sí | URL exacta del frontend (ej. `https://alertas-yumbo.vercel.app`, sin `/` final) |
| `BREVO_API_KEY` | Sí* | API key de Brevo (*opcional solo si `MAIL_DISABLED=true`) |
| `MAIL_FROM_EMAIL` | Sí* | Correo remitente verificado en Brevo |
| `MAIL_FROM_NAME` | No | Por defecto `Alertas Ambientales Yumbo` |
| `ADMIN_NOTIFY_EMAIL` | Sí* | Correo donde llegan las notificaciones de nuevas alertas |
| `MAIL_DISABLED` | No | `true` para desactivar envío en pruebas locales; `false` en producción |
| `TURNSTILE_SECRET_KEY` | Sí | Secret key de Cloudflare Turnstile |
| `POLITICA_VERSION` | No | Por defecto `1.0` |
| `ADMIN_SEED_EMAIL` | Seed | Correo del administrador inicial |
| `ADMIN_SEED_PASSWORD` | Seed | Contraseña del administrador inicial (se guarda con bcrypt cost 12) |

### Frontend (Vercel / `frontend/.env`)

| Variable | Requerida | Descripción / ejemplo |
| --- | --- | --- |
| `VITE_API_URL` | Sí | URL pública del backend (ej. `https://alertas-yumbo-api.onrender.com`, sin `/` final) |
| `VITE_TURNSTILE_SITE_KEY` | Sí | Site key de Cloudflare Turnstile |
| `VITE_VIDEO_URL` | No | URL embebible del video en el home (`https://www.youtube-nocookie.com/embed/...`) |

---

## Operación y notas importantes

### Restablecer la contraseña del administrador
No existe endpoint de registro ni recuperación de contraseña para admins. Para crear o restablecer la contraseña:
1. Actualiza `ADMIN_SEED_EMAIL` y `ADMIN_SEED_PASSWORD` en el entorno (o en `backend/.env`).
2. Re-ejecuta el seed (es idempotente y actualiza el hash bcrypt):
   ```powershell
   cd backend
   npm run seed
   ```

### Correos fallidos
El reporte **siempre se guarda en la base de datos antes de intentar enviar correos**. Si Brevo falla o supera el timeout de 8 segundos, el ciudadano recibe igualmente su número de radicado y el estado queda registrado como `FALLIDO` en el panel de administración. **Los correos fallidos no se reintentan automáticamente** en el MVP.

### Límites vigentes de planes gratuitos (anotar antes de salir a producción)

| Servicio | Plan | Límites vigentes a verificar | Fecha de revisión |
| --- | --- | --- | --- |
| **Neon / Supabase** | Free | _Completar (almacenamiento, horas de cómputo, suspensión)_ | _AAAA-MM-DD_ |
| **Render** | Free | _Completar (horas/mes, sleep tras inactividad, RAM)_ | _AAAA-MM-DD_ |
| **Vercel** | Hobby | _Completar (ancho de banda, builds/mes)_ | _AAAA-MM-DD_ |
| **Brevo** | Free | _Completar (correos/día)_ | _AAAA-MM-DD_ |
| **Cloudflare Turnstile** | Free | _Completar (sitios/peticiones)_ | _AAAA-MM-DD_ |
| **UptimeRobot** | Free | _Completar (monitores, intervalo mínimo)_ | _AAAA-MM-DD_ |

---

## Checklist final de pruebas manuales

Antes de una demo o salida a producción:

1. **Despertar la BD:** abrir `https://<tu-backend>/api/health/db` y confirmar `{"status":"ok","db":"connected"}`.
2. **Home y navegación:** verificar logos, texto, video embebido y enlace a `/politica-datos` desde el footer y el formulario.
3. **Validaciones del formulario:** enviar campos vacíos, celular inválido, correo inválido, descripción menor a 20 caracteres y sin aceptar consentimiento; confirmar mensajes en español.
4. **Flujo ciudadano completo:** completar un reporte válido, resolver Turnstile, enviar y verificar que se muestra el número de radicado (`YMB-AAAA-XXXX`).
5. **Correos:** confirmar llegada del correo al administrador (con `replyTo` del ciudadano) y confirmación al ciudadano, o estado `PENDIENTE`/`FALLIDO` si aplica.
6. **Flujo admin:** iniciar sesión en `/admin/login`, verificar que el reporte aparece en `/admin/reportes`, probar filtros (búsqueda, barrio, tipo, estado, fechas), abrir el detalle, cambiar el estado (ej. `EN_REVISION` → `ATENDIDO`) y exportar CSV.
7. **Persistencia:** reiniciar el servicio del backend en Render (o detener y volver a iniciar `npm run dev`) y confirmar que el reporte y su cambio de estado siguen visibles en el panel.
8. **Protección de rutas:** verificar que `/api/admin/reports` sin token responde `401`.

