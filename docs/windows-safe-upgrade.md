# Actualización segura del instalador Windows — contrato de aceptación

## 26/12/2026 - evidencia del instalador reducido

El tamaño del ejecutable se redujo de 271.491.265 a 200.797.627 bytes y el paquete de 31.375 a 12.582 archivos. Se conserva el ejecutable previamente aprobado. En Windows físico aislado, la instalación limpia pasó de 322.708 a 63.946 ms; la actualización desde 0.2.0 pasó de 439.614 a 254.253 ms. Son mediciones de laboratorio, no una garantía de duración con bases de cualquier tamaño. El respaldo frío, validación por hash y recuperación siguen intactos. El fallo SQL provocado y las 13 tablas comparadas aprobaron, con 39 migraciones y acceso conservado. Las pruebas adicionales verificaron bancos, reglas, informes, importación PDF/CSV (55 movimientos inventados) y respaldo cifrado. Misma versión: aviso y salida 7, programa y datos idénticos por hash; reinicio y desinstalación con retención aprobados. 43 pruebas dirigidas aprobadas; [evidencia y límites](../installer/windows/STATUS.md).


El instalador único debe tomar una decisión **antes de escribir archivos**. Se identifica Account Express exclusivamente mediante su registro propio de Windows, el marcador de instalación, la configuración de instancia y la versión del paquete. No se busca ni modifica Sistema1, ni se explora indiscriminadamente el disco.

## Tres resultados

1. **Instalación nueva:** no hay una instalación registrada ni datos existentes en los destinos elegidos. Mantener el flujo de instalación limpia y la autorización individual de correo vigente.
2. **Misma versión:** informar que ya está instalada y finalizar sin copiar, reiniciar, migrar, pedir autorización de correo ni cambiar datos. Una versión publicada identifica un único conjunto de cambios.
3. **Versión nueva:** detectar y validar el programa y su carpeta de datos separados. Conservar identidad de instalación, credenciales, configuración de correo y datos del cliente. No pedir que cree empresa ni usuario otra vez. Una versión anterior a la instalada, rutas ambiguas, registro/marcadores inconsistentes o datos ajenos deben bloquearse, no sobrescribirse.

## Transacción de actualización

- Registrar una operación duradera con rutas verificadas, versión anterior y nueva y fases de recuperación; solo se permite una actualización a la vez.
- Detener exclusivamente la instancia propia mediante canal de control autenticado. Confirmar PostgreSQL detenido. No matar procesos ajenos. Desactivar el acceso al programa anterior mientras se prepara el cambio.
- Mantener intacta la carpeta de datos original; crear una copia fría en el mismo volumen, con ACL privada. Verificar todos los archivos por hash y comprobar espacio libre. Conservar el programa anterior, sin mezclar archivos de versiones.
- Ejecutar la migración de Prisma en la **copia**, antes de abrirla al cliente; nunca reset, db push, seed de producción ni eliminación de información. Rechazar incompatibilidad de versión o migraciones faltantes/fallidas. Verificar que el servidor arranca y el bootstrap no vuelve a pedir empresa o usuario. Comparar registros originales relevantes (identidad, membresías, cuentas, movimientos, importes, períodos, reglas y auditoría) usando datos canónicos, no cadenas de presentación.
- Solo después de verificar, pasar la copia migrada al destino original mediante operaciones de renombrado en el mismo volumen y conservar el respaldo original. Si falla antes del cierre, restituir el programa y la base anteriores; guardar evidencia del error. En caso de corte eléctrico o interrupción, no permitir comenzar otra actualización sobre destinos inconsistentes: recuperar la transacción pendiente y verificar el estado.
- No exponer el respaldo ni credenciales a terceros. La operación local no dispara correos nuevos ni cambia permisos. La app no debe iniciar sobre una base incompatible. No borrar el único respaldo anterior.

## Pruebas obligatorias (laboratorio descartable)

- Instalación limpia idéntica al flujo actual.
- Mismo instalador ejecutado de nuevo: aviso y cero cambios en programa, base y configuración.
- Versión anterior poblada con dos empresas, usuarios, asientos balanceados, transacciones, saldos, períodos bloqueados, auditoría, reglas y preferencias; actualización completa. Confirmar igualdad de valores e integridad, migraciones pendientes y acceso conservado, reinicio y desinstalación que conserva datos.
- Fallo provocado durante migración/validación y recuperación; interrupción entre fases, respaldo insuficiente, ruta ajena, versión antigua, marca incompatible e instancia que no puede detenerse. Nunca tocar una base real para estas pruebas.
- Repetir una actualización ya aplicada sin volver a migrar. Registrar versión, hashes, resultados y duración. Solo entonces calificar el instalador para actualizar clientes.

Estado: contrato acordado; no confundir con la aceptación previa de una instalación nueva. Se debe verificar cada caso sobre el instalador final.

## Evidencia nativa 0.2.1 (26/12/2026)

- Ejecutable: 271.491.265 bytes; SHA-256 `8f776d0f10f40b81f1ce7b4b78ac094c01da11cdb8116a0c179a2e3a231684d0`. Versión anterior verificada 0.2.0.
- Instalación anterior poblada con dos empresas ficticias, usuario, movimientos, asientos publicados e historial de auditoría. Fallo SQL deliberado bloqueado; recuperación comprobada por hash de los árboles originales.
- Actualización nativa aprobada, 439614 ms: las 39 migraciones quedaron aplicadas, los registros protegidos conservaron sus valores exactos (incluidos hashes) y el acceso con la cuenta ficticia existente funcionó. No se solicitó alta de empresa ni usuario.
- Misma versión: aviso y salida 7 esperada; hash completo del programa y datos idéntico antes y después. Desinstalación conservó los datos. El backup frío anterior quedó retenido en el laboratorio.
- Pruebas dirigidas de instalador: 41 aprobadas, 0 fallos. Se corrigieron dos problemas detectados en aceptación: espera de tuberías de PostgreSQL y barra final de ruta registrada de Windows.
- La instalación limpia del mismo ejecutable tiene una prueba independiente; consultar [estado](../installer/windows/STATUS.md). No se modificaron datos reales ni Sistema1.
