# Account Express New Gen — seguimiento de la auditoría 7A

**Estado:** candidato de laboratorio validado en el alcance indicado, compilación de producción EXIT=0, no instalado ni publicado. Base de la revisión: `e8d5ad6e44e2c8c8bd1bf0deebb5488fc76ccbc3`, rama de auditoría previa. Las regresiones seleccionadas quedan inventariadas al final. El informe de alcance previo describe la versión anterior, no este candidato.

## Reparaciones y pruebas de aceptación

| Riesgo | Contrato corregido | Evidencia reproducible |
| --- | --- | --- |
| Una regla antigua inválida bloquea otras reglas válidas | Evaluación aislada por movimiento; una definición inválida que podría afectar el resultado exige corregirla, nunca se elige a escondidas. | `bank-rule-audit-critical.pg.test.ts` |
| Reversión de un borrador contabilizado | Permite la transición legítima respaldada por el registro de auditoría y la cadena de asientos; rechaza cambios posteriores, movimientos conciliados y períodos cerrados. | Prueba crítica, escritor y navegador |
| Etiquetas de canal interpretadas como empresas | Vocabulario de operación bancaria y análisis estructural, no un catálogo de empresas. Conserva identidades comerciales reales. | `bank-rule-audit-semantic.pg.test.ts` |
| Simulador independiente, importe negativo como condición | Misma vista previa de borrador, todas las condiciones, dirección explícita, origen bancario; no se transforma un criterio inválido silenciosamente. | Prueba semántica |
| Entidades mixtas o movimientos ocultos por el nombre | Cobertura calculada por el evaluador común; grupos por dirección y banco exactos. Un grupo con movimientos de signo diferente nunca se considera puro por mayoría. | `bank-rule-audit-workflow.pg.test.ts`, pruebas de dirección |
| Contexto inventado o perdido al crear borrador | Crear borrador no fabrica relación; evidencia expresamente confirmada, ámbito de movimientos, tenant y cuenta comprobados en la misma transacción. | Prueba de flujo, evidencia punto 4 |
| Lote con movimientos válidos y bloqueados | Selección individual; vuelve a revisar la selección exacta y exige una nueva confirmación antes de escribir. | Prueba de flujo |
| Respuesta afirmativa con exclusión de alternativas | Conserva la respuesta original, distingue bases de reconocimiento explícitamente excluidas; no interpreta negaciones no reconocidas ni contradicciones como evidencia positiva. | `bank-rule-economic-audit.test.ts`, navegador |
| Experiencia real local | Enseñar no ejecuta; crear borrador, activar explícitamente, responder y reanalizar, aplicar, confirmar un asiento y revertir el lote. | `tests/e2e/point7-local-rule.spec.ts` |

Todos los ensayos de escritura usan bases PostgreSQL separadas con empresas, cuentas y movimientos inventados. El navegador usa el modelo local, no proveedores externos. Su comprobación SQL final exige restaurar las dos transacciones a su estado no asignado y conservar los dos asientos anulados. No se pretende que el número de pruebas sustituya la comprobación del recorrido.

## Guía del operador

- Una regla inválida que puede afectar un movimiento aparece para revisión. Editá la regla: no elijas una regla competidora para ocultar el problema.
- En una entidad con entradas y salidas, comprobá cada dirección y cuenta bancaria por separado. Elegir una dirección invalida selecciones de cuenta/concepto sin ámbito.
- Guardá el borrador después de confirmar condiciones, cuenta y concepto. Una explicación confirmada se conserva exclusivamente para su ámbito; no autoriza contabilizar.
- En Reanalizar, escribí el concepto concreto y respondé con Enter o Guardar y reanalizar. Si hay evidencia suficiente, la ficha queda respaldada. Si falta un dato imprescindible, la ficha explica qué revisar.
- Aplicar selecciona y revisa movimientos: podés elegir solo un subconjunto y generar una nueva vista previa. Confirmar los criterios no significa confirmar un asiento.
- Revisá los borradores en Registro de Movimientos. Deshacer aplicación restablece movimientos elegibles y conserva los asientos anulados; una modificación posterior, conciliación o período cerrado impide deshacer automáticamente.

## Límites de esta entrega

No se han revalidado los proveedores externos (7B), todo el sistema ajeno a reglas bancarias, ni el universo de pruebas heredadas de otros módulos. Los códigos contables fijos identificados fuera del evaluador (por ejemplo en rechazo manual de conciliación y apertura bancaria) requieren una revisión separada: esta entrega no certifica el sistema completo como libre de hardcodes. No instalar ni publicar sin autorización posterior.
## Resultados de regresión de la versión funcional

- PostgreSQL ficticio, bases independientes: evidencia punto 4 (9/9), auditoría crítica (7/7), auditoría semántica (4/4), flujo y cobertura (7/7), API/escritura (4/4), restauración con regla contradictoria inactiva (1/1), modelo local real y reapertura por otro operador (1/1). No se suman ejecuciones repetidas como pruebas distintas.
- Pantalla de reglas (84/84), entidad y dirección (240/240), coincidencias (19/19), auditoría económica y dirección exacta (67/67), revisión de relación (82/82, incluye suites también ejecutadas en otros grupos), ayuda y capacidades (27/27).
- Playwright contra la aplicación compilada y PostgreSQL 17: 3/3. El recorrido completo de E5 se repitió con la comprobación adicional: BROWSER_FINAL_INTEGRITY_GREEN; cero cuentas, reglas o asientos vinculados a los dos movimientos después de deshacer, dos asientos anulados conservados.
- Las pruebas que fallaron antes del arreglo se conservan: definición inválida global, reversión del asiento legítimamente confirmado, simulador divergente, identidad/dirección, evidencia/discrepancias y negaciones. La prueba antigua de restauración ahora exige que el movimiento no afectado mantenga su decisión y que ambas representaciones contradictorias bloqueen solo sus movimientos. Conserva el control de igualdad exacta de tablas.
- El directorio real mantuvo HEAD 14b7bde0dcec6bdd31f857d068583ccd0f7622ba y las 111 rutas locales preexistentes; la corrección y las pruebas se hicieron en una copia independiente. No hubo aplicación en la base real, instalación ni publicación nuevas.
- Advertencias registradas, no falseadas: controlador pg (deprecación de query concurrente); aviso de configuración de detección legada; arranque de Next en modo standalone mediante next start en el laboratorio. No se prueban instalador ni módulos externos.

Los códigos fijos observados fuera del flujo corregido se localizan en src/app/api/reconciliation/review/route.ts:86 (1050), src/lib/services/journal-entry.service.ts:204–208 (3050), src/components/spa/AIAssistantModal.tsx:171–225 y src/components/spa/ImportPage.tsx:67 (1010, creación de cuenta bancaria). No se amplió el alcance a esos flujos de apertura y rechazo manual. El catálogo inicial y los valores mostrados en datos sintéticos no equivalen por sí mismos a una decisión hardcodeada.