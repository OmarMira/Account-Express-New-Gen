# Formato de fecha por empresa

## Uso

En la instalación inicial y al crear una empresa se elige el formato de fecha junto a la moneda. En **Configuración > Datos de la Empresa > Formato de fecha**, un administrador puede cambiarlo sin modificar la configuración fiscal, el idioma ni la moneda.

| Opción | Ejemplo (3 de abril de 2026) |
|---|---|
| Estados Unidos (MDY) | 04/03/2026 |
| Día/mes/año (DMY) | 03/04/2026 |
| ISO | 2026-04-03 |

Las demás personas pueden consultar la preferencia. Se conserva por empresa y se actualiza al cambiar de empresa o renovar la sesión.

## Contrato de datos y trazabilidad

- Una fecha contable es un día civil canónico en UTC. PostgreSQL almacena el tipo fecha/instante normalizado, no una cadena dependiente de la presentación. La API y los filtros utilizan ISO.
- Los eventos con hora conservan su instante y zona correspondiente. La preferencia modifica el orden de los componentes visibles, no el instante.
- Los campos de fecha validan el calendario y convierten al día canónico. Un filtro inválido conserva la última selección válida; una fecha inválida de escritura no es aceptada.
- CSV de intercambio, JSON, nombres de archivos, huellas de integridad y respaldos conservan sus contratos. Los informes imprimibles y los campos visuales usan el formato de la empresa.
- La preferencia se guarda en la empresa en la migración 20261226150000. MDY es el valor predeterminado para empresas previas. La actualización de la preferencia requiere autorización de administrador y agrega un evento de auditoría normal; no modifica auditorías históricas.

## Extractos bancarios

Se interpreta el formato del archivo, independientemente de la preferencia visual, moneda o idioma. El sistema usa la columna real de fechas y los límites del período disponibles. Cuando mes y día son ambiguos, solicita confirmación para ese archivo; no aplica por suposición una fecha estadounidense ni comparte esa decisión con el siguiente archivo. Fechas incompatibles bloquean la importación. Los formatos estructurados OFX/QFX conservan su contrato. El identificador de deduplicación se calcula sobre la fecha canónica.

## Respaldo y recuperación

El formato de respaldo actual 2.2.0 incluye la preferencia. Los respaldos válidos de 2.0.0 y 2.1.0 sin el campo usan MDY al restaurar; las validaciones de integridad y fidelidad anteriores siguen vigentes. No se modifica ni se vuelve a sellar el archivo de origen. No se reescriben asientos, períodos, saldos, importes ni hashes históricos al cambiar la presentación.

## Evidencia de implementación

| Punto | Evidencia local |
|---|---|
| 1. Inventario y contrato | Separación día civil / instante / visualización / formato de origen. |
| 2. Persistencia y respaldos | 171 pruebas dirigidas; permisos, versiones anteriores y nuevas. |
| 3. Asistentes | 35 pruebas dirigidas; selección, persistencia y permisos. |
| 4. Motor común | 73 pruebas, incluidas fechas en dos zonas horarias. |
| 5. Pantallas | 28 suites iniciales; 6 expectativas de presentación ajustadas, 36 pruebas dirigidas y 91 de regresión aprobadas. |
| 6. Extractos | 138 pruebas iniciales; 91 en segunda zona horaria, con solapamiento. 12 pruebas del corpus privado se omitieron deliberadamente. |
| 7. Reportes, respaldo y seguridad contable | 136 pruebas aprobadas tras repetir las dos comparaciones con filas PostgreSQL exactas. Restauración real 2.2.0 y 2.1.0, conservación de períodos, saldos, importes y hashes. |
| 8. Aceptación | 0.2.1: compilación y ejecutable verificados; 120 estados de asistente y 12 recorridos en dos empresas y tres formatos, cero fallos/errores de página; instalación, 39 migraciones, reinicio y desinstalación con retención aprobados. Repetido con el ejecutable reducido (1m04s), misma evidencia visual. CI integral pendiente. |

Los recuentos se superponen: no deben sumarse como pruebas distintas. La suite completa de GitHub se verifica al cierre: [ejecuciones de CI](https://github.com/OmarMira/Account-Express-New-Gen/actions). Consulte [verificación CI](ci-verification.md) y [estado del instalador](../installer/windows/STATUS.md).
