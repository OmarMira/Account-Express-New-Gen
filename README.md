# Account Express New Gen

Sistema de gestión contable y bancaria local para Windows. Importa extractos, ayuda a interpretar sus movimientos y prepara información contable para revisión humana. No sustituye al contador ni presenta declaraciones fiscales.

## 1. Estado de la versión

**Base verificada 0.2.1:** formato de fecha por empresa, listados ordenables, actualizador seguro y empaquetado reducido verificados en laboratorio (instalación limpia 1m04s; actualización 4m14s). Véanse [formato de fechas](docs/company-date-format.md), [listados](docs/sortable-lists.md), [actualización segura](docs/windows-safe-upgrade.md) y [aceptación del instalador](installer/windows/STATUS.md). La CI integral de 0.2.1 aprobó. La versión 0.2.2 incorpora la ayuda contextual bilingüe, el flujo contable corregido y el resumen dinámico de estructura empresarial; su [aceptación integral](docs/releases/2026-12-27-v0.2.2.md) aprobó: 7.465 pruebas de CI, 86 pruebas locales del instalador, instalación limpia 1m34s y actualización 2m10s, con datos conservados. La tabla siguiente conserva la certificación histórica de su revisión.

| Control | Resultado al 25/12/2026 |
|---|---|
| Base técnica | Paquete 0.2.0, Prisma 7.10.1 y PostgreSQL |
| Código | Repositorio privado, rama principal `main` |
| Seguridad, tipos y lint | Aprobados en GitHub |
| Pruebas automatizadas | **7.330 aprobadas, 0 fallidas, 29 omitidas** |
| Compilación de producción | Aprobada; advertencias de empaquetado por revisar |
| Instalación nativa aislada | Aprobada en 3 min 30 s |
| Correo real: registro y recuperación | Aprobado de punta a punta |
| Sentry | [Diagnóstico remoto activo en configuración local](docs/sentry-privacidad.md); servidor y navegador verificados |

Evidencia: [CI integral aprobada](https://github.com/OmarMira/Account-Express-New-Gen/actions/runs/51832689075), commit `12a8ee59bd3748855713abac8a020820d354345b`. Ver [resultado vigente](docs/ci-verification.md), con pruebas omitidas y límites.

## 2. Recorrido rápido del usuario

1. Seleccioná la empresa, configurá su plan de cuentas e importá el extracto.
2. Revisá las entidades y los movimientos; confirmá su propósito y aceptá la cuenta sugerida o elegí otra.
3. Prepará la regla, revisá la vista previa y decidí si corresponde activarla o aplicarla.
4. Revisá la conciliación y los asientos en borrador. Contabilizá desde el Registro de Movimientos sólo después de revisar y confirmar.
5. Consultá los saldos y reportes correspondientes a la empresa y el período.

**Importar, asignar una cuenta, preparar un asiento, contabilizar y conciliar son estados diferentes.** Una sugerencia de IA no autoriza por sí sola ninguna escritura contable.

## 3. Por dónde empezar

| Necesidad | Documento |
|---|---|
| Entender el producto o su flujo contable | [Guía técnica y funcional](docs/ACCOUNT-EXPRESS-NEW-GEN.md) |
| Conocer la arquitectura, módulos, datos y permisos | [Arquitectura, sección 2](docs/ACCOUNT-EXPRESS-NEW-GEN.md#2-arquitectura-y-componentes) |
| Configurar el formato de fecha | [Fecha por empresa, importación y trazabilidad](docs/company-date-format.md) |
| Preparar un entorno de desarrollo | [Instalación de desarrollo](docs/ACCOUNT-EXPRESS-NEW-GEN.md#6-instalación-de-desarrollo-windows) |
| Construir o instalar en Windows | [Instalador](installer/windows/README.md) · [estado de verificaciones históricas](installer/windows/STATUS.md) |
| Configurar el correo de registro y recuperación | [Relay de correo](installer/mail-relay/README.md) |
| Configurar una IA opcional | [Configuración de IA](docs/ai-provider-configuration.md) |
| Conciliar o revisar saldos | [Control bancario y saldos](docs/bank-reconciliation-control.md) |
| Recuperar datos | [Procedimiento de recuperación](docs/company-backup-recovery.md) |
| Validar cambios antes de publicar | [Verificación CI](docs/ci-verification.md) · [acta de revisión](docs/releases/2026-12-24-prisma7-baseline.md) |

La guía técnica y el acta son las referencias de la versión actual. Los informes y decisiones anteriores son antecedentes, no una certificación vigente.

## 4. Tecnología y desarrollo local

Next.js 16, React 19, TypeScript, Tailwind CSS 4 y Zustand; PostgreSQL mediante Prisma 7 y su adaptador. Node.js y npm para instalación reproducible; Vitest, Playwright, TypeScript, ESLint y Gitleaks para verificación.

**Antes de ejecutar comandos:** trabajar en la carpeta AccountExpress y con una base PostgreSQL de desarrollo independiente. Crear `.env` a partir de `.env.example` sólo si no existe y configurar secretos propios. Confirmar el destino de migración, tal como indica la [guía](docs/ACCOUNT-EXPRESS-NEW-GEN.md#6-instalación-de-desarrollo-windows).

```powershell
npm ci
npm run db:generate
npm run typecheck
npm run dev
```

Desarrollo: http://127.0.0.1:3000. Las migraciones se aplican primero en el destino de desarrollo verificado; Prisma 7 usa `SISTEMA1_MIGRATION_DATABASE_URL` para migrar y `DATABASE_URL` para el runtime. El nombre histórico de la variable no autoriza usar la base de otro proyecto.

## 5. Reglas de seguridad y entrega

- GitHub respalda código, migraciones, pruebas y documentación; no respaldos de datos contables.
- No versionar secretos, bases locales, extractos privados, capturas de clientes, binarios ni artefactos generados. Los PDF de CI son ficticios; el [corpus privado](tests/fixtures/boa-statements/README.md) es opcional y únicamente local.
- No ejecutar pruebas sobre bases reales ni alterar otra instalación.
- Conservar confirmaciones y permisos separados. No activar reglas, conciliar o publicar asientos por navegar.
- No presentar una CI verde como certificación de venta o de instalación.

**Estado:** los bloques de auditoría están verificados según el alcance acordado; Sentry quedó configurado en local con privacidad y recepción real validada. Una instalación en Windows completamente limpio sigue sin demostrarse.
