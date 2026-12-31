# Guía técnica y funcional — Account Express New Gen

**Revisión:** 30 de diciembre de 2026. **Alcance:** producto Prisma 7, repositorio privado, operación local y criterios de entrega. Describe la copia de desarrollo local actual, que incluye mejoras aún no publicadas. Las pruebas y decisiones históricas no sustituyen las verificaciones de la versión que se distribuye.

## Cómo usar esta guía

| Si necesitás… | Empezá por… |
|---|---|
| Operar el sistema sin conocimientos técnicos | [Recorrido del usuario](#4-recorrido-del-usuario-del-extracto-al-informe) y [estados](#41-estados-que-no-deben-confundirse) |
| Desarrollar o mantener el código | [Arquitectura](#2-arquitectura-y-componentes), [modelo de datos](#3-modelo-de-datos-y-aislamiento) y [desarrollo](#6-instalación-de-desarrollo-windows) |
| Distribuir una instalación nueva | [Instalación Windows](#7-instalación-windows-y-operación-del-cliente), [identidad y correo](#8-identidad-correo-y-privacidad) y [criterios de entrega](#10-verificación-y-criterios-de-entrega) |
| Auditar una decisión o un cambio | [Seguridad y control de cambios](#9-seguridad-respaldo-y-control-de-cambios) y [acta de línea base](releases/2026-12-24-prisma7-baseline.md) |

**Estado de entrega:** la versión publicada 0.2.2 se documenta en [su acta de aceptación](releases/2026-12-27-v0.2.2.md). Esta revisión incluye cambios locales posteriores: no equivale a una nueva entrega, certificación integral o publicación. Ver [evidencia de CI](ci-verification.md) y [control preventivo](implementation/bank-rule-preventive-review.md).

## 1. Identidad, alcance y objetivo

1.1. **Producto:** Account Express New Gen; paquete account-express-new-gen, versión 0.2.2 (cambios locales posteriores sin publicar).
1.2. **Origen de trabajo:** carpeta AccountExpress, separada de Sistema1. Account Express utiliza Prisma 7.10.1; Sistema1 permanece como respaldo independiente con Prisma 6.19.3. No mezclar repositorios, migraciones, instalaciones, bases de datos ni archivos de configuración.  
1.3. **Objetivo:** reducir la carga manual al preparar información bancaria y contable de una empresa; conservar evidencia y permitir que una persona sin conocimientos técnicos entienda y controle el proceso.  
1.4. **Límite:** no sustituye al profesional contable, no presenta declaraciones fiscales ni garantiza tratamiento tributario. Los informes son información de trabajo; las decisiones y la aprobación profesional permanecen fuera de la automatización.  
1.5. **Diseño:** local primero, reglas deterministas antes de inferencia, IA opcional, confirmaciones explícitas y separación de permisos.

## 2. Arquitectura y componentes

| Capa | Tecnología y responsabilidad | Referencia |
|---|---|---|
| Interfaz | Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4, Zustand | [src/components](../src/components), [src/store](../src/store) |
| API | Rutas Next.js; sesión, empresa activa, validación y permisos | [src/app/api](../src/app/api), [api-handler.ts](../src/lib/api-handler.ts) |
| Dominio | Servicios bancarios, reglas, conocimiento, contabilidad, auditoría y reportes | [src/lib](../src/lib), [src/lib/services](../src/lib/services) |
| Persistencia | PostgreSQL, Prisma Client 7.10.1 y adaptador @prisma/adapter-pg 7.10.1 | [db.ts](../src/lib/db.ts), [schema.prisma](../prisma/schema.prisma), [prisma.config.ts](../prisma.config.ts) |
| Calidad | Vitest 4.1.12, Playwright, TypeScript, ESLint, Gitleaks | [tests](../tests), [CI](../.github/workflows/ci.yml) |
| Distribución | Instalador Windows x64, aplicación y PostgreSQL empaquetados | [installer/windows](../installer/windows) |

**Por qué estas piezas se complementan:** TypeScript es JavaScript con tipos para detectar errores durante el desarrollo; React crea la interfaz por componentes; Next.js organiza la aplicación React, las rutas, API, renderizado y compilación. No son tres lenguajes distintos.

Recorrido técnico: navegador → componentes React → API → validaciones y servicios → Prisma/driver PostgreSQL → base local. El motor de reglas y la IA participan en la interpretación, no sustituyen el control de autorización.

## 3. Modelo de datos y aislamiento

3.1. Company identifica el ámbito de la empresa. CompanyMember vincula usuarios y roles; los permisos deben comprobarse en el servidor, no sólo mediante la visibilidad de botones.  
3.2. FiscalPeriod organiza períodos contables; GlAccount representa el plan de cuentas y su jerarquía. BankAccount representa una cuenta bancaria asociada al plan.  
3.3. BankStatement conserva el período del extracto y sus saldos; BankTransaction conserva fecha, descripción, importe, cuenta asignada, regla y estado de conciliación.  
3.4. BankRule representa las condiciones que reconocen movimientos y proponen su cuenta; la relación con una entidad y el propósito económico son datos diferentes. La memoria y el contexto se circunscriben a la empresa.  
3.5. JournalEntry y JournalLine representan asientos y sus líneas. Un asiento en borrador no es un asiento contabilizado. La publicación es una acción separada; las líneas deben equilibrar débito y crédito.  
3.6. El esquema PostgreSQL se encuentra en prisma/schema.prisma. Las migraciones vigentes se verifican en prisma/migrations. Las migraciones pertenecen a este proyecto, se revisan y aplican con un destino explícito. No usar db push o db:reset para reparar una base con datos.
3.7. Identidad, auditoría, períodos bloqueados, respaldos y recuperación tienen contratos propios. Las verificaciones de aislamiento, permisos y restauración deben seguir formando parte de la prueba integral.

## 4. Recorrido del usuario: del extracto al informe

### Preparar e importar

1. Crear o seleccionar una empresa y su período fiscal.
2. Configurar su plan de cuentas y cuenta bancaria.
3. Importar y revisar extractos. El sistema conserva la fecha original, dirección del dinero, descripción y referencias; revisa duplicados y períodos. Si una regla en modo de imputación coincide, se deja pendiente de revisión y el resultado de importación ofrece acceso a la regla; no se contabiliza automáticamente. El modo de solo clasificación no crea asientos.

### Interpretar y definir el destino

4. En Reglas Bancarias, abrir Analizar extracto. Los movimientos se agrupan por entidad y se distinguen los patrones ya cubiertos de las operaciones pendientes.
5. Confirmar primero la identidad y después la relación de la entidad con la empresa. Se consulta la información conocida; para identificar una empresa en fuentes públicas solo se envía su nombre comercial. Revisar coincidencias ambiguas o corregir el nombre antes de confirmar. La estructura y sus recuentos usan las entidades y relaciones confirmadas, con categorías propias de cada empresa; no equivalen a cuentas ni asientos. En Configuración → Entidades, las pestañas separan los registros conocidos de los grupos pendientes de identificar; una entidad puede estar en más de una categoría.
6. Seleccionar los movimientos que comparten un propósito; usar Sugerir cuentas. La interpretación debe partir de toda la descripción bancaria disponible, identificar origen, destinatario, dirección y concepto y conservar las respuestas ya dadas. Cuando falta un hecho que cambiaría el tratamiento, preguntar sólo ese hecho.
7. Revisar la cuenta sugerida: utilizar una cuenta adecuada existente o elegir crear una subcuenta. El selector muestra el árbol por niveles, con líneas y sangría; sólo la madre seleccionada es el destino de la nueva subcuenta. Antes de confirmar, se muestra el código y nombre completo. Nunca seleccionar automáticamente la cuenta de otra persona ni anidar por accidente.

### Preparar, aplicar y revisar reglas

8. Preparar y guardar una regla. Revisar el concepto, condiciones, dirección y cuentas. Cuando se conoce el concepto confirmado, se conserva junto a la regla. Guardarla inactiva no la aplica ni registra operaciones. Activarla es una decisión diferente y habilita futuras coincidencias; no autoriza por sí sola la imputación histórica.
9. Antes de aplicar reglas, abrir la revisión previa. Muestra los movimientos concretos, dirección, importes, cuentas y motivos. Si falta evidencia, hay una cuenta incompatible o un período bloqueado, la imputación se bloquea. Abrir Revisar regla, resolver la causa y volver a obtener la vista previa. Confirmar solo cuando se haya revisado el conjunto completo; cancelar no aplica nada. Esta protección cubre aplicación masiva, individual, histórica y conflictos que eligen una regla. Las coincidencias excluidas siguen visibles. Un resultado con asiento en borrador no significa que esté publicado.

**Contrato de reglas y revisión.** Todas las condiciones configuradas se evalúan juntas en importación, vista previa, simulación, aplicación y conciliación. Un banco de origen es un alcance opcional, no una cuenta de destino. La prioridad solo ordena la revisión: si coinciden varias reglas no se elige una a escondidas. La evidencia confirmada se vincula al alcance de la regla, no a un operador; se conserva cuando se agregan movimientos del mismo grupo, y se exige otra revisión si cambia la definición o se contradicen las respuestas anteriores.

**Clasificar, activar y contabilizar son tres acciones distintas.** Una regla puede estar sin activar y conservar un borrador. Activar explícitamente solo habilita futuras coincidencias. Para aplicar al historial, seleccioná las reglas y el período, solicitá una nueva vista previa y revisá los movimientos exactos, importes y cuentas. No se habilita Aplicar sin movimientos elegibles, una revisión válida y evidencia suficiente. Solo clasificar conserva la asignación sin asiento; contabilizar necesita confirmación. Una segunda confirmación simultánea no repite la operación.

**Conciliación y correcciones.** La conciliación automática vincula un asiento existente elegible sin modificar sus líneas ni reutilizar un asiento asociado a otro movimiento. Una imputación mediante regla usa el mismo control preventivo. Si una regla tiene historial, desactivala: no puede eliminarse perdiendo su trazabilidad. La reversión de una aplicación devuelve a pendiente únicamente los movimientos elegibles, conserva los asientos anulados y se bloquea ante conciliación, período cerrado o cambios posteriores.

**English — Bank rules quick guide**

- Prepare a draft using your company's evidence, direction, conditions and actual chart of accounts. All conditions must match. Competing rules require review; priority does not choose a hidden winner.
- Saving retains the draft and confirmed explanation without activating or posting. Another authorized operator can continue from the same verified rule scope. Changed conditions, accounts or conflicting explanations require another review.
- Explicit activation affects future matches only. To apply to history, select rules and a period, request a fresh preview, review exact movements and confirm. Apply stays disabled without eligible movements and a valid review. Classify only does not create journals or mark transactions reconciled.
- Link only eligible existing journal entries during reconciliation. Rule-driven postings require the same preventive review. Deactivate used rules to retain history; reversal affects only eligible movements of the reviewed application, keeping original journals voided.

### Reanalizar reglas y recuperar conceptos anteriores

El resultado distingue cuatro grupos sin duplicar reglas: cuentas respaldadas, requieren una acción, revisión manual y reglas con asientos. Una respuesta ya registrada no vuelve a generar la misma tarea. Si no la modificás, Enter vuelve a analizar la ficha sin guardar una copia. Si la cuenta es incompatible, Corregir regla abre el editor existente y vuelve a la revisión. Una cuota que debe repartirse entre varias cuentas requiere contabilización manual; la regla simple no tiene esa capacidad. Podés consultar los movimientos exactos sin alterar ninguno.

- En Reglas Bancarias, marcá una o varias reglas y pulsá **Reanalizar**. Sin marcar ninguna, **Reanalizar todas** revisa el listado. Usa datos ya registrados, historial confirmado, movimientos, cuentas y condiciones; no consulta a una IA ni cambia datos.
- Verde significa que la cuenta está respaldada por evidencia; ámbar que falta una comprobación decisiva; rojo que hay un conflicto comprobado. Azul identifica información de la regla aún sin guardar o reglas protegidas porque ya generaron asientos. Cada regla muestra una sola etiqueta informativa con ambos estados si corresponde; pulsá Ver detalle para leer el motivo. Un aviso pendiente no significa necesariamente que la cuenta esté mal.
- Si el sistema encuentra conceptos ya confirmados en tus respuestas, **Revisar conceptos recuperados** muestra una propuesta. Leé qué significa cada regla y qué verificación sigue pendiente. **Guardar conceptos** registra solo esos significados; no cambia cuentas ni movimientos, no activa reglas y no genera asientos. No hace falta contestar nuevamente una pregunta cuyo dato ya está respaldado.
- Una regla que generó asientos no anulados (incluidos borradores) conserva su contrato contable. No se reescriben registros históricos al cambiar una regla; una equivocación histórica exige revisión contable independiente. Podés desactivar para futuros usos según los permisos y preparar otra regla.
- Una cuota de un préstamo puede incluir capital, intereses y cargos. Aunque se confirme que es financiación, el importe total no se asigna automáticamente a la deuda si falta ese desglose. El signo indica entrada o salida, pero no determina por sí solo si corresponde a ingresos, gastos, activos, pasivos o patrimonio.

- La relación con una entidad (quién es) y la cuenta elegida no son una confirmación del propósito del movimiento. Si el concepto es un cobro por servicios, se confirma además si el servicio ya se prestó, si fue un anticipo o si se está cancelando una cuenta por cobrar registrada. Elegir «No lo sé» conserva la respuesta y deja la imputación en revisión, sin efectos contables.
- Una aclaración sobre varios movimientos se conserva también al revisar un subconjunto. Los movimientos nuevos no invalidan los ya aclarados. Para reutilizar un propósito en futuros movimientos que coincidan con la misma regla, cuenta bancaria y dirección, elegí expresamente esa opción al guardar la respuesta respaldada. Si todavía falta evidencia, se guarda para la selección actual. Cambiar condiciones, cuenta o dirección exige revisar de nuevo; recordar nunca autoriza aplicar ni contabilizar.
- Si una aclaración anterior es incorrecta, desde Ver detalle usá el botón violeta Editar: escribí el dato concreto y pulsá Enter o Guardar y reanalizar. Solo se guarda la aclaración vinculada a ese grupo exacto; la respuesta anterior queda consultable y se vuelve a analizar esa ficha. Si falta una primera aclaración, incluso sin historial, o persiste un dato decisivo, aparece Responder con una pregunta concreta. Enter guarda esa respuesta y vuelve a analizar la ficha. Si no disponés de un desglose solicitado, podés responder No o explicarlo con tus propias palabras. La respuesta queda guardada y el concepto económico se conserva; el estado explica qué evidencia sigue faltando, sin repetir la pregunta ni contabilizar. Las preguntas del historial reconocidas por el sistema se muestran en el idioma de la interfaz sin modificar lo registrado. La pregunta se ajusta a las capacidades reales del sistema y no presupone módulos de facturación, compras o ventas no habilitados. No se repite una pregunta ya respondida. Si no hay evidencia suficiente, el resultado sigue pendiente. No se modifican cuentas, entidades, reglas, movimientos ni asientos. Las reglas y movimientos con asientos no anulados permanecen protegidos.

### Consultar el asistente y configurar IA

- En Configuración, elegí el proveedor y verificá la conexión antes de guardar y activar. La opción local E5 solo aparece si la instalación la tiene habilitada y dispone del modelo; no requiere clave API. Un proveedor remoto sí puede consumir cuota y debe estar autorizado.
- El encabezado del asistente identifica el proveedor y modelo activo. El robot es un elemento visual; el cerebro animado indica una consulta en proceso y desaparece al terminar. Una respuesta no guarda información, aplica reglas ni genera asientos por sí sola.
- Escribí preguntas de forma natural sobre los datos que registra la empresa activa: entidades y categorías, reglas, movimientos, cuentas, saldos y conciliación. Podés pedir conteos, filtros por fechas o importes, y detalles de una regla. El arnés comparte el catálogo de módulos y capacidades efectivamente habilitadas con todas las IA y el reanalizador; el ejecutor bloquea herramientas de módulos no habilitados. Las preguntas de reconocimiento utilizan el libro diario, no documentos de módulos inexistentes. El sistema debe consultar sus fuentes oficiales; la IA local es experimental y no está garantizado que comprenda todas las formulaciones o conceptos. Las consultas fiscales requieren el año y formulario cuando sean necesarios; no reemplazan al contador.
- La conversación, propuesta de memoria, creación de cuentas, borrador de regla, activación y aplicación histórica son acciones separadas. Revisá siempre lo que se confirma.
- Con **F1** podés consultar explicaciones del modelo activo, revisión de reglas, vista previa, recuperación de conceptos, importación, entidades y selección de cuentas sin ejecutar esos controles.

### Conciliar y contabilizar

10. Abrir Conciliación Bancaria y revisar la cuenta. El botón Conciliar automáticamente se destaca en rojo pulsante sólo cuando la vista previa encuentra coincidencias disponibles. Si no hay coincidencias, queda verde fijo y explica que no hay movimientos para conciliar automáticamente. La animación respeta la preferencia de movimiento reducido.
11. Conciliar movimientos válidos después de una confirmación. No confundir conciliación con publicación de asientos. Si ya existe un asiento vinculado, se conserva; el sistema no debe duplicarlo.
12. Cuando hay borradores, el botón naranja Revisar borradores lleva al Registro de Movimientos ya existente, filtrado por borrador de la empresa activa, sin preseleccionar ni publicar ninguno. El usuario revisa y confirma las filas que desea contabilizar en ese registro. No existe una segunda acción de contabilizar en conciliación.

### Obtener información para revisión profesional

13. Consultar saldos de libros, resumen de movimientos e informes. Las diferencias de saldo requieren entender los cortes y las operaciones pendientes; no crear ajustes sólo para hacer coincidir cifras. Entregar al contador información por empresa y período.

### Preferencias, orden, respaldo y privacidad

- En Configuración → Datos de la Empresa → Formato de fecha, un administrador puede elegir mes/día/año, día/mes/año o ISO. La preferencia se conserva por empresa; cambia la presentación, no las fechas contables, importes ni saldos. El formato del extracto se interpreta independientemente y, si es ambiguo, se pide confirmación para ese archivo. Más detalles: [formato de fecha por empresa](company-date-format.md).
- Los encabezados de listados que muestran una flecha permiten ordenar, e invertir el orden con otro clic. El orden es visual y no cambia prioridades operativas de reglas, selección, movimientos ni historiales. Ver [pantallas y columnas ordenables](sortable-lists.md).
- Las pantallas de conciliación, movimientos, diario, reportes y exportación mantienen separados los estados de clasificación, borrador, contabilización y conciliación; un informe parcial no indica cierre fiscal. No crear un ajuste sin evidencia para hacer coincidir saldos.
- Antes de actualizar, recuperar o desinstalar, verificá un respaldo válido; el instalador debe preservar el programa y los datos anteriores cuando no pueda completar una actualización segura. Las versiones históricas de respaldo y recuperación tienen sus procedimientos propios: [actualización segura](windows-safe-upgrade.md), [recuperación de empresa](company-backup-recovery.md).
- El diagnóstico remoto de errores, si está configurado, no sustituye la auditoría contable local ni debe enviar extractos, cuentas, contraseñas, pantallas o conversaciones de IA. El sistema funciona sin ese servicio. Ver [privacidad de diagnóstico](sentry-privacidad.md).

### 4.1. Estados que no deben confundirse

| Indicador | Significado |
|---|---|
| Con cuenta asignada | Movimiento con una contrapartida guardada; no prueba contabilización. |
| Con asiento en borrador | Movimiento vinculado a asiento aún no publicado; no afecta el saldo contabilizado. |
| Con asiento contabilizado | Movimiento vinculado a asiento publicado. |
| Conciliado | Movimiento bancario marcado como conciliado; puede conservar un borrador vinculado. |
| Revisión interna pendiente | Operaciones que requieren una aprobación interna; no equivale a revisión del contador ni a un asiento en borrador. |

Los indicadores pueden superponerse: no son cinco conjuntos excluyentes que se suman. Los contadores se calculan sobre toda la cuenta bancaria activa; los listados pueden estar filtrados. Los totales se expresan en lenguaje claro, por ejemplo «12 de 30», no mediante una barra ambigua.

**Diagrama del flujo contable.** Los pasos y flechas se colorean segun el avance de la empresa activa: verde si el paso esta completo, naranja si hay trabajo pendiente y gris si no esta disponible. El recuento de importacion incluye todos los movimientos; clasificacion, conciliacion y contabilizacion excluyen los movimientos expresamente ignorados. La conciliacion requiere el estado conciliado sin revision pendiente; los asientos solo cuentan como contabilizados cuando estan publicados. Los reportes son accesibles como parciales mientras haya pendientes; el verde no certifica un cierre fiscal. Reglas muestra el numero real de reglas guardadas y grupos pendientes del mismo analisis de extractos, incluidos grupos parcialmente cubiertos; no supone una regla por movimiento. Conciliacion muestra movimientos sin conciliar y Diario muestra asientos publicados y movimientos sin asiento publicado o borradores/revisiones. Crear reglas no es requisito para una conciliacion manual, y las reglas pueden preparar asientos: las flechas independientes representan esos recorridos sin cambiar su logica.

**Ayuda contextual.** El botón Ayuda · F1 permanece debajo del Asistente IA en el menú contable, debajo de Bitácora de Logs en la consola de Administración y antes de Cerrar sesión en el selector de empresas. Su globo habitual reutiliza el diseño del menú. Pulsar F1 o Ayuda activa globos violetas junto al elemento consultado; F1 o Escape permite salir. La cobertura del menú contable comprende Panel, Actividad bancaria, Plan de Cuentas, Asientos de diario, Bancos e importación, Reglas Bancarias, Conciliación, Resumen de movimientos, Reportes, Exportar datos, Configuración, Asistente IA, diagrama y estructura de empresa. En la consola global abarca Panel de Control, Empresas Globales y sus accesos, Usuarios Globales y Bitácora de Logs. Los textos locales se muestran en español o inglés y explican controles, indicadores y valores mostrados cuando corresponda, sin enviar consultas a IA ni ejecutar acciones durante el modo activo. No se muestran contraseñas, claves de API ni códigos de autorización como detalles de ayuda. Los clics, cambios de campos, envíos, arrastre de archivos y confirmaciones se bloquean mientras la ayuda está activa; el desplazamiento permanece disponible. Las rutas independientes que no integran el menú anterior (por ejemplo acceso público y páginas autónomas de conocimiento) no forman parte de esta cobertura. La ayuda no sustituye los controles de autorización, las validaciones contables ni un respaldo. En Estructura de Empresa, el resumen lateral usa exactamente las categorías y entidades confirmadas del diagrama, cuenta entidades únicas y explica las ramas sin inferir porcentajes de propiedad ni flujos de dinero. El resumen se coloca debajo cuando el ancho disponible no permite mostrarlo al costado.

### 4.2. Ejemplo ficticio: qué debe ocurrir

Un extracto contiene varios pagos a un mismo proveedor, uno de los cuales tiene un concepto distinto. El usuario selecciona sólo los que comparten finalidad.

| Acción | Qué debe mostrar | Qué no debe hacer |
|---|---|---|
| Sugerir cuenta | Explicación a partir del destinatario, concepto y plan real | Inventar una cuenta o confundir la contraparte con un socio |
| Preparar regla | Coincidencias y excluidos visibles | Ocultar el movimiento diferente o aplicar sin confirmar |
| Revisar antes de imputar | Movimientos exactos, cuentas y bloqueos visibles; confirmación separada | Aplicar sin revisión, duplicar asientos o marcar como publicado un borrador |
| Conciliar y revisar borradores | Próxima acción visible, con acceso al registro existente | Publicar asientos al abrir la revisión |
| Contabilizar después de revisar | Confirmación y estado actualizado | Contabilizar operaciones no elegidas |

El ejemplo es un criterio de aceptación, no un dato de cliente ni una recomendación de cuenta contable.

## 5. Motor de reglas, conocimiento e IA

5.1. Fuente de evidencia: descripción completa, monto, dirección, contraparte, relación conocida, respuestas confirmadas y plan contable real. Debe conservarse el motivo de una transferencia aunque aparezca después de una referencia bancaria; los identificadores privados se minimizan.  
5.2. Interpretación: separar identidad de intención. Una misma contraparte puede tener varios motivos y tratamientos distintos; no crear una regla excesivamente amplia cuando el concepto diferencia los movimientos.  
5.3. Selección: consultar cuentas existentes y su jerarquía; proponer una cuenta o solicitar la precisión necesaria. No inventar cuentas ni convertir una suposición en una deuda.  
5.4. Regla: vista previa y alcance explícito, distinguir aplicación al historial de activación para operaciones futuras, y preservar la revisión de coincidencias.  
5.5. IA opcional: si no existe proveedor configurado, conservar el texto y ofrecer acceso directo a Configurar IA. Los proveedores externos necesitan una clave propia, acceso al modelo y pueden implicar transferencia de datos, costos o cuotas. Cuando está disponible la opción Account Express AI (E5 local), el modelo experimental corre en el equipo sin clave API ni cupo de proveedor externo. Verificar y activar son pasos diferentes. La disponibilidad depende de la instalación y del modelo instalado; no es una promesa de que todos los equipos lo admitan. El motor interpreta consultas y propuestas, mientras los servicios del sistema consultan datos y validan permisos. Si falta información o no entiende la consulta, debe reconocerlo. La IA no elimina el control humano.
5.6. Referencias: [motor de reglas](architecture/rule-engine.md), [decisión IA](architecture/ai-decision-model.md), [configuración](ai-provider-configuration.md), [seguridad de análisis bancario](bank-statement-ai-security.md), [motor de sugerencias](../src/app/api/learning/suggest-role/route.ts).

## 6. Instalación de desarrollo (Windows)

6.1. Requisitos probados en el equipo de desarrollo: Node.js 24.21.0, npm 11.19.0, PostgreSQL independiente y Git. No instalar dependencias de desarrollo en una instalación del cliente.  
6.2. Clonar el repositorio privado con una cuenta autorizada y ubicarse en su carpeta; no clonar ni modificar Sistema1.

```powershell
git clone https://github.com/OmarMira/Account-Express-New-Gen.git AccountExpress
cd AccountExpress
npm ci
Copy-Item .env.example .env
```

6.3. Editar .env sólo localmente: DATABASE_URL apunta a una base nueva de desarrollo, SESSION_SECRET y HMAC_SECRET son secretos independientes, y los demás parámetros se configuran según la necesidad. No pegar contraseñas ni claves en GitHub.  
6.4. Antes de migrar, comprobar servidor, puerto y nombre de la base. Prisma 7 lee una variable explícita desde prisma.config.ts; configurar SISTEMA1_MIGRATION_DATABASE_URL con la misma conexión de esta base aislada. El nombre de compatibilidad no autoriza usar Sistema1. No ejecutar el comando contra una base de clientes o de producción.

```powershell
# Sólo después de configurar la URL de migración en el entorno local:
npm run db:generate
npx prisma migrate deploy
npm run typecheck
npm run dev
```

6.5. Abrir http://127.0.0.1:3000. El script dev liga el servidor a loopback. Si el puerto está ocupado por otra instalación, detener esa aplicación por su mecanismo propio; no matar procesos ajenos ni abrir puertos a la red.  
6.6. En caso de error, revisar el mensaje real: dependencias, conexión PostgreSQL, configuración, migraciones y finalmente interfaz. No confundir que una página abre con que la función fue validada.

## 7. Instalación Windows y operación del cliente

7.1. El instalador incluye Node y PostgreSQL. No requiere Docker, npm o Inno Setup en el equipo del cliente. Inno Setup es una herramienta de construcción para el desarrollador.  
7.2. La instalación separa directorio de programa y directorio durable de datos. Para una instalación nueva se eligen directorios vacíos. No utilizar el instalador de primera instalación para sobrescribir una base existente: recuperación/actualización requieren procedimiento explícito y respaldo restaurable.  
7.3. El runtime arranca PostgreSQL y la aplicación en 127.0.0.1, crea secretos de instalación propios y aplica migraciones. La guía de empaquetado documenta el puerto instalado predeterminado 32180, distinto del puerto de desarrollo 3000; comprobar el puerto elegido en la aceptación final.  
7.4. Arranque y detención mediante los accesos del instalador o start.cmd y stop.cmd. La desinstalación debe preservar el directorio de datos. No dar por demostrado el comportamiento del nuevo ejecutable hasta probarlo.  
7.5. Referencias: [instalador Windows](../installer/windows/README.md), [compilación aislada](../installer/windows/ISOLATED_BUILD.md), [runtime](../installer/windows/RUNTIME.md). La aceptación del ejecutable actual tardó 209,503 segundos.
7.6. La prueba nativa se realizó en Windows físico con VC++ instalado y carpetas aisladas; no certifica un Windows completamente limpio.

## 8. Identidad, correo y privacidad

8.1. El registro verifica acceso al buzón del destinatario mediante un código, y la recuperación de contraseña tiene su flujo propio. El correo no constituye por sí solo una prueba de humanidad.  
8.2. El relay de correo usa autorización individual por instalación. No distribuir contraseñas de aplicación del propietario, claves de firma ni una autorización compartida. Se puede renovar autorización sin reinstalar ni alterar datos del cliente.  
8.3. Si el proveedor rechaza, vence o no puede confirmar el envío, el programa tiene que informar el fallo real. No saltar la verificación ni afirmar que HTTP 200 prueba llegada al buzón.  
8.4. El servicio externo depende de disponibilidad y cuotas. El 25/12 se validó entrega real, registro, sesión, recuperación, nuevo acceso y rechazo del token reutilizado.
8.5. La operación contable principal y los datos permanecen locales. Las funciones opcionales de correo, IA o búsqueda externa no son equivalentes a almacenamiento contable en la nube.  
8.6. El reporte de activación del relay es un recuento de instalaciones autorizadas reportadas, no licenciamiento infalible ni inventario físico. Documentar el alcance y la privacidad para clientes. Referencias: [relay de correo](../installer/mail-relay/README.md), [configuración de correo](email-confirmation-setup.md), [registro y recuperación](registration-confirmation.md).

## 9. Seguridad, respaldo y control de cambios

9.1. GitHub privado, una rama principal; los comandos de respaldo actúan únicamente sobre OmarMira/Account-Express-New-Gen. No subir datos contables, extractos, bases SQLite, .env, claves de proveedores, capturas de prueba con datos, backups o evidencias antiguas de clientes. No agregar colaboradores o cambiar a público sin decisión expresa del propietario.  
9.2. Gitleaks y control de rutas privadas bloquean archivos sensibles antes de la entrega. Son controles de detección, no garantía absoluta. Las credenciales expuestas en cualquier repositorio anterior deben rotarse; eliminarlo no demuestra que copias previas desaparecieron.  
9.3. En cada operación escritora: comprobar identidad, empresa y permiso; validar los datos; mantener el alcance autorizado; verificar integridad contable. No desactivar el control de revisión para hacer funcionar una prueba.  
9.4. Respaldos de datos: separados del respaldo de código. Verificar integridad y restauración en entorno controlado antes de actualización, desinstalación, recuperación o eliminación. Ver [formato](company-backup-format.md), [recuperación](company-backup-recovery.md) y [mantenimiento](backup-maintenance.md).  
9.5. Desarrollo: comprobar rama, SHA y árbol de trabajo; realizar sólo lo pedido; incorporar pruebas de regresión del comportamiento observado; explicar resultados reales y pendientes; no mezclar cambios relacionados con sistemas distintos.  
9.6. La documentación vigente debe actualizarse al cambiar comandos, arquitectura, comportamiento o evidencia. No presentar documentación histórica como certificación actual. La versión de Prisma y dependencias se verifica en package.json y package-lock.json; la estructura en schema.prisma y migraciones; las afirmaciones de prueba mediante los resultados de esa revisión.

### 9.7. Cómo mantener documentación verificable

- Empezar por el resultado y el camino normal; luego explicar excepciones y enlaces técnicos.
- Desglosar decisiones en puntos, tablas y listas de comprobación; evitar duplicar la misma instrucción en varios documentos.
- Contrastarla con el código, el esquema y los comandos reales; referenciar el commit y la ejecución para los resultados de pruebas.
- Separar **verificado**, **pendiente** y **antecedente histórico**. Registrar también fallos, omisiones y límites.
- Revisar enlaces, nombres, ejemplos y ausencia de datos privados antes de publicar. Toda nueva conducta debe actualizar el documento canónico afectado, no crear otra guía contradictoria.

Este criterio de legibilidad adopta las ideas de cognitive-doc-design (Gentleman Programming, v1.0), complementadas por comprobación técnica y gobernanza propias del proyecto.

## 10. Verificación y criterios de entrega

10.1. Comandos de comprobación local: npm run typecheck; npm run lint; node --test scripts/check-private-files.test.cjs; para esta interfaz, node node_modules/vitest/vitest.mjs run --config vitest.reconciliation-clarity.config.ts.  
10.2. La suite integral usa scripts/ci-test-isolated.mjs --run y requiere un entorno PostgreSQL de pruebas aislado y variables explícitas. Consultar [CI](../.github/workflows/ci.yml) y [verificación](ci-verification.md). No ejecutarla usando la base real. Las pruebas automáticas emplean PDF ficticios generados en memoria. El corpus privado queda como una comprobación local opcional, no como dependencia de CI.
10.3. Una pasada de pruebas dirigida no demuestra calidad global ni instalación real. Separar tipo/parseo, pruebas de unidad, integración, navegador, instalador, aceptación y envío de correo.  
### 10.4. Evidencia histórica y límites

| Comprobación sobre 12a8ee59 | Resultado |
|---|---|
| Seguridad, Prisma, tipos, ESLint, compilación | Aprobados |
| Aplicación y pruebas especializadas | 7.330 aprobadas / 29 omitidas / 0 fallidas |
| Instalador nativo aislado | 3 min 30 s, 38 migraciones, arranque, reinicio, desinstalación |
| Correo real | Registro y recuperación aprobados; nuevo inicio de sesión y rechazo de token usado |
| Evidencia | [CI integral](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51832689075) · [verificación vigente](ci-verification.md) |

Los casos omitidos no se cuentan como aprobados. El laboratorio no usó datos contables reales.

### 10.5. Estado de la auditoría integral

- [x] Bloque 1: limpieza y protecciones aisladas; Sentry configurado y verificado con [privacidad y activación](sentry-privacidad.md).
- [x] Bloque 2: formulario, aislamiento de sesión, privacidad de IA, memoria e identidad.
- [x] Bloque 3: autenticación, recuperación, permisos y consumo de IA.
- [x] Bloque 4: exactitud monetaria, operaciones atómicas, auditoría y rendimiento.
- [x] Bloque 5: empaquetado, instalación nativa aislada, registro y recuperación por correo real.
- [ ] Verificación adicional en Windows completamente limpio: no acreditada por la prueba nativa.

El [acta del 24/12](releases/2026-12-24-prisma7-baseline.md) es histórica. No se modificó Sistema1.
