# Reglas del proyecto: Alertas Ambientales Yumbo (MVP) — v2

## Contexto
MVP web donde habitantes de Yumbo (Valle del Cauca, Colombia) reportan alertas ambientales
mediante un formulario. Lee SIEMPRE `docs/PRD.md` y `docs/ARCHITECTURE.md` antes de planificar o codificar.
La sección "Decisiones cerradas" de `docs/ARCHITECTURE.md` es vinculante: NO las cambies ni decidas
alternativas por tu cuenta; si crees que una decisión es errónea, avísame y espera respuesta.

## Estructura
- Monorepo: `/frontend` (React + Vite) y `/backend` (Node.js >= 20 + Express + Prisma + PostgreSQL).
- Frontend en Vercel; backend en Render; BD en Neon. Todo en planes gratuitos.
- Cada carpeta se despliega de forma independiente (Root Directory). NO importes código entre `/frontend` y `/backend`.

## Reglas obligatorias
1. Todo texto de interfaz, mensajes de error y correos en **español (Colombia)**.
2. Validar SIEMPRE en frontend (Zod + React Hook Form) y en backend (Zod). Los esquemas se duplican en cada carpeta
   y ambos deben pasar los casos de `docs/fixtures/validation-cases.json`.
3. Secretos solo en variables de entorno. Entregar `.env.example` en `/frontend` y `/backend`. Nunca commitear `.env`.
4. Contraseñas con bcrypt (cost 12). JWT de 8 h, enviado por header `Authorization: Bearer`.
5. No existe endpoint de registro de admins: el admin se crea/actualiza con el script de seed (idempotente).
6. Guardar el reporte en la BD **antes** de enviar correos. Un fallo de correo NUNCA debe perder el reporte ni
   devolver error al ciudadano; se registra el estado del envío (`PENDIENTE`, `ENVIADO`, `FALLIDO`).
7. Correo por **API HTTPS de Brevo** (no SMTP) con timeout de 8 s y `replyTo`.
8. Protección del formulario público, en este orden: rate limit → honeypot → Zod → Turnstile (fail-closed).
9. Helmet, CORS restringido a `FRONTEND_URL` (normalizada sin slash final), `app.set('trust proxy', 1)`,
   `express.json({ limit: '10kb' })` y rechazo de content-types no JSON.
10. Consentimiento de tratamiento de datos (Ley 1581 de 2012) con fecha y versión de política.
11. Sin dependencias innecesarias. Código simple, tipado y con comentarios breves.
12. El desarrollador trabaja en **Windows PowerShell (5.1 posible)**: los comandos LOCALES que propongas no deben usar `&&`,
    `export VAR=`, `rm -rf` ni sintaxis solo de bash; usa líneas separadas o `;`. Los comandos de build para Render (Linux)
    sí pueden usar `&&`.
13. Logos, texto del home, enlace del video y contacto son configurables (`public/logos`, `src/config/site.ts`).
14. Fechas: la zona horaria de negocio es `America/Bogota` (año del radicado, filtros desde/hasta, visualización).

## Fuera de alcance del MVP (pero dejar preparado)
- WhatsApp a administradores: `NotificationService` con interfaz de canales.
- Mapa clicable y zonas: columnas `latitud` y `longitud` nulas en `Report`.

## Forma de trabajo
- Trabaja por fases. Antes de cada fase, presenta un plan breve y espera aprobación.
- Al terminar cada fase: lista de archivos creados/modificados, cómo ejecutar y probar, y qué queda pendiente.
- Si algo es ambiguo y no está en los documentos, pregunta; no inventes requisitos.
