# Prompts por fase para Antigravity — v2

## Cómo usarlos
1. Abre la carpeta `yumbo-alertas` en Antigravity (File → Open Folder) con `AGENTS.md` y `docs/` ya copiados.
2. Usa el Agent Manager en modo **Planning**. Pega UN prompt por fase.
3. Revisa el plan, aprueba, prueba el resultado y solo entonces pasa a la siguiente fase.
4. Haz `git commit` al terminar cada fase (así puedes volver atrás si algo sale mal).
5. Si Antigravity no toma `AGENTS.md` automáticamente, pega su contenido en las Rules del workspace.

---

## FASE 0: Plan y andamiaje (sin código de negocio)
```text
Actúa como arquitecto y desarrollador senior full-stack. Lee @AGENTS.md, @docs/PRD.md y @docs/ARCHITECTURE.md.

Antes de escribir código, entrégame un plan que incluya:
1) Confirmación de la estructura de carpetas de frontend y backend.
2) Comandos para inicializar ambos proyectos en Windows PowerShell.
3) Lista de fases de implementación y criterios de aceptación de cada una.
4) Dudas o ambigüedades del PRD que debas confirmar conmigo.

No generes código todavía. Espera mi aprobación.
```

## FASE 1: Backend base y creación de reportes
```text
Aprobado el plan. Implementa la FASE 1 en /backend siguiendo @docs/ARCHITECTURE.md:

- Inicializa Node.js + Express (TypeScript), Prisma y conexión a PostgreSQL vía DATABASE_URL.
- Crea el schema.prisma exactamente como en la arquitectura y la primera migración.
- app.set('trust proxy', 1) (Render está detrás de un proxy), express.json({ limit: '10kb' }) y rechazo de content-types no JSON.
- Middleware: Helmet, CORS restringido a FRONTEND_URL (normalizada sin slash final) y manejo de errores uniforme.
- GET /api/health (liveness simple, sin BD) y GET /api/health/db (ejecuta SELECT 1; responde 503 si falla).
- POST /api/reports con este orden exacto: rate limit (5/hora/IP) -> honeypot (con valor: 400 genérico, no se guarda;
  cuenta contra el límite) -> Zod (tabla del PRD, sección 6) -> Turnstile (servicio aparte, timeout 8 s, fail-closed) -> guardar.
- Radicado: modelo Counter por año con upsert + increment dentro de una transacción, año en zona America/Bogota,
  exactamente como en "Generación del radicado" de la arquitectura.
- Guarda consentimientoAt (fecha de aceptación) y politicaVersion (variable POLITICA_VERSION).
- Crea docs/fixtures/validation-cases.json con casos válidos e inválidos de cada campo (celular con +57, documentos
  fuera de rango por tipo, textos demasiado cortos/largos, correo inválido, etc.); los esquemas del backend deben pasarlos.
- Normaliza el celular a 10 dígitos y valida el número de documento según el tipo.
- Por ahora NO envíes correos: deja un NotificationService con interfaz de canales y una implementación vacía.
- backend/package.json con "engines": {"node": ">=20"} y "postinstall": "prisma generate".
- Prisma con DATABASE_URL (pooled) y DIRECT_URL (directa) en schema.prisma y en .env.example (incluye NODE_ENV y MAIL_DISABLED).
- Crea backend/.env.example y un README con cómo ejecutarlo en PowerShell (sin && en los comandos locales).
- Pruebas: unitarias de los esquemas Zod (con el archivo de fixtures) e integración con supertest de: rate limit
  (la 6.ª petición devuelve 429), honeypot, fallo de Turnstile y creación de radicados concurrentes sin duplicados.

Al terminar, dime cómo probarlo con un ejemplo de petición en PowerShell (Invoke-RestMethod) y qué archivos creaste.
```

## FASE 2: Envío de correos con Brevo
```text
Implementa la FASE 2 en /backend:

- Crea mailService que use la API HTTPS de Brevo (POST https://api.brevo.com/v3/smtp/email) con BREVO_API_KEY,
  MAIL_FROM_EMAIL y MAIL_FROM_NAME. No uses SMTP ni Nodemailer.
- Timeout de 8 s en la llamada a Brevo. Incluye replyTo: el correo al admin responde al ciudadano y viceversa.
- Variable MAIL_DISABLED=true: no envía nada y deja los estados en PENDIENTE (para pruebas locales).
- Plantillas HTML sencillas en español: (a) alerta al administrador con TODOS los datos del reporte,
  (b) confirmación al ciudadano con su radicado, resumen y mensaje de agradecimiento.
- Implementa EmailChannel dentro de NotificationService con la interfaz de la arquitectura: notifyNewReport NO lanza y
  devuelve { admin, citizen } con { success, error? }. Llámalo con await (envíos en paralelo, Promise.allSettled) después de guardar el reporte.
- Actualiza correoAdminEstado y correoUsuarioEstado a ENVIADO o FALLIDO. Un fallo o timeout de correo NO debe fallar la petición ni perder el reporte (responde 201). No hay reintentos automáticos.
- Escapa/sanitiza el contenido del usuario en las plantillas HTML.
- Registra errores sin imprimir datos personales completos en los logs.
- Actualiza .env.example y el README con cómo crear la cuenta de Brevo y verificar el remitente.

Entrega instrucciones para probar el envío real y un modo de prueba que no envíe correos (por variable de entorno).
Incluye una prueba de integración (supertest) simulando fallo/timeout de Brevo que verifique respuesta 201, reporte guardado y estados de correo en FALLIDO
```

## FASE 3: Autenticación y API de administración
```text
Implementa la FASE 3 en /backend:

- Script de seed (npm run seed) que haga upsert del admin por email con ADMIN_SEED_EMAIL y ADMIN_SEED_PASSWORD (bcrypt cost 12). Si el admin ya existe, actualiza el hash: así el seed sirve también para restablecer la contraseña.
- POST /api/auth/login con validación, rate limiting de 10 intentos por 15 minutos por IP y mensaje genérico ante credenciales inválidas. Devuelve JWT con JWT_EXPIRES_IN.
- Middleware de autenticación JWT (Bearer). NO crees endpoint de registro.
- GET /api/admin/reports con los filtros de PRD RF-08: q (parcial, sin mayúsculas, en radicado, nombre, documento, correo, descripción),
  barrio (parcial), tipoAlerta, estado, desde y hasta (YYYY-MM-DD en zona America/Bogota, hasta inclusivo),
  paginación (page; pageSize por defecto 20, máximo 50) y orden por fecha descendente.
- IMPORTANTE, declara las rutas en este orden: GET /api/admin/reports/export ANTES de GET /api/admin/reports/:id,
  y luego PATCH /api/admin/reports/:id/status (NUEVO, EN_REVISION, ATENDIDO).
- Export CSV: UTF-8 con BOM (para que Excel abra bien las tildes), mismos filtros, máximo 5000 filas y escape de inyección
  de fórmulas (prefijar con ' toda celda que empiece por =, +, -, @, tab o retorno de carro, o usar una librería con esa opción).
- Pruebas de integración (supertest): filtros combinados, filtro de fechas en zona Bogotá (borde de medianoche),
  CSV con celdas que empiezan por "=", y acceso denegado sin token.

Documenta los endpoints en el README con ejemplos en PowerShell.
```

## FASE 4: Frontend público
```text
Implementa la FASE 4 en /frontend (React + Vite + TypeScript + Tailwind + React Router + React Hook Form + Zod):

- Layout con Header (logos desde /public/logos, navegación Inicio / Reportar) y Footer (logos, datos de contacto, enlace a /politica-datos y un enlace discreto "Administración" hacia /admin/login, que no aparece en el header).
  Todo el contenido editable (textos, video, contacto, logos) centralizado en src/config/site.ts con placeholders claros.
- Home (/): video de YouTube embebido (VITE_VIDEO_URL, youtube-nocookie, responsive 16:9), texto explicativo
  sobre impactos ambientales y botón destacado "Hacer un reporte" que lleva a /reportar.
- /reportar: formulario con TODOS los campos y validaciones del PRD (sección 6), esquemas Zod equivalentes a los del backend (deben pasar los casos de docs/fixtures/validation-cases.json),
  mensajes de error en español bajo cada campo, checkbox de autorización de datos con enlace a la política,
  widget de Cloudflare Turnstile (VITE_TURNSTILE_SITE_KEY; reinícialo cuando el token expire o falle la verificación, ya que caduca a los ~5 minutos) y honeypot oculto.
- Al enviar: estado de carga (deshabilitar botón), manejo de errores del servidor y, si es exitoso,
  mensaje de confirmación con el radicado y redirección automática a "/" tras 5 segundos (con botón para ir ya).
- Diseño responsive, enfoque móvil primero, accesible (labels, aria, contraste, foco visible), paleta ambiental (verdes/azules).
- Crea frontend/.env.example y cliente API en src/lib/api.ts con VITE_API_URL.

Entrega cómo ejecutarlo junto con el backend en local (dos terminales de PowerShell).
```

## FASE 5: Frontend de administración
```text
Implementa la FASE 5 en /frontend:

- /admin/login: formulario correo y contraseña, manejo de errores, guarda el JWT (sessionStorage) y redirige al panel.
- Guard de rutas para /admin/*: sin sesión válida redirige a login; si el API responde 401, cierra sesión.
- /admin/reportes: tabla paginada (radicado, fecha, nombre, tipo de alerta, barrio, estado) con filtros:
  búsqueda por texto, rango de fechas, barrio, tipo de alerta y estado; botón "Limpiar filtros" y botón "Exportar CSV"
  (descarga con fetch + Authorization y blob). Los filtros deben reflejarse en la URL (query params).
- /admin/reportes/:id: detalle completo, estado de los correos y selector para cambiar el estado del reporte.
- Botón de cerrar sesión, estados de carga/vacío/error y diseño responsive (en móvil, tarjetas en vez de tabla).

No agregues enlaces llamativos al admin en el sitio público (solo un enlace discreto en el footer).
```

## FASE 6: Pulido, seguridad y despliegue
```text
Implementa la FASE 6:

1) Revisión de seguridad: trust proxy, límite del body, CORS, Helmet, rate limits, validación en todas las rutas, que ningún secreto esté en el repositorio,
   .gitignore correcto, y que las respuestas públicas no expongan datos personales. Entrega un listado de hallazgos y corrígelos.
2) Agrega vercel.json en /frontend (rewrite a index.html) y scripts de build/start correctos en /backend para Render
   (build: npm install && npx prisma generate && npm run build && npx prisma migrate deploy; start: npm start).
3) Escribe un README raíz con: descripción, ejecución local en PowerShell, y una guía de despliegue paso a paso para
   Neon/Supabase, Render, Vercel, Brevo, Cloudflare Turnstile y UptimeRobot (monitor a /api/health cada 5 minutos),
   incluyendo la lista exacta de variables de entorno por plataforma.
4) Página simple de "Política de tratamiento de datos" con texto de ejemplo (Ley 1581 de 2012), enlazada desde el formulario y el footer.
5) Checklist final de pruebas manuales (flujo ciudadano completo, flujo admin, validaciones, correos y persistencia tras reiniciar el backend). Incluye abrir /api/health/db para despertar la BD antes de la demo.
6) En el README documenta cómo restablecer la contraseña del admin (re-ejecutar el seed) y que los correos fallidos no se reintentan
   (se ven como FALLIDO en el panel). Indica que UptimeRobot apunta a /api/health y NO a /api/health/db, y deja una sección para anotar
   los límites vigentes de cada plan gratuito.
```

---

## Prompts de apoyo (úsalos cuando haga falta)

**Depurar un error**
```text
Estoy obteniendo este error al [acción]. Revisa el código relacionado, explica la causa raíz antes de modificar nada,
propón la corrección mínima y aplícala. No cambies nada fuera del problema.

[pega aquí el error completo]
```

**Revisar lo construido contra el PRD**
```text
Compara el estado actual del proyecto con @docs/PRD.md sección 7 (requisitos funcionales) y la sección 10 (criterios de aceptación).
Entrégame una tabla con cada requisito, si está cumplido, parcial o faltante, y el archivo donde se implementa. No modifiques código.
```

**Preparar la fase futura (mapa)**
```text
Sin implementarlo todavía, propón cómo agregar un mapa clicable (Leaflet + OpenStreetMap, gratuito) para reportar con clic
y visualizar zonas con reportes, usando las columnas latitud/longitud ya existentes. Indica cambios en BD, API y frontend.
```
