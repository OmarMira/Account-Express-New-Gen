# Account Express New Gen

Sistema de gestión contable y bancaria local para Windows, con asistencia de IA y control humano sobre las decisiones contables.

**Estado al 24/12/2026:** base técnica Prisma 7 respaldada en GitHub privado. Versión de paquete 0.2.0. No es todavía una certificación de venta o de instalación definitiva.

## 1. Qué hace

- Importa extractos y conserva sus movimientos, períodos y saldos.
- Identifica entidades, interpreta descripciones y propone cuentas y reglas, sin inventar evidencia.
- Permite revisar relaciones, jerarquías contables y movimientos pendientes.
- Prepara asientos en borrador; el usuario decide cuándo contabilizarlos.
- Concilia movimientos bancarios y distingue la conciliación de la contabilización.
- Administra empresas, usuarios, roles, permisos, respaldos y reportes para revisión del profesional contable.

## 2. Tecnología

- TypeScript, React 19, Next.js 16, Tailwind CSS 4 y Zustand.
- PostgreSQL con Prisma 7.10.1 y adaptador PostgreSQL.
- Node.js y npm. El archivo de bloqueo de npm es la referencia reproducible de dependencias.
- Vitest, Playwright y controles de seguridad automatizados.

## 3. Documentación vigente

- [Guía técnica y funcional completa](docs/ACCOUNT-EXPRESS-NEW-GEN.md): arquitectura, módulos, recorrido contable, instalación, seguridad, operación y desarrollo.
- [Acta de línea base Prisma 7 (24/12/2026)](docs/releases/2026-12-24-prisma7-baseline.md): cambios, comprobaciones, límites y pendientes.
- [Instalador Windows](installer/windows/README.md) y [estado de sus verificaciones](installer/windows/STATUS.md).
- [Servicio de correo y activación](installer/mail-relay/README.md).
- [Procedimiento de recuperación](docs/company-backup-recovery.md).
- [Control bancario y saldos](docs/bank-reconciliation-control.md).
- [Configuración de IA](docs/ai-provider-configuration.md).

Los documentos de versiones anteriores, decisiones arquitectónicas y auditorías históricas conservan su valor como antecedentes. No deben interpretarse como una prueba de que el código actual fue certificado, ni como instrucciones vigentes cuando contradigan esta guía.

## 4. Desarrollo local

Usá una instalación PostgreSQL de desarrollo independiente. Copiá .env.example a .env y configurá valores propios. No copies datos, credenciales ni secretos de otra instalación.

```powershell
npm ci
npm run db:generate
npm run typecheck
npm run dev
```

La aplicación de desarrollo se abre en http://127.0.0.1:3000. Antes de iniciar, hay que aplicar las migraciones en la base de desarrollo correcta. Prisma 7 requiere configurar explícitamente SISTEMA1_MIGRATION_DATABASE_URL para los comandos de migración; el runtime usa DATABASE_URL. El nombre histórico de esa variable no significa que se deba utilizar la base de Sistema1. La guía completa explica el procedimiento seguro.

## 5. Seguridad y entrega

- Repositorio privado: OmarMira/Account-Express-New-Gen. Rama principal: main.
- Sistema1 con Prisma 6 es un proyecto separado y no se modifica.
- El repositorio contiene código, configuración de ejemplo, migraciones, documentación y pruebas; no es un respaldo de datos contables.
- No versionar .env, claves, copias de bases de datos, extractos reales, capturas de clientes, instaladores binarios ni dependencias generadas.
- No presentar una prueba local, simulación o compilación como certificación de un instalador en una máquina limpia.
- La suite automática utiliza PDF ficticios; el corpus bancario privado es opcional y exclusivamente local. Ver [fixtures locales](tests/fixtures/boa-statements/README.md).
- Las decisiones contables y la publicación de asientos requieren la intervención autorizada del usuario.

**Próximo hito:** validar el circuito completo con datos ficticios, la entrega real de correo y el instalador actualizado en un Windows limpio.
