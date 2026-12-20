# PRD: Alertas Ambientales Yumbo (MVP) — v2

## 1. Objetivo
Permitir que los habitantes del municipio de Yumbo reporten alertas ambientales mediante un formulario web,
notificar por correo al administrador y a quien reporta, y conservar cada reporte en base de datos para consulta posterior.
MVP de presentación: público, funcional y de costo cero.

## 2. Alcance del MVP
- Home con video, texto explicativo y botón de llamado a la acción.
- Formulario de reporte con validaciones.
- Correo de alerta al administrador y correo de confirmación al ciudadano.
- Persistencia de reportes en base de datos.
- Login de administrador y panel con listado, filtros, detalle, cambio de estado y exportación CSV.
- Header con logos de la iniciativa y footer con logos y datos de contacto.
- Despliegue público con servicios gratuitos, sin dominio propio.

## 3. Fuera de alcance (implementación futura)
- Notificaciones por WhatsApp a administradores.
- Mapa interactivo para reportar con clic y visualizar zonas con reportes.
- Fotos o evidencias, cuentas de ciudadanos, reintentos automáticos de correo, recuperación de contraseña por correo.

## 4. Roles
- **Ciudadano (sin cuenta):** ve el Home y envía reportes.
- **Administrador:** inicia sesión, consulta, filtra y gestiona el estado de los reportes.

## 5. Páginas
| Ruta | Descripción | Acceso |
|---|---|---|
| `/` | Home: video, texto explicativo, botón "Hacer un reporte" | Público |
| `/reportar` | Formulario de reporte | Público |
| `/politica-datos` | Política de tratamiento de datos personales | Público |
| `/admin/login` | Inicio de sesión del administrador | Público (no enlazado en el header) |
| `/admin/reportes` | Tabla con filtros, paginación y exportación CSV | Admin |
| `/admin/reportes/:id` | Detalle y cambio de estado | Admin |

Flujo principal: Home → botón → `/reportar` → enviar → confirmación con radicado → redirección automática a `/`.

Layout común: header con logos y navegación (Inicio / Reportar); footer con logos, datos de contacto, enlace a la política
de datos y un enlace discreto "Administración" (único acceso público al login admin).

## 6. Formulario de reporte
| Campo | Tipo | Obligatorio | Validación |
|---|---|---|---|
| Nombre completo | texto | Sí | 3–100 caracteres; letras (con tildes, ñ), espacios, apóstrofes y guiones |
| Celular (WhatsApp) | texto | Sí | 10 dígitos y empieza por 3. Aceptar prefijo +57 / 57 y normalizar a 10 dígitos |
| Correo electrónico | email | Sí | Formato válido, máx. 120, se guarda en minúsculas |
| Tipo de documento | select | Sí | CC, CE, TI, PPT, PEP, PASAPORTE |
| Número de documento | texto | Sí | Solo dígitos salvo PASAPORTE. Rangos (permisivos a propósito): CC 6–10, TI 10–11, CE 6–10, PPT 6–10, PEP 6–15, PASAPORTE alfanumérico 5–15 |
| Tipo de alerta | select | Sí | QUEMA, VERTIMIENTO, RUIDO, OLORES, RESIDUOS, TALA, OTRO |
| ¿Qué está pasando? | textarea | Sí | 20–1000 caracteres |
| Dirección | texto | Sí | 5–150 caracteres |
| Barrio | texto | Sí | 3–80 caracteres |
| ¿Desde hace cuánto? | select | Sí | MENOS_1_HORA, HOY, VARIOS_DIAS, SEMANAS, MAS_1_MES |
| Detalle de tiempo | texto | No | Hasta 150 caracteres |
| Autorización de datos | checkbox | Sí | Debe estar marcado |
| Turnstile | widget | Sí | Verificación anti-bot en backend (fail-closed) |
| Honeypot | oculto | No | Si trae valor: respuesta 400 genérica, no se guarda |

Reglas: `trim` en textos, sanitización, mensajes claros en español, mismas validaciones en backend.
Los casos válidos e inválidos de referencia están en `docs/fixtures/validation-cases.json` (los crea el agente en la Fase 1).

## 7. Requisitos funcionales
- **RF-01** Al enviar un formulario válido se guarda el reporte con radicado `YUM-AAAA-NNNN`, consecutivo **por año** (año en hora de Bogotá).
- **RF-02** Correo al administrador (`ADMIN_NOTIFY_EMAIL`) con todos los datos del reporte; `replyTo` = correo del ciudadano.
- **RF-03** Correo al ciudadano con radicado y resumen; `replyTo` = correo del administrador.
- **RF-04** El estado de cada envío se registra. Un fallo de correo no impide guardar ni confirmar el reporte. No hay reintentos automáticos.
- **RF-05** Si el reporte es legítimo, el ciudadano ve confirmación con su radicado y es redirigido al Home. Un envío con honeypot lleno recibe 400 genérico y no se guarda.
- **RF-06** Login del administrador con correo y contraseña. Sin sesión válida no hay acceso al panel ni a la API admin.
- **RF-07** Listado de reportes, más recientes primero, paginado (20 por página por defecto, máximo 50).
- **RF-08** Filtros combinables: texto libre `q` (radicado, nombre, documento, correo, descripción; parcial e insensible a mayúsculas),
  rango de fechas `desde`/`hasta` (YYYY-MM-DD en hora de Bogotá, `hasta` inclusivo), barrio (parcial, insensible a mayúsculas),
  tipo de alerta y estado (exactos).
- **RF-09** Detalle del reporte y cambio de estado: NUEVO, EN_REVISION, ATENDIDO.
- **RF-10** Exportación a CSV de los reportes filtrados, con tope de 5000 filas y protección contra inyección de fórmulas.
- **RF-11** Rate limits por IP: 5 reportes por hora; 10 intentos de login por 15 minutos.

## 8. Requisitos no funcionales
- Responsive (móvil primero), accesible (etiquetas, contraste, foco visible).
- Seguridad: Helmet, CORS restringido, validación en servidor, bcrypt, JWT, sin secretos en el repo.
- Costo cero con Vercel + Render + Neon + Brevo + Cloudflare Turnstile + UptimeRobot.
- Mantenible: README, `.env.example`, separación estricta frontend/backend.

## 9. Privacidad y datos personales (Ley 1581 de 2012)
- Casilla de autorización obligatoria; se guarda `consentimientoAt` y `politicaVersion` (inicial `1.0`).
- Política de tratamiento de datos con: responsable, finalidad, derechos del titular y un **correo de contacto para consultas y reclamos** (habeas data).
- Retención: los reportes se conservan mientras dure la iniciativa; las solicitudes de consulta o supresión se atienden manualmente.
- Los datos personales no se exponen en rutas públicas ni se imprimen completos en logs.
- El MVP no tiene interfaz para borrar reportes; la supresión se hace por solicitud, directamente en la BD.

## 10. Criterios de aceptación globales
1. Ciudadano envía formulario válido, ve confirmación con radicado y es redirigido al Home.
2. El reporte aparece en la BD y en el panel admin.
3. Llegan correos al admin y al ciudadano, o queda registrado `FALLIDO` sin perder el reporte.
4. Datos inválidos se rechazan en frontend y backend con mensajes claros.
5. Sin login, `/admin/*` y la API admin devuelven acceso denegado.
6. Filtros combinados y paginación funcionan; el CSV respeta los filtros y no ejecuta fórmulas en Excel.
7. La aplicación está desplegada en URLs públicas y los datos persisten tras reiniciar el backend.
8. Dos reportes simultáneos nunca reciben el mismo radicado.

## 11. Contenido pendiente por definir (placeholders configurables)
- Logos, texto del Home, enlace del video de YouTube, datos de contacto del footer.
- Correo del administrador, correo remitente y correo de contacto de habeas data.
- Texto definitivo de la política de datos.
