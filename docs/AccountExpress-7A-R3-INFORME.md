# Account Express — Reglas bancarias, 7A / tercera ronda

**Base exacta auditada:** `05e08f474cf2cfc5452c666295ad4a9f9feb86af` (rama `audit/bank-rules-7a-claude-round2`).  
**Estado:** candidato de laboratorio. No instalado, no publicado, no aprobado para producción. El trabajo de monedas está separado y no se incorporó. No se consultaron ni modificaron datos reales.

## 1. Dictamen sobre los defectos detectados por Claude

| Hallazgo | Reproducción anterior | Corrección candidata |
|---|---|---|
| B1 — Reconocimiento de ingresos | 6/6 casos fallaban: un propósito contradictorio más la opción “servicio prestado” se consideraba respaldado. | 6/6 pasan: esa combinación queda en revisión y no permite generar el asiento. |
| B2 — Reutilización futura | Anticipo/reembolso y otros conceptos del mismo tercero podían heredar la autorización. | La autorización se restringe a la firma del concepto realmente observado; cuatro variantes diferentes quedan bloqueadas, el mismo concepto sigue siendo revisable. |
| B3 — Identidad no equivale a propósito | Con E5 seleccionado, una identidad guardada generaba una pantalla sin pregunta de propósito. | La ruta pregunta qué representó el movimiento, sin llamar al modelo para resolver esa separación. |
| B4 — Importación direccional | `effective-rule-gl-import`: 0/3 en la base anterior. | 3/3 después de ejercitar la pregunta y confirmación de reconocimiento, verificando el asiento histórico inalterado. |

**B1:** `src/lib/services/bank-rule-economic-audit.ts:16,249–259`; `bank-rule-clarification-correction.ts:54–74`; contrato API y pantalla `BankRuleAuditPanel.tsx`. Se eliminó el criterio permisivo de que el texto no contenga términos prohibidos; se utiliza evidencia semántica positiva del mecanismo existente. Si no se puede establecer el significado, se exige una declaración factual independiente: servicio efectivamente prestado, fecha, ausencia de reconocimiento anterior y corrección expresa de interpretaciones incompatibles. El servidor verifica fecha contra la fecha del cobro, IDs y huella de las respuestas, además del control existente del libro de cuentas por cobrar y la cuenta efectiva. La fecha y el servicio los confirma el operador con su respaldo: el sistema no puede comprobar de manera independiente una prestación que no esté documentada en sus módulos. No se añadieron listas de empresas, códigos contables predeterminados ni frases nuevas para identificar ingresos.

**B2:** `src/lib/services/bank-movement-variants.ts:28–38`, `bank-rule-evidence.ts`, `assistant-conversation-memory.ts:71–105`, `bank-rule-audit.ts:147–167`. Huella del concepto junto con dirección y elementos observables del banco; para una sintaxis reconocida se omite exclusivamente la referencia variable. Cuando el formato no es reconocido se conserva la descripción completa normalizada, no solo el tercero. Permiso heredado sin huella: mantiene la selección exacta, no se extiende. Las pruebas incluyen cambios de concepto, referencia, dirección y descripción de un movimiento previamente revisado. El dato de un servicio prestado no se arrastra a un movimiento distinto como si ya hubiera sido confirmado.

**B3:** `src/app/api/learning/suggest-role/route.ts:355–366`. Los turnos con clase identidad o selección de cuenta no forman parte de las respuestas de propósito. Se pregunta el dato económico faltante en el servidor. Se verificó contra PostgreSQL con la configuración E5 seleccionada, usando deliberadamente un ejecutor sin modelo real para probar que esta decisión no depende de una inferencia. No equivale a una validación completa del modelo E5 real.

**Observaciones:** anticipos y saldos por cobrar muestran revisión contable específica, no prometen un ingreso ni una acción automática inexistente. Una condición antigua inválida que no permite demostrar exclusión se sigue aislando conservadoramente: se requiere editar/desactivar explícitamente, no interpretar un monto inválido por intuición. No se migraron ni alteraron registros reales.

## 2. Pruebas comparativas y resultados

Entorno aislado Linux, Node 24, dependencias exactas de `package-lock.json`, Prisma 7.10.1, PostgreSQL **17.12 real** con 39 migraciones del repositorio en bases descartables por conjunto. Sin acceso a la base del usuario. No se cambió el motor ni la instalación en el disco del usuario. Sin descargas de extractos, credenciales ni pesos de modelo.

- Pruebas rojas B1: 6/6 reproducidas en código anterior, luego verdes.
- Pruebas PG B2/B3: 2/2 fallaban sobre copia exacta anterior; 2/2 verdes en candidato, con E5 seleccionado para el caso de identidad.
- Importación direccional: 3/3 rojas sobre copia anterior; 3/3 verdes tras agregar al recorrido la confirmación económica real.
- PostgreSQL dirigido (9 suites): **68 casos aprobados**: auditoría workflow 21, importación 3, crítico 9, conciliación auto 8, escritor 6, evaluador unificado 7, activación 2, recuperación 1, evidencia 11. La repetición final del workflow incluyó los casos nuevos.
- Unidad/API mock/pantalla: **90/90** en cinco suites (económica, corrección, alcance, API de corrección, pantalla). UI valida datos parciales, confirmación, envío y revisión mediante interacción simulada en DOM.
- Contratos heredados: **136/136** en cuatro suites cuya comparación amplia había evidenciado seis expectativas que no representaban el contrato de 7A. Se validan ahora borrador inactivo, cuarentena explícita, decisión determinista aun sin V2 IA y conflicto real entre dos reglas válidas.
- Tests PostgreSQL estándar de conciliación y guardas: 14/14 reconciliación, 11/11 guardas, 12/12 auto. Se corrigieron trece casos heredados manteniendo los controles de seguridad: autorización revisada, cuenta y dirección válidas, política caída bloqueada, falla de auditoría sin cambios, decisión humana entre vista previa y confirmación, posteo real de borrador antes de conciliar y retención de la regla usada. No se silenció la prueba ni se reactivó un camino sin autorización.
- TypeScript (sin emisión), ESLint de archivos modificados y Next.js producción: **exit 0**. `git diff --check` y aplicación del diff sobre el commit exacto: aprobados.

## 3. Batería amplia y límites de B4

Comparación propia, misma selección y mismo arnés offline para la base y el candidato funcional, antes de las revisiones adicionales de pruebas heredadas:

| Versión | Casos | Pasan | Fallan |
|---|---:|---:|---:|
| Base 05e08f4 | 2058 | 1873 | 185 |
| Candidato funcional | 2066 | 1881 | 185 |

Los **185 fallos coinciden caso por caso (multiconjunto)**; no se encontraron nombres nuevos. La selección propia no equivale a los 2009 casos de Claude: él no adjuntó la lista ni el comando exacto de su selección amplia. En nuestra base, 141 fallos informan que la base está inaccesible en la ejecución offline; no son una demostración de un bug contable. Otros 44 requieren su propio diagnóstico. La matriz adjunta `comparacion-fallos.csv` distingue la prueba, el primer error y la situación posteriormente verificada. Treinta y siete casos de los grupos de conciliación/guardas se probaron con PostgreSQL real y las cuatro suites de contrato se repitieron separadamente. No se presentan esas repeticiones como si toda la batería amplia hubiera quedado en verde.

La batería dirigida de 973 casos del arnés anterior quedó aprobada durante el desarrollo; la comparación amplia posterior y los dirigidos finales fueron más representativos del estado funcional. No se suman baterías solapadas para inflar una cifra.

## 4. Verificación en la PC del usuario (31/12, ronda 3)

- Copia limpia reconstruida desde base exacta 05e08f474cf2cfc5452c666295ad4a9f9feb86af y diff SHA256 b1781c5bca81deebc8902c0e92a7c533b71d3da5ab1c08a0dd744ba050ba20c2. Huella comprobada antes de aplicar; sin remotos. Dependencias copiadas de laboratorio anterior con lockfile idéntico.
- E5 real offline: dos ejemplos ficticios, hipótesis financieras pertinentes (capital/intereses y cobro/servicio), en revisión; ninguna escritura. Arranque excepcional de 61.620 s, por encima del límite de 45 s. Repetición a través del adaptador de producción `e5LabPreviewDetailed`: **1/1 aprobado en 20.96 s**, sin modificar el límite ni ocultar la observación de arranque.
- Integración local `bank-rule-local-acceptance.pg.test.ts`: **1/1** en PostgreSQL descartable; comprobación de igualdad de registros financieros, contenedor eliminado.
- Navegador: el build Turbopack local falló por timeout de descarga de fuentes Google. Para el recorrido de prueba, se reconstruyeron las respuestas de fuentes a partir de las 11 fuentes Geist WOFF2 reales del build previo, usando exclusivamente la configuración de test de Next `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` y webpack. Exit **0**. No se alteraron `layout.tsx`, el código contable ni la instalación; el build de producción Turbopack original había pasado en cloud.
- Playwright **3/3 OK**, aplicación real y PostgreSQL 17.10 descartable: enseñanza de reglas sin iniciar clasificación, preparación/activación/previa sin contabilización implícita y recorrido de usuario con contradicción de Claude, selección de reconocimiento insuficiente bloqueada, corrección factual explícita, imputación revisada y reversión. El último caso se actualizó en `tests/e2e/point7-local-rule.spec.ts` para comprobar el contrato nuevo. Los logs de Playwright registran los tres casos OK (4.8 s, 5.5 s, 12.7 s).
- El transporte se interrumpió antes de que el runner imprimiera su comprobación final. Se recuperó el contenedor de prueba por su nombre e identidad, y se verificó directamente mediante SQL **READ ONLY**: 2 movimientos, 0 vinculados/imputados/conciliados; 2 asientos conservados, ambos anulados. **Integridad final verde**. Se retiró exclusivamente el contenedor de prueba; contenedor original quedó activo, no se accedió a sus datos. La captura de esta comprobación y los logs se conservaron.

## 5. Estado antes de autorizar producción

1. **Candidato funcional de ronda 3 listo para auditoría independiente de código.** B1, B2, B3, la regresión específica B4, E5 real y recorrido de navegador verificables en laboratorio. No se certifica producción.
2. B4 general: solicitar lista y comando exactos de los 82 fallos de Claude y terminar el diagnóstico de las suites restantes con el entorno adecuado. Comparación propia registra 185 fallos iguales antes de revisar los contratos; 141 informaban base ausente, 19 casos heredados se corrigieron y verificaron por separado; no se afirma batería global verde.
3. Reauditoría independiente de la misma revisión por Claude y Qwen, con datos ficticios, pruebas adversariales e integridad. La publicación en rama separada, instalación y cualquier cambio en datos reales requieren la autorización de Omar.

**Conclusión:** correcciones funcionales reproducidas y verificadas, candidato listo para segunda mirada; quedan la auditoría externa y el cierre de las regresiones amplias para una aprobación definitiva. No instalado ni publicado en esta ronda. No se mezcló la corrección de monedas.
