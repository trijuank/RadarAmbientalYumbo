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

