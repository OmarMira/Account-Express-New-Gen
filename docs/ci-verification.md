# Verificación de CI aislada / Isolated CI verification

## 26/12/2026 - comprobación local del instalador reducido

- Instalación limpia 1m04s y actualización 4m14s; SHA y alcance en [estado del instalador](../installer/windows/STATUS.md). 43 pruebas de instalador aprobadas; 10 comprobaciones adicionales del paquete real y reproducción exacta del contenido por hash.
- No se ha publicado esta revisión ni ejecutado su CI integral. Las ejecuciones anteriores no certifican el nuevo conjunto de cambios.


## Formato de fecha por empresa (26/12/2026)

- El contrato y las verificaciones dirigidas de los puntos 1–7 se registran en [Formato de fecha por empresa](company-date-format.md).
- La última CI integral previa al cambio de fechas fue [51961558841](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51961558841), 7.348 aprobadas, cero fallos y 29 omisiones previstas. No certifica las modificaciones posteriores.
- Aceptación local 0.2.1: compilación de producción, instalación limpia, actualización protegida, reversión del fallo SQL, misma versión sin escrituras, 39 migraciones, reinicio y retención al desinstalar aprobados. 120 estados de asistentes y 12 recorridos de fecha, sin errores de página. 41 pruebas de instalador y 246 de regresión de listados aprobadas. El [estado del instalador](../installer/windows/STATUS.md) registra el SHA y los tiempos.
- CI integral de los cambios de fechas, ordenamiento y actualizador aún pendiente; las CI previas son evidencia histórica y no certifican estos cambios.

## Aceptación en Windows limpio (26/12/2026, 09:23 EST)

- **Resultado: ACCEPTANCE PASS.** Instalador reconstruido con las correcciones CSV y PDF, sobre la base local de c400df21dd2d7445a036de06ea315901853bda1a. Tamaño: **271.463.394 bytes**; SHA-256: 89910c27e2379843fec475109ecbb50ba799d3cb2ffe9b22f4ec0087afb668b3. El ejecutable permanece local.
- **Entorno independiente:** clon de Windows 11 Enterprise Evaluation sin red, portapapeles compartido ni carpetas compartidas. Visual C++ ausente antes. El modo desatendido devolvió 7 sin copiar archivos, como prevé el instalador ante la falta del prerrequisito; el modo interactivo ejecutó el redistribuible oficial Microsoft x64 14.52.37025, autorizado por el propietario. Visual C++ presente después. El registro del instalador confirmó instalación exitosa y sin reinicio obligatorio.
- **Pruebas observadas:** 38 migraciones de Prisma aplicadas, arranque local y respuesta HTTP del bootstrap y página principal; detención y segundo arranque sin migraciones pendientes, configuración y marcador ficticio conservados; desinstalación exitosa con el programa eliminado y datos ficticios preservados. Las cinco comprobaciones culminaron en ACCEPTANCE PASS a las 22:47:44 (reloj del invitado).
- **Recuperación de evidencia:** el primer auxiliar falló después del éxito del instalador al vaciar el portapapeles de PowerShell 5.1; se reanudó sin reinstalar. La virtual posteriormente se apagó; su copia de disco se leyó sin modificar el original y confirmó todas las comprobaciones. Acta local sin secretos: installer/windows/.checks/clean-windows-acceptance-20261226.json.
- **Límite de desinstalación:** se conserva intencionalmente la política de no borrar recursivamente archivos generados o desconocidos en las carpetas de programa. Quedaron cinco archivos de caché de ruta de Next.js (21.316 bytes) en .next/server/route-cache; no se trata de archivos del programa instalado ni de datos contables. Forzar su borrado general violaría el contrato de seguridad documentado y probado en tests/installer/native-uninstall.test.cjs. No se modifica ese contrato por un residuo inocuo. No se repitió la prueba de correo real ni se configuró IA en la máquina sin red.
- **Alcance actual:** puntos CSV, validación visual y aceptación limpia verificados en local. Falta publicar los cambios autorizados y observar la CI integral sobre esa revisión; la ejecución de Sentry anterior no cubre los cambios nuevos.


## Validaciones adicionales (25/12/2026, 21:37 EST)

- **CI de Sentry:** [51879309897](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51879309897), commit `c400df21dd2d7445a036de06ea315901853bda1a`: seguridad, Prisma, TypeScript, ESLint, compilación, **7.339 pruebas aprobadas, 0 fallidas, 29 omitidas**. La ejecución anterior agotó 15 minutos durante la suite principal; el presupuesto de etapa se amplió sin cambiar los límites individuales de prueba ni su cobertura.
- **CSV:** el exportador de flujo contable reutiliza `csvCell` para campos de texto. Conserva montos numéricos con signo y decimales. Nueve pruebas aisladas aprobadas, incluida la respuesta del endpoint con datos simulados.
- **Navegador:** Edge, servidor de laboratorio en loopback y PostgreSQL desechable creado desde las 38 migraciones. Inicio de sesión real, creación de regla en borrador y acceso a la vista previa/activación/aplicación aprobados (inferencia simulada). Dos PDF ficticios reales de 12 movimientos cada uno, ambos con saldo matemático válido. Tras introducir una regla confirmada de prueba, la segunda importación clasificó solo tres salidas compatibles, sin generar asientos; los nueve movimientos de otros conceptos quedaron sin asignar. Dos cuentas ficticias del mismo banco: ambos extractos se asociaron únicamente a la correcta.
- **Identificación PDF:** al detectar que el perfil antiguo absorbía los primeros dígitos de una fecha en la línea siguiente, el parser elimina únicamente el fragmento de fecha comprobable. Cinco extractos ficticios confirman el número exacto, sin modificar los perfiles almacenados. Diecinueve pruebas dirigidas aprobadas, doce de corpus privado omitidas deliberadamente.
- **Revisión de perfiles:** se verificaron cancelar, rechazar, aprobar y reanudar en la interfaz real con respuestas de propuesta/decisión simuladas. No equivale a certificar un proveedor externo ni a emitir una autorización real de perfil. Laboratorio y base descartable eliminados; sin datos bancarios reales.
- **Alcance:** las correcciones CSV y PDF cuentan con las comprobaciones locales indicadas; la CI integral que las incluye todavía no se ha verificado. Estado inicial del 25/12, sustituido por la aceptación local del 26/12 documentada arriba.
## Actualización Sentry (25/12/2026, 20:02 EST)

- El punto 1.2 se reabrió y queda configurado en local: [prueba real de recepción y privacidad](sentry-privacidad.md). El resultado CI anterior se conserva como evidencia de la base previa a esta modificación.

## Resultado previo - 25/12/2026, 15:42 EST

- **CI integral:** [51832689075](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51832689075), commit `12a8ee59bd3748855713abac8a020820d354345b`. Seguridad, Prisma, TypeScript, ESLint, compilación y 7.160 pruebas principales + 170 especializadas: **7.330 aprobadas, 0 fallidas, 29 omitidas** (no se consideran aprobadas).
- **Bloques 1–4:** verificados dentro del alcance de la CI y pruebas aisladas por punto; Sentry (1.2) permanece postergado sin cambios.
- **Bloque 5.21:** instalador optimizado de 271.082.490 bytes (~271 MB). SHA-256 `948d7762d210fa963ba370735fc38c41ec912cb35e98f178abc655155435c4ab`. De 56.097 a 31.374 archivos (44,1% menos); anterior 322.599.168 bytes. 44 pruebas del instalador aprobadas. Binario local, no publicado.
- **Bloque 5.22, instalación:** ejecutable real en Windows físico aislado, autorización individual, 209,503 segundos (3 min 30 s), 38 migraciones, arranque, HTTP, reinicio, conservación de datos ficticios y desinstalación. Código ausente o inválido rechazado antes de instalar.
- **Bloque 5.22, correo real:** relay Google v2 con disponibilidad `ready`. Ambos mensajes recibidos; registro con código válido HTTP 200 y sesión; recuperación HTTP 200, nuevo ingreso HTTP 200, reutilización rechazada HTTP 400. Laboratorio detenido, evidencia local sin credenciales.
- **Límites:** Windows físico ya tenía VC++; la instalación en Windows completamente limpio no quedó demostrada. No se alteraron datos de trabajo ni Sistema1. Sentry opcional.

## Histórico del 25/12/2026, 02:40 EST (sustituido por el resultado anterior)

- **CI integral:** [51729206575](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51729206575), commit `97ce396195f84a272e539b41be80bebc5df74907`. Seguridad, Prisma, TypeScript, ESLint, pruebas y compilación aprobados. 7.160 pruebas principales + 170 especializadas = **7.330 aprobadas, 0 fallidas, 29 omitidas**. Las omitidas no se consideran aprobadas. Bloques 1 (excepto Sentry aplazado), 2, 3 y 4 verificados dentro del alcance de esa CI.
- **Bloque 5.21:** instalador reconstruido desde ese commit, versión de producto 0.2.0, generado 25/12 a las 01:49 EST. El ejecutable local `installer/windows/.checks/output/AccountExpress-Setup.exe` pesa 322.599.168 bytes; SHA-256 `ec5d72c6a2cf135d7737452611ece01cc45c5b1a357fb733e46219a756ff83cd`, coincide con su manifiesto y una comprobación independiente. No firmado; el recurso Windows FileVersion está vacío y el ProductVersion es 0.2.0. No publicado ni distribuido.
- Inventario del contenido: 56.097 archivos y 1.184.056.013 bytes, 38 migraciones con hashes coincidentes; sin enlaces ni archivos privados identificados. Las cuatro piezas de la ruta compilada uploads/logos coinciden con su código compilado, no son datos de clientes.
- Prueba del contenido **actualizado**, 25/12 de 02:11 a 02:15 EST: copia aislada, arranque de PostgreSQL embebido y las 38 migraciones, inicio HTTP e imagen, verificación inválida rechazada, correo sin autorización rechazado sin crear usuario, reinicio y datos ficticios conservados, apagado y limpieza del laboratorio confirmados. No se ejecutó contra la base de trabajo ni se modificó Sistema1.
- **Bloque 5.22 pendiente:** instalación nativa real en VM limpia y ciclo de correo real (registro y recuperación) requieren autorización individual de laboratorio y acceso a la VM. Firma digital y derechos de distribución comercial pendientes. El instalador no es una versión aceptada para distribución. El [estado histórico del instalador](../installer/windows/STATUS.md) conserva los resultados de candidatos anteriores; esta sección los sustituye para el candidato actual.

## Estado histórico (24/12/2026; sustituido por el resultado vigente)

- **Bloque 1:** [CI 51691002580](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51691002580), commit `675446ea1290fc05c3299ccd80ac95241df83c01`: seguridad, pruebas y compilación aprobadas. Sentry (punto 2) permanece postergado, sin cambios.
- **Bloque 2:** verificación local por puntos 7–11; la CI integral del bloque todavía no está certificada. No se usaron datos bancarios ni credenciales reales.
- **Bloque 3:** puntos 12–15 verificados en local; la CI integral de los bloques 2–3 queda pendiente al preparar el respaldo autorizado el 24/12 a las 23:02 EST; aceptación real pendiente.
- **Bloque 4:** puntos 16-20 verificados en local y cerrados. No se aplicó la migración del índice a la base de trabajo. La CI integral de los bloques 2-4 queda pendiente al preparar el respaldo autorizado.
- La [ejecución anterior 51685993104](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51685993104) registró 7.076 pruebas principales aprobadas, 41 omitidas y 170 pruebas especializadas aprobadas. Las cifras corresponden a esa ejecución, no a las posteriores.

| Punto | Cambio verificado en local |
|---|---|
| 7 | Edición de entidad: propuesta JSON con aprobación existente, cambios explícitos, sin escritura directa. |
| 8 | Aislamiento de caché y pantalla al cambiar usuario, empresa o rol; las respuestas tardías no restauran la sesión previa. |
| 9 | Redirecciones externas no reenvían claves ni consultas privadas a otro origen; se conserva el transporte autorizado. |
| 10 | Memoria contable compatible con la dirección; muestras representativas de conceptos y direcciones. |
| 11 | Identidades con números significativos conservados y aliases ambiguos sin resolución automática. Verificadas las reglas revisadas y la progresión por lotes con 337 pruebas ficticias (incluye regresiones de sugerencia). |
| 12 | Presupuesto de intentos de contraseña reservado antes de verificar; registro y reenvío separados del contador de contraseña. 55 pruebas dirigidas. |
| 13 | Código de recuperación comprobado antes de calcular el hash; consumo atómico del mismo código aun si se reemplaza durante el flujo. 32 pruebas dirigidas. |
| 14 | Creación de usuario sin revelar ni incorporar una identidad preexistente; asignación explícita por el administrador general. Usuarios nuevos requieren verificación. 34 pruebas dirigidas. |
| 15 | Reserva y liquidación de consumo IA en cada solicitud, incluso reintentos; ausencia de reporte conserva la reserva. 340 pruebas dirigidas, proveedores simulados. |
| 16 | Conciliación, divisiones y cierre anual en centavos exactos; sin ajustes automáticos. 55 pruebas aisladas y 38 integraciones PostgreSQL aprobadas. |
| 17 | Bloqueos transaccionales de períodos y conciliación; cierre anual concurrente y reversión atómica. 96 pruebas aisladas y 87 integraciones PostgreSQL aprobadas. |
| 18 | Nuevas escrituras críticas de auditoría encadenadas mediante el escritor existente; historial intacto. 119 pruebas aisladas y 77 integraciones PostgreSQL aprobadas. Los registros especiales de restauración conservan su contrato de evidencia y no se reescriben. |
| 19 | Índice B-tree de hash para la búsqueda de cola existente, sin cambiar el algoritmo ni los sellos. PostgreSQL 16 aislado, 100.000 registros sintéticos: mediana 38,773 → 3,337 ms; con 100.000 registros históricos adicionales sin hash: 188,426 → 3,409 ms. 38 migraciones aplicadas y 17 pruebas de cadena/guardas aprobadas. Migración aún no aplicada a la base de trabajo. |
| 20 | Rendimiento medido en PostgreSQL 16 aislado: importación de 1.000 movimientos fallaba con el límite de transacción de 5 s; presupuesto predeterminado de 60 s exclusivo de importación, sin alterar SET LOCAL ni atomicidad. Repetición sin override: 16,55 s. Aplicación real de 200 movimientos: 3,64 s. Página de 25 sobre 10.000 asientos: mediana 32 ms. Balance de 20.000 líneas: mediana de 1.035 a 467 ms al reutilizar la consulta histórica, resultados idénticos. Cadena de 10.000 sellos válidos: 216 ms. Prueba de carga y 59 regresiones aprobadas. Sin refactor global ni nuevos índices adicionales. |

La revisión integral de CI y la aceptación de producto son controles distintos. Quedan pendientes la validación del instalador actualizado, el ciclo de correo real y la aceptación en instalación limpia. Para el historial de la base, ver [acta de línea base](releases/2026-12-24-prisma7-baseline.md).

### Bloque 5: candidato local (24/12/2026, 22:27 EST)

- Punto 21: compilación de producción, inventario del contenido (38 migraciones), comprobación de runtimes, pruebas del empaquetador y 56 pruebas PostgreSQL de contabilidad/reportes/respaldo/restauración aprobadas. Inno generó el ejecutable de 322.599.857 bytes, SHA-256 3d873ae34441f577de7df992152bd6fe46e410df54256fb97163763900b5f1fc, verificado; sin firma digital.
- Punto 22: aceptación instalada bloqueada por el código individual de autorización de correo. El ejecutable rechazó correctamente la ausencia del código; no se instalaron los archivos del programa y la prueba se cerró. No se certifican el arranque, reinicio, desinstalación, VM limpia ni correo real de esta versión. No se publicó el ejecutable ni se modificó la base de trabajo. Ver [estado del instalador](../installer/windows/STATUS.md).

- Prueba adicional del contenido compilado (23:03 EST): PostgreSQL embebido, 38 migraciones comprobadas en la tabla de migraciones, inicio HTTP, rechazo de verificación inválida, correo sin autorización rechazado sin crear usuario y reinicio con conservación de datos ficticios; apagado confirmado. No equivale a instalación desde el ejecutable. Se corrigió el harness de aceptación para exigir el modo interactivo y respetar la respuesta actual de bootstrap; no se envían correos ficticios desde un relay autorizado.

Los cambios al workflow requieren prueba integral. El paso de compilación tiene variables ficticias exclusivas de CI.

## Revisión de CI 51726564159 (25/12/2026, 00:05 EST)

La CI aprobó seguridad, Prisma, TypeScript y ESLint; la suite principal terminó con 7.159 aprobadas, 1 fallida y 29 omitidas. Las 170 pruebas especializadas aprobaron. La única falla (smart-classify-pending) simulaba dos alias extraídos para un único movimiento, incompatible con el detector exacto. Se corrigió solo ese fixture: dos movimientos distintos, con IDs, importes en centavos, direcciones y muestras originales verificadas; la ausencia de moneda continúa impidiendo su agrupación conceptual. No se cambió código de aplicación ni se omitió ninguna prueba. Las 15 pruebas de la cola y del detector real aprobaron en PostgreSQL aislado, con 38 migraciones y limpieza del contenedor confirmada. Sigue pendiente la validación integral de GitHub, incluida compilación.

## Corrección de regresiones del respaldo (24/12/2026, 23:39 EST)

La [CI 51721801810](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51721801810) aprobó seguridad, Prisma, TypeScript y ESLint, pero fallaron 12 pruebas principales y 4 portátiles; la compilación se omitió. Se corrigieron la resolución de alias completos confirmados (sin borrar números ni elegir entre identidades en conflicto), el orden determinista de muestras, el envío de errores de negocio al manejador central y las simulaciones de bloqueo/auditoría que no representaban el escritor actual. No se quitaron controles.

La repetición local aislada aprobó 130 pruebas de seis archivos y las 118 pruebas de los 17 archivos portátiles, con 38 migraciones y eliminación de los dos contenedores propios. TypeScript, estilo de los archivos de aplicación modificados y escaneo de secretos aprobados. La siguiente CI remota continúa pendiente al preparar esta corrección. El instalador generado antes de esta corrección no es el ejecutable de la fuente nueva: requiere reconstrucción y aceptación con autorización individual de correo.

## Casos omitidos: clasificación comprobada

La ejecución indicada registró 41 omisiones en la suite principal; no son 41 fallos. Su desglose:

| Pruebas | Motivo | Decisión |
| --- | --- | --- |
| 12: memoria y restauración (HDR1C) | Requieren la base descartable de bootstrap | Las 12 aprobaron en la etapa aislada de esa misma CI. Se excluye de la colección principal para no contabilizar dos veces; el runner especializado permanece intacto. |
| 17: paridad de reglas con muestra local (BRE010) | Requieren un fixture autorizado y depurado, no distribuido | Se conservan como medición opcional para cambios del motor; no se inventa evidencia ni se distribuyen datos privados. |
| 12: corpus PDF histórico | Requieren extractos locales privados | Se conservan para diagnóstico opt-in. El control distribuible usa documentos ficticios; no se requieren ni publican extractos reales. |

Por tanto, quedan 29 casos opcionales no ejecutados en esa CI. Las 12 pruebas de memoria se verificaron por separado; no se elimina su cobertura. No se atribuye precisión sobre muestras reales a los casos opcionales. En el bloque 1, las regresiones de PDF y aprobación/importación se verificaron en local con 79 pruebas ficticias y servicios simulados, sin leer extractos privados; la validación visual de una instalación limpia queda para aceptación.

## Quick path / Ejecución aislada

Run `node scripts/ci-test-isolated.mjs --help` for the supported options.

- `--plan` lists the complete dedicated identity-suite manifest without invoking Docker.
- `--run --focus` checks the previously failing application files and every dedicated identity suite.
- `--run` checks the full application suite and every dedicated identity suite.
- Add `--checks` to include Prisma validation, TypeScript, ESLint, the production build and the locally installed gitleaks scanner.

The runner requires the already installed dependencies and local `postgres:16-alpine` image. It never downloads an image. GitHub CI declares that exact image for its PostgreSQL service, making it available before the no-pull runner starts. CI invokes the same full test runner; it does not silently omit identity tests.

Each run creates a new tmpfs PostgreSQL container with cryptographically random credentials and ownership proof, bound only to a dynamic loopback port. The application, low-level identity contracts, registration and identity-deletion suites use separate databases. Only the two local Docker socket endpoints are accepted; remote Docker endpoints are refused before any Docker command. The runner does not modify `.env` files, existing containers or database authentication configuration.

The runner inspects its newly created container before schema operations. Cleanup rechecks the full ID, ownership label, mount and loopback-port proof and removes only that exact ID. A missing or mismatched proof refuses cleanup and fails the command; a failure cannot be reported as a successful check. Inspect the explicitly named run-owned resource if cleanup cannot be proved. Abrupt host/process termination may still require manual inspection of that named resource.

Direct identity integration runs now require a fresh explicit owner proof and matching loopback mapping, not historical session markers or fixed ports. Prefer the runner instead of manually setting these variables. No production authentication rule or database constraint is relaxed.

Historical context from the pre-baseline CI: run40044419714 attempt2:74 failed assertions and5 failed suite initializations, not proof of an operative database corruption. Direct test fixtures representing already authenticated users lacked `emailVerifiedAt`. Three component files needed an explicit browser environment. The admin component retains its shared setup; bank activity and reconciliation retain their own mocks without a conflicting shared setup import. Dedicated identity tests were being collected against the wrong database by the root configuration.

## CI-test lint coverage

ESLint includes `tests/ci/**`, including nested files. Other test directories, scripts and generated artifacts retain their existing exclusions; application rules are unchanged. The existing CI `eslint .` command therefore checks the CI tests without a separate bypass flag.

Run the installed CLI directly: `node node_modules/eslint/bin/eslint.js tests/ci --max-warnings 0`.
Run the configuration regressions and helper tests: `node node_modules/vitest/vitest.mjs run --config vitest.ci-guards.config.ts`.

The regression checks ESLint's public API: CI tests are not ignored, a forbidden `require()` import produces a real error, and the application rules/other exclusions remain in effect. An ignored-file warning is not a passing lint check.

## Historical verification limits (superseded evidence, not current CI)

| Check | Observed evidence | What it does not prove |
| --- | --- | --- |
| Application tests | Last full run: 4,321 passed, 17 failed; those 17 later passed a focused recheck | No all-green full-suite rerun was observed after that correction |
| Skipped application tests | Four files / 54 assertions skipped in that run | Skipped cases did not pass; their skip reasons have not been audited here |
| Dedicated identity suites | 20 + 9 + 6 passed in new disposable databases | Does not inspect or certify the operative database |
| CI-test lint | All three CI test files analyzed: zero errors/warnings; CI helper suite 28/28 passed | Does not lint the rest of `tests/**` |
| TypeScript | Prior application `tsc --noEmit` passed | `tsconfig.json` excludes tests, so this is not semantic typechecking of tests |
| Secret scan | Authorized code-only snapshot passed with 144 declared exclusions | Excluded private files, historical commits and later changes are not certified |
| Independent review | Original CI-repair and new ESLint-scope verifiers returned no verdict | Parent checks cannot substitute for independent approval |

Functional execution, lint and typechecking are separate checks. A test being stored in this repository does not mean it ran, and a lint exclusion does not mean it failed. No skipped, excluded or unreviewed scope is reported as clean.

Verification status and exact per-change results are recorded in `odd/tasks/ci-safe-repair.md`. A local pass is not a GitHub CI pass: publishing and remote CI execution remain separate authorized actions. Local gitleaks8.18.4 differs from CI8.24.0 and is not claimed as identical proof.
