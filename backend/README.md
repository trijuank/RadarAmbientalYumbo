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

## Endpoints de autenticación y administración (Fase 3)

### 1. Crear o restablecer el usuario administrador (Seed)
Configura `ADMIN_SEED_EMAIL` y `ADMIN_SEED_PASSWORD` en `backend/.env` y ejecuta:
```powershell
npm.cmd run seed
```
Si el administrador ya existe, actualiza su `passwordHash` con bcrypt (cost 12).

### 2. Iniciar sesión (`POST /api/auth/login`)
Rate limit: 10 intentos por 15 minutos por IP.
```powershell
$body = @{ email = "admin@ejemplo.com"; password = "TuPasswordSegura" } | ConvertTo-Json
$login = Invoke-RestMethod -Uri "http://localhost:4000/api/auth/login" -Method Post -ContentType "application/json" -Body $body
$token = $login.token
```

### 3. Listar reportes con filtros (`GET /api/admin/reports`)
Requiere header `Authorization: Bearer <token>`.
Filtros opcionales: `q`, `barrio`, `tipoAlerta`, `estado`, `desde` (`YYYY-MM-DD`), `hasta` (`YYYY-MM-DD`, inclusivo en `America/Bogota`), `page` (por defecto `1`), `pageSize` (por defecto `20`, máximo `50`).
```powershell
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://localhost:4000/api/admin/reports?estado=NUEVO&desde=2026-12-01&hasta=2026-12-31&page=1&pageSize=20" -Headers $headers
```

### 4. Exportar CSV (`GET /api/admin/reports/export`)
Devuelve CSV UTF-8 con BOM, los mismos filtros, máximo 5000 filas y protección contra inyección de fórmulas.
```powershell
Invoke-WebRequest -Uri "http://localhost:4000/api/admin/reports/export?estado=NUEVO" -Headers $headers -OutFile "reportes-yumbo.csv"
```

### 5. Ver detalle (`GET /api/admin/reports/:id`)
```powershell
Invoke-RestMethod -Uri "http://localhost:4000/api/admin/reports/REEMPLAZA_CON_ID" -Headers $headers
```

### 6. Cambiar estado (`PATCH /api/admin/reports/:id/status`)
Estados permitidos: `NUEVO`, `EN_REVISION`, `ATENDIDO`.
```powershell
$statusBody = @{ estado = "EN_REVISION" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:4000/api/admin/reports/REEMPLAZA_CON_ID/status" -Method Patch -Headers $headers -ContentType "application/json" -Body $statusBody
```

