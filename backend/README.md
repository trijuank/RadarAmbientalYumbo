# Backend — Alertas Ambientales Yumbo

API REST en Node.js (>= 20), Express, TypeScript, Prisma y PostgreSQL.

## Requisitos
- Node.js >= 20
- Base de datos PostgreSQL (Neon recomendado)

## Configuración y ejecución en Windows PowerShell

1. Instalar dependencias:
```powershell
cd backend
npm install
```

2. Configurar variables de entorno:
```powershell
Copy-Item .env.example .env
```
Edita `.env` con tus credenciales de Neon (`DATABASE_URL` y `DIRECT_URL`) y `TURNSTILE_SECRET_KEY`.

3. Generar cliente Prisma y ejecutar migraciones:
```powershell
npx prisma generate
npx prisma migrate dev --name init
```

4. Iniciar servidor en desarrollo:
```powershell
npm run dev
```

5. Ejecutar pruebas (unitarias e integración):
```powershell
npm test
```

## Compilación para producción
```powershell
npm run build
npm start
```

## Configuración de correo con Brevo (API HTTPS)

El backend envía correos usando la API HTTPS de Brevo (`POST https://api.brevo.com/v3/smtp/email`) con `fetch` nativo y un timeout de 8 s. No usa SMTP ni Nodemailer.

### 1. Crear cuenta y obtener API key
1. Crea una cuenta gratuita en https://www.brevo.com.
2. Ve a **SMTP & API → API Keys** y genera una nueva clave.
3. Copia la clave en `BREVO_API_KEY` dentro de `backend/.env`.

### 2. Verificar el remitente (sin dominio propio)
1. En Brevo, ve a **Senders, Domains & Dedicated IPs → Senders**.
2. Agrega un correo existente (p. ej. tu correo de Gmail o institucional) y confirma el enlace de verificación que llega a esa bandeja.
3. Configura ese mismo correo en `MAIL_FROM_EMAIL` y el nombre visible en `MAIL_FROM_NAME`.
4. Configura `ADMIN_NOTIFY_EMAIL` con el correo que recibirá las alertas.

### 3. Modo de prueba sin enviar correos
Para pruebas locales sin consumir cuota ni enviar correos reales, establece en `backend/.env`:
```env
MAIL_DISABLED=true
```
Con `MAIL_DISABLED=true`, el reporte se guarda normalmente, la API responde `201` y los campos `correoAdminEstado` y `correoUsuarioEstado` permanecen en `PENDIENTE`.

### 4. Probar envío real
1. Asegúrate de tener `MAIL_DISABLED=false` y las variables `BREVO_API_KEY`, `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME` y `ADMIN_NOTIFY_EMAIL` configuradas.
2. Inicia el servidor (`npm run dev`).
3. Envía un `POST /api/reports` válido (con un token de Turnstile válido o en pruebas locales con la clave de prueba).
4. Verifica que llegan dos correos:
   - Al administrador (`ADMIN_NOTIFY_EMAIL`) con todos los datos del reporte y `replyTo` del ciudadano.
   - Al ciudadano (`correo` del reporte) con su radicado, resumen y `replyTo` del administrador.
5. En la BD, ambos campos `correoAdminEstado` y `correoUsuarioEstado` deben quedar en `ENVIADO` (o `FALLIDO` si Brevo rechaza o hay timeout, sin perder el reporte).

