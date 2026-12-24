# Acta de línea base — Account Express New Gen / Prisma 7

**Fecha:** 24/12/2026. **Estado:** respaldo de código confirmado; aceptación comercial pendiente.

## 1. Identidad y control de versión

- Repositorio: OmarMira/Account-Express-New-Gen, privado, creado nuevamente.
- Commit inicial: b7e7fade5c34899e6196ee81fd3aa5f1db302f37. Publicación verificada en main.
- La copia física AccountExpress quedó alineada con origin/main en ese commit. Se verificaron 1.889 archivos de origen contra la copia; los dos restantes corresponden a reglas de exclusión y documentación de fixtures locales.
- 1.891 archivos en el commit inicial. No se importó el historial del repositorio anterior. Los cambios futuros tienen su propio historial sobre main.
- Sistema1 queda aparte con Prisma 6.19.3. No fue objeto de la actualización de este repositorio.
- Stack verificado: Prisma 7.10.1 / Next.js 16.5.1 / React 19.3.1 / TypeScript 5.9.3 / Vitest 4.1.12. Node de desarrollo 24.21.0 y npm 11.19.0.

## 2. Cambios funcionales incorporados en esta base

1. Separación de proyecto y base; Microsoft Windows local; desarrollo por npm y servidor loopback en puerto 3000.
2. Migración Prisma 7 con adaptador PostgreSQL y configuración explícita de migraciones.
3. Identidad visual Account Express New Gen y entorno independiente.
4. Registro y correo: autorización individual del relay, renovación sin reinstalación, controles de expiración y error visible; la prueba real del instalador actualizado sigue pendiente.
5. Configurar IA: acceso dentro de la sugerencia cuando falta proveedor, conservación del texto.
6. Resumen de empresa: relaciones confirmadas, categorías dinámicas, singular/plural, nombres completos y explicación sin truncamiento innecesario.
7. Interpretación bancaria: descripción y concepto completos, anonimización que conserva roles, contexto de preguntas y respuestas, aclaración sólo de decisiones pendientes, no inferir deudas ni atribuirlas a una persona sin evidencia.
8. Subcuentas: propuesta sobre cuenta madre correcta, selección progresiva del árbol, líneas jerárquicas, nombre/código editable y destacado; conserva concepto cuando distingue la operación.
9. Reglas: entidad compacta con acciones visibles, grupos parcialmente cubiertos, operación pendiente bajo la entidad, cuenta prevista por regla en cada movimiento y estado inactivo diferenciado. Soporte de regla para una operación específica, confirmación antes de ejecutar. Activación desde edición con avisos localizados.
10. Conciliación: nuevo resumen de estados independientes, botón Conciliar automáticamente visible y condicionado por coincidencias reales, mensaje cuando no hay trabajo, acceso a borradores en el Registro de Movimientos, sin duplicar la contabilización.
11. Registro: filtro de borradores al llegar desde conciliación, sin seleccionar ni publicar asientos por navegar.
12. Informe: retirado el nombre fijo de una empresa del encabezado de exportación y del nombre legal predeterminado en onboarding; el nombre legal debe suministrarse y validarse, no inventarse.
13. Interfaz bilingüe: etiquetas y errores de los recorridos intervenidos se mantienen en el idioma correspondiente.

## 3. Seguridad del respaldo

- Se excluyeron dos archivos SQLite locales, doce PDF bancarios con información identificable, directorios de evidencia antigua, capturas y subidas privadas, .env, claves, caches y artefactos no distribuibles.
- Los archivos privados quedan en el disco y fuera de la nueva historia Git. El respaldo de GitHub es del código, no de los datos contables.
- Escaneo de secretos local de la copia limpia: exit 0, sin hallazgos. Chequeo de tipos previo a su publicación: exit 0.
- No se prometen inexistencia absoluta de vulnerabilidades o seguridad de copias antiguas. Revisar rotación de credenciales si fueron expuestas previamente.
- Los PDF legítimos conservados localmente no deben compartirse ni introducirse en el nuevo repositorio. Los casos automáticos se adaptaron a extractos ficticios reproducibles; el corpus real se conserva únicamente como prueba local opcional. Validar la suite integral sobre el commit corregido.

## 4. Verificaciones directas y límites

| Prueba / comprobación | Resultado observado | Alcance |
|---|---|---|
| Prisma 7.10.1 local y Prisma 6.19.3 en Sistema1 | Confirmado | Versiones independientes |
| Cuenta contable, borrador, publicación y conciliación | Recorrido observado con usuario y consulta SQL de sólo lectura | Se comprobó que los asientos asignados podían conservarse en borrador tras conciliar, y luego publicarse sin duplicar. No se reproducen datos del cliente. |
| Conciliación, filtro de borradores y contadores | 19 pruebas dirigidas aprobadas; acceso y filtro comprobados en navegador | Antes del cierre GIT inicial; no es suite completa |
| TypeScript y escaneo de secretos | Aprobados antes de subir el commit inicial | Código y copia limpia de esa revisión |
| GitHub y carpeta física | main inicial publicado y local sincronizado | Repositorio privado y coincidencia de SHA |
| CI inicial | Falló en el control de rango del primer commit | [Run 51661013466](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51661013466). El SHA de origen era todo ceros y no representaba un commit válido. No se puede declarar aprobada una CI que no terminó. |
| Corrección del primer push | Local: tres pruebas de guardia aprobadas; inspección de rutas del commit raíz y Gitleaks sobre todo su historial aprobados | Se conserva la protección, incluyendo archivos agregados y eliminados. Resultado remoto: pendiente de ejecución sobre el commit corregido. |
| Instalador anteriormente probado | Evidencia histórica, no aceptación del candidato de este commit | Consultar installer/windows/STATUS.md y README.md; reconstruir y revalidar la versión actual. |
| Registro por correo real y recuperación en PC limpia | Pendiente | No se concluye entrega real a partir de simulaciones ni del código existente. |

## 5. Pendientes ordenados

1. Confirmar resultado remoto tras corregir el caso de primer commit. Cualquier nuevo fallo deberá diagnosticarse sin reducir la cobertura ni los controles.
2. Verificar en CI el generador ficticio y todos los casos de importación, sin incorporar los doce PDF privados.
3. Ejecutar batería integral con una base de prueba aislada, identificar pruebas fallidas u omitidas y registrar resultados verificables.
4. Probar instalación limpia y ciclo de registro/correo/recovery, circuito contable, permisos, restauración, actualizaciones y desinstalación.
5. Construir y validar un instalador nuevo desde el commit definitivo; comprobar el hash, firma, licencias de redistribución y condiciones de uso antes de entrega comercial.
6. Mantener documentación y repo privado sincronizados. El cierre comercial corresponde a una decisión explícita del propietario.

Guía actual: [Account Express New Gen](../ACCOUNT-EXPRESS-NEW-GEN.md).

## 6. Segunda ejecución remota y remediación de pruebas

- La segunda CI (run 51662247533, commit a1bc39fc1f1f26f5409945952bbe9db56a74b029) aprobó el control de archivos privados y secretos, la instalación de dependencias, Prisma, TypeScript y ESLint; falló la suite integral.
- Resultado del bloque principal: 7.022 aprobadas, 42 fallidas, 44 omitidas; 12 archivos fallidos, 612 aprobados y 3 omitidos. Los errores se concentraron en fixtures PDF no publicados y expectativas históricas de mensajes/encabezados.
- Corrección: generador PDF determinista tests/fixtures/synthetic-boa.ts con datos inventados y geometría multi-página. Se mantuvieron las pruebas de importación, fechas UTC, referencia, consistencia matemática, aislamiento de perfiles y motor de reglas. El corpus original sigue fuera de GitHub.
- Se ajustaron seis expectativas al contrato vigente: los avisos localizados de validación de reglas y el encabezado de CSV sin el nombre fijo de una empresa. Se mantienen las verificaciones de HTTP, ausencia de escrituras e integridad.
- Verificación local dirigida: 41 pruebas de creación/alcance de reglas, 14 de integridad de reglas y 5 de parser de PDF ficticios (60 aprobadas). Las 12 pruebas del corpus privado son opcionales y requieren autorización local, sin alterar el resto de la suite. La nueva ejecución integral de CI queda pendiente; no declarar verde hasta resultado remoto.
## 7. Tercera ejecución remota y corrección de simulación

- CI 51666398837 (commit 99857deccc1dc9d0ddbdfc82da930a16ad0dd746): control de seguridad aprobado. Bloque principal: 7.071 pruebas aprobadas, una fallida y 41 omitidas; 624 archivos aprobados, uno fallido y dos omitidos. También aprobaron los seis bloques específicos posteriores (170 pruebas).
- Único fallo: `tests/services/shadow-mode-import.test.ts`, caso 9. La simulación rechazaba la primera escritura de auditoría aunque fuera obligatoria; sólo el resumen opcional posterior al commit admite un fallo sin abortar la importación.
- Corrección acotada a la prueba: provocar el fallo exclusivamente al persistir `RULE_PRECEDENCE_SHADOW_SUMMARY`, delegar las restantes auditorías a la implementación real y restaurar la simulación al finalizar. Se verifica que el fallo ocurre una vez, que las transacciones quedan guardadas y que no se registra el resumen fallido.
- Validación local: 37 migraciones y 20 pruebas de importación aprobadas con PostgreSQL descartable e independiente; el caso corregido conserva los 54 movimientos ficticios. No se modifica código productivo ni se emplean datos privados. Nueva CI integral pendiente.
## 8. Cuarta ejecución remota: entorno de compilación

- CI 51670075840 (commit a3c646899d53535577982c0694ea95ff57d40727): aprobó seguridad, dependencias, Prisma, TypeScript, ESLint y las pruebas modificadas. La suite integral no se ejecutó por el alcance de cambios de pruebas; la compilación falló al recopilar la configuración de `/api/config/direction-profiles` por ausencia de `DATABASE_URL`.
- El entorno de compilación en GitHub debe usar exclusivamente las variables de la base descartable de CI y valores ficticios de sesión/HMAC; las credenciales reales permanecen fuera. El contrato de arranque productivo no cambia.
- Los cambios a los workflows ahora obligan a ejecutar el control integral, no se clasifican como documentación. Nueva ejecución pendiente. Las advertencias de trazado de archivos de Next.js requieren revisión de empaquetado antes de distribuir un instalador; no equivalen a errores de contabilidad.
