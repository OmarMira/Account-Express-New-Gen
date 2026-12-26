# Sentry: diagnóstico remoto con privacidad

## 1. Alcance
- Captura el 100 % de los errores elegibles (excepciones del navegador, Next.js y Node), sujeto a conexión y cuota del servicio.
- Nunca envía texto de errores, datos bancarios, contables, usuarios, contraseñas, cookies, solicitudes, consultas SQL, contenido de IA, variables locales, capturas de pantalla, sesiones, adjuntos, métricas ni trazas de navegación.
- El registro local existente permanece. El evento remoto contiene categoría, entorno, fecha, identificador aleatorio y, cuando existen, posiciones en archivos compilados; no sirve como registro contable.
- La aplicación funciona sin Sentry. No se abre ningún puerto ni se cambia la base de datos. La conexión de salida usa HTTPS al único origen oficial del proyecto; no sigue redirecciones.
- El filtro se aplica al evento y nuevamente al sobre de red. Los informes que no son errores se descartan.

## 2. Activación y desactivación
1. Crear o seleccionar un proyecto Next.js exclusivo de Account Express New Gen en Sentry, con acceso del propietario y plan sin costo.
2. En Security & Privacy, activar la opción de impedir el almacenamiento de direcciones IP; verificar el filtrado de datos del proyecto. El servicio remoto recibe conexiones de red, por lo que no debe confundirse transporte HTTPS con anonimato absoluto.
3. Añadir el DSN de ese proyecto a `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN` en el entorno local no versionado. No guardar DSN en los documentos, capturas, instaladores ni repositorio fuente por defecto. Para un instalador nuevo, la decisión de distribuir el DSN público debe ser explícita; `NEXT_PUBLIC_*` se incorpora al código del navegador al compilar. El proceso de instalación debe recibir la configuración de servidor correspondiente.
4. Reiniciar únicamente Account Express después de terminar el trabajo activo y reconstruir el paquete si se va a distribuir. La política de conexión permite solo el origen exacto, sin comodines.
5. Probar una excepción ficticia desde el navegador y otra desde el servidor en un entorno aislado, confirmar que ambas aparecen en el panel y revisar sus campos. Configurar avisos de errores por correo al propietario.
6. Para desactivar, retirar ambas variables, reiniciar y reconstruir el cliente si se había compilado con el DSN. No afecta los datos.

## 3. Estado

**Activo en la configuración local de New Gen.** Proyecto exclusivo `account-express-new-gen / javascript-nextjs`; DSN en `.env.local` (ignorado por Git). Se verificó en el panel el filtrado remoto, los filtros predeterminados y la opción de impedir el almacenamiento de IP. Sin vinculación con el repositorio ni carga de mapas de código. El paquete de instalación anterior no se modifica y no recibe automáticamente el DSN.

### 3.1. Evidencia real del 25/12/2026, 20:02 EST

| Origen | HTTP | Evidencia Sentry |
|---|---:|---|
| Servidor (SDK Next.js) | 200 | [TypeError de laboratorio](https://account-express-new-gen.sentry.io/issues/7919445962/) · `adfa733f83244f9a91514ba67a1a2ca6` |
| Navegador (Chromium, instrumentación cliente) | 200 | [RangeError de laboratorio](https://account-express-new-gen.sentry.io/issues/7919445959/) · `d8d4f8ff538443dcb66f4f4007436f3e` |

Los dos sobres de red se inspeccionaron: ningún texto privado ficticio, usuario ni adjunto salió del laboratorio. Se observaron ambos eventos en el panel, cada uno con su etiqueta de origen y cero usuarios; se marcaron como resueltos sin borrarlos. Se comprobó que existe una regla de aviso por correo para incidencias de alta prioridad; no se certificó recepción de ese correo. TypeScript y ESLint del código de producción aprobados; 9 pruebas de privacidad, incluyendo SDK con transporte simulado y CSP, aprobadas. Las pruebas dirigidas de límites de error y CSP aprobaron; 17 casos aislados de control de arranque y operaciones aprobaron. No se modifica Sistema1.
