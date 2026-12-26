# Ordenamiento de listados

El orden de lectura se cambia al pulsar un encabezado con flecha. Un segundo clic invierte el orden. Los encabezados de selección y acciones no ordenan. Las fechas contables usan el valor canónico, no la cadena de presentación; los importes se comparan numéricamente. No se modifica ninguna transacción, saldo, regla, permiso, período ni dato histórico por ordenar una lista.

## Alcance

| Pantalla | Columnas ordenables |
|---|---|
| Registro de movimientos | Fecha, referencia, descripción, total destinos, total orígenes, estado. |
| Detalle de banco (movimientos recientes) | Fecha, descripción, importe, estado. |
| Actividad bancaria | Fecha, descripción, dirección, importe, categoría, estado; resumen mensual: mes, entradas, salidas, neto, cierre, fecha de cierre. |
| Reglas bancarias | Nombre, condición, cuenta de asignación, estado, coincidencias. Solo presentación; prioridad operativa intacta. |
| Historial de importación | Fecha, archivo, formato, cuenta bancaria, movimientos importados, porcentaje de categorización. |
| Conciliación | En cada lista (entradas y salidas): fecha, descripción, importe, contraparte, regla. Selección por identificador sin cambios. |
| Entidades | Patrón, rol, descripción, fuente, fecha de creación. |
| Informe de transacciones | Fecha, referencia, descripción del asiento; sus líneas permanecen juntas. |
| Movimientos recientes | Fecha, descripción, cuenta, débito, crédito, referencia. |
| Saldos por cuenta | Código, nombre, tipo, débito, crédito, neto. |
| Balance de comprobación | Código, nombre, tipo, débito, crédito, saldo. |
| Informe de conciliación | Fecha, descripción, importe, referencia, cuenta. |
| Configuración de empresas | Nombre, identificación fiscal, contacto, estado. |
| Períodos fiscales | Nombre, inicio, fin, estado. |
| Usuarios de empresa (listas de configuración y usuarios) | Nombre, correo, rol, estado y, donde figura, fecha de incorporación. |
| Bitácora administrativa | Fecha del evento, usuario, acción, empresa; conserva la ventana de 100 registros recientes. |
| Accesos en detalle de empresa global | Nombre, correo, rol. |

El Plan de Cuentas se conserva jerárquico e intacto. Las pantallas globales de empresas y usuarios que usan tarjetas no tienen encabezados de tabla; no se agregaron controles de otro tipo. Las tablas auxiliares de edición, líneas de asiento y revisión de candidatos permanecen sin cambios. Los informes de transacciones ordenan el asiento completo, no cada línea contable por separado, para conservar su agrupación y paginación.

## Contrato de lectura

- Los listados paginados de movimientos, entidades e informe de transacciones ordenan en el servidor antes de paginar. Los totales del Registro se ordenan por sumas decimales de todas las líneas del asiento. El orden de desempate estable por identificador evita repeticiones en la paginación.
- Las otras tablas ordenan una copia de las filas del conjunto que la pantalla ya recibió, sin alterar su selección, filtros, gráficos ni agregados. Las tablas expresamente de movimientos recientes mantienen su límite original. Los archivos de exportación mantienen el orden y contrato anteriores.
- En Registro, cambiar filtros u orden vuelve a cargar el listado y limpia la selección anterior, para evitar confirmar filas no visibles. No registra ni confirma movimientos automáticamente.

## Evidencia local

246 pruebas de regresión aprobadas en 21 archivos; TypeScript y ESLint sin errores (una advertencia preexistente del virtualizador). El laboratorio se retiró. El Plan de Cuentas no cambió. Verificación integral de GitHub pendiente para el conjunto de cambios.
