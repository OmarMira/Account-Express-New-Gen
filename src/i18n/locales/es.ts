const es = {
  common: {
    appName: 'Account Express New Gen',
    save: 'Guardar',
    cancel: 'Cancelar',
    delete: 'Eliminar',
    edit: 'Editar',
    create: 'Crear',
    search: 'Buscar',
    filter: 'Filtrar',
    export: 'Exportar',
    import: 'Importar',
    refresh: 'Actualizar',
    loading: 'Cargando...',
    noData: 'Sin datos',
    confirm: 'Confirmar',
    close: 'Cerrar',
    back: 'Volver',
    next: 'Siguiente',
    previous: 'Anterior',
    actions: 'Acciones',
    status: 'Estado',
    date: 'Fecha',
    amount: 'Monto',
    total: 'Total',
    balance: 'Balance',
    description: 'Descripción',
    reference: 'Referencia',
    type: 'Tipo',
    name: 'Nombre',
    code: 'Código',
    active: 'Activo',
    inactive: 'Inactivo',
    all: 'Todos',
    success: 'Éxito',
    error: 'Error',
    retry: 'Reintentar',
    warning: 'Advertencia',
    yes: 'Sí',
    no: 'No',
    companyActive: 'Empresa Activa',
    change: 'Cambiar',
    changeCompanyHint: 'Pulsá para volver al menú y elegir otra empresa con la que trabajar.',
    languageHint: 'Idioma de la interfaz: español o inglés.',
    themeToggleHint: 'Tema de la interfaz: pasá de claro a oscuro y viceversa.',
    userMenu: 'Menú de usuario',
    accountMenuHint: 'Tu cuenta: perfil, configuración de la empresa y cerrar sesión.',
    viewCompanyStructure: 'Ver estructura de la empresa',
    viewCompanyStructureDetail: 'Abre la estructura de la empresa: sus usuarios, sus roles y los permisos con los que operan.',    processing: 'Procesando...',
    pleaseWait: 'Por favor, espera un momento.',
    didacticSupport: 'Soporte Didáctico',
    viewError: 'Error al mostrar esta vista',
    viewErrorDesc: 'Ocurrió un fallo al renderizar. Los demás módulos siguen operativos.',
  },
  companyStructure: {
    roleSingular: {
      INQUILINO: 'Inquilino', PROVEEDOR: 'Proveedor', SOCIO: 'Socio', CLIENTE: 'Cliente', EMPLEADO: 'Empleado',
      TARJETA_CREDITO: 'Tarjeta de crédito', PRESTAMO: 'Préstamo', GASTO_OPERATIVO: 'Gasto operativo', INGRESO: 'Ingreso', OTRO: 'Otro',
    },
    rolePlural: {
      INQUILINO: 'Inquilinos', PROVEEDOR: 'Proveedores', SOCIO: 'Socios', CLIENTE: 'Clientes', EMPLEADO: 'Empleados',
      TARJETA_CREDITO: 'Tarjetas de crédito', PRESTAMO: 'Préstamos', GASTO_OPERATIVO: 'Gastos operativos', INGRESO: 'Ingresos', OTRO: 'Otros',
    },
    confirmedRelationship: 'Relación confirmada: {relationship}',
    title: 'Estructura de la Empresa',
    subtitle: 'Resumen de tus entidades confirmadas agrupadas por categoría.',
    categoryPeople: 'Personas',
    categoryCompanies: 'Empresas',
    categoryFinancial: 'Finanzas',
    categoryPlatforms: 'Plataformas',
    categoryOther: 'Otros',
    andMore: 'y {count} más...',
    emptyTitle: 'Todavía no hay entidades',
    emptyDescription: 'Clasificá entidades en el onboarding o en la pantalla de gestión de entidades para construir esta estructura automáticamente.',
    totalEntities: 'entidades',
    activeCategories: 'categorías activas',
    entityCount: '{count} entidad',
    entityCountPlural: '{count} entidades',
    summaryTitle: 'Resumen de la estructura empresarial',
    summaryEntities: 'Entidades confirmadas',
    summaryCategories: 'Categorías',
    summaryOverlap: 'Una entidad puede figurar en más de una categoría; el total cuenta entidades únicas.',
    summaryReadTitle: 'Cómo leer el diagrama',
    summaryRead: 'La tarjeta superior representa la empresa activa. Las ramas muestran las relaciones registradas; los números indican cuántas entidades hay en cada categoría.',
    summaryLimits: 'Las flechas no representan porcentajes de propiedad ni movimientos de dinero.',
  },
  auth: {
    login: 'Iniciar Sesión',
    register: 'Registrarse',
    logout: 'Cerrar Sesión',
    email: 'Correo electrónico',
    password: 'Contraseña',
    confirmPassword: 'Confirmar Contraseña',
    firstName: 'Nombre',
    lastName: 'Apellido',
    companyName: 'Nombre de la Empresa',
    taxId: 'RFC / NIT',
    entityType: 'Tipo de Entidad',
    individual: 'Persona Física',
    business: 'Empresa',
    forgotPassword: '¿Olvidaste tu contraseña?',
    forgotTitle: 'Recuperar acceso',
    forgotHelp: 'Ingresá el correo de la cuenta. Si corresponde al administrador de la instalación, vas a recibir un código.',
    forgotSend: 'Enviar código',
    resetHaveCode: 'Ya tengo un código',
    resetCode: 'Código de recuperación',
    resetValidate: 'Verificar código',
    resetBackToLogin: 'Volver a iniciar sesión',
    resetTitle: 'Restablecer contraseña',
    resetSubtitle: 'Elegí una contraseña nueva de al menos 8 caracteres.',
    resetNewPassword: 'Nueva contraseña',
    resetSubmit: 'Cambiar contraseña',
    resetChecking: 'Verificando el código…',
    resetInvalid: 'El código no es válido o expiró. Solicitá uno nuevo.',
    resetDone: 'Contraseña actualizada. Ya podés iniciar sesión.',
    noAccount: '¿No tienes una cuenta?',
    hasAccount: '¿Ya tienes una cuenta?',
    loginSuccess: 'Inicio de sesión exitoso',
    registerSuccess: 'Registro exitoso',
    logoutSuccess: 'Sesión cerrada correctamente',
    invalidCredentials: 'Correo o contraseña incorrectos',
    emailExists: 'Ya existe una cuenta con este correo',
    passwordMismatch: 'Las contraseñas no coinciden',
    welcome: 'Bienvenido',
    welcomeBack: 'Bienvenido de nuevo',
    createAccount: 'Crear Cuenta',
    selectCompany: 'Seleccionar Empresa',
    noCompanies: 'No se encontraron empresas',
    landingTitle: 'Contabilidad Profesional Simplificada',
    landingSubtitle:
      'Optimiza la gestión financiera con herramientas poderosas para cuentas, diarios, conciliación bancaria y reportes.',
    getStarted: 'Comenzar',
    learnMore: 'Más información',
    features: 'Características',
    featureAccounts: 'Plan de Cuentas',
    featureAccountsDesc: 'Gestiona un plan de cuentas jerárquico completo con estándares US GAAP.',
    featureJournal: 'Libro Mayor',
    featureJournalDesc: 'Crea y administra asientos del libro mayor de partida doble.',
    featureReconciliation: 'Conciliación Bancaria',
    featureReconciliationDesc:
      'Concilia transacciones bancarias con tus registros automáticamente.',
    featureReports: 'Reportes Financieros',
    featureReportsDesc:
      'Genera balances generales, estados de resultados y balanzas de comprobación.',
  },
  register: {
    subtitle: 'Ingresa tus datos para crear una cuenta.',
    passwordMin: 'La contraseña debe tener al menos 8 caracteres.',
    optional: 'Opcional',
    verifyTitle: 'Verifica tu correo',
    verify: 'Verificar',
    codeLabel: 'Código de verificación',
    codeRequired: 'Ingresa el código de 6 dígitos que recibiste por correo.',
    codeSent: 'Se envió un código de 6 dígitos a {email}. Ingrésalo para completar tu registro.',
    deliveryFailed: 'No se pudo enviar el código. Intenta reenviarlo.',
    authorizationFailed: 'No se pudo autorizar la verificación. Intenta nuevamente.',
    verificationFailed: 'No se pudo verificar el código. Intenta nuevamente.',
    invalidCode: 'El código de verificación no es válido o ha expirado.',
    unavailable: 'La verificación por correo no está disponible. Intenta más tarde.',
    tooManyAttempts: 'Demasiados intentos. Intenta nuevamente más tarde.',
    resend: 'Reenviar código',
    resendAccepted: 'Si hay una cuenta pendiente con ese correo, recibirás un nuevo código.',
    checkSpam: 'Si no encuentras el correo, revisa la carpeta de spam o solicita otro código.',
    resumePassword: 'Para continuar, vuelve a ingresar tu contraseña. No la guardamos en este navegador.',
    resumeExisting: 'Tu cuenta necesita confirmar el correo. Ingresa el código o solicita uno nuevo.',
  },
  dashboard: {
    title: 'Panel',
    overview: 'Resumen',
    loadError: 'No se pudieron cargar los datos del panel',
    totalAssets: 'Total de Activos',
    totalLiabilities: 'Total de Pasivos',
    netEquity: 'Capital Contable',
    currentRevenue: 'Ingresos del Período',
    currentExpenses: 'Gastos del Período',
    netIncome: 'Utilidad Neta',
    recentEntries: 'Movimientos Recientes',
    quickActions: 'Acciones Rápidas',
    accountBalance: 'Saldos de Cuentas',
    period: 'Período',
    cashBalance: 'Saldo de Efectivo',
    receivables: 'Cuentas por Cobrar',
    monthlyTrend: 'Tendencia Mensual',
    income: 'Ingresos',
    expenses: 'Gastos',
    periodEnds: '{name} — finaliza el {date}',
    vsPreviousPeriod: 'vs período anterior',
    flowLoadError: 'No se pudo cargar el flujo contable',
    flowDegraded: 'Datos parciales: el flujo se calculó con un error interno',
    assetLabel: 'Activos',
    liabilityLabel: 'Pasivos',
    equityLabel: 'Capital',
    revenueLabel: 'Ingresos',
    expenseLabel: 'Gastos',
  },
  accounts: {
    title: 'Plan de Cuentas',
    newAccount: 'Nueva Cuenta',
    newSubaccount: "Nueva subcuenta",
    couldNotPrepareAccount: "No se pudo preparar la cuenta. Volvé a intentarlo.",
    selectionActive: "Seleccionada",
    editAccount: 'Editar Cuenta',
    deleteAccount: 'Eliminar Cuenta',
    accountCode: 'Código de Cuenta',
    accountName: 'Nombre de Cuenta',
    accountType: 'Tipo de Cuenta',
    normalBalance: 'Saldo Normal',
    normalDebit: "Deudor (Débito)",
    normalCredit: "Acreedor (Crédito)",
    parentAccount: 'Cuenta Padre',
    balance: 'Saldo',
    debit: 'Destino (Entrada)',
    credit: 'Origen (Salida)',
    asset: 'Activo',
    liability: 'Pasivo',
    equity: 'Capital',
    revenue: 'Ingreso',
    expense: 'Gasto',
    headerAccount: 'Cuenta Encabezado',
    detailAccount: 'Cuenta de Detalle',
    confirmDelete: '¿Estás seguro de que deseas eliminar esta cuenta?',
    hasChildren: 'Esta cuenta tiene subcuentas y no puede ser eliminada.',
    hasTransactions: 'Esta cuenta tiene transacciones y no puede ser eliminada.',
    systemAccountCannotBeDeleted:
      'Esta es una cuenta del sistema obligatoria y no se puede eliminar.',
    accountHasBalanceCannotBeDeleted: 'Esta cuenta tiene un saldo activo y no se puede eliminar.',
    expandedView: 'Vista Expandida',
    collapsedView: 'Vista Colapsada',
    searchAccounts: 'Buscar cuentas...',
    importAccounts: 'Importar Cuentas',
    exportAccounts: 'Exportar Cuentas',
    activate: 'Activar',
    deactivate: 'Desactivar',
    unclassified: 'Cuenta No Clasificada',
  },
  journal: {
    confirmSelectedDrafts: "Confirmar borradores seleccionados",
    selectAllDraftsLabel: "Seleccionar todos",
    selectFilteredDrafts: "Seleccionar todos los borradores habilitados del filtro",
    selectDraftsFailed: "No se pudo cargar todo el filtro. No se seleccionaron más borradores.",
    selectDraft: "Seleccionar borrador: {description}",
    loadMoreEntries: "Cargar más movimientos",
    batchComplete: "Asientos confirmados: {count}.",
    batchInterrupted: "Confirmación detenida: {posted} de {count} verificados. Revisá el Registro antes de reintentar.",
    title: 'Registro de Movimientos',
    subtitle: 'Registra y administra de dónde sale tu dinero y a dónde va.',
    newEntry: 'Registrar Movimiento',
    newEntryDesc: 'Crea un nuevo movimiento indicando el origen y destino del dinero.',
    editEntry: 'Editar Movimiento',
    editEntryDesc: 'Modifica este movimiento en borrador.',
    deleteEntry: 'Eliminar Movimiento',
    viewEntry: 'Ver Detalles',
    postEntry: 'Confirmar Movimiento',
    voidEntry: 'Cancelar Movimiento',
    entryDate: 'Fecha',
    entryDescription: 'Descripción',
    entryReference: 'Referencia',
    entryStatus: 'Estado',
    lines: 'Detalle',
    addLine: 'Agregar Línea',
    removeLine: 'Eliminar Línea',
    selectAccount: 'Seleccionar categoría',
    noAccountsFound: 'No se encontraron categorías.',
    account: 'Categoría',
    debitTotal: 'Total Destinos',
    creditTotal: 'Total Orígenes',
    mustBalance: 'Los orígenes y destinos de dinero deben ser iguales.',
    dateRequired: 'La fecha es obligatoria',
    descriptionRequired: 'La descripción es obligatoria',
    atLeastTwoLines: 'Se requieren al menos 2 líneas',
    allLinesNeedAccount: 'Todas las líneas deben tener una cuenta seleccionada',
    cannotRegisterLockedPeriod: 'No se pueden registrar asientos en períodos fiscales cerrados. Contacte a auditoría.',
    cannotPostLockedPeriod: 'No se pueden postear asientos en períodos fiscales cerrados.',
    posted: 'Confirmado',
    draft: 'Borrador',
    void: 'Cancelado',
    saveDraft: 'Guardar Borrador',
    saveAndPost: 'Guardar y Confirmar',
    confirmPost: '¿Registrar este asiento?',
    confirmPostDesc:
      'Esto cambiará el estado a "Registrado". Los asientos registrados no pueden editarse.',
    confirmVoid: '¿Cancelar este asiento?',
    confirmVoidDesc: 'Esto marcará el asiento como "Cancelado". Esta acción no se puede deshacer.',
    voidReasonLabel: 'Motivo de la anulación',
    voidReasonPlaceholder: 'Ej.: Factura cargada dos veces en el mismo período',
    voidReasonHint:
      'Obligatorio: entre 5 y 500 caracteres. El motivo queda registrado en la auditoría.',
    confirmDelete: '¿Estás seguro de que deseas eliminar este asiento?',
    noLines: 'El asiento debe tener al menos dos líneas.',
    noEntries: 'No se encontraron registros en el libro mayor.',
    periodLocked: 'Este período fiscal está cerrado.',
    fromDate: 'Desde',
    toDate: 'Hasta',
  },
  importPage: {
    profileTitle: 'Revisar formato del extracto',
    profileDescription: 'La IA propuso este formato. Revisá la vista previa antes de aprobarlo; todavía no se importaron movimientos de este archivo.',
    profileBank: 'Banco detectado',
    profileTransactions: 'Movimientos',
    profileOpeningBalance: 'Saldo inicial',
    profileInflows: 'Entradas',
    profileOutflows: 'Salidas',
    profileClosingBalance: 'Saldo final',
    profileMathMatches: 'Los importes concuerdan.',
    profileMathMismatch: 'Los importes no concuerdan. Revisá el extracto antes de continuar.',
    profileWarnings: 'Advertencias',
    suspiciousStatementWarning: 'El extracto contiene texto que podría intentar dar instrucciones a la IA. Revisá el documento; el texto original se conservó.',
    profileTechnicalDetails: 'Ver detalles del formato propuesto',
    profileApprove: 'Aprobar perfil',
    profileReject: 'Rechazar perfil',
    profileApprovedRetry: 'Perfil aprobado. Presioná Importar para continuar con el archivo revisado.',
    profileRejected: 'Perfil rechazado. No se importaron movimientos de este archivo.',
    dateOrderTitle: "Confirmá el formato de fecha del extracto",
    dateOrderDescription: "El archivo contiene fechas ambiguas. Elegí el orden que figura en este archivo, no el formato visual de tu empresa.",
    dateOrderExample: "Ejemplo del archivo: {example}",
    dateOrderMDY: "Mes / día / año (MM/DD/AAAA)",
    dateOrderDMY: "Día / mes / año (DD/MM/AAAA)",
    dateOrderConflict: "El extracto contiene fechas incompatibles o inválidas. Revisá el archivo original antes de importar.",
    profileReviewFailed: 'No se pudo verificar o guardar la decisión del perfil. Intentá nuevamente.',
    accountNamePlaceholder: 'ej. Cuenta de Negocio',
    bankNamePlaceholder: 'ej. Banco Chase',
    accountNumberPlaceholder: 'ej. 123456789',
    routingNumberPlaceholder: 'ej. 021000021',
    glAccountLabel: 'Cuenta Contable (Plan de Cuentas)',
    createNewAuto: 'Crear Nueva (Automático)',
    linkExisting: 'Vincular Existente',
    autoConfigTitle: 'Autoconfiguración Contable:',
    autoConfigDesc: 'El sistema creará automáticamente la subcuenta de activos:',
    bankRetryUsesCreatedGl: 'La subcuenta contable ya se creó. Al volver a guardar, solo se reintentará crear la cuenta bancaria.',
    glCodeLabel: 'Código GL:',
    glNameLabel: 'Nombre GL:',
    accountLabel: 'Cuenta',
    defaultAccountName: 'Cuenta',
    defaultBankAccountName: 'Banco - Cuenta',
    parentAccountLabel: 'Cuenta Padre:',
    selectAssetAccount: 'Seleccionar cuenta de activo',
    strictValidationTitle: 'Validación Bloqueada (Modo Estricto)',
    holderMismatchTitle: 'Titular de Cuenta no Coincide',
    strictBlockedDesc:
      'Se han bloqueado los siguientes archivos debido a discrepancia estricta en el titular:',
    holderMismatchDesc:
      'Se detectaron diferencias en el titular de la cuenta de los siguientes archivos:',
    tableFile: 'Archivo',
    tablePdfHolder: 'Titular PDF',
    tableSimilarity: 'Similitud',
    strictErrorTitle: 'Error de Cumplimiento Estricto:',
    strictErrorDesc:
      'El sistema está configurado en Modo Estricto. No se permite importar extractos bancarios que pertenezcan a un titular diferente de {company} (Se detectó "{holders}" en el documento).',
    strictErrorAction:
      'Para continuar, cargue los archivos correctos o cambie la configuración en rules/import-config.json.',
    integrityWarningTitle: 'Advertencia de integridad contable:',
    integrityWarningDesc:
      'Los documentos no corresponden plenamente a {company} (Se detectó "{holders}" en el documento). Esto puede deberse a abreviaciones o cambios de nombre en el banco, pero si corresponden a la empresa puedes aceptarlos.',
    integrityWarningAction: '¿Deseas aceptar los archivos e iniciar la importación?',
    close: 'Cerrar',
    rejectAndCancel: 'Rechazar y Cancelar',
    acceptAndImport: 'Aceptar e Importar',
    allMonthsSkipped: 'Los meses {months} ya estaban importados. No hay nuevos datos.',
    skippedMonthsNote: '({months} ya estaban importados)',
    serverError: '{file}: Error del servidor ({status})',
    accountNameRequired: 'El nombre de la cuenta es requerido',
    bankNameRequired: 'El nombre del banco es requerido',
    linkedAccountRequired: 'La cuenta contable vinculada es requerida',
    fetchAccountsFailed: 'No se pudo obtener el plan de cuentas',
    parentAccountNotFound: 'No se encontró la cuenta base "1010 - Cash & Cash Equivalents"',
    createAccountFailed: 'No se pudo crear la cuenta en el plan de cuentas',
    childCodeRefreshed: 'El código sugerido ya no está disponible. Revisá el código actualizado y volvé a guardar.',
    saveBankFailed: 'No se pudo guardar la cuenta bancaria',
    clearAll: 'Eliminar Todo',
  },
  banks: {
    title: 'Cuentas Bancarias',
    newBankAccount: 'Nueva Cuenta Bancaria',
    editBankAccount: 'Editar Cuenta Bancaria',
    bankName: 'Banco',
    accountNumber: 'Número de Cuenta',
    routingNumber: 'CLABE / Routing',
    linkedAccount: 'Cuenta Contable Vinculada',
    currentBalance: 'Saldo Actual',
    statements: 'Estados de Cuenta',
    uploadStatement: 'Subir Estado de Cuenta',
    transactions: 'Transacciones',
    reconcile: 'Conciliar',
    lastReconciliation: 'Última Conciliación',
    noBankAccounts: 'No hay cuentas bancarias configuradas.',
    accountName: 'Nombre de Cuenta',
    importStatement: 'Importar Estado de Cuenta',
    importHistory: 'Historial de Importaciones',
    importSuccess: 'Importación Exitosa',
    importFailed: 'Importación Fallida',
    autoCategorized: 'Auto-categorizadas',
    autoDetect: 'Auto-detectar del archivo',
    newAccountCreated: 'Se creó automáticamente una nueva cuenta bancaria',
    goToReconciliation: 'Ir a Conciliación',
    noImportHistory: 'Sin historial de importaciones. Sube tu primer estado de cuenta arriba.',
    dragDrop: 'Arrastra y suelta un archivo aquí, o haz clic para seleccionar',
    supportedFormats: 'Formatos soportados: .csv, .ofx, .qfx, .pdf',
    selectBankAccount: 'Importar a Cuenta Bancaria',
    processing: 'Procesando...',
    categorizationProgress: 'Progreso de Categorización',
    transactionsImported: 'Transacciones Importadas',
    importSuccessMessage:
      'Tu estado de cuenta ha sido importado y las transacciones han sido creadas.',
    uncategorizedNote:
      'necesitan categorización manual. Configura reglas bancarias para mejorar la auto-categorización.',
    selectAssetAccount: 'Seleccionar cuenta de activo',
    saveFailed: 'Error al guardar',
    unexpectedError: 'Ocurrió un error inesperado',
    reclassifyTx: {
      title: 'Reclasificar transacción',
      description:
        'Cambia la cuenta contable asignada a esta transacción. El asiento anterior se anula y se vuelve a registrar, y el sistema aprende de tu corrección.',
      currentAccount: 'Cuenta actual',
      noAccount: 'Sin cuenta',
      newAccount: 'Nueva cuenta contable',
      selectAccount: 'Seleccionar cuenta contable',
      sameAccount: 'La cuenta seleccionada es la misma que la actual.',
      confirm: 'Confirmar reclasificación',
      submitting: 'Reclasificando...',
      cancel: 'Cancelar',
      success: 'Transacción reclasificada',
      failed: 'No se pudo reclasificar la transacción',
      identityTitle: 'Confirmar identidad de la entidad',
      identityHelp:
        'Esta descripción todavía no corresponde a una entidad conocida. Confirmar la identidad permite que el sistema reutilice esta entidad y su cuenta contable en la próxima aparición.',
      identityToggle: 'Confirmo que esta transacción corresponde a la entidad indicada',
      canonicalNameLabel: 'Nombre oficial de la entidad',
      canonicalNamePlaceholder: 'Por ejemplo: ACME Corp',
      entityTypeLabel: 'Tipo de entidad',
      entityTypes: {
        person: 'Persona',
        company: 'Empresa',
        financial_product: 'Producto financiero',
        platform: 'Plataforma',
        asset: 'Activo',
      },
    },
    importReview: {
      title: 'Transacciones sin categorizar',
      description:
        'Asigna una cuenta contable a cada transacción. La corrección también enseña al sistema a clasificar mejor la próxima vez.',
      loading: 'Cargando transacciones...',
      loadError: 'No se pudieron cargar las transacciones',
      retry: 'Reintentar',
      empty: 'No hay transacciones pendientes de clasificación',
      date: 'Fecha',
      descriptionLabel: 'Descripción',
      amount: 'Monto',
      account: 'Cuenta bancaria',
      classifyTitle: 'Clasificar transacción',
      selectAccount: 'Seleccionar cuenta contable',
      confirm: 'Confirmar clasificación',
      submitting: 'Clasificando...',
      classified: 'Transacción clasificada',
      classifyFailed: 'No se pudo clasificar la transacción',
      reviewAction: 'Revisar transacciones sin categorizar',
      reconciled: 'Reconciliada',
    },
    aiProposals: {
      title: 'Propuestas de clasificación con IA',
      loading: 'Cargando propuestas de IA...',
      loadError: 'No se pudieron cargar las propuestas de IA',
      empty: 'No hay propuestas de IA pendientes',
      pendingBadge: 'Propuesta de IA pendiente',
      proposedAccount: 'Cuenta propuesta',
      role: 'Rol',
      proposedEntity: 'Entidad propuesta',
      accept: 'Aceptar',
      correct: 'Corregir',
      reject: 'Rechazar',
      correctTitle: 'Corregir la clasificación propuesta',
      confirmCorrect: 'Confirmar corrección',
      accepted: 'Propuesta aceptada',
      corrected: 'Propuesta corregida',
      rejected: 'Propuesta rechazada',
      decisionFailed: 'No se pudo aplicar la decisión',
      alreadyResolved: 'La propuesta ya fue resuelta',
      notFound: 'La propuesta ya no existe',
      accessError: 'No tienes permiso para decidir esta propuesta',
    },
    authorityConflicts: {
      title: 'Conflictos de autoridad contable',
      loading: 'Cargando conflictos de autoridad...',
      loadError: 'No se pudieron cargar los conflictos de autoridad pendientes',
      empty: 'No hay conflictos de autoridad pendientes',
      pendingBadge: 'Conflicto de autoridad pendiente',
      blockedWhileUnavailable:
        'La clasificación manual está bloqueada temporalmente hasta que se carguen los conflictos pendientes.',
      ruleProposal: 'Regla bancaria activa',
      patternProposal: 'Patrón autorizado S10',
      manualGlOption: 'Elegir otra cuenta contable (MANUAL_GL)',
      staleNotice: 'Una o más opciones originales cambiaron y ya no están vigentes',
      unavailableOption: 'No disponible / obsoleta',
      reasonLabel: 'Motivo',
      reasons: {
        rule_vs_authorized_pattern: 'La regla bancaria activa difiere del patrón autorizado S10',
        rule_engine_ambiguous_vs_knowledge: 'El motor de reglas es ambiguo frente al patrón S10',
        active_rule_missing_effective_gl_vs_knowledge: 'La regla activa no tiene cuenta GL efectiva frente al patrón S10',
        rule_engine_unavailable_vs_knowledge: 'El motor de reglas no estuvo disponible frente al patrón S10',
      },
      chooseApplyRule: 'Aplicar regla',
      chooseApplyPattern: 'Aplicar patrón',
      chooseManualGl: 'Elegir cuenta manual',
      selectedActionLabel: 'Acción seleccionada (pendiente de confirmación)',
      confirmResolution: 'Confirmar resolución',
      confirming: 'Confirmando...',
      cancelSelection: 'Cancelar selección',
      resolvedSuccess: 'Conflicto resuelto y movimiento contabilizado',
      staleError: 'La regla o el patrón original cambió; el conflicto permanece pendiente y bloqueado',
      alreadyResolved: 'El conflicto ya fue resuelto o cerrado anteriormente',
      notFound: 'El conflicto no existe o no pertenece a esta empresa',
      accessError: 'Solo un administrador de la empresa puede resolver conflictos de autoridad',
      resolveFailed: 'No se pudo resolver el conflicto de autoridad',
    },
    editAccountDesc: 'Actualiza la información de tu cuenta bancaria',
    newAccountDesc: 'Agrega una nueva cuenta bancaria para tu empresa',
    linkedAccountHelp:
      'Las cuentas bancarias deben estar vinculadas a una cuenta contable de activo',
    startingBalance: 'Saldo Inicial',
    currency: 'Moneda',
    deactivateTitle: 'Desactivar Cuenta Bancaria',
    deactivateDesc:
      '¿Estás seguro de que deseas desactivar "{name}" en "{bank}"? Esto marcará la cuenta como inactiva. Los estados de cuenta y transacciones existentes se conservarán.',
    deactivateAction: 'Desactivar',
    newBankAccountDetectDesc:
      'Se detectó una cuenta bancaria en el extracto. Por favor, confírmela y vincúlela a una cuenta contable antes de importar.',
  },
  bankRules: {
    postingReview: {
      ruleMode: "Acción de la regla",
      movement_breakdown_required: "Falta verificar el desglose antes de generar un asiento.",
      classifyOnly: "Solo clasificar (sin asiento)",
      createEntry: "Generar asiento",
      previewSelected: "Revisar reglas seleccionadas",
      previewSelectedMovements:"Revisar movimientos seleccionados",
      selectMovement:"Seleccionar movimiento",
      drafts: "Asientos en borrador pendientes de contabilizar",
      reconciliationPending: "La aplicación fue guardada. Todavía falta la conciliación.",
      importPending: "Hay reglas coincidentes pendientes de confirmar. No se generaron sus imputaciones autom\u00e1ticamente.",
      blocked: "La imputaci\u00f3n est\u00e1 bloqueada: revis\u00e1 estas reglas.",
      ready: "Vista previa de las imputaciones.",
      description: "Revis\u00e1 los movimientos, las reglas y las cuentas asignadas antes de confirmar. No se registrar\u00e1 nada sin tu confirmaci\u00f3n.",
      reviewRule: "Revisar regla",
      viewUsedRule: "Ver regla utilizada",
      historicalLocked: "La regla tiene imputaciones anteriores. No se cambian asientos registrados.",
      movements: "Ver movimientos y montos",
      rule_not_postable: "La regla est\u00e1 inactiva o solo permite clasificar.",
      fiscal_period_locked: "El movimiento pertenece a un per\u00edodo fiscal cerrado. No puede imputarse.",
      bank_counterparty_same: "La cuenta de contrapartida coincide con la cuenta bancaria; no genera una imputaci\u00f3n v\u00e1lida.",
      already_assigned: "El movimiento ya tiene una asignaci\u00f3n; no se puede volver a imputar.",
      preview: "Revisar antes de imputar",
    },
    audit: {
      all: 'Reanalizar todas',
      selected: 'Reanalizar ({count})',
      title: "Reanalizar reglas",
      description: "Revis\u00e1 qu\u00e9 reglas est\u00e1n respaldadas y qu\u00e9 falta resolver. No se contabiliza nada desde esta ventana.",
      error: "No se pudo completar el rean\u00e1lisis.",
      retry: "Reintentar",
      loading: "Verificando reglas y respuestas anteriores\u2026",
      risk: "Riesgo detectado",
      review: "Requiere revisi\u00f3n",
      checks_passed: "Controles superados",
      empty: "No hay reglas para reanalizar.",
      active: "Activa",
      inactive: "Inactiva",
      incoming: "Entradas coincidentes",
      outgoing: "Salidas coincidentes",
      assigned: "Ya asociados",
      debit: "Salida",
      credit: "Entrada",
      any: "Entrada o salida",
      intent: "Concepto registrado",
      invalid_conditions: "Condiciones o direcci\u00f3n inv\u00e1lidas.",
      invalid_account_or_direction: "Cuenta faltante, inactiva o incompatible con el perfil contable.",
      invalid_bank_scope: "La cuenta bancaria de origen no es v\u00e1lida.",
      intent_direction: "La intenci\u00f3n registrada contradice la direcci\u00f3n.",
      assigned_mismatch: "Movimientos ya asociados que no coinciden con la regla actual o su cuenta.",
      overlap: "Coincidencias con otras reglas activas que usan una cuenta diferente.",
      no_matches: "No hay movimientos hist\u00f3ricos coincidentes.",
      missing_intent: "El concepto del movimiento todavía no está guardado en la regla. Revisá la evidencia disponible.",
      already_posted: "Con asientos generados",
      already_posted_explanation: "Las reglas con asientos borrador o contabilizados se muestran bloqueadas. Las imputaciones hist\u00f3ricas no se reanalizan para modificarlas.",
      workflow_ready: "Cuentas respaldadas",
      workflow_action: "Necesitan una acci\u00f3n",
      workflow_manual: "Revisi\u00f3n manual",
      workflow_protected: "Con asientos",
      workflow_protected_detail: "Esta regla ya tiene {count} movimientos con asientos. No se modifica desde aqu\u00ed.",
      workflow_reason: "Por qu\u00e9 est\u00e1 en este estado",
      workflow_reanalyze: "Reanalizar ficha",
      workflow_edit_answer: "Correg\u00ed la aclaraci\u00f3n anterior que no describe el movimiento. Despu\u00e9s guard\u00e1 y reanaliz\u00e1.",
      workflow_edit_rule: "Corregir regla",
      workflow_manual_split: "El concepto est\u00e1 identificado, pero una regla no puede repartir una cuota entre varias cuentas. Revis\u00e1 los movimientos cuando tengas el desglose; la imputaci\u00f3n debe hacerse por separado. No hay otra pregunta pendiente.",
      workflow_manual_receipt: "Este cobro no confirma un ingreso nuevo. Revisá el anticipo o el saldo por cobrar con el respaldo contable; este circuito no lo contabiliza automáticamente.",
      workflow_manual_reason: "El sistema no puede confirmar la cuenta con la evidencia disponible. Revis\u00e1 el motivo y las respuestas guardadas antes de cambiar la regla.",
      workflow_saved_ready: "Respuesta guardada. La cuenta qued\u00f3 respaldada.",
      workflow_saved_action: "Respuesta guardada. Queda una acci\u00f3n pendiente; revis\u00e1 la ficha.",
      workflow_saved_manual: "Respuesta guardada. La ficha pas\u00f3 a revisi\u00f3n manual; no se contabiliz\u00f3 nada.",
      workflow_saved_protected: "Respuesta guardada. Se detectaron asientos y la regla qued\u00f3 protegida.",
      workflow_refreshed_ready: "Rean\u00e1lisis completado. La cuenta est\u00e1 respaldada.",
      workflow_refreshed_action: "Rean\u00e1lisis completado. Queda una acci\u00f3n pendiente.",
      workflow_refreshed_manual: "Rean\u00e1lisis completado. Sigue pendiente de revisi\u00f3n manual; no falta volver a responder.",
      workflow_refreshed_protected: "Rean\u00e1lisis completado. La regla tiene asientos y est\u00e1 protegida.",
      workflow_matched_movements: "Ver movimientos coincidentes",
      workflow_open_journal: "Abrir Diario (registro manual)",
      technical_title: "Controles t\u00e9cnicos",
      intent_pending: "Concepto sin guardar",
      recovered_rent_receipt: "Cobro de alquiler",
      recovered_customer_receipt: "Cobro de cliente",
      intent_recovery_available: "Encontramos {count} conceptos que ya confirmaste. No hace falta volver a responder.",
      intent_recovery_prepare: "Revisar conceptos recuperados",
      intent_recovery_title: "Conceptos recuperados de tus respuestas",
      intent_recovery_explanation: "Al guardar, solo queda registrado qu\u00e9 significa cada regla. No se modifican cuentas ni movimientos, no se activan reglas y no se genera ning\u00fan asiento.",
      intent_recovery_unknown: "Concepto no demostrado",
      intent_recovery_review_remains: "Todav\u00eda no se puede imputar",
      intent_recovery_confirm: "Guardar {count} conceptos",
      intent_recovery_saved: "Se guardaron {count} conceptos. No se cambi\u00f3 ninguna cuenta ni movimiento.",
      intent_recovery_stale: "La evidencia cambi\u00f3. Revis\u00e1 la propuesta actualizada; no se guard\u00f3 nada.",
      intent_recovery_error: "No se pudo consolidar la intenci\u00f3n. No se aplican cambios contables.",
      intent_recovery_candidate: "Concepto confirmado, todav\u00eda sin guardar",
      intent_recovery_reason_historical_locked: "La regla ya gener\u00f3 asientos.",
      intent_recovery_reason_existing_intent: "La intenci\u00f3n ya est\u00e1 registrada.",
      intent_recovery_reason_missing_confirmed_intent: "No hay evidencia suficiente para proponer una intenci\u00f3n.",
      intent_recovery_reason_incompatible_rule: "La regla tiene una incompatibilidad pendiente.",
      intent_pending_explanation: "El concepto indica para qué fue el movimiento (por ejemplo, un alquiler o una cuota). Si aún no está guardado, la cuenta puede igualmente estar respaldada.",
      intent_pending_supported_detail: "La cuenta tiene respaldo histórico. Solo falta guardar el concepto ya confirmado; no hace falta volver a preguntarlo.",
      economic_title: "Validaci\u00f3n econ\u00f3mica (independiente de los controles t\u00e9cnicos)",
      economic_supported: "Cuenta respaldada por la evidencia",
      economic_conflict: "Cuenta incompatible con la evidencia",
      economic_review: "Cuenta pendiente de revisión",
      economic_unverified: "Todavía falta comprobar que esa cuenta refleja correctamente el movimiento.",
      economic_reason_exact_account: "La aclaraci\u00f3n hist\u00f3rica coincide con la cuenta del plan; no certifica un asiento.",
      economic_reason_compatible_branch: "La familia de cuentas es compatible; falta comprobar la cuenta espec\u00edfica.",
      economic_reason_account_mismatch: "La evidencia apunta a otra cuenta o familia de cuentas.",
      economic_reason_intent_mismatch: "La intenci\u00f3n registrada contradice la direcci\u00f3n o la familia contable.",
      economic_reason_scope_mismatch: "No se pudo comprobar que la subcuenta corresponde a la misma contraparte.",
      economic_reason_split_required: "La operaci\u00f3n contiene componentes distintos; hace falta el desglose de importes.",
      economic_reason_missing_purpose: "No hay una aclaraci\u00f3n vinculada a estos movimientos.",
      economic_reason_incomplete_history: "No existe aclaraci\u00f3n exacta para todos los grupos coincidentes.",
      economic_reason_conflicting_evidence: "La evidencia no permite una \u00fanica conclusi\u00f3n sin resolver diferencias.",
      economic_reason_account_not_resolved: "No se pudo demostrar una cuenta concreta con la evidencia recuperada.",
      economic_reason_intent_only: "La intenci\u00f3n registrada no alcanza para comprobar la cuenta espec\u00edfica.",
      economic_reason_owner_disposition: "Falta determinar si el dinero es un retiro definitivo o un importe que se debe devolver.",
      economic_reason_financing_breakdown: "La financiaci\u00f3n est\u00e1 respaldada por datos; falta distinguir capital, intereses y otros cargos antes de confirmar la imputaci\u00f3n total.",
      economic_reason_receipt_requires_manual_accounting: "Anticipo o saldo por cobrar: requiere revisión contable específica.",
      economic_reason_recognition_basis: "Falta comprobar si el cobro cancela un saldo ya contabilizado, es un anticipo o reconoce un ingreso.",
      missing_evidence: "No se encontr\u00f3 evidencia hist\u00f3rica vinculada.",
      relationships: "Relaci\u00f3n registrada",
      history: "Aclaraciones anteriores de los movimientos exactos",
      clarify: "Solo si falta confirmar",
      question: "Para esta {direction} registrada en {account}, \u00bfqu\u00e9 obligaci\u00f3n, ingreso o concepto concreto representa el movimiento?",
      no_account: "una cuenta sin asignar",
      view_detail: "Ver detalle",
      hide_detail: "Ocultar detalle",
      correction_edit: "Editar respuesta",
      correction_answer: "Corrección de la respuesta",
      correction_previous: "Ver respuestas anteriores",
      correction_explanation: "Escribí el dato concreto y pulsá Enter o Guardar y reanalizar. Se conserva la respuesta anterior; no se cambian cuentas, reglas ni movimientos.",
      correction_scope_reusable: "Propósito confirmado para futuros movimientos de esta regla, banco y dirección.",
      correction_scope_selection_only: "La respuesta se guardó solo para esta selección; falta respaldo para reutilizarla en futuros movimientos.",
      receipt_facts_hint: "Si la explicación anterior no permite corroborar el ingreso, verificá estos datos. Si no tenés el respaldo, dejalo en revisión.",
      receipt_facts_recorded: "Datos confirmados del servicio",
      receipt_service_description: "Qué servicio se prestó efectivamente",
      receipt_service_date: "Fecha en que se prestó el servicio",
      receipt_facts_confirm: "Confirmo que se prestó el servicio en esa fecha, que el ingreso no se había contabilizado y que esta aclaración corrige cualquier interpretación anterior incompatible.",
      correction_scope_checkbox: "Recordar este propósito confirmado también para futuros movimientos con el mismo concepto comprobable, regla, cuenta y dirección. No contabiliza nada.",
      correction_save: "Guardar y reanalizar",
      correction_saved: "Respuesta guardada. La ficha se volvió a analizar sin cambiar cuentas ni movimientos.",
      correction_saved_pending: "Respuesta guardada. No se pudo actualizar el análisis; volvé a analizar esta ficha.",
      correction_retry: "Reanalizar esta ficha",
      correction_error: "No se pudo confirmar la corrección. Revisá el resultado antes de intentar de nuevo.",
      correction_evidence_unavailable: "Respuesta guardada: no disponés del desglose. La regla sigue pendiente de esa evidencia; no se contabilizó nada.",
      correction_breakdown_recorded: "Respuesta registrada. Falta el desglose para verificar la cuenta; pod\u00e9s actualizar la respuesta cuando tengas el respaldo. No hace falta responder de nuevo.",
      correction_evidence_hint: "Si no tenés el desglose, respondé No. Podés editar la respuesta cuando lo consigas.",
      correction_incomplete: "Describí el hecho concreto, no solo sí o no.",
      correction_stale: "La respuesta o los movimientos cambiaron. Reanalizá antes de corregir.",
      correction_unchanged: "La respuesta no cambió.",
      correction_followup_title: "Todavía falta confirmar",
      correction_followup_answer: "Responder",
      movements_label: "movimientos",
      followup_owner_disposition: "¿Este dinero fue un retiro definitivo de los socios o un adelanto que tienen que devolver a la empresa? Indicá quién debe devolverlo, si corresponde.",
      followup_missing_purpose: "¿A qué corresponden estos movimientos? Explicá qué pagó o cobró la empresa.",
      followup_recognition_basis: "¿El cobro corresponde a un ingreso por un servicio ya prestado, a un anticipo por un servicio futuro o a la cancelación de un saldo por cobrar previamente contabilizado?",
      followup_financing_breakdown: "¿Tenés el desglose verificable de capital, intereses y otros cargos de cada cuota? Indicá los importes o el documento que los demuestra.",
      followup_split_required: "¿Qué conceptos distintos componen estos movimientos y cuál es el importe de cada uno? Indicá un desglose verificable.",
      correction_refreshed: "Ficha actualizada con la evidencia registrada. No se guardo una nueva respuesta durante este reanalisis.",
    },
    scopedEditHint: 'Podés activar o desactivar esta regla aquí. Para cambiar su alcance, condiciones o cuenta, prepará una regla desde Analizar extracto.',
    title: 'Reglas Bancarias',
    processing: {
      validatingHolder: 'Validando titular de la cuenta...',
      importingStatement: 'Importando estado de cuenta...',
    },
    newRule: 'Nueva Regla',
    aiActions: 'Herramientas IA',
    analyzeStatement: 'Analizar extracto',
    statementAnalysis: {
      existingSubaccountsUnder: "Subcuentas existentes de {parent}",
      useExistingSubaccount: "Usar {code} · {name}",
      createSubaccountInChart: "Crear subcuenta en el plan",
      createSubaccountNote: "Se creará la cuenta {code} · {name} en el plan de cuentas.",
      createSubaccountMovementNote: "Los movimientos no cambian hasta que aceptes la sugerencia en la vista previa.",
      subaccountCreated: "Subcuenta creada: {code} · {name}. No se asignó ningún movimiento.",
      assignBatchOne: "Asignar {code} a 1 movimiento",
      assignBatchMany: "Asignar {code} a {count} movimientos",
      assignBatchPreview: "Solo en la vista previa; no se modifica ningún movimiento guardado.",
      accountWithdrawalMissing: "Entendí que fue un retiro de socio, pero no encontré una cuenta de retiros en el catálogo.",
      accountWithdrawalChoices: "Entendí que fue un retiro de socio. Hay varias cuentas de retiros; elegí la que corresponde en la fila.",
      accountOwnerAdvanceChoices: "Entendí que deben devolver el dinero. Elegí la cuenta por cobrar a socios que corresponda.",
      accountMixedTitle: "Hay movimientos distintos en la selección",
      accountMixedSelection: "Revisá las filas marcadas en rojo. Seleccioná movimientos parecidos o elegí la cuenta en cada fila.",
      accountMixedRow: "Revisar selección",
      accountGroupSuggested: "Mostré la cuenta sugerida en las filas marcadas. Todavía no hay ninguna asignación.",
      accountSuggestedLabel: "Sugerida: {account}",
      accountStartOver: "Cambiar la explicaci\u00f3n",
      accountLookUp: "Sugerir cuentas",
      accountAnswer: "Responder",
      accountInterpretation: "Entendí: {interpretation}",
      accountPreviewMissing: "No encontré una cuenta adecuada en tu plan.",
      accountPreviewNoParent: "No encontré una cuenta adecuada ni una cuenta madre compatible para proponerte una subcuenta.",
      accountPreviewRejected: "La cuenta propuesta no pasó la verificación del plan. No se sugirió ninguna cuenta.",
      accountPreviewUnresolved: "Conservé tu explicación, pero no pude determinar la cuenta. Los movimientos quedan pendientes; no hace falta que repitas lo mismo.",
      relationshipRateLimited: "El proveedor de IA alcanz\u00f3 su l\u00edmite de solicitudes. Tu texto sigue en pantalla. Prob\u00e1 de nuevo en un rato.",
      accountPreviewInvalid: "La IA no devolvió una sugerencia que pueda verificar.",
      accountSubaccountProposal: "Podés crear «{name}» debajo de {code} · {parent}. Todavía no se creó ni se asignó nada.",
      accountPurposeQuestion: "¿Para qué fueron los movimientos marcados?",
      accountUnknownMovement: "Movimiento bancario",
      accountPreviewPrivacy: "Al pedir una sugerencia, la IA recibe la descripción sin referencias, la relación, si fue entrada o salida y los nombres de cuentas. No recibe el importe.",
      accountNoMatch: "No pude sugerir una cuenta. Podés elegirla en cada fila.",
      relationshipTitle: "Identificar entidad",
      identityKindQuestion: "¿{name} es una persona o una empresa?",
      identityPerson: "Persona",
      identityCompany: "Empresa",
      identityCandidateQuestion: "¿La empresa es {name}?",
      identityYes: "Sí",
      identityNo: "No",
      identityPersonQuestion: "¿Quién es {name} para tu empresa?",
      identityCompanyQuestion: "¿A qué se dedica {name} o qué relación tiene con tu empresa?",
      identityCorrectName: "¿Cuál es su nombre comercial público?",
      identityContinue: "Continuar",
      identityUnknownName: "No conozco el nombre",
      identityEdit: "Modificar identificación",
      identityBack: "Volver",
      identitySaveFailed: "No se pudo guardar la identificación. Tu respuesta sigue en pantalla.",
      relationshipQuestion: "Si conocés la relación de {name} con tu empresa, agregá una explicación (opcional).",
      relationshipPrivacy: "Al pulsar Interpretar con IA, el proveedor recibe únicamente conteos, pistas genéricas del extracto, lo que escribas y la información pública que hayas elegido. No se envían importes, nombres privados, descripciones completas ni referencias bancarias del extracto. No incluyas datos sensibles en tu texto.",
      relationshipEvidenceOutgoingAch: "{count} pagos salientes por ACH asociados en el extracto a {name}. La plata salió de tu empresa. El extracto no identifica por sí solo la obligación.",
      publicLookupAnalyzeName: "Identificar {name} y analizar",
      publicLookupAnalyzePrivacy: "Usalo solo si el nombre detectado es comercial y público. Busca ese nombre y analiza las pistas del extracto sin enviar sus descripciones privadas.",
      relationshipManualEntry: "Aportar información o corregir el nombre (opcional)",
      relationshipEvidenceUnknown: "La identidad pública está disponible, pero las pistas del extracto no alcanzan para proponer un motivo específico. Podés aportar tu explicación o consultar la IA.",
      relationshipMemoInterpretation: "El extracto contiene el concepto \"{memo}\" en todos los movimientos seleccionados.",
      relationshipMemoQuestion: "¿Estos movimientos corresponden a \"{memo}\"?",
      relationshipMemoOutgoing: "Tu empresa realiza pagos con el concepto \"{memo}\".",
      relationshipMemoIncoming: "Tu empresa recibe fondos con el concepto \"{memo}\".",
      relationshipHypothesisYes: "Sí, es ese el motivo",
      relationshipHypothesisNo: "No, es otro motivo",
      relationshipHistoryTitle: "Información que ya respondiste",
      relationshipYourAnswer: "Tu respuesta:",
      relationshipRepeatedQuestion: "La IA repitió una pregunta ya respondida. Conservé tu respuesta. Reintentá la interpretación sin volver a escribirla.",
      relationshipMultipleQuestions: "La IA formuló más de una pregunta a la vez. Reintentá; no se guardó ninguna clasificación.",
      relationshipHistoryLimit: "Ya hay varias aclaraciones en esta revisión. Revisá la información o corregí la explicación manualmente.",
      relationshipUseMyAnswer: "Usar mi explicación como propuesta",
      relationshipRetry: "Reintentar interpretación",
      relationshipInterpretation: "Interpretación preliminar",
      relationshipEvidenceTitle: "Lo que muestra el extracto",
      relationshipEvidenceCounts: "{total} movimientos analizados: {debit} salidas, {credit} entradas, {zero} sin importe.",
      relationshipEvidencePayments: "Texto de pago en {count} de {total} movimientos.",
      relationshipEvidenceChannel: "{name}: {count} de {total} movimientos.",
      relationshipEvidenceClue: "Pista de descripción: {name} ({count} de {total}).",
      participantsTitle: "Participantes detectados",
      participantKind: { merchant: "Comercio", transfer: "Nombre de la transferencia", indn: "Nombre asociado (INDN)" },
      participantRuleReference: "Reglas existentes: {count} (referencia, no asignación)",
      relationshipEvidenceLimit: "Son indicios del extracto, no una clasificación; el motivo real se interpreta con la información que confirmes.",
      relationshipEvidenceTooLarge: "Hay demasiados movimientos para una consulta de IA. Elegí un período más corto o escribí una aclaración.",
      publicLookupUseObservedName: "Buscar nombre detectado (si es comercial y público)",
      relationshipChannel: { ach: "ACH", edi: "EDI", wire: "Transferencia bancaria", card: "Mención de tarjeta" },
      relationshipAnalyze: "Interpretar con IA",
      relationshipWorking: "Interpretando…",
      relationshipUnderstood: "Interpretación propuesta:",
      relationshipConfirm: "Confirmar para esta revisión",
      relationshipSharedOwners: "Socios en común",
      relationshipConfirmed: "Confirmado para esta revisión:",
      relationshipUnavailable: "No hay una IA configurada. Tu texto sigue en pantalla.",
      relationshipConfigureAi: "Configurar IA",
      relationshipConfigureAiDescription: "Configurá tu proveedor y modelo. Al cerrar, podrás continuar sin perder tu texto.",
      relationshipFailed: "No pude interpretar la respuesta. Tu texto sigue en pantalla.",
      chooseAccount: "Cuenta contable",
      assign: "Asignar",
      assignedPreview: "Asignada en vista previa",
      suggestRule: "Sugerir regla",
      editSuggestedRule: "Revisá o editá la propuesta. Se guardará inactiva, sin cambiar tus movimientos.",
      identityConfirmed: 'Identidad confirmada:',
      publicLookupWorking: 'Buscando…',
      publicLookupCommercialName: 'Nombre comercial público (opcional)',
      publicLookupCommercialPrivacy: 'Solo se envía lo que escribas acá al buscador. No pongas nombres personales ni datos del banco.',
      publicLookupCommercialSearch: 'Buscar en internet',
      publicLookupNotFound: 'No encontré información confiable.',
      publicLookupCached: "Fuente pública consultada anteriormente. Se reutiliza sin volver a conectar.",
      publicLookupRefresh: "Actualizar búsqueda pública",
      publicLookupRetry: "Reintentar identificación",
      publicLookupUnavailable: 'No pude hacer la búsqueda.',
      publicLookupSource: 'Ver fuente',
      publicLookupSummaryUnavailable: 'Resumen no disponible en español.',
      publicLookupChoose: '¿Cuál coincide?',
      publicLookupNone: 'Ninguna',
      ruleInactiveName: "Regla inactiva: {rule}",
      ruleActiveName: "Regla activa: {rule}",
      ruleAccountNotApplied: "Cuenta de la regla · sin aplicar",
      ruleMatchedOne: "1 coincidencia sin aplicar",
      ruleMatchedCount: "{count} coincidencias sin aplicar",
      ruleDraftMatchedOne: "1 coincidencia inactiva · sin aplicar",
      ruleDraftMatchedCount: "{count} coincidencias inactivas · sin aplicar",
      rulePendingOne: "1 pendiente de asignar",
      rulePendingCount: "{count} pendientes de asignar",
      ruleSavedGroup: 'Regla guardada',
      draftMatch: 'Coincide con regla inactiva · {account} · sin aplicar',
      ruleAlsoEndsWith: 'Y la descripción también debe terminar en:',
      ruleAlsoContains: "Y la descripción también debe contener:",
      ruleSourceExamples: "Movimientos seleccionados: {count}",
      selectPendingHint: "Marcá el movimiento pendiente para sugerir una cuenta y preparar su regla.",
      ruleSelectSimilar: "Marcá movimientos con el mismo patrón bancario para proponer una regla.",
      description: 'Agrupa por entidad y muestra las coincidencias con tus reglas activas. No guarda clasificaciones ni genera asientos.',
      savedAssignment: "Ya asignado",
      savedAssignmentDetail: "Ya asignados ({count}) · Ver detalle",
      savedByAccount: "Desglose por cuenta",
      savedMovementOne: "1 asignado a:",
      savedMovementCount: "{count} asignados a:",
      savedRole: { SOCIO: "Socio", EMPLEADO: "Empleado", PROVEEDOR: "Proveedor", CLIENTE: "Cliente", INQUILINO: "Inquilino", PRESTAMO: "Prestamista", TARJETA_CREDITO: "Emisor de tarjeta" },
      ungrouped: 'Movimientos sin agrupar',
      selectMovement: 'Marcar movimiento del {date}: {description}',
      selectVisibleMovements: "Marcar movimientos visibles",
      selectGroup: 'Marcar todos los movimientos de {group}',
      loading: 'Cargando extracto…',
      error: 'No se pudo cargar el análisis. No se cambió ningún movimiento.',
      empty: 'No hay extractos importados para esta empresa.',
      choose: 'Elegí uno o más extractos',
      selectedOne: '1 extracto seleccionado',
      selectedMany: '{count} extractos seleccionados',
      all: 'Todos los extractos cargados',
      back: 'Volver a reglas',
      total: '{count} movimientos en el extracto',
      totalMultiple: '{count} movimientos en {statements} extractos',
      totalOneBank: '{count} movimientos en el extracto de {banks}',
      totalMultipleBanks: '{count} movimientos en {statements} extractos de {banks}',
      openingBalance: 'Saldo inicial',
      closingBalance: 'Saldo final',
      categorized: 'Ya clasificados',
      suggested: 'Reconocidos por una regla',
      pending: 'Pendientes de revisión',
      conflict: 'Coinciden varias reglas',
      ignored: 'Omitidos',
    },
    editRule: 'Editar Regla',
    ruleName: 'Nombre de Regla',
    condition: 'Condición',
    conditionType: 'Tipo de Condición',
    conditionValue: 'Valor de Condición',
    direction: '¿Aplica a?',
    assignToAccount: 'Asignar a Cuenta',
    debitAccount: 'Cuenta de débito',
    creditAccount: 'Cuenta de crédito',
    priority: 'Prioridad',
    contains: 'Contiene',
    startsWith: 'Comienza con',
    recurringRent: 'Renta recurrente (pagador e inquilino)',
    reviewedVariants: 'Variantes de movimiento revisadas',
    endsWith: 'Termina con',
    equals: 'Igual a',
    amountGreater: 'Monto mayor que',
    amountLess: 'Monto menor que',
    debit: 'Débito',
    credit: 'Crédito',
    anyDirection: 'Ambas',
    confirmDelete: '¿Estás seguro de que deseas eliminar esta regla?',
    noRules: 'No hay reglas de categorización configuradas.',
    applyNoneNothingPending: 'No hay transacciones pendientes: ya están todas categorizadas.',
    applyNoneNoMatch: 'Las reglas activas no coincidieron con ninguna transacción pendiente.',
    rulesDescription: 'Categoriza automáticamente las transacciones bancarias basándose en reglas.',
    applyAll: 'Aplicar Todas',
    applyAllTitle: 'Aplicar Reglas Bancarias',
    applyAllDesc:
      'Aplica todas las reglas activas a las transacciones sin categorizar. Las reglas se procesan en orden de prioridad — la primera coincidencia gana.',
    applyAllCapWarning:
      'Se aplicaron {applied} de {total} transacciones. Quedan {remaining} pendientes de revisión manual.',
    applying: 'Procesando...',
    confirmationRequired: 'Confirmación Requerida',
    reason: 'Motivo',
    readiness: 'Preparación',
    transactionsToProcess: 'Transacciones a procesar',
    matchedRules: 'Reglas coincidentes',
    applyAllReasons: {
      insufficientSample: 'Historial insuficiente',
      readinessNotMet: 'Preparación insuficiente',
      highRisk: 'Riesgo alto',
      conditionsWorsened: 'Las condiciones empeoraron',
      generic: 'Revisión manual requerida',
    },
    applyAllReadiness: {
      ready: 'Preparado',
      notReady: 'No preparado',
      insufficientData: 'Datos insuficientes',
      generic: 'No determinado',
    },
    applyAllConfirmDesc: {
      insufficientHistory:
        'Todavía no hay suficiente historial para aplicar estas reglas automáticamente sin confirmación. Revisá los datos y confirmá si querés continuar.',
      generic: 'Se requiere confirmación manual antes de aplicar estas reglas.',
    },
    policyWarningSuffix: 'Advertencia emitida — aplicando de todas formas',
    applyAllBlocked: 'Operación Bloqueada',
    applyAllBlockedDesc: 'La operación fue bloqueada por la política de enforcement.',
    rulesApplied: 'Reglas aplicadas',
    confidenceHigh: 'Alta',
    confidenceMedium: 'Media',
    confidenceLow: 'Baja',
    ambiguousTxTitle: 'Transacciones ambiguas',
    transaction: 'Transacción',
    applySelectedRule: 'Aplicar',
    ambiguityResolved: 'Ambigüedad resuelta correctamente',
    conflicts: {
      definitionReviewReason:'Una regla requiere corregir su definición. El movimiento no se aplicó.',
      reviewDefinition:'Revisar definición',
      title: 'Reglas en conflicto',
      description:
        'Más de una regla activa coincide con estos movimientos, así que no se aplicaron. Elegí qué regla sigue activa: las demás se desactivan.',
      blockedCount: '{count} movimientos bloqueados por conflicto entre reglas',
      reason: 'El mismo movimiento coincide con más de una regla activa',
      keepActive: 'Dejar activa «{name}»',
      hint: 'Al elegir una regla, las otras se desactivan. No se vuelve a aplicar nada automáticamente.',
    },
    transactionsCategorized: 'transacciones auto-categorizadas',
    appliedBatches: {
      title: 'Aplicaciones recientes',
      description:
        'Cada aplicación se puede deshacer mientras sus movimientos no estén conciliados.',
      ruleLabel: 'Regla',
      appliedAtLabel: 'Cuándo',
      movementsLabel: 'Movimientos',
      unknownRule: 'Regla eliminada',
      undo: 'Deshacer aplicación',
      undoConfirmTitle: 'Deshacer aplicación',
      undoConfirmDesc:
        'Se van a deshacer los movimientos aplicados por la regla "{rule}". Movimientos afectados: {count}.',
      undoConfirmAction: 'Sí, deshacer',
      undoSuccess: 'Aplicación deshecha',
      undoFailed: 'No se pudo deshacer la aplicación',
    },
    autoMatches: 'Auto-coincidencias',
    priorityCritical: 'Crítica',
    priorityHigh: 'Alta',
    priorityMedium: 'Media',
    priorityLow: 'Baja',
    description: 'Descripción',
    conditionPreview: 'Vista Previa',
    conditionPreviewHint: 'Ingresa un valor de condición para previsualizar',
    previewMatches: 'Coincide con {count} movimientos',
    activateConfirmMatches: 'Movimientos a los que se empezará a aplicar:',
    previewNone: 'No coincide con ningún movimiento',
    previewWindow: 'Sobre {count} movimientos sin clasificar (del {from} al {to})',
    previewWindowEmpty: 'No hay movimientos sin clasificar en esta empresa',
    newRuleDesc: 'Crea una nueva regla bancaria para categorizar automáticamente transacciones.',
    editRuleDesc: 'Modifica esta regla bancaria.',
    ruleNamePlaceholder: 'ej., Pago de Renta',
    deleteWarning: 'Esto eliminará permanentemente la regla',
    deleteWarning2: ' Solo se pueden eliminar reglas sin historial. Si ya fue utilizada, desactivala para proteger los registros.',
    historyProtected: 'No se eliminó ninguna regla: hay historial contable ({count} movimientos vinculados actualmente). Desactivá las reglas utilizadas.',
    duplicateRuleError: 'Ya existe una regla con condiciones y dirección idénticas.',
    bulkActivate: "Activar ({count})",
    bulkDeactivate: "Desactivar ({count})",
    bulkActivated: "Reglas activadas: {count}.",
    bulkDeactivated: "Reglas desactivadas: {count}.",
    bulkStatusConfirm: "Solo cambia el estado de estas reglas. No se aplicarán a movimientos existentes.",
    bulkStatusFailed: "No se pudo cambiar el estado de: {names}.",
    deleteSelected: 'Eliminar Seleccionadas',
    confirmBulkDelete: 'Eliminar Reglas Seleccionadas',
    bulkDeleteWarning:
      '¿Estás seguro de que deseas eliminar las {count} reglas seleccionadas? Esta acción no se puede deshacer.',
    selectAllAria: 'Seleccionar todas las reglas',
    selectRuleAria: 'Seleccionar regla {name}',
    toggleActiveAria: 'Activar o desactivar la regla {name}',
    errors: {
      loadFailed: 'Error al cargar reglas',
      loadAccountsFailed: 'Error al cargar cuentas',
      createFailed: 'Error al crear regla',
      updateFailed: 'Error al actualizar regla',
      applyFailed: 'Error al aplicar regla',
      deleteFailed: 'Error al eliminar regla',
      applyAllFailed: 'Error al aplicar todas las reglas',
      resolveFailed: 'Error al resolver ambigüedad',
      bulkDeleteFailed: 'Error al eliminar reglas',
      activationMissing: 'No encontré la regla. Actualizá la lista y volvé a intentarlo.',
      activationConflict: 'La regla cambió o ya está activa. Actualizá la lista y revisá su estado.',
      activationValidation: 'No se pudo activar la regla. Revisá la cuenta bancaria, la cuenta contable y la dirección del movimiento.',
      scopedEditRequiresReview: 'Para cambiar las condiciones o la cuenta de esta regla bancaria, prepará una regla nueva desde Analizar extracto. Aquí sólo podés activar o desactivar.',
      savedInactiveActivationFailed: 'La regla se guardó inactiva. Revisá su estado antes de reintentar la activación.',
      toggleFailed: 'Error al cambiar estado de regla',
      duplicateName: 'Ya existe una regla con este nombre.',
      amountValueMustBeNumber: 'El valor de la condición de monto debe ser un número.',
      bifurcatedAccountsIncomplete:
        'Indica la cuenta de débito y la de crédito que necesita la dirección de la regla, o limpia el par y usa la cuenta única.',
      anyDirectionNeedsTwoAccounts:
        'La opción «Ambas» necesita una cuenta de débito y una de crédito. Elegí una dirección específica o indicá las dos cuentas.',
      accountNormalBalanceMismatchDebit:
        'La cuenta elegida tiene saldo normal de crédito y no sirve para movimientos de débito. Elegí una cuenta de naturaleza débito o cambiá la dirección a crédito.',
      accountNormalBalanceMismatchCredit:
        'La cuenta elegida tiene saldo normal de débito y no sirve para movimientos de crédito. Elegí una cuenta de naturaleza crédito o cambiá la dirección a débito.',
    },
  },
  reconciliation: {
    report: {
      title: "Información bancaria para revisión contable",
      subtitle: "Organiza los movimientos y prepara información de trabajo para la contadora.",
      statementPeriod: "Período de los extractos",
      opening: "Saldo inicial de los extractos seleccionados",
      statementCount: "{count} resúmenes seleccionados",
      importedCount: "{count} movimientos importados en esta cuenta",
      noStatements: "Todavía no hay extractos importados para determinar un período.",
      importDateHelp: "La fecha de carga no cambia el período de los extractos. Puedes importarlos en cualquier momento.",
      listScope: "Preparación del listado filtrado: {count} movimientos",
      unclassified: "Sin clasificación guardada: {count}",
      unposted: "Sin asiento vinculado: {count}",
      reviewHelp: "Informe de trabajo para revisión de la contadora: no es una presentación oficial ni acredita aprobación contable.",
      cutoff: "Fecha de corte: {date}",
      noCutoff: "sin límite de fecha",
      bookHelp: "Solo asientos contabilizados. Los asientos posteriores al corte no se incluyen; importar no contabiliza los movimientos.",
      differenceHelp: "Una diferencia no implica por sí sola un error de importación. Revisa los cortes y los movimientos sin asiento; no crees ajustes solo para llevarla a cero.",
      differentCutoffs: "Los saldos tienen fechas de corte distintas. El filtro Hasta cambia el corte contable, no el cierre del extracto bancario.",
      pendingReview: "Revisión interna pendiente",
      pendingReviewHelp: "Revisión interna pendiente: operaciones que necesitan aprobación dentro del sistema. No son lo mismo que los asientos en borrador.",
      statusHelp: "Los contadores de conciliación corresponden a toda la cuenta. Conciliar o aprobar una revisión interna no equivale a la aprobación de la contadora.",
      counterpart: "Contrapartida del movimiento",
      counterpartHelp: "La cuenta de cada fila clasifica el movimiento; no cambia el vínculo contable de la cuenta bancaria.",
      from: "Desde (movimientos)",
      until: "Hasta (movimientos)",
      statementFilter: "Extractos para el control",
      postingOn: "Al confirmar se solicitarán asientos publicados sólo para los movimientos sin asiento vinculado. Los borradores existentes se conservan; cambiar esta opción por sí solo no crea asientos.",
      postingOff: "No se solicitarán asientos nuevos al confirmar. Esta opción no elimina los existentes.",
      exportWorking: "Exportar informe de trabajo",
      exportHelp: "Descarga TXT del listado filtrado y los saldos mostrados. No es un informe anual firmado ni una presentación oficial.",
      adjustmentHelp: "Un ajuste modifica la contabilidad. No es necesario para importar ni para descargar el informe de trabajo.",
    },
    title: 'Conciliación Bancaria',
    selectAccount: 'Seleccionar Cuenta Bancaria',
    selectPeriod: 'Seleccionar Período',
    statementBalance: 'Saldo según Banco',
    bookBalance: 'Saldo según Libros',
    difference: 'Diferencia',
    reconciled: 'Conciliado',
    unreconciled: 'Sin conciliar',
    cleared: 'Cubierto',
    startReconciliation: 'Iniciar Conciliación',
    finishReconciliation: 'Finalizar Conciliación',
    cancelReconciliation: 'Cancelar Conciliación',
    autoMatch: 'Conciliar automáticamente',
    progressTitle: 'Estado de los movimientos',
    progressOfTotal: '{count} de {total}',
    progressHelp: 'Clasificar, contabilizar y conciliar son pasos distintos. Revisá las coincidencias antes de confirmar la conciliación automática.',
    progressClassified: 'Con cuenta asignada',
    progressDraft: 'Con asiento en borrador',
    progressReviewDrafts: 'Revisar borradores',
    progressPosted: 'Con asiento contabilizado',
    progressAllReconciled: 'No quedan movimientos por conciliar.',
    progressPreviewPending: 'Vista previa de coincidencias pendiente.',
    progressNoMatches: 'En este momento no hay movimientos para conciliar automáticamente.',
    progressMatches: '{count} movimientos pueden emparejarse en toda esta cuenta bancaria.',
    progressDraftHelp: 'Los asientos en borrador no afectan el saldo de libros y no se publican al emparejar. No se duplican los asientos existentes.',
    transactionsToReconcile: 'Transacciones por Conciliar',
    noTransactions: 'No hay transacciones por conciliar.',
    reconcileSuccess: 'Conciliación completada exitosamente.',
    autoMatchError: 'Error al emparejar automáticamente',
    networkError: 'Error de red al emparejar',
    mustMatch: 'Los saldos del banco y libros deben coincidir para finalizar la conciliación.',
    reconciliationSubtitle: 'Concilia transacciones bancarias con tus registros contables.',
    exportReport: 'Exportar Reporte',
    noAccounts: 'No hay cuentas bancarias disponibles.',
    selectAccountToStart: 'Selecciona una cuenta bancaria para iniciar la conciliación.',
    selectGlAccount: 'Seleccionar Cuenta Contable',
    matchedRule: 'Regla Coincidente',
    glAccount: 'Cuenta Contable',
    depositsCredits: 'Depósitos / Abonos',
    paymentsDebits: 'Pagos / Cargos',
    total: 'Total',
    selectAll: 'Seleccionar Todo',
    deselectAll: 'Deseleccionar Todo',
    reconcileSelected: 'Conciliar Seleccionados',
    autoMatchTitle: 'Conciliar automáticamente',
    autoMatchDesc:
      'Busca coincidencias de movimientos sin conciliar en toda la cuenta bancaria por reglas o por importe y fecha. Al confirmar se marcarán como conciliadas las coincidencias válidas. Los asientos ya vinculados se conservan.',
    transactionsMatched: 'transacciones emparejadas',
    stillUnmatched: 'transacciones sin emparejar',
    confirmReconcile: 'Confirmar Conciliación',
    confirmReconcileDesc:
      'Marcar {count} transacción(es) seleccionada(s) como conciliadas. Esta acción actualizará su estado a conciliado.',
    transactionsReconciled: 'transacciones conciliadas',
    // Nuevas funciones
    showReconciled: 'Mostrar Conciliadas',
    showUnreconciled: 'Mostrar Sin Conciliar',
    showAll: 'Mostrar Todas',
    searchPlaceholder: 'Buscar por descripción o referencia...',
    filterByDate: 'Filtrar por Fecha',
    filterByStatement: 'Filtrar por Estado de Cuenta',
    allStatements: 'Todos los Estados',
    unreconcileSelected: 'Desconciliar Seleccionados',
    confirmUnreconcile: 'Confirmar Deshacer Conciliación',
    confirmUnreconcileDesc:
      'Eliminar el estado de conciliación de {count} transacción(es). Esto no eliminará los asientos contables creados.',
    transactionsUnreconciled: 'transacciones desconciliadas',
    createAdjustment: 'Crear Ajuste',
    adjustmentTitle: 'Ajuste de Conciliación',
    adjustmentDesc:
      'Crear un asiento contable para ajustar el saldo de libros y conciliar la diferencia.',
    adjustmentDate: 'Fecha',
    adjustmentDescription: 'Descripción',
    adjustmentDebitAccount: 'Cuenta Débito',
    adjustmentCreditAccount: 'Cuenta Crédito',
    adjustmentAmount: 'Monto',
    adjustmentNotes: 'Notas (opcional)',
    adjustmentCreated: 'Asiento de ajuste creado exitosamente',
    createJournalEntries: 'Crear Asientos Contables',
    createJournalEntriesDesc:
      'Crear automáticamente asientos contables publicados por cada transacción conciliada.',
    startPeriod: 'Iniciar Período',
    completePeriod: 'Finalizar Período',
    cancelPeriod: 'Cancelar Período',
    periodActive: 'Período de conciliación activo',
    periodStarted: 'Período iniciado el {date}',
    periodCompleted: 'Completado el {date} por {user}',
    periodTransactions: 'Transacciones en este período',
    splitTransaction: 'Distribuir Transacción',
    splitTransactionDesc: 'Divide el monto de {amount} en múltiples cuentas.',
    addSplit: 'Agregar Distribución',
    confirmSplit: 'Confirmar Distribución',
    totalSplit: 'Total Distribuido',
    pendingDifference: 'Diferencia Pendiente',
    noOpenPeriod: 'No hay período de conciliación activo',
    history: 'Historial',
    historyTitle: 'Historial de Conciliación',
    noHistory: 'No se encontró historial de conciliación.',
    startedBy: 'Iniciado por',
    periodStatus: 'Estado',
    periodOpen: 'Abierto',
    periodCompletedStatus: 'Completado',
    periodCancelled: 'Cancelado',
    matchedByRule: 'Emparejado por Regla',
    matchedByAmount: 'Emparejado por Monto',
    amountMatch: 'Emparejamiento por Monto',
    duplicatesSkipped: 'duplicados omitidos',
    endDateFrom: 'a',
    approveSuccess: 'Transacción aprobada exitosamente',
    rejectSuccess: 'Transacción rechazada y movida a cuenta puente',
    approveError: 'Error al aprobar la transacción',
    rejectError: 'Error al rechazar la transacción',
    errorLoadingData: 'Error cargando configuración o datos.',
    bankBalance: '{name} — Saldo Banco: ${balance}',
    openPeriod: 'Período Abierto',
    closedPeriod: 'Período Cerrado / Bloqueado',
    selectedStatus: 'Seleccionados: {txCount} transacciones | {jeCount} asiento contable',
    linking: 'Vinculando...',
    linkButton: 'Vincular',
  },
  installation: {
    title: 'Asistente de instalación',
    intro: 'Un paso a la vez, sin conocimientos técnicos.',
    steps: {
      welcome: 'Bienvenida',
      business: 'Tus datos',
      accounting: 'Inicio contable',
      email: 'Correo',
      review: 'Revisión',
    },
    welcome: 'Todo comienza por acá',
    welcomeBody:
      'Vamos a preparar tu empresa y confirmar tu correo antes de crear el acceso al sistema.',
    local:
      'La aplicación y tus datos contables quedan en esta PC. El servicio de correo confirma y recupera el acceso, y registra una sola activación por instalación autorizada.',
    business: 'Nombre legal de tu empresa',
    currency: 'Moneda de trabajo',
    bank: 'Los saldos bancarios se incorporan al importar cada estado de cuenta. No se interpreta un saldo faltante como cero.',
    fiscal: '¿Cuándo empieza tu ejercicio contable?',
    year: 'Año de inicio del ejercicio',
    month: 'Mes de inicio del ejercicio',
    period: 'Tipo de período contable',
    calendar: 'Calendario natural',
    custom: 'Meses personalizados',
    weeks: 'Semanas 52/53',
    admin: 'Tu acceso al sistema',
    first: 'Nombre',
    last: 'Apellido',
    email: 'Correo electrónico',
    password: 'Contraseña',
    confirm: 'Confirmar contraseña',
    passwordHelp: 'Usá al menos 8 caracteres. La contraseña no se guarda en este navegador.',
    review: 'Revisá tus datos',
    before:
      'Primero confirmaremos el correo. La empresa y el acceso se crearán solo cuando se acepte el código.',
    code: 'Código de verificación',
    delivered: 'El servicio aceptó el envío. Revisá tu bandeja de entrada y correo no deseado.',
    mailFailed:
      'No se pudo enviar el correo. Revisá la configuración de correo antes de reintentar.',
    resendNote: 'Se solicitó un nuevo código. Esto no confirma que el correo haya llegado.',
    start: 'Comenzar',
    next: 'Continuar',
    back: 'Volver',
    reviewButton: 'Revisar',
    send: 'Enviar código',
    verify: 'Verificar y completar',
    resend: 'Solicitar otro código',
    retry: 'Reintentar configuración',
    busy: 'Procesando…',
    error:
      'No se pudo completar la operación. Revisá los datos e intentá nuevamente.',
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
    showConfirmation: 'Mostrar confirmación de contraseña',
    hideConfirmation: 'Ocultar confirmación de contraseña',
    mismatch: 'Las contraseñas no coinciden.',
    complete: 'Configuración completada',
    ready: 'Los datos guardados fueron confirmados por el sistema.',
  },
  budget: {
    loading: 'Cargando análisis presupuestal...',
    varianceTitle: 'Análisis de Varianza: {period}',
    budgetLabel: 'Presupuesto',
    actualLabel: 'Real',
    varianceLabel: 'Varianza',
  },
  reports: {
    accountantHandoff: 'Informe para contabilidad',
    accountantScope: 'Usa las fechas elegidas y todas las cuentas bancarias de esta empresa. No envía el informe a nadie.',
    accountantDescriptions: 'Incluir descripciones (pueden contener datos personales)',
    accountantCsv: 'Descargar informe CSV',
    accountantPrint: 'Abrir para imprimir / guardar PDF',
    title: 'Reportes',
    exportModalTitle: 'Exportar Reportes Financieros',
    balanceSheet: 'Balance General',
    incomeStatement: 'Estado de Resultados',
    trialBalance: 'Balanza de Comprobación',
    generalLedger: 'Libro Mayor',
    cashFlow: 'Estado de Flujo de Efectivo',
    transactionListing: 'Listado de Transacciones',
    reconciliationSummary: 'Transacciones Pendientes',
    selectReport: 'Seleccionar Reporte',
    asOf: 'Al',
    asOfDate: 'Fecha al',
    from: 'Desde',
    to: 'Hasta',
    dateRange: 'Rango de Fechas',
    generate: 'Generar',
    print: 'Imprimir',
    pdf: 'Exportar PDF',
    csv: 'Exportar CSV',
    excel: 'Exportar Excel',
    assets: 'Activos',
    liabilities: 'Pasivos',
    equity: 'Capital',
    revenue: 'Ingresos',
    expenses: 'Gastos',
    netIncome: 'Utilidad Neta',
    totalDebits: 'Total Cargos',
    totalCredits: 'Total Abonos',
    net: 'Neto',
    comparative: 'Comparativo',
    noData: 'No hay datos disponibles para el período seleccionado.',
    accountCode: 'Código de Cuenta',
    accountName: 'Nombre de Cuenta',
    accountType: 'Tipo de Cuenta',
    debit: 'Cargo',
    credit: 'Abono',
    netBalance: 'Saldo Neto',
    bankAccount: 'Cuenta Bancaria',
    selectBankAccount: 'Seleccionar Cuenta Bancaria',
    reconciledCount: 'Conciliados',
    unreconciledCount: 'Sin Conciliar',
    reconciledPercentage: '% Conciliado',
    totalTransactions: 'Total de Transacciones',
    reconciledTotal: 'Total Conciliado',
    unreconciledTotal: 'Total Sin Conciliar',
    glAccountFilter: 'Cuenta Contable',
    allAccounts: 'Todas las Cuentas',
    page: 'Página',
    of: 'de',
    showing: 'Mostrando',
    entries: 'registros',
    noReconciledData: 'No hay datos de conciliación disponibles.',
    exportSuccess: 'Reporte exportado exitosamente.',
    generating: 'Generando reporte...',
    exportModalDescription:
      'Genera balances contables con huella de integridad en CSV, o abrí la vista de impresión del navegador para guardarlos como PDF.',
    reportType: 'Reporte',
    reportTypePlaceholder: 'Seleccionar reporte',
    incomeStatementPL: 'Estado de Resultados (P&L)',
    format: 'Formato',
    formatPlaceholder: 'Seleccionar formato',
    formatCsv: 'CSV (Con hash SHA-256)',
    formatPrint: 'Imprimir / Guardar como PDF',
    internalUseOnly: 'USO INTERNO ÚNICAMENTE',
    draftDisclaimer:
      'Documento de borrador interno. No está firmado digitalmente y no es válido para presentación oficial ante entidades de impuestos o gubernamentales.',
    exporting: 'Exportando...',
    exportReport: 'Exportar Reporte',
  },
  knowledgeEngine: {
    title: 'Motor de Conocimiento',
    subtitle: 'Revisá y controlá lo que el sistema aprendió.',
    conflictsTitle: 'Conflictos de clasificación',
    conflictsDescription:
      'Conflictos deterministas pendientes. Resolvelos y rehabilitá el conocimiento afectado explícitamente.',
    generalizationTitle: 'Generalización estructural',
    generalizationDescription:
      'Descubrí patrones estructurales desde las observaciones acumuladas y autorizalos explícitamente.',
  },
  settings: {
    title: 'Configuración',
    company: 'Empresa',
    companyInfo: 'Información de la Empresa',
    dateFormat: 'Formato de fecha',
    dateFormatDescription: 'Preferencia visual de esta empresa. No modifica las fechas existentes.',
    dateFormatMDY: 'Mes / día / año',
    dateFormatDMY: 'Día / mes / año',
    dateFormatISO: 'Año / mes / día (ISO)',
    dateFormatSaved: 'Formato de fecha guardado',
    legalName: 'Razón Social',
    taxId: 'RFC / NIT',
    address: 'Dirección',
    phone: 'Teléfono',
    email: 'Correo Electrónico',
    logo: 'Logotipo',
    fiscalYear: 'Año Fiscal',
    fiscalPeriods: 'Períodos Fiscales',
    addPeriod: 'Agregar Período',
    periodName: 'Nombre del Período',
    startDate: 'Fecha de Inicio',
    endDate: 'Fecha de Fin',
    lockPeriod: 'Cerrar Período',
    unlockPeriod: 'Abrir Período',
    locked: 'Cerrado',
    unlocked: 'Abierto',
    users: 'Usuarios',
    inviteUser: 'Invitar Usuario',
    userRole: 'Rol',
    removeUser: 'Eliminar Usuario',
    general: 'General',
    language: 'Idioma',
    theme: 'Tema',
    light: 'Claro',
    dark: 'Oscuro',
    system: 'Predeterminado del sistema',
    dangerZone: 'Zona de Peligro',
    deleteCompany: 'Eliminar Empresa',
    deleteCompanyWarning:
      'Esta acción no se puede deshacer. Todos los datos serán eliminados permanentemente.',
    saveSuccess: 'Configuración guardada exitosamente.',
    saveError: 'Ocurrió un error al guardar.',
    profileUpdated: 'Perfil de usuario actualizado con éxito.',
    nameRequired: 'Nombre y Apellido son requeridos.',
    changePassword: 'Cambiar Contraseña',
    currentPassword: 'Contraseña Actual',
    newPassword: 'Nueva Contraseña',
    confirmPassword: 'Confirmar Nueva Contraseña',
    passwordChanged: 'Contraseña cambiada exitosamente.',
    passwordMinLength: 'La contraseña debe tener al menos 8 caracteres.',
    passwordMismatch: 'Las nuevas contraseñas no coinciden.',
    wrongPassword: 'La contraseña actual es incorrecta.',
    userProfile: 'Perfil de Usuario',
    userProfileTooltip: 'Datos personales y contraseña de tu acceso',
    companyDataTooltip: "Datos legales, fiscales y preferencias de fecha de la empresa",
    userManagementTooltip: 'Creá y administrá las cuentas del equipo',
    rolesPermissionsTooltip: 'Permisos y niveles de acceso de cada usuario',
    modulesTabTooltip: 'Activá o desactivá las funcionalidades del sistema',
    entityManagementTooltip: "Entidades conocidas, relaciones guardadas y grupos pendientes de identificar",
    knowledgeEngineTooltip: 'Aprendizaje automático de tu contabilidad',
    fiscalPeriodsTabTooltip: 'Ejercicios y períodos contables',
    systemBackupTooltip: 'Copias de seguridad y restauración',
    diagnosticsTabTooltip: 'Estado y salud del sistema',
    aiConfigTabTooltip: "Seleccionar, verificar y activar IA local disponible o proveedor externo",
    memberCount: 'Miembros',
    accountCount: 'Cuentas Contables',
    periodCount: 'Períodos Fiscales',
    deactivateAccount: 'Desactivar Cuenta',
    deactivateWarning: 'Desactivar tu cuenta eliminará el acceso. Puedes reactivarla después.',
    deactivateConfirm: '¿Estás seguro de que deseas desactivar tu cuenta?',
    companyUpdated: 'Información de la empresa actualizada exitosamente.',
    saving: 'Guardando...',
    systemTitle: 'Configuración del Sistema',
    systemSubtitle: 'Preferencias, seguridad y administración para {company}',
    companyData: 'Datos de la Empresa',
    userManagement: 'Gestión de Usuarios',
    rolesPermissions: 'Roles y Permisos',
    knowledgeEngine: 'Motor de Conocimiento',
    fiscalPeriodsTab: 'Periodos Fiscales',
    systemBackup: 'Respaldos del Sistema',
    aiRuleGenerator: 'Generador de Reglas IA',
    entityFirstMode: 'Modo Entidad Primero',
    entityFirstDesc:
      'Priorizar entidades sobre patrones: evita falsos match cuando un socio aparece como INDN: en transacciones de comercios (ej: AMEX + SOCIO).',
    diagnosticsTab: 'Diagnóstico',
    aiConfigTab: 'Configuración IA',
    modulesTab: 'Módulos',
    modules: {
      description: 'Activa o desactiva los módulos comerciales de esta empresa.',
      dependsOn: 'Depende de',
      enabled: 'Habilitado',
      disabled: 'Deshabilitado',
      readOnly: 'Sólo los administradores de la empresa pueden modificar los módulos.',
      missingDependency: 'Dependencia faltante',
      activationError: 'No se pudo actualizar el módulo',
      status: {
        AVAILABLE: 'AVAILABLE',
        PARTIAL: 'PARTIAL',
        UNAVAILABLE: 'UNAVAILABLE',
      },
      statusDescription: {
        AVAILABLE: 'Implementación completa',
        PARTIAL: 'Implementación parcial',
        UNAVAILABLE: 'No disponible aún',
      },
      reason: {
        EFFECTIVE_ENABLED: 'Activo',
        NOT_CONFIGURED: 'Sin configurar',
        COMMERCIALLY_DISABLED: 'Deshabilitado',
        IMPLEMENTATION_UNAVAILABLE: 'No disponible aún',
        MISSING_DEPENDENCY: 'Configurado, pero no activo por una dependencia faltante',
      },
    },
    backup: {
      createBackup: 'Crear Respaldo',
      createBackupDesc: 'Genera una copia de seguridad completa de todos los datos de la empresa.',
      creating: 'Creando respaldo...',
      backupCreated: 'Respaldo creado exitosamente',
      backupFailed: 'Error al crear el respaldo',
      restoreBackup: 'Restaurar Respaldo',
      restoreBackupDesc: 'Restaura los datos desde un archivo de respaldo previo.',
      restoreWarning:
        'ADVERTENCIA: Esto reemplazará todos los datos actuales. Esta acción no se puede deshacer.',
      selectFile: 'Seleccionar archivo de respaldo',
      restoring: 'Restaurando...',
      restoreSuccess: 'Respaldo restaurado exitosamente',
      restoreFailed: 'Error al restaurar el respaldo',
      backupHistory: 'Historial de Respaldos',
      noBackups: 'No hay respaldos anteriores.',
      tooltipCompany: 'Empresa',
      tooltipCreatedBy: 'Creado por',
      tooltipCreatedByUnknown: 'Usuario no disponible',
      tooltipWhen: 'Fecha y hora',
      tooltipWhere: 'Ubicación en disco',
      tooltipWhereUnknown: 'No registrada',
      unreadableBackupsTitle: 'Algunos respaldos no se pueden leer',
      unreadableBackupsDesc:
        'Estos archivos se conservan sin cambios en el disco, pero no se pueden listar, descargar ni restaurar hasta corregir la causa.',
      catalogUnverifiedTitle: 'Respaldo creado, con una advertencia de almacenamiento',
      catalogUnverifiedDesc:
        'Al menos un archivo de respaldo guardado no se pudo leer, así que se omitieron el índice de respaldos y la limpieza de retención. Tu nuevo respaldo quedó guardado y listado; ningún archivo existente se modificó ni se eliminó.',
      download: 'Descargar',
      date: 'Fecha',
      size: 'Tamaño',
      type: 'Tipo',
      manual: 'Manual',
      automatic: 'Automático',
      databasePersistent: 'Base de datos persistente',
      persistentDesc: 'Tus datos están almacenados de forma permanente.',
      recordsIncluded: 'Registros incluidos',
      deleteConfirm: '¿Estás seguro de que deseas eliminar este respaldo?',
      deleteSuccess: 'Respaldo eliminado',
      deleteFailed: 'Error al eliminar el respaldo',
      restoredCounts: 'Registros restaurados',
      dragDrop: 'Arrastra y suelta un archivo de respaldo aquí, o haz clic para seleccionar',
      supportedFormats: 'Formato soportado: .json (respaldo de AccountExpress)',
      recoveryPasswordLabel: 'Contraseña del propietario',
      recoveryPasswordHint:
        'El respaldo se protege con la contraseña del superadministrador original. Sin ella no se puede recuperar en otra máquina.',
      recoveryPasswordRequired: 'Ingresá la contraseña del propietario para crear el respaldo.',
      records: 'registros',
      confirmRestore: 'Confirmar Restauración',
      confirmRestoreDesc:
        'Esto reemplazará permanentemente TODOS los datos actuales con el respaldo. Esta acción no se puede deshacer.',
      lastBackup: 'Último respaldo',
      noRecords: 'Sin registros',
      errorInvalidFile:
        'Archivo de respaldo inválido. Selecciona un respaldo válido de AccountExpress.',
      errorCompanyIdMismatch: 'Este respaldo pertenece a una empresa diferente.',
      portableDetected: 'Archivo de recuperación del propietario detectado',
      portableDesc:
        'Este archivo es un respaldo cifrado del propietario. La contraseña, el email del propietario y el nombre exacto de la empresa abren el archivo, y el sistema envía un código de confirmación al email registrado en el respaldo.',
      portableActiveCompanyNotice:
        'Esta restauración reemplaza los datos de la empresa activa. Si el archivo pertenece a otra empresa, el sistema lo rechaza antes de enviar cualquier código.',
      portableOwnerEmailLabel: 'Email del propietario registrado en el respaldo',
      portableCompanyNameLabel: 'Nombre de la empresa tal como estaba en el respaldo',
      portableOwnerPasswordLabel: 'Contraseña del propietario',
      portableSendCode: 'Enviar código de confirmación',
      portableCodeLabel: 'Código recibido por email',
      portableRestore: 'Restaurar desde este archivo',
      portableCodeSent: 'Te enviamos un código al email del propietario registrado en el respaldo.',
      portableRestoreSuccess: 'Información restaurada para la empresa activa',
      portableRestoreFailed: 'No se pudo restaurar el respaldo portable',
      portableIdentityMismatch:
        'La sesión iniciada no es la del propietario registrado en este respaldo. Iniciá sesión con ese email y volvé a intentar.',
      portableActiveCompanyMismatch:
        'Este respaldo pertenece a otra empresa, no a la empresa activa. Activá esa empresa y volvé a intentar desde Configuración → Respaldos del Sistema, o agregalo desde Administración de Empresas.',
      portableCompanyExists:
        'Este sistema ya tiene esa empresa. Restaurá sus datos desde Configuración → Respaldos del Sistema en lugar de agregarla otra vez.',
      portableCompanyNotFound: 'La empresa destino de esta restauración no existe en este sistema.',
    },
    aiRules: {
      title: 'Generador de Reglas IA',
      subtitle: 'Patrones detectados automáticamente usando IA local',
      created: 'creadas',
      noPatterns: 'No se encontraron patrones repetitivos para sugerir reglas.',
      scanTransactions: 'Escanear Transacciones',
      scanning: 'Escaneando transacciones...',
      scanComplete: 'Escaneo completado',
      saveRule: 'Guardar Regla',
      saveAllRules: 'Guardar Todas',
      patternFound: 'Patrón encontrado',
      occurrences: 'ocurrencias',
      suggestedAccount: 'Cuenta sugerida',
      selectCompanyFirst: 'Selecciona una empresa para comenzar.',
      conversationalDescription:
        'El asistente detectará entidades recurrentes y te preguntará en lenguaje natural cómo clasificarlas.',
    },
    diag: {
      title: 'Diagnóstico del Sistema',
      runDiagnostic: 'Ejecutar Diagnóstico',
      running: 'Ejecutando...',
      database: 'Base de Datos',
      accounts: 'Cuentas Contables',
      journalEntries: 'Libro Mayor',
      bankAccounts: 'Cuentas Bancarias',
      bankRules: 'Reglas Bancarias',
      transactions: 'Transacciones',
      system: 'Sistema',
      status: 'Estado',
      connected: 'Conectado',
      size: 'Tamaño',
      tables: 'Tablas',
      total: 'Total',
      active: 'Activos',
      posted: 'Registrados',
      draft: 'Borradores',
      reconciled: 'Conciliadas',
      unreconciled: 'Sin conciliar',
      uptime: 'Tiempo activo',
      version: 'Versión',
      allChecksPassed: 'Todos los chequeos pasaron correctamente',
      issuesFound: 'Se encontraron {count} problemas',
    },
    roles: {
      title: 'Roles y Permisos',
      superAdmin: 'Super Administrador',
      superAdminDesc: 'Acceso total a todas las empresas y funciones del sistema.',
      companyAdmin: 'Administrador de Empresa',
      companyAdminDesc: 'Acceso completo a una empresa específica y sus datos.',
      permissions: 'Permisos',
    },
    companies: {
      title: 'Gestión de Empresas',
      newCompany: 'Nueva Empresa',
      ein: 'EIN',
      contact: 'Contacto',
      status: 'Estado',
      actions: 'Acciones',
      active: 'ACTIVA',
      inactive: 'INACTIVA',
      createCompany: 'Crear Empresa',
      companyCreated: 'Empresa creada exitosamente',
    },
    companyProfile: {
      corporateLogo: 'Logo Corporativo',
      logoPreview: 'Vista Previa del Logo',
      changeLogo: 'Cambiar',
      removeLogo: 'Eliminar logo',
      logoFormats: 'Formatos: PNG, JPG, SVG. Máximo 1MB.',
      streetAddress: 'Dirección (Calle y Número)',
      suiteUnit: 'Suite / Oficina / Unidad (Opcional)',
      suitePlaceholder: 'Apt 2B',
      city: 'Ciudad / Localidad',
      cityPlaceholder: 'Miami',
      state: 'Estado',
      selectState: 'Seleccione Estado',
      zipCode: 'Código Postal (ZIP Code)',
      zipPlaceholder: '33101',
      registeredAddress: 'Dirección Fiscal Registrada (EE.UU.)',
      noAddressRegistered: 'Ninguna dirección registrada',
      invalidAddress: 'Datos de dirección inválidos',
      errors: {
        streetLine1: 'La calle es requerida.',
        city: 'La ciudad es requerida.',
        state: 'El estado es requerido (debe ser de 2 letras).',
        zipCode: 'Código Postal (ZIP) inválido.',
        phone: 'Número de teléfono de EE.UU. inválido.',
      },
    },
    periods: {
      addPeriod: 'Agregar Período',
      periodName: 'Nombre del Período',
      startDate: 'Fecha de Inicio',
      endDate: 'Fecha de Fin',
      locked: 'Cerrado',
      unlocked: 'Abierto',
      lockPeriod: 'Cerrar Período',
      unlockPeriod: 'Abrir Período',
      confirmLock: '¿Cerrar este período?',
      confirmLockDesc:
        'No se podrán crear ni modificar asientos en este período. Esta acción es irreversible.',
      noPeriods: 'No hay períodos fiscales configurados.',
      periodCreated: 'Período creado exitosamente',
      closingAccountPlaceholder: 'Ej. 3000',
      periodNamePlaceholder: 'Ej., Enero 2025',
      lockWarning:
        'ADVERTENCIA: Esta acción es irreversible. No se podrá volver a abrir este período.',
    },
  },
  exportData: {
    title: 'Exportar Datos',
    subtitle: 'Exporta tus datos contables para tu contador o CPA.',
    selectFormat: 'Seleccionar Formato',
    selectModule: 'Seleccionar Módulo',
    accounts: 'Plan de Cuentas',
    journalEntries: 'Libro Mayor',
    bankTransactions: 'Transacciones Bancarias',
    reports: 'Reportes',
    csv: 'CSV',
    excel: 'Excel',
    pdf: 'PDF',
    export: 'Exportar',
    downloading: 'Descargando...',
    exportSuccess: 'Exportación completada exitosamente.',
    trialBalance: 'Balanza de Comprobación',
    generalLedger: 'Libro Mayor',
    transactionDetail: 'Detalle de Transacciones',
    reconciliationReport: 'Reporte de Conciliación',
    allData: 'Todos los Datos de la Empresa',
    trialBalanceDesc:
      'Balanza de comprobación completa con todos los saldos de cuentas a una fecha seleccionada.',
    generalLedgerDesc:
      'Asientos del libro mayor detallados con todas las líneas de cargo/abono para un rango de fechas.',
    transactionDetailDesc: 'Líneas de transacción individuales con códigos de cuenta y montos.',
    reconciliationReportDesc:
      'Estado de conciliación bancaria mostrando transacciones conciliadas vs sin conciliar.',
    allDataDesc:
      'Exportación completa de todos los datos de la empresa incluyendo cuentas, libro mayor y transacciones.',
    recentExports: 'Exportaciones Recientes',
    noRecentExports: 'No hay exportaciones recientes.',
    format: 'Formato',
    dateRange: 'Rango de Fechas',
    startDate: 'Fecha de Inicio',
    endDate: 'Fecha de Fin',
    asOf: 'Fecha al',
    selectBankAccount: 'Seleccionar Cuenta Bancaria',
    exportStarted: 'Exportación iniciada. Tu descarga comenzará en breve.',
    failedToExport: 'Error al iniciar la exportación.',
  },
  users: {
    title: 'Usuarios',
    newUser: 'Nuevo Usuario',
    editUser: 'Editar Usuario',
    deleteUser: 'Eliminar Usuario',
    role: 'Rol',
    superAdmin: 'Super Administrador',
    companyAdmin: 'Administrador de Empresa',
    lastActive: 'Última Actividad',
    joinedAt: 'Fecha de Registro',
    confirmDelete: '¿Estás seguro de que deseas eliminar este usuario?',
    inviteUser: 'Invitar Usuario',
    inviteTitle: 'Invitar Nuevo Usuario',
    inviteDesc: 'Crea un nuevo usuario y agrégalo a esta empresa.',
    userCreated: 'Usuario creado exitosamente.',
    email: 'Correo Electrónico',
    firstName: 'Nombre',
    lastName: 'Apellido',
    password: 'Contraseña',
    noUsers: 'No se encontraron usuarios.',
    status: 'Estado',
    active: 'Activo',
    inactive: 'Inactivo',
    accessDenied: 'Solo los administradores pueden gestionar usuarios.',
  },
  landing: {
    featuresSubtitle:
      'Todo lo que necesitas para gestionar tus finanzas en una plataforma poderosa.',
    featureImport: 'Importación Masiva',
    featureImportDesc:
      'Importa cuentas, asientos y estados de cuenta desde archivos CSV, OFX y Excel.',
    featureMultilang: 'Multi-Idioma',
    featureMultilangDesc:
      'Soporte completo en inglés y español con formatos locales para fechas y moneda.',
    trustSecurity: 'Seguridad empresarial con cifrado de 256 bits',
    trustFast: 'Rendimiento ultrarrápido optimizado para grandes volúmenes de datos',
    trustUptime: 'Garantía de 99.9% de disponibilidad con infraestructura redundante',
    trustUsers: 'Respaldado por miles de contadores en todo el mundo',
    ctaTitle: '¿Listo para Simplificar tu Contabilidad?',
    ctaSubtitle:
      'Únete a miles de empresas que confían en AccountExpress para su gestión financiera.',
    copyright: 'Todos los derechos reservados.',
    comingSoon: 'Próximamente...',
    loginSubtitle: 'Ingresa tus credenciales para acceder a tu cuenta',
    statsTitle: 'Respaldado por Empresas en Todo el Mundo',
    statsSubtitle: 'Los números hablan por sí solos',
    statBusinesses: '10,000+',
    statBusinessesLabel: 'Empresas',
    statReconciled: '$2B+',
    statReconciledLabel: 'Conciliado',
    statUptime: '99.9%',
    statUptimeLabel: 'Disponibilidad',
    statSupport: '24/7',
    statSupportLabel: 'Soporte',
    howItWorksTitle: 'Comienza en Minutos',
    howItWorksSubtitle: 'Tres simples pasos para transformar tu flujo de trabajo contable.',
    step1Title: 'Regístrate',
    step1Desc: 'Crea tu cuenta gratuita y configura tu perfil de empresa en menos de 2 minutos.',
    step2Title: 'Conecta Bancos',
    step2Desc:
      'Vincula tus cuentas bancarias e importa transacciones automáticamente desde estados de cuenta.',
    step3Title: 'Automatiza',
    step3Desc: 'Configura reglas, concilia y genera reportes — todo en piloto automático.',
    socialProofTitle: 'Seguridad y Cumplimiento Empresarial',
    socialProofSubtitle: 'Tus datos están protegidos con los más altos estándares de la industria.',
    badgeSoc2: 'SOC 2 Cumple',
    badgeGdpr: 'GDPR Listo',
    badgeEncryption: 'Cifrado 256-bit',
    badgeBackup: 'Respaldos Diarios',
    badgeAudit: 'Auditoría Completa',
    badgeSso: 'Soporte SSO',
  },
  movementSummary: {
    title: 'Resumen de Movimientos',
    subtitle: 'Resumen consolidado de todos los movimientos contables',
    totalDebits: 'Total Cargos',
    totalCredits: 'Total Abonos',
    netMovement: 'Movimiento Neto',
    totalTransactions: 'Total Transacciones',
    byAccount: 'Por Cuenta',
    byType: 'Por Tipo',
    recentMovements: 'Movimientos Recientes',
    account: 'Cuenta',
    debit: 'Cargo',
    credit: 'Abono',
    noData: 'No hay movimientos para el período seleccionado.',
    fromDate: 'Desde',
    toDate: 'Hasta',
    allAccounts: 'Todas las Cuentas',
    filter: 'Filtrar',
    loadError: 'No se pudo cargar el resumen de movimientos',
  },
  aiAssistant: {
    memoryProposal: 'Memoria propuesta: revisá el contenido antes de guardarlo',
    memoryType: 'Tipo',
    memoryKeywords: 'Palabras clave',
    memorySave: 'Guardar memoria',
    memoryDiscard: 'Descartar',
    memorySaved: 'Memoria guardada.',
    memorySaveFailed: 'No se pudo guardar la memoria.',
    errorDisabled: 'Las funciones de IA están deshabilitadas.',
    errorBudgetExceeded: 'Se alcanzó el límite diario de uso de IA de esta empresa.',
    errorQuotaUnavailable: 'No se pudo verificar el uso de IA. Intentá nuevamente más tarde.',
    title: 'Asistente IA',
    greeting: 'Hola, soy tu asistente contable.',
    subtitle: 'Pregúntame sobre tus finanzas.',
    chat: 'Chat',
    createRule: 'Crear Regla',
    inputPlaceholder: 'Escribe tu pregunta... (Enter para enviar)',
    shiftEnterHint: 'Shift+Enter para nueva línea',
    ruleTitle: 'Para crear una regla bancaria:',
    ruleInstructions:
      'Describí la regla en lenguaje natural. Usá comillas (") para resaltar los términos clave que la IA debe identificar como condiciones.',
    ruleExample: 'Ej: Si la transacción contiene "AMAZON" asignar a "Office Supplies"',
    createRuleButton: 'Crear Regla',
    saveRule: 'Guardar Regla',
    ruleCreated: 'Regla creada exitosamente',
    analyzing: 'Analizando...',
    error: 'Error al procesar. Intentá de nuevo.',
    errorNotConfigured: 'IA no configurada. Configurala en Ajustes → IA.',
    errorRequestFailed: 'El servicio de IA no respondió. Intentá de nuevo.',
    saveRuleButton: 'Guardar Regla',
    parsedRule: 'Regla Sugerida',
    ruleName: 'Nombre',
    condition: 'Condición',
    account: 'Cuenta',
    priority: 'Prioridad',
    direction: 'Dirección',
    configTitle: 'Configuración del Asistente de IA',
    configDescription:
      'Seguí estos sencillos pasos para activar la inteligencia artificial en tu sistema.',
    assistantActivated: '¡Asistente Activado!',
    savedSuccessDesc:
      'La configuración se guardó correctamente. La inteligencia artificial ya está integrada en el sistema.',
    editSettings: 'Editar Configuración',
    step1Title: 'Obtené tu clave de acceso',
    step1Desc:
      'Registrate o iniciá sesión en OpenRouter para generar una clave de API segura y gratuita o de pago.',
    createKeyOpenRouter: 'Crear Clave en OpenRouter ↗',
    step2Title: 'Ingresá la clave obtenida',
    step2Desc:
      'Copiá la clave generada en OpenRouter (comienza con "sk-or-...") y pegala aquí abajo.',
    hide: 'Ocultar',
    show: 'Mostrar',
    step3Title: 'Seleccioná el modelo de IA',
    step3Desc: 'Elegí el modelo que mejor se adapte a tus necesidades. Te sugerimos Qwen 2.5 72B.',
    step4Title: 'Probá y Activá',
    step4Desc:
      'Primero verifica si la clave funciona correctamente, luego guardala para activar el asistente.',
    verifyConnection: 'Verificar Conexión',
    saveAndActivate: 'Guardar y Activar',
    verificationFailed: 'La verificación falló: ',
    invalidKeyNoSave: 'Clave inválida. No se guardó.',
    configSaveSuccess: '¡Guardado con éxito! La IA ya está activa.',
    configSaveError: 'Error: No se pudo guardar la clave.',
    configNetworkError: 'Error de red: Verificá tu conexión.',
    connectionSuccess: '¡Conexión exitosa! La clave es válida.',
    invalidKey: 'Clave inválida.',
    networkErrorVerify: 'Error de red al verificar.',
    notConfiguredTitle: 'Asistente de IA no configurado',
    notConfiguredDesc: 'Configurá un proveedor y una API key para activar las funciones de IA.',
    accountWizardTitle: 'Asistente de Cuenta Contable',
  },
  onboarding: {
    title: 'Bienvenido a AccountExpress',
    subtitle: 'Configuremos tu contabilidad en unos pocos pasos.',
    step: 'Paso',
    step1: {
      legalName: 'Nombre Legal de la Empresa',
      currency: 'Divisa de Reporte (Divisa Base)',
    },
    step2: {
      startYear: 'Año de Inicio Fiscal',
      startMonth: 'Mes de Inicio Fiscal',
      periodType: 'Tipo de Período Contable',
    },
    step3: {
      description:
        'Se sembrará automáticamente un Plan de Cuentas (Chart of Accounts) bajo el estándar jerárquico US GAAP (Activos, Pasivos, Patrimonio, Ingresos, Gastos).',
      note: 'Presione siguiente para confirmar e inyectar el catálogo didáctico.',
    },
    step4: {
      description:
        'Configuración de Impuestos Desactivada. Por control interno y mitigación de contingencia legal, la imputación de impuestos se realizará de manera pura vía cuentas del Libro Diario.',
      note: 'El módulo fiscal estándar permanecerá desactivado de acuerdo a las reglas del sistema.',
    },
    bankBalances: {
      title: 'No necesitás buscar tus saldos ahora',
      description: 'Podés empezar sin ingresar un saldo inicial. Los saldos de cada cuenta bancaria se incorporan al importar sus resúmenes; no se usa un saldo único para toda la empresa.',
      missing: 'Si un archivo no incluye esa información o no puede leerse correctamente, será necesario revisarla durante la importación.',
    },
    step6: {
      ready: '¡Todo listo para activar el sistema!',
      confirm:
        'Al presionar "Finalizar", se crearán los períodos y se preparará el plan de cuentas. No se registrará un saldo inicial global ni un aporte de capital desde este asistente.',
    },
    adminStep: {
      firstName: 'Nombre',
      lastName: 'Apellido',
      email: 'Correo',
      password: 'Contraseña',
      confirmPassword: 'Confirmar Contraseña',
      codeLabel: 'Código de Verificación',
      codeSent: 'Se envió un código de 6 dígitos a {email}. Ingresalo para completar el registro.',
    },
    reviewStep: {
      title: 'Revisá tu información',
      company: 'Empresa',
      fiscal: 'Período Fiscal',
      admin: 'Administrador',
    },
    success: {
      title: '¡Configuración Exitosa!',
      description:
        'El motor contable ha sido activado y tus períodos y cuentas han sido creados correctamente en la base de datos.',
    },
    processing: 'Procesando Configuración Contable...',
    complete: 'Finalizar Onboarding',
    skip: 'Omitir por ahora',
    finish: 'Finalizar Configuración',
    addCompanyInfo: 'Cuéntanos sobre tu empresa.',
    chooseAccounts: 'Elige tu plantilla de plan de cuentas.',
    addBanks: 'Conecta tus cuentas bancarias.',
    setPeriods: 'Configura los períodos de tu año fiscal.',
    readyLabel: '¡Todo listo!',
  },
  selectCompany: {
    subtitle: 'Por favor, selecciona una empresa para continuar.',
    welcome: 'Bienvenido',
    noCompanies: 'No tienes empresas asociadas',
    loadFailed: 'No se pudo consultar tus empresas. Reintentá antes de crear otra.',
    createFirstCompany: 'Crea tu primera empresa a continuación para comenzar',
    companyName: 'Nombre de la Empresa',
    taxIdPlaceholder: 'Ej. RFC123456789',
    createCompanyBtn: 'Crear Empresa y Continuar',
    adminConsole: 'Consola de Administración',
    adminConsoleDesc: 'Gestionar empresas, accesos de usuarios y bitácoras',
  },
  financialDashboard: {
    title: 'Actividad bancaria',
    subtitle: 'Entradas, salidas y saldos de los extractos bancarios',
    syncing: 'Sincronizando Estado Financiero...',
    export: 'Exportar Datos',
    revenue: 'Ingresos Totales',
    operating: 'Gastos Operativos',
    profit: 'Utilidad Neta',
    margin: 'Margen de Utilidad',
    incomeVsExpenses: 'Ingresos vs Gastos',
    monthlyCashFlow: 'Flujo de caja mensual consolidado',
    revenueLabel: 'Ingresos',
    expensesLabel: 'Gastos',
    profitTrend: 'Tendencia de Utilidades',
    profitMarginPerformance: 'Rendimiento de margen de utilidad',
    profitLabel: 'Utilidad',
    monthlyAuditLog: 'Registro de Auditoría Mensual',
    historicalSync: 'Sincronización histórica del libro diario',
    periods: {
      '6m': 'Últimos 6 Meses',
      ytd: 'Año en Curso',
      '12m': 'Histórico 12 Meses',
    },
    months: {
      jan: 'Ene',
      feb: 'Feb',
      mar: 'Mar',
      abr: 'Abr',
      may: 'May',
      jun: 'Jun',
      jul: 'Jul',
      ago: 'Ago',
      sep: 'Sep',
      oct: 'Oct',
      nov: 'Nov',
      dic: 'Dic',
    },
  },
  address: {
    searchPlaceholder: 'Buscar dirección en EE.UU...',
    searching: 'Buscando dirección...',
    noResults: 'No se encontraron resultados. Puede escribir manualmente.',
    loadingSuggestions: 'Buscando sugerencias...',
  },
  utc: {
    modal: {
      title: '¿Por qué usamos UTC?',
      description:
        'Para garantizar que tus reportes sean exactos sin importar tu zona horaria o la del servidor, el sistema estandariza todos los períodos fiscales a Tiempo Universal Coordinado (UTC). Esto evita que un mes se "corte" o cambie de nombre automáticamente.',
      benefit: '✅ Tus datos siempre cuadran. Los reportes son idénticos en Miami, Madrid o Tokio.',
      action: 'Ver configuración de períodos',
      close: 'Entendido',
    },
  },
  learning: {
    modalTitle: 'Contexto de Entidad',
    modalDesc:
      'Para clasificar correctamente las transacciones, indícanos quién o qué es "{pattern}".',
    tabManual: 'Selección Manual',
    tabConversational: 'Asistente IA',
    promptLabel: 'Describe la relación en lenguaje natural',
    promptPlaceholder: 'ej: Juan Pérez es el inquilino que paga la renta del local...',
    analyzeBtn: 'Analizar con IA',
    analyzing: 'Analizando...',
    roleLabel: '¿Cuál es su relación con el negocio?',
    roleTenant: 'Inquilino / Pago de Renta',
    roleVendor: 'Proveedor / Servicios',
    rolePartner: 'Socio / Extracción',
    roleCustomer: 'Cliente / Ventas',
    roleEmployee: 'Empleado / Salarios',
    roleOther: 'Otro...',
    customRoleLabel: 'Especificar Relación',
    customRolePlaceholder: 'ej: SEGUROS, TAXI, PUBLICIDAD',
    accountLabel: 'Cuenta Contable Vinculada',
    accountDesc: 'Las transacciones de esta entidad se imputarán automáticamente a esta cuenta.',
    confirmBtn: 'Confirmar y Aplicar',
    cancelBtn: 'Cancelar',
    aiSuccess: 'IA sugirió la relación "{role}" y la cuenta "{account}".',
    aiError: 'No se pudo procesar la descripción. Podés reintentar o asignar manualmente.',
    aiNotConfigured: 'IA no configurada. Configurala en Ajustes → IA.',
    onboardingTitle: 'Clasificar entidades',
    reviewMovementsTitle: 'Revisar movimientos',
    reviewMovementsDesc:
      'Entendé movimientos pendientes, confirmá su significado y prepará reglas bancarias desde un solo lugar.',
    freeRuleModeAction: 'Describir regla por texto',
    backToReviewMovements: 'Volver a revisar movimientos',
    rememberMeaningAction: 'Recordar significado',
    rememberingMeaning: 'Recordando...',
    meaningRememberedSuccess: 'Significado recordado (sin crear regla ni asiento).',
    meaningRememberFailed: 'No se pudo recordar el significado.',
    meaningMissingRequirements:
      'Confirmá la identidad, el grupo, el concepto y una cuenta contable para recordar este significado.',
    onboardingDesc:
      'Estas entidades tienen movimientos elegibles pendientes de clasificación contable, aunque su relación ya sea conocida. Revisá cada concepto; las entradas y salidas no tienen por qué usar la misma cuenta.',
    allClassified: 'No hay movimientos elegibles pendientes.',
    noPendingEntities: 'No hay grupos de movimientos elegibles para revisar. Conocer una entidad no resuelve por sí solo sus movimientos.',
    recordedRelationship: 'Relación registrada (coincidencia de nombre, revisá la identidad): {role}',
    behaviorMemoryConfirmedTitle: 'Significado confirmado para este grupo',
    behaviorMemoryConfirmedHint: 'Registrado en una revisión previa. No está contabilizado ni aplicado automáticamente.',
    behaviorMemoryTentativeTitle: 'Conocimiento provisional para este grupo',
    behaviorMemoryTentativeHint: 'Observación únicamente provisional; pendiente de revisión explícita y sin aplicación contable automática.',
    behaviorMemoryMultipleTitle: 'Múltiples comportamientos recordados para este grupo',
    behaviorMemoryMultipleHint: 'No se seleccionó ninguna cuenta automáticamente. Revisá las opciones disponibles para este grupo.',
    behaviorMemoryConflictTitle: 'Conflicto de conocimiento que requiere revisión',
    behaviorMemoryConflictHint: 'Existen registros incompatibles para este grupo. No se muestra ninguna cuenta como ganadora hasta su revisión.',
    behaviorMemoryPendingLabel: 'Sin significado recordado para este grupo (pendiente)',
    behaviorMemoryAccount: 'Cuenta sugerida',
    behaviorMemoryIntent: 'Intención',
    behaviorMemoryScope: 'Alcance',
    behaviorMemoryScopeCompany: 'Toda la empresa',
    behaviorMemoryScopeBankAccount: 'Cuenta bancaria específica',
    behaviorMemoryCriteria: 'Criterios coincidentes',
    behaviorMemoryEvidence: 'Evidencia previa',
    reviewDetails: 'Ver detalles',
    relationshipConsequence: 'Guardar relación conserva el vínculo. No crea una regla ni aplica cambios a movimientos.',
    ruleConsequence: 'Crear regla guarda una automatización para este concepto y cuenta. Aplicar a movimientos es un paso separado; aquí no se aplica.',
    relationshipSavedPending: 'Relación guardada; contabilidad pendiente.',
    ruleSavedPending: 'Regla creada; contabilidad pendiente.',
    relationshipNeedsReview: 'Relación guardada; la regla requiere revisión. Contabilidad pendiente.',
    ruleSavedInactive: 'Regla guardada, pero inactiva. Podés activarla cuando quieras empezar a utilizarla.',
    applicationPending: 'Aquí no se aplicó ningún movimiento. Revisá el concepto y la cuenta antes de aplicar desde el flujo contable.',
    editRelationship: 'Editar relación',
    createRuleAction: 'Crear regla',
    transactions: '{count} transacciones',
    suggestAI: 'Sugerir con IA',
    role: 'Rol',
    glAccount: 'Cuenta contable',
    directionCredit: 'Credito (ingreso)',
    directionDebit: 'Debito (gasto)',
    directionMixed: 'Mixto',
    aiSuggested: 'IA sugirio: {role} → {account}',
    classifiedCount: '{count} entidades clasificadas',
    classifyCount: 'Clasificar {count} entidades',
    saving: 'Guardando...',
    customRoleName: 'Nombre de la relación personalizada...',
    customRoleRequired: 'Ingresá un nombre para la relación personalizada',
    customRoleMissing: '{count} omitida(s) — revisá las que requieren nombre',
    close: 'Cerrar',
    classifyEntities: 'Clasificar entidades',
    fetchError: 'Error al cargar candidatos.',
    loadError: 'Error al cargar datos.',
    rolePlaceholder: '¿Quién es esta entidad para tu empresa?',
    accountPlaceholder: 'Seleccioná una cuenta contable...',
    ruleDirectionLabel: '¿Qué dirección de movimientos debe cubrir esta regla?',
    ruleDirectionDebit: 'Salidas (débito)',
    ruleDirectionCredit: 'Entradas (crédito)',
    ruleDirectionScope: 'Esta regla cubre solo la dirección, el concepto y la cuenta elegidos, no todos los movimientos de esta entidad. Guardar no la aplica a movimientos.',
    automationToggle: '¿Querés automatizar estos movimientos?',
    saveEntity: 'Guardar relación',
    saveEntityAndRule: 'Guardar relación y crear regla',
    conflictError: 'Esta entidad ya tiene una regla para esta intención con otra cuenta contable.',
    noAccounts: 'No hay cuentas contables disponibles',
    loadingAccounts: 'Cargando cuentas contables...',
    accountsError: 'Error al cargar las cuentas contables.',
    intentRequired: 'La intención es requerida para crear una regla.',
    glAccountRequired: 'La cuenta contable es requerida para crear una regla.',
    intentSelectorPlaceholder: '¿Qué representa este movimiento?',
    aiConfigError: 'IA no configurada. Configurala en Ajustes → IA.',
    promptInjectionError: 'Se detectó contenido bloqueado en la entrada del usuario.',
    aiHttpError: 'La API de IA retornó estado {status}',
    aiEmptyResponse: 'Respuesta de IA sin contenido',
    aiIncompleteResult: 'La IA retornó un resultado incompleto',
    aiAllFailed: 'Todos los modelos de IA fallaron. Usando valor por defecto.',
    aiRequestFailed: 'El servicio de IA no respondió. Intentá de nuevo.',
    aiInvalidData: 'La IA devolvió datos inesperados. Intentá de nuevo.',
    aiUnexpectedError: 'Ocurrió un error inesperado. Intentá de nuevo.',
    movementDirectionRequired: 'Seleccioná débito o crédito para este movimiento y aportá su contexto antes de proponer una cuenta.',
    movementDirectionInvalid: 'La dirección del movimiento debe ser débito o crédito.',
    movementProfileInvalid: 'Las proporciones de dirección deben estar entre cero y uno y no sumar más de uno.',
    directionCreditError:
      'La cuenta sugerida no es válida para transacciones de INGRESO. Ajustá la relación o seleccioná una cuenta de Ingreso/Pasivo.',
    directionDebitError:
      'La cuenta sugerida no es válida para transacciones de GASTO. Ajustá la relación o seleccioná una cuenta de Gasto/Activo.',
    patternRequired: 'El patrón es requerido.',
    serverError: 'Error interno del servidor.',

    // F2 — Direction warning
    directionWarningCredit:
      '{entityName} tiene {pct}% débitos pero la relación {roleName} espera solo créditos. ¿Asignar de todas formas?',
    directionWarningDebit:
      '{entityName} tiene {pct}% créditos pero la relación {roleName} espera solo débitos. ¿Asignar de todas formas?',
    directionOverride: 'Asignar de todas formas',
    directionOverrideAcknowledge: 'Asignación forzada registrada.',

    // F3 — Split UI
    splitTitle:
      'Esta entidad tiene pagos (débitos) y cobros (créditos). ¿Crear dos entidades separadas?',
    splitCredit: 'Solo créditos',
    splitDebit: 'Solo débitos',
    splitBoth: 'Ambos (no dividir)',

    // Batch classification
    otroDescription: 'Describí la relación con tu empresa...',
    assignAsOther: 'Asignar como Otro',
    accept: 'Aceptar',
    preClassify: 'Obtener sugerencia',
    newSuggestion: 'Obtener nueva sugerencia',
    rentReceipt: 'Cobro de alquiler',
    customRoleOption: 'Personalizado...',
    accountGuidance: {
      title: 'Cuenta contable sugerida',
      useSuggested: 'Usar cuenta sugerida',
      chooseExisting: 'Elegir una cuenta existente',
      createChild: 'Quiero separar este concepto en una cuenta propia',
      category: '¿Qué representa este concepto?',
      revenue: 'Dinero que gano', expense: 'Gastos', asset: 'Bienes y dinero que tengo', liability: 'Deudas', equity: 'Capital propio',
      noParent: 'No hay una cuenta de agrupación clara para esta categoría. Elegí una cuenta existente.',
      duplicateName: 'Ya existe una cuenta con ese nombre. Elegí la cuenta existente.',
      confirmCreate: 'Confirmar creación de subcuenta',
      childName: 'Nombre de la subcuenta',
      cancel: 'Cancelar creación',
      createError: 'No se pudo crear la subcuenta. Revisá tu conexión e intentá de nuevo en unos segundos.',
      matchQuestion: 'Encontré cuentas con un nombre parecido. ¿Es alguna de estas?',
      matchParent: 'Cuenta madre: {code} - {name}',
      matchNoParent: 'Cuenta principal (sin cuenta madre)',
      matchReuse: 'Sí, usar {code}',
      foreignParent: "Esa cuenta pertenece a otro participante. Elegí una cuenta madre compatible.",
      matchIncompatible: 'Otra categoría ({category}) o saldo normal distinto. No se puede usar en esta selección.',
      matchDifferent: 'No, es otra cuenta',
      codeConflict: 'Ese código ya existe. Actualizá la lista de cuentas antes de volver a crear la subcuenta.',
      clarification: 'Aclaración del movimiento',
      clarificationPlaceholder: 'Explicá qué representan estos pagos y pedí una nueva sugerencia',
      caution: 'Revisá la propuesta antes de guardar. Una entidad puede tener movimientos de distintos conceptos. La cuenta se guarda como referencia; automatizar requiere tu confirmación por separado.',
    },
    preClassifyPlural: 'Identificar entidades',
    saveClassificationSingular: 'Guardar clasificación',
    saveClassificationPlural: 'Guardar clasificaciones',
    classify: 'Clasificar entidades',
    suggestionBanner: {
      title: 'Identificación sugerida: {role}',
      confidence: 'Confianza: {percent}%',
      lowConfidence: 'Confianza baja: {percent}%',
      accept: 'Asignar',
      discard: 'Descartar',
      edit: 'Editar relación manual',
      error: 'No se pudo determinar la relación. Volvé a explicar con tus palabras qué hace esta entidad.',
      errorNotConfigured: 'IA no configurada. Configurala en Ajustes → IA.',
      errorRequestFailed: 'El servicio de IA no respondió. Podés reintentar o asignar manualmente.',
      retry: 'Re-intentar',
      assigned: 'Relación asignada: {role}',
      pending: 'Clasificando...',
      newRoleTitle: 'Categoría nueva sugerida',
      newRoleDesc: 'La IA sugiere crear esta categoría para esta empresa: {role}',
      newRoleUse: 'Usar',
      newRoleCancel: 'Cancelar',
    },
    batch: {
      loading: 'Clasificando entidades...',
      error: 'Error al clasificar algunas entidades',
    },
    intentLabel: 'Intención (opcional)',
    intentPlaceholder: 'Sin intención',
    actorTypeLabel: 'Tipo de Actor',
    selectRole: '¿Quién es esta entidad para tu empresa?',
    describeRelationship: 'Describí la relación con tu empresa:',
    manualSelection: 'Asignar relación manualmente',
    splitReasoning: 'No se encontró regla para el patrón "{pattern}". Intención sugerida: {intent}.',

    // KE-GENERALIZATION-UI-001 — superficie de candidatos estructurales
    structuralCandidates: {
      title: 'Patrones estructurales',
      runDiscovery: 'Ejecutar descubrimiento',
      discovering: 'Descubriendo...',
      loading: 'Cargando candidatos...',
      empty: 'No hay candidatos estructurales pendientes. Ejecuta el descubrimiento para proponer patrones desde las observaciones acumuladas.',
      pattern: 'Patrón propuesto',
      treatment: 'Tratamiento',
      evidence: 'Evidencia',
      actions: 'Acciones',
      observationsCount: '{count} observaciones',
      authorize: 'Autorizar',
      detailTitle: 'Detalle del candidato',
      detailEntity: 'Entidad',
      detailDirection: 'Dirección',
      detailEvidence: 'Observaciones de soporte',
      fetchError: 'No se pudieron cargar los candidatos estructurales',
      discoverError: 'El descubrimiento falló',
      discoverSuccess: 'Descubrimiento terminado: {found} candidato(s) encontrados, {recorded} nuevos.',
      authorizeError: 'La autorización falló',
      authorizeSuccess: 'Patrón estructural autorizado',
    },

    // KE-CONFLICT-UI-001 — superficie del ciclo de vida de conflictos de clasificación
    conflicts: {
      title: 'Conflictos de clasificación',
      subtitle: 'Conflictos deterministas pendientes registrados por el motor de conocimiento. La resolución es una decisión humana; la rehabilitación es una acción explícita separada.',
      empty: 'No hay conflictos de clasificación pendientes.',
      fetchError: 'No se pudieron cargar los conflictos pendientes.',
      kindLabel: 'Tipo',
      glAccountLabel: 'Cuenta contable en conflicto',
      detectedAtLabel: 'Detectado en',
      observationIdsLabel: 'Observaciones',
      authorizedPatternsLabel: 'Patrones autorizados',
      exactTreatmentsLabel: 'Tratamientos exactos',
      reasonLabel: 'Motivo de la resolución (obligatorio)',
      reasonPlaceholder: '¿Por qué es correcto este tratamiento?',
      resolveBtn: 'RESOLVER CONFLICTO',
      resolving: 'Resolviendo...',
      resolved: 'Conflicto resuelto. La rehabilitación del conocimiento sigue siendo un paso separado.',
      alreadyResolved: 'El conflicto ya fue resuelto.',
      resolutionRecorded: 'Resolución registrada. Ahora puede rehabilitar explícitamente el conocimiento implicado si corresponde.',
      rehabilitateLabel: 'Rehabilitar conocimiento (acción explícita separada)',
      selectTarget: 'Seleccione un ítem de conocimiento implicado...',
      rehabilitateBtn: 'REHABILITAR CONOCIMIENTO',
      rehabilitating: 'Rehabilitando...',
      rehabilitated: 'Conocimiento rehabilitado a cierto',
      alreadyCertain: 'El conocimiento ya es cierto',
      rehabilitateDisabledHint: 'Resuelva primero el conflicto. La rehabilitación nunca es automática.',
      rehabilitateRefused: 'La rehabilitación no fue aplicada.',
      rehabilitateFailed: 'La rehabilitación falló.',
      resolveFailed: 'La resolución falló.',
    },
  },
  transactionIntent: {
    LOAN_PAYMENT: 'Pago de Préstamo',
    CREDIT_CARD_PAYMENT: 'Pago de tarjeta',
    RENT_PAYMENT: 'Pago de Renta',
    OPERATING_EXPENSE: 'Gasto Operativo',
    OWNER_CONTRIBUTION: 'Aporte del Dueño',
    CUSTOMER_PAYMENT: 'Pago de Cliente',
    TRANSFER: 'Transferencia',
    TAX_PAYMENT: 'Pago de Impuesto',
    OTHER: 'Otro',
  },
  ruleBuilder: {
    invalidObservedProfile:'No hay evidencia válida de la dirección. Volvé a escanear los movimientos.',
    missingSelectionEvidence:'No se pudo verificar la selección de movimientos para guardar tu explicación. Volvé a revisar el grupo.',
    existingRuleReview:'{count} movimientos requieren revisar reglas existentes. No se propondrá una regla automática para ellos.',
    accountSelectionQuestion: '¿Qué cuenta seleccionaste?',
    confirmedMeaningWillBeSaved:'Al confirmar, se guardará tu explicación para los movimientos revisados, sin activar ni contabilizar la regla.',
    title: 'Asistente de Clasificación Inteligente',
    description:
      'Analiza entidades recurrentes y genera reglas contables precisas con contexto conversacional.',
    loadingCandidates: 'Escaneando transacciones...',
    highConfidence: 'Confianza alta',
    mediumConfidence: 'Confianza media',
    lowConfidence: 'Sin clasificar',
    noCandidates: 'No se detectaron patrones pendientes de clasificación.',
    noCandidatesHint: 'No hay transacciones pendientes de clasificar. Importá un estado de cuenta para comenzar.',
    uncertaintyTitle: 'Clasificación incierta',
    uncertaintyReason: 'Motivo: {reason}',
    allProcessed: '✅ Todas las entidades han sido procesadas correctamente.',
    fetchError: 'Error al cargar candidatos pendientes.',
    interpretError: 'No se pudo interpretar la respuesta. Intenta de nuevo.',
    createError: 'Error al guardar la regla. La cuenta GL sugerida no existe en esta compañía.',
    unknownError: 'Error inesperado.',
    occurrences: 'ocurrencias',
    directionCredit: 'Solo Ingresos (Crédito)',
    directionDebit: 'Solo Gastos (Débito)',
    mixedDirectionSelect: 'Hay entradas y salidas o no se conoce la dirección. Revisá los movimientos por separado antes de crear la regla.',
    directionMixed: 'Mixto (Requiere revisión)',
    question: '¿Quién o qué es "{entity}" para tu negocio?',
    questionContext: 'Anteriormente identificamos "{entity}" como {role}. ¿Cambió algo?',
    answerPlaceholder: 'Ej: es un inquilino, mi socio, plataforma de ingresos...',
    answerHint: 'La IA interpretará tu respuesta y sugerirá la cuenta GL correcta.',
    interpretBtn: 'Interpretar',
    aiUnderstood: 'Entendido. Clasificación inferida:',
    suggestedAccount: 'Cuenta GL sugerida:',
    subAccountHint: 'Se recomienda crear una sub-cuenta para "{name}" bajo esta cuenta padre.',
    confirmBtn: 'Confirmar y Generar Regla',
    autoPrefix: '[Auto]',
    doubleClickConfirm: '¡Doble clic para confirmar!',
    editBtn: 'Editar respuesta',
    skipBtn: 'Omitir por ahora',
    cpaDisclaimer:
      'Las sugerencias contables son borradores operacionales. La validación semántica final, ajustes de cierre y formularios fiscales son responsabilidad exclusiva de un CPA licenciado.',
    conditionsTitle: 'Condiciones de coincidencia (Y):',
    addCondition: 'Agregar Condición',
    noConditions: 'Sin condiciones definidas. Esta regla coincidirá con todas las transacciones.',
    fieldDescription: 'Descripción',
    fieldAmount: 'Monto',
    fieldReference: 'Referencia',
    opEquals: 'Igual a',
    opGreaterThan: 'Mayor que',
    opLessThan: 'Menor que',
    opContains: 'Contiene',
    opStartsWith: 'Comienza con',
    opEndsWith: 'Termina con',
    valuePlaceholder: 'Valor...',
    simulation: 'Simulación:',
    evaluating: 'Evaluando...',
    matchesSingle: 'Coincide con 1 transacción',
    matchesPlural: 'Coincide con {count} transacciones',
    simulationPreview: 'Vista Previa de Simulación',
    simulationDescription:
      'Mostrando hasta 5 transacciones de muestra no conciliadas que coinciden con tus condiciones:',
    noMatchingTransactions: 'No se encontraron transacciones no conciliadas coincidentes.',
    refLabel: 'Ref:',
    validationErrorDetail: 'Error de validación: {details}',
    validationFailed: 'Error de validación. Revisá los datos ingresados.',
    patternOrConditionRequired: 'Se requiere un patrón o al menos una condición.',
    accountTypeEquity: 'Capital (Equity)',
    accountTypeRevenue: 'Ingresos (Revenue)',
    accountTypeAsset: 'Activo (Asset)',
    accountTypeLiability: 'Pasivo (Liability)',
    accountTypeExpense: 'Gasto (Expense)',
    accountCreationFailed:
      'No se pudo crear la cuenta {code}. Creala manualmente e intentá de nuevo.',
    selectExistingAccount: 'Seleccioná una cuenta contable existente',
    accountCreationError: 'Error al crear la cuenta contable',
    chipCollection: '💰 Cobro a cliente',
    chipCollectionValue: 'Es un cobro a cliente por servicios',
    chipRent: '🏠 Renta / Alquiler',
    chipRentValue: 'Es el cobro de un alquiler / renta',
    chipPartnerContribution: '🤝 Aporte de socio',
    chipPartnerContributionValue: 'Aporte de capital de un socio',
    chipInternalTransfer: '🔄 Transf. Interna',
    chipInternalTransferValue: 'Es una transferencia de otra cuenta nuestra o afiliada',
    chipGeneralExpense: '🛒 Gasto general',
    chipGeneralExpenseValue: 'Es un gasto general del negocio',
    chipCarLoan: '🚗 Préstamo de auto',
    chipCarLoanValue: 'Es el pago del préstamo de un vehículo',
    chipPartnerWithdrawal: '💼 Retiro de socio',
    chipPartnerWithdrawalValue: 'Es un retiro de dinero del socio',
    chipOfficeRent: '🏢 Renta de oficina',
    chipOfficeRentValue: 'Es el pago del alquiler de oficina o local',
    chipSalary: '💵 Sueldo',
    chipSalaryValue: 'Es el pago de sueldo de un empleado o nómina',
    chipCreditCard: '💳 Tarjeta de crédito',
    chipCreditCardValue: 'Es un pago o gasto de tarjeta de crédito',
    groupingLabel: 'Agrupación',
    groupUnder: 'Agrupar bajo {code}',
    groupIndividual: 'Individual',
    chartOfAccountsLabel: 'Cuenta Contable (Plan de Cuentas)',
    createNewAuto: 'Crear Nueva (Automático)',
    linkExisting: 'Vincular Existente',
    codeLabel: 'Código',
    nameLabel: 'Nombre',
    selectAccountPlaceholder: 'Seleccioná una cuenta contable',
    accountNotFoundTitle: 'Cuenta contable no encontrada',
    accountNotFoundDescription:
      'La cuenta {code} no existe en esta compañía. Crealá o vinculá una existente.',
    accountCodePlaceholder: 'Código de cuenta',
    accountNamePlaceholder: 'Nombre de la cuenta contable',
    autoConfigTitle: '✨ Autoconfiguración Contable:',
    hierarchicalAccountsInfo: 'Se crearán las cuentas jerárquicas:',
    glCodeLabel: 'Código GL:',
    bothTypesLabel: 'Tipo de ambas:',
    standaloneAccountInfo: 'Se creará la cuenta contable con tipo:',
    glNameLabel: 'Nombre GL:',
    typeLabel: 'Tipo:',
    existingAccountLabel: 'Cuenta existente',
    filteredByTypeHint: 'Solo se muestran cuentas del mismo tipo ({type})',
    cancelBtn: 'Cancelar',
    saveAndContinueBtn: 'Guardar y continuar',
    contextInfo:
      'La entidad "{entity}" ya está clasificada como {role}. Confirmá o cambiá la cuenta contable abajo antes de guardar la regla.',
    confirmContextBtn: 'Confirmar Regla',
  },
  contextHelp: {
    "menuTooltip": "Ayuda contextual para conocer la función de cada elemento (F1).",
    "label": "Ayuda",
    "button": "Ayuda · F1",
    "close": "Cerrar ayuda",
    "hint": "Modo ayuda · F1 o Escape para salir",
    "ruleDetail": "Regla: {name}\nCondición: {condition}\nCuenta mostrada: {account}\nEstado: {status}\nCoincidencias: {matches}",
    "noAccount": "Sin cuenta mostrada",
    "overview": {
      "title": "Ayuda contextual",
      "body": "Señalá un elemento para saber qué hace. En modo ayuda no se ejecutan operaciones."
    },
    "start": {
      "title": "Ayuda activada",
      "body": "Señalá o tocá cualquier elemento marcado. El globo indica qué hace; F1 o Escape vuelve al modo normal."
    },
    "unavailable": {
      "title": "Ayuda aún no disponible",
      "body": "La ayuda detallada todavía no está disponible en esta pantalla. Los controles mantienen su funcionamiento normal."
    },
    "company": {
      "title": "Empresa activa",
      "body": "Todos los datos y las reglas que ves pertenecen a esta empresa. Pulsar su nombre abre su estructura."
    },
    "changeCompany": {
      "title": "Cambiar empresa",
      "body": "Permite volver a seleccionar la empresa con la que se trabaja. No transfiere movimientos entre empresas."
    },
    "aes": {
      "title": "Protección AES",
      "body": "Identifica el indicador de cifrado del sistema."
    },
    "language": {
      "title": "Idioma",
      "body": "Cambia el idioma de presentación. No modifica los movimientos ni las fechas contables."
    },
    "theme": {
      "title": "Tema",
      "body": "Alterna entre la apariencia clara y oscura. No modifica datos."
    },
    "user": {
      "title": "Menú de usuario",
      "body": "Da acceso al perfil, la configuración y cerrar sesión."
    },
    "sidebar": {
      "title": "Barra lateral",
      "body": "Muestra los módulos habilitados y permite navegar entre ellos."
    },
    "collapse": {
      "title": "Plegar menú",
      "body": "Reduce o amplía la barra lateral sin cerrar la pantalla."
    },
    "menu": {
      "title": "Menú de navegación",
      "body": "Abre la barra de navegación cuando la pantalla es pequeña."
    },
    "journal": {
      "heading": {
        "title": "Asientos de diario",
        "body": "Registra operaciones en partida doble y distingue borradores, confirmados y anulados."
      },
      "newEntry": {
        "title": "Nuevo asiento",
        "body": "Abre un formulario para preparar un asiento manual."
      },
      "batch": {
        "title": "Confirmar seleccionados",
        "body": "Confirma los borradores habilitados marcados, respetando los períodos bloqueados. No crea nuevas reglas."
      },
      "allDrafts": {
        "title": "Seleccionar borradores",
        "body": "Marca los borradores habilitados de todas las páginas del filtro; no confirma ninguno."
      },
      "select": {
        "title": "Seleccionar borrador",
        "body": "Marca este asiento para una confirmación posterior, sin contabilizarlo."
      },
      "search": {
        "title": "Buscar asientos",
        "body": "Limita el listado según el texto de búsqueda."
      },
      "filter": {
        "title": "Filtrar estado",
        "body": "Muestra asientos de los estados elegidos sin cambiar su estado."
      },
      "from": {
        "title": "Fecha desde",
        "body": "Limita la consulta desde esta fecha contable."
      },
      "to": {
        "title": "Fecha hasta",
        "body": "Limita la consulta hasta esta fecha contable."
      },
      "clear": {
        "title": "Limpiar filtros",
        "body": "Restablece estado y fechas; no modifica los asientos."
      },
      "row": {
        "title": "Asiento",
        "body": "Abre el detalle de sus líneas y estado."
      },
      "date": {
        "title": "Fecha contable",
        "body": "Día contable del asiento, presentado con el formato de la empresa."
      },
      "reference": {
        "title": "Referencia",
        "body": "Identificador auxiliar para relacionar el asiento con su comprobante u origen."
      },
      "description": {
        "title": "Descripción",
        "body": "Explica el motivo del asiento o de su línea."
      },
      "totalDebit": {
        "title": "Total debe",
        "body": "Suma de cargos al debe de las líneas del asiento."
      },
      "totalCredit": {
        "title": "Total haber",
        "body": "Suma de abonos al haber de las líneas del asiento."
      },
      "status": {
        "title": "Estado del asiento",
        "body": "Borrador no confirmado, confirmado contabilizado o anulado."
      },
      "draft": {
        "title": "Borrador",
        "body": "Asiento preparado que todavía no está confirmado."
      },
      "posted": {
        "title": "Confirmado",
        "body": "Asiento contabilizado; su edición directa ya no corresponde."
      },
      "void": {
        "title": "Anulado",
        "body": "El asiento permanece en el historial con estado anulado."
      },
      "actions": {
        "title": "Acciones",
        "body": "Da acceso a las operaciones permitidas según el estado del asiento."
      },
      "view": {
        "title": "Ver detalle",
        "body": "Consulta las líneas, cuentas, importes y totales del asiento."
      },
      "edit": {
        "title": "Editar borrador",
        "body": "Abre el borrador para revisión y cambios antes de confirmar."
      },
      "post": {
        "title": "Confirmar asiento",
        "body": "Solicita contabilizar el asiento, sujeto al balance y demás controles."
      },
      "voidAction": {
        "title": "Anular asiento",
        "body": "Solicita anular un asiento confirmado e indicar el motivo, conservando la trazabilidad."
      },
      "more": {
        "title": "Cargar más",
        "body": "Consulta la siguiente página de resultados."
      },
      "form": {
        "title": "Formulario de asiento",
        "body": "Prepara las líneas de partida doble; no guarda hasta confirmar una opción de guardado."
      },
      "account": {
        "title": "Cuenta contable",
        "body": "Selecciona la cuenta del plan a la que corresponde la línea."
      },
      "debit": {
        "title": "Debe",
        "body": "Importe de esta línea en el lado debe; no equivale necesariamente a una salida bancaria."
      },
      "credit": {
        "title": "Haber",
        "body": "Importe de esta línea en el lado haber; no equivale necesariamente a una entrada bancaria."
      },
      "add": {
        "title": "Agregar línea",
        "body": "Agrega otra línea al formulario sin contabilizar."
      },
      "remove": {
        "title": "Quitar línea",
        "body": "Quita esta línea del formulario, conservando las líneas mínimas requeridas."
      },
      "balance": {
        "title": "Balance del asiento",
        "body": "Indica si las sumas del debe y haber coinciden; confirmar requiere además cumplir las demás validaciones."
      },
      "saveDraft": {
        "title": "Guardar borrador",
        "body": "Guarda el asiento para revisión posterior, sin confirmarlo."
      },
      "savePosted": {
        "title": "Guardar y confirmar",
        "body": "Solicita guardar y contabilizar el asiento cuando está balanceado y cumple los controles."
      },
      "reason": {
        "title": "Motivo de anulación",
        "body": "Explicación obligatoria para documentar por qué se anula el asiento."
      },
      "cancel": {
        "title": "Cancelar",
        "body": "Cierra la ventana sin ejecutar la operación pendiente."
      },
      "back": {
        "title": "Volver",
        "body": "Regresa al listado sin modificar el asiento."
      }
    },
    "banks": {
      "heading": {
        "title": "Bancos e importaciones",
        "body": "Gestiona cuentas bancarias y sus extractos importados."
      },
      "active": {
        "title": "Cuentas activas",
        "body": "Cantidad de cuentas bancarias habilitadas."
      },
      "inactive": {
        "title": "Cuentas inactivas",
        "body": "Cuentas deshabilitadas que conservan su información histórica."
      },
      "total": {
        "title": "Saldo total",
        "body": "Suma mostrada de los saldos de cuentas activas; no es una ganancia."
      },
      "import": {
        "title": "Importar extracto",
        "body": "Abre la pantalla de selección y procesamiento de archivos bancarios."
      },
      "new": {
        "title": "Nueva cuenta bancaria",
        "body": "Abre un formulario para vincular una cuenta bancaria con el plan contable."
      },
      "card": {
        "title": "Cuenta bancaria",
        "body": "Selecciona la cuenta para consultar sus datos y movimientos."
      },
      "name": {
        "title": "Nombre de la cuenta",
        "body": "Nombre identificador de esta cuenta bancaria."
      },
      "bank": {
        "title": "Banco",
        "body": "Entidad financiera a la que corresponde la cuenta."
      },
      "number": {
        "title": "Número de cuenta",
        "body": "Identificador bancario; en el listado se muestra enmascarado."
      },
      "routing": {
        "title": "Número de ruta",
        "body": "Identificador bancario de enrutamiento, si corresponde."
      },
      "currency": {
        "title": "Moneda",
        "body": "Moneda registrada para la cuenta."
      },
      "balance": {
        "title": "Saldo",
        "body": "Saldo bancario registrado para esta cuenta; no indica su resultado contable."
      },
      "initial": {
        "title": "Saldo inicial",
        "body": "Importe inicial indicado para comenzar el registro de esta cuenta."
      },
      "linked": {
        "title": "Cuenta contable vinculada",
        "body": "Cuenta del plan contable asociada a la cuenta bancaria."
      },
      "statements": {
        "title": "Extractos",
        "body": "Cantidad de extractos registrados para la cuenta."
      },
      "view": {
        "title": "Ver detalle",
        "body": "Consulta movimientos y datos de la cuenta."
      },
      "edit": {
        "title": "Editar cuenta bancaria",
        "body": "Abre los datos editables sin guardar automáticamente."
      },
      "deactivate": {
        "title": "Desactivar cuenta",
        "body": "Solicita desactivar la cuenta; no equivale a borrar sus extractos."
      },
      "save": {
        "title": "Guardar cuenta",
        "body": "Valida y guarda la información ingresada al confirmar."
      },
      "cancel": {
        "title": "Cancelar",
        "body": "Cierra la ventana sin confirmar la acción pendiente."
      },
      "back": {
        "title": "Volver",
        "body": "Regresa al listado de cuentas bancarias."
      },
      "recent": {
        "title": "Movimientos recientes",
        "body": "Lista los movimientos recientes de esta cuenta bancaria."
      },
      "date": {
        "title": "Fecha",
        "body": "Fecha bancaria del movimiento según el formato de la empresa."
      },
      "description": {
        "title": "Descripción",
        "body": "Texto de la operación importado del banco."
      },
      "amount": {
        "title": "Importe",
        "body": "Importe del movimiento; el signo indica entrada o salida bancaria."
      },
      "status": {
        "title": "Conciliación",
        "body": "Indica si el movimiento está marcado como conciliado o pendiente."
      },
      "reclassify": {
        "title": "Reclasificar",
        "body": "Abre la revisión de clasificación del movimiento ya asignado."
      },
      "understand": {
        "title": "Entender movimiento",
        "body": "Abre el análisis de este movimiento; consultar la ayuda no inicia el análisis."
      }
    },
    "imports": {
      "authorityConflict": {
        "title": "Conflicto de clasificación",
        "body": "Revisá las alternativas cuando una regla y otra sugerencia no coinciden. Si elegís aplicar una regla, el sistema primero revisa movimientos y cuentas; solo se ejecuta después de confirmar y si no hay bloqueos."
      },
      "deferredRules": {
        "title": "Reglas pendientes tras importar",
        "body": "El extracto ya fue importado, pero las coincidencias que requerían imputación se dejaron pendientes. Revisá la regla mediante el enlace y confirmá una vista previa antes de imputar. No se perdió el movimiento."
      },
      "heading": {
        "title": "Importar extractos",
        "body": "Selecciona archivos bancarios para detectar cuenta, formato y movimientos. La importación requiere la acción correspondiente."
      },
      "drop": {
        "title": "Seleccionar archivos",
        "body": "Arrastra o elige archivos compatibles para preparar la importación; no importa por sí solo."
      },
      "file": {
        "title": "Archivo seleccionado",
        "body": "Nombre y tamaño del archivo pendiente de procesar."
      },
      "remove": {
        "title": "Quitar archivo",
        "body": "Retira el archivo de la selección sin borrar extractos anteriores."
      },
      "clear": {
        "title": "Limpiar selección",
        "body": "Retira todos los archivos de la selección actual."
      },
      "run": {
        "title": "Importar",
        "body": "Procesa los archivos seleccionados, valida el formato, fechas, duplicados y registra los movimientos admitidos. Una regla que propone imputar queda pendiente de revisión antes de crear asientos."
      },
      "history": {
        "title": "Historial de importaciones",
        "body": "Lista los extractos registrados y sus datos de importación."
      },
      "refresh": {
        "title": "Actualizar historial",
        "body": "Vuelve a consultar el historial sin importar archivos."
      },
      "date": {
        "title": "Fecha de importación",
        "body": "Fecha que muestra el historial para el registro importado."
      },
      "name": {
        "title": "Archivo",
        "body": "Nombre del archivo del extracto registrado."
      },
      "type": {
        "title": "Formato",
        "body": "Formato del archivo reconocido por el sistema."
      },
      "bank": {
        "title": "Cuenta bancaria",
        "body": "Cuenta bancaria a la que pertenece el extracto registrado."
      },
      "count": {
        "title": "Movimientos importados",
        "body": "Cantidad de movimientos registrados para el extracto."
      },
      "percent": {
        "title": "Clasificación automática",
        "body": "Porcentaje registrado de movimientos clasificados automáticamente al importar; no significa conciliación."
      },
      "dateOrder": {
        "title": "Orden de fecha",
        "body": "Selecciona mes/día/año o día/mes/año según el texto original del extracto; no cambia el formato de visualización contable."
      },
      "profile": {
        "title": "Perfil de lectura",
        "body": "Vista previa de los parámetros detectados para leer el extracto; verificá los datos antes de aprobar."
      },
      "approve": {
        "title": "Aprobar perfil",
        "body": "Acepta los parámetros mostrados y permite continuar la importación según el sistema."
      },
      "reject": {
        "title": "Rechazar perfil",
        "body": "Rechaza los parámetros propuestos; no los aprueba para la lectura."
      },
      "result": {
        "title": "Resultado de importación",
        "body": "Resume archivos procesados, movimientos registrados y pendientes. Las reglas que proponen imputar pueden quedar diferidas: revisalas antes de autorizar la contabilización."
      },
      "review": {
        "title": "Revisar sin clasificación",
        "body": "Abre los movimientos que requieren revisión de su cuenta contable."
      },
      "classify": {
        "title": "Clasificar entidades",
        "body": "Abre el proceso de revisión de entidades; no confirma todas automáticamente."
      },
      "reconcile": {
        "title": "Ir a conciliación",
        "body": "Abre la pantalla para revisar la conciliación bancaria."
      },
      "createLink": {
        "title": "Crear cuenta contable",
        "body": "Prepara una nueva cuenta contable para vincularla a la cuenta bancaria detectada."
      },
      "useLink": {
        "title": "Vincular cuenta existente",
        "body": "Permite seleccionar una cuenta contable existente para el banco detectado."
      },
      "mismatch": {
        "title": "Advertencia de titular",
        "body": "Compara la información del extracto con la empresa; revisá las diferencias antes de continuar."
      },
      "acceptMismatch": {
        "title": "Aceptar advertencia",
        "body": "Continúa según la decisión explícita del usuario; no elimina la discrepancia detectada."
      }
    },
    "reconcile": {
      "heading": {
        "title": "Conciliación bancaria",
        "body": "Compara movimientos del banco con la contabilidad y permite revisar las diferencias."
      },
      "account": {
        "title": "Cuenta bancaria",
        "body": "Selecciona la cuenta que se revisa."
      },
      "history": {
        "title": "Historial",
        "body": "Consulta los períodos de conciliación registrados."
      },
      "export": {
        "title": "Exportar revisión",
        "body": "Descarga un reporte de trabajo, no una presentación oficial."
      },
      "progress": {
        "title": "Avance de conciliación",
        "body": "Distingue clasificación, borradores, confirmados y conciliación; no son el mismo estado."
      },
      "auto": {
        "title": "Conciliar automáticamente",
        "body": "Revisa las coincidencias disponibles. Solo vincula asientos existentes elegibles; no reutiliza uno vinculado a otro movimiento. Las reglas que crearían asientos requieren la misma vista previa y confirmación. Solo clasificar no concilia ni contabiliza."
      },
      "classified": {
        "title": "Clasificados",
        "body": "Movimientos con cuenta contable asignada."
      },
      "draft": {
        "title": "Borradores",
        "body": "Asientos vinculados aún sin confirmar."
      },
      "posted": {
        "title": "Asientos confirmados",
        "body": "Asientos vinculados contabilizados."
      },
      "reviewDrafts": {
        "title": "Revisar borradores",
        "body": "Abre el diario filtrado a borradores, sin confirmarlos."
      },
      "reconciled": {
        "title": "Conciliados",
        "body": "Movimientos marcados como conciliados."
      },
      "statementBalance": {
        "title": "Saldo del extracto",
        "body": "Saldo original informado por el banco en la fecha de corte."
      },
      "bookBalance": {
        "title": "Saldo contable",
        "body": "Saldo de la cuenta contable vinculada, según asientos confirmados al corte."
      },
      "difference": {
        "title": "Diferencia",
        "body": "Diferencia entre saldo del extracto y saldo contable. Por sí sola no demuestra un error de importación."
      },
      "cutoff": {
        "title": "Fecha de corte",
        "body": "Fecha hasta la que corresponde el saldo mostrado; dos cortes distintos no son directamente comparables."
      },
      "preparation": {
        "title": "Preparación contable",
        "body": "Resume cobertura de extractos, movimientos importados y pendientes de revisión."
      },
      "start": {
        "title": "Iniciar período",
        "body": "Abre un período de conciliación para la cuenta."
      },
      "complete": {
        "title": "Completar período",
        "body": "Solicita finalizar el período activo según las validaciones del sistema."
      },
      "cancelPeriod": {
        "title": "Cancelar período",
        "body": "Solicita cancelar el período de conciliación activo."
      },
      "unreconciled": {
        "title": "Sin conciliar",
        "body": "Filtra movimientos pendientes de conciliación."
      },
      "pending_review": {
        "title": "Revisión interna",
        "body": "Selecciona los movimientos pendientes de revisión interna."
      },
      "all": {
        "title": "Todos",
        "body": "Muestra movimientos de todos los estados de la consulta."
      },
      "search": {
        "title": "Buscar",
        "body": "Filtra por texto sin modificar las operaciones."
      },
      "statementFilter": {
        "title": "Filtrar extracto",
        "body": "Limita el listado al extracto seleccionado."
      },
      "dates": {
        "title": "Rango de fechas",
        "body": "Limita el período de movimientos que se consulta."
      },
      "select": {
        "title": "Seleccionar movimiento",
        "body": "Marca el movimiento para una operación posterior; no lo concilia."
      },
      "reconcile": {
        "title": "Conciliar seleccionados",
        "body": "Abre confirmación para conciliar los movimientos marcados."
      },
      "unreconcile": {
        "title": "Deshacer conciliación",
        "body": "Solicita revertir la conciliación de los seleccionados, sujeto a validaciones."
      },
      "adjust": {
        "title": "Ajuste",
        "body": "Abre el formulario de ajuste para revisar y confirmar explícitamente."
      },
      "createJE": {
        "title": "Crear asientos contables",
        "body": "Determina si al confirmar se solicitarán asientos contables publicados; cambiar la opción no publica por sí solo."
      },
      "deposits": {
        "title": "Depósitos y créditos",
        "body": "Movimientos bancarios de entrada en la consulta."
      },
      "payments": {
        "title": "Pagos y débitos",
        "body": "Movimientos bancarios de salida en la consulta."
      },
      "selectAll": {
        "title": "Marcar todos",
        "body": "Selecciona los movimientos visibles de este listado; no ejecuta la conciliación."
      },
      "date": {
        "title": "Fecha bancaria",
        "body": "Fecha del movimiento, no fecha de importación."
      },
      "description": {
        "title": "Descripción",
        "body": "Texto y referencia del movimiento bancario."
      },
      "amount": {
        "title": "Importe",
        "body": "Importe bancario del movimiento seleccionado."
      },
      "counterpart": {
        "title": "Contrapartida",
        "body": "Cuenta contable asignada al movimiento, distinta de la propia cuenta bancaria."
      },
      "matchedRule": {
        "title": "Regla coincidente",
        "body": "Regla o coincidencia indicada por el sistema para este movimiento."
      },
      "split": {
        "title": "Dividir movimiento",
        "body": "Permite distribuir un movimiento entre varias cuentas, manteniendo el total."
      },
      "approve": {
        "title": "Aprobar revisión",
        "body": "Confirma el movimiento sometido a revisión interna."
      },
      "reject": {
        "title": "Rechazar revisión",
        "body": "Rechaza la revisión interna del movimiento."
      },
      "cancel": {
        "title": "Cancelar",
        "body": "Cierra la ventana sin confirmar la acción pendiente."
      }
    },
    "movements": {
      "heading": {
        "title": "Resumen de movimientos",
        "body": "Consolida líneas de asientos confirmados y movimientos bancarios conciliados sin asiento confirmado equivalente, evitando contar dos veces la misma operación."
      },
      "retry": {
        "title": "Reintentar",
        "body": "Vuelve a cargar el resumen si una consulta falló."
      },
      "from": {
        "title": "Desde",
        "body": "Fecha inicial del período contable consultado."
      },
      "to": {
        "title": "Hasta",
        "body": "Fecha final del período contable consultado."
      },
      "filter": {
        "title": "Filtrar",
        "body": "Actualiza el resumen de acuerdo con las fechas y cuenta elegidas."
      },
      "account": {
        "title": "Cuenta contable",
        "body": "Cuenta del plan que se consulta; todas incluye las cuentas disponibles en la consulta."
      },
      "debit": {
        "title": "Cargo",
        "body": "Importe del lado debe de los movimientos incluidos. No equivale a un ingreso bancario."
      },
      "credit": {
        "title": "Abono",
        "body": "Importe del lado haber de los movimientos incluidos. No equivale a un egreso bancario."
      },
      "net": {
        "title": "Movimiento neto",
        "body": "Total cargos menos total abonos de los movimientos incluidos, no utilidad ni saldo bancario."
      },
      "count": {
        "title": "Total transacciones",
        "body": "Cantidad de transacciones contabilizadas por la consulta sin duplicar las conciliadas con asiento."
      },
      "recent": {
        "title": "Movimientos recientes",
        "body": "Listado de movimientos recientes de la consulta; no necesariamente contiene todos los resultados."
      },
      "chart": {
        "title": "Por tipo",
        "body": "Compara cargos y abonos por tipo de cuenta contable."
      },
      "byAccount": {
        "title": "Por cuenta",
        "body": "Agrupa cargos, abonos y su diferencia por cuenta contable."
      },
      "date": {
        "title": "Fecha",
        "body": "Fecha contable del movimiento."
      },
      "description": {
        "title": "Descripción",
        "body": "Concepto del movimiento contable."
      },
      "reference": {
        "title": "Referencia",
        "body": "Identificador auxiliar del movimiento, si está informado."
      },
      "code": {
        "title": "Código",
        "body": "Código de identificación de la cuenta contable."
      },
      "name": {
        "title": "Nombre",
        "body": "Nombre de la cuenta contable."
      },
      "type": {
        "title": "Tipo",
        "body": "Grupo contable de la cuenta."
      }
    },
    "reports": {
      "heading": {
        "title": "Reportes",
        "body": "Consulta informes contables y de conciliación de la empresa; los filtros y exportaciones no cambian las operaciones."
      },
      "trial": {
        "title": "Balance de comprobación",
        "body": "Presenta cargos, abonos y saldo neto por cuenta al corte seleccionado."
      },
      "transactions": {
        "title": "Listado de transacciones",
        "body": "Presenta las líneas contables del período y cuenta seleccionados."
      },
      "reconciliation": {
        "title": "Resumen de conciliación",
        "body": "Muestra los indicadores y movimientos pendientes de la cuenta bancaria elegida."
      },
      "asOf": {
        "title": "Fecha de corte",
        "body": "El informe incluye los datos hasta esta fecha contable."
      },
      "refresh": {
        "title": "Actualizar",
        "body": "Vuelve a consultar el informe seleccionado."
      },
      "csv": {
        "title": "Descargar CSV",
        "body": "Exporta los datos del informe en formato tabular, sin publicar asientos."
      },
      "pdf": {
        "title": "Descargar PDF",
        "body": "Genera una versión del informe para leer o compartir, sin alterar los registros."
      },
      "print": {
        "title": "Imprimir",
        "body": "Abre la versión de impresión del informe."
      },
      "handoff": {
        "title": "Entrega al contador",
        "body": "Prepara información de trabajo para el contador, no una declaración fiscal oficial."
      },
      "descriptions": {
        "title": "Incluir descripciones",
        "body": "Incluye las descripciones detalladas en la entrega al contador si se marca."
      },
      "handoffCsv": {
        "title": "CSV para contador",
        "body": "Genera la entrega de trabajo en CSV del período seleccionado."
      },
      "handoffPdf": {
        "title": "Documento para contador",
        "body": "Genera la versión del informe de trabajo para el contador."
      },
      "prev": {
        "title": "Página anterior",
        "body": "Consulta la página anterior del listado."
      },
      "next": {
        "title": "Página siguiente",
        "body": "Consulta la página siguiente sin modificar datos."
      },
      "total": {
        "title": "Movimientos totales",
        "body": "Cantidad total de movimientos informados para la cuenta bancaria."
      },
      "reconciled": {
        "title": "Conciliados",
        "body": "Cantidad e importe de los movimientos conciliados."
      },
      "pending": {
        "title": "Sin conciliar",
        "body": "Cantidad e importe de movimientos pendientes."
      },
      "percentage": {
        "title": "Porcentaje conciliado",
        "body": "Proporción de movimientos conciliados respecto del total."
      },
      "balance": {
        "title": "Saldo neto",
        "body": "Diferencia entre cargos y abonos mostrados para la cuenta."
      },
      "type": {
        "title": "Tipo de reporte",
        "body": "Selecciona el informe financiero que se desea generar."
      },
      "format": {
        "title": "Formato de salida",
        "body": "Selecciona el formato de exportación o impresión."
      },
      "generate": {
        "title": "Generar reporte",
        "body": "Solicita generar el informe seleccionado en el formato y período elegidos."
      }
    },
    "exports": {
      "allData": {"title":"Exportación del plan de cuentas","body":"Esta opción exporta actualmente el plan de cuentas en CSV. No reemplaza un respaldo completo de la base de datos."},
      "heading": {
        "title": "Exportar datos",
        "body": "Permite generar archivos de trabajo de la empresa. Exportar no cambia los registros contables."
      },
      "csv": {
        "title": "Elegir CSV",
        "body": "Selecciona un formato tabular para el archivo a generar."
      },
      "pdf": {
        "title": "Elegir PDF",
        "body": "Selecciona un documento para lectura e impresión."
      },
      "from": {
        "title": "Desde",
        "body": "Fecha inicial del período solicitado para esta exportación."
      },
      "to": {
        "title": "Hasta",
        "body": "Fecha final del período solicitado para esta exportación."
      },
      "generate": {
        "title": "Exportar",
        "body": "Genera el archivo del tipo, formato y alcance seleccionados. Los datos exportados pueden ser sensibles; consultá el alcance antes de compartir."
      },
      "history": {
        "title": "Exportaciones recientes",
        "body": "Historial de exportaciones con su tipo, formato y fecha de creación."
      }
    },
    "settings": {
      "entityMemory": {
        "title": "Guardar relación confirmada",
        "body": "Confirma el significado o relación escrito para esta entidad en la empresa activa. No cambia las cuentas ni ejecuta reglas. Cancelá si la información no es correcta."
      },
      "entityLookup": {
        "title": "Buscar identidad de empresa",
        "body": "Revisa primero la información guardada. Si hace falta, busca únicamente el nombre comercial en una fuente pública; no envía importes ni descripciones bancarias. Confirmá la coincidencia y la relación."
      },
      "pendingEntities": {
        "title": "Entidades pendientes",
        "body": "Muestra grupos todavía no identificados o sin relación confirmada. El número de grupos no equivale al número de movimientos. Revisá cada caso sin modificar automáticamente sus reglas."
      },
      "localAI": {
        "title": "IA local experimental",
        "body": "E5 se ejecuta en el equipo cuando está disponible. No necesita clave API ni cupo de un proveedor externo. Puede tardar al cargar o no resolver algunas preguntas; revisá siempre sus propuestas."
      },
      "heading": {
        "title": "Configuración",
        "body": "Administra el perfil, la empresa, usuarios, permisos, períodos fiscales, respaldos y herramientas disponibles. La ayuda no modifica la configuración."
      },
      "profile": {
        "title": "Perfil de usuario",
        "body": "Información personal del usuario que inició sesión."
      },
      "editProfile": {
        "title": "Editar perfil",
        "body": "Habilita el formulario para revisar y cambiar los datos personales."
      },
      "name": {
        "title": "Nombre",
        "body": "Nombre o apellido registrado para identificar al usuario."
      },
      "email": {
        "title": "Correo electrónico",
        "body": "Dirección de correo registrada. En el perfil personal se muestra como no editable."
      },
      "phone": {
        "title": "Teléfono",
        "body": "Número de contacto registrado."
      },
      "address": {
        "title": "Domicilio",
        "body": "Datos de calle, localidad, estado y código postal registrados."
      },
      "photo": {
        "title": "Imagen",
        "body": "Fotografía de perfil o logo que identifica al usuario o la empresa."
      },
      "save": {
        "title": "Guardar cambios",
        "body": "Solicita guardar los datos del formulario. No se ejecuta en modo ayuda."
      },
      "cancel": {
        "title": "Cancelar",
        "body": "Cierra el formulario sin confirmar los cambios pendientes."
      },
      "company": {
        "title": "Datos de empresa",
        "body": "Identificación y datos de contacto de la empresa activa."
      },
      "legal": {
        "title": "Razón social",
        "body": "Nombre legal de la empresa registrada."
      },
      "tax": {
        "title": "Identificación fiscal",
        "body": "Número de identificación tributaria de la empresa."
      },
      "entityFirst": {
        "title": "Modo de entidades",
        "body": "Controla la modalidad de revisión de entidades para esta empresa; no modifica movimientos por sí solo."
      },
      "dateFormat": {
        "title": "Formato de fechas",
        "body": "Elegí mes/día/año, día/mes/año o ISO para la empresa activa. Cambia la presentación, no las fechas contables, filtros válidos ni saldos. Si el extracto tiene fechas ambiguas, se confirma su formato por separado."
      },
      "companies": {
        "title": "Empresas registradas",
        "body": "Muestra las empresas a las que se tiene acceso según permisos."
      },
      "newCompany": {
        "title": "Crear empresa",
        "body": "Abre o confirma el registro de otra empresa según el control seleccionado."
      },
      "users": {
        "title": "Usuarios",
        "body": "Muestra los usuarios administrados y sus estados."
      },
      "invite": {
        "title": "Invitar usuario",
        "body": "Prepara la incorporación de un usuario con los datos requeridos."
      },
      "password": {
        "title": "Contraseña",
        "body": "Dato de autenticación. La ayuda explica el campo sin mostrar su valor."
      },
      "role": {
        "title": "Rol",
        "body": "Nivel de acceso asignado; no equivale a dar todos los permisos."
      },
      "status": {
        "title": "Estado",
        "body": "Identifica si el registro está activo o inactivo."
      },
      "periods": {
        "title": "Períodos fiscales",
        "body": "Define y revisa los intervalos de trabajo contable y su estado de bloqueo."
      },
      "year": {
        "title": "Año fiscal",
        "body": "Año para el que se generan o cierran períodos fiscales."
      },
      "closingAccount": {
        "title": "Cuenta de cierre",
        "body": "Cuenta contable indicada para la operación de cierre fiscal."
      },
      "strategy": {
        "title": "Estrategia de períodos",
        "body": "Determina el método de generación del calendario fiscal."
      },
      "month": {
        "title": "Mes de inicio",
        "body": "Mes inicial del calendario fiscal personalizado."
      },
      "generate": {
        "title": "Generar períodos",
        "body": "Solicita generar períodos según el año y estrategia seleccionados."
      },
      "closeYear": {
        "title": "Cerrar ejercicio",
        "body": "Solicita el cierre anual según las validaciones del sistema; requiere revisión previa."
      },
      "newPeriod": {
        "title": "Agregar período",
        "body": "Prepara un período fiscal con nombre y fechas."
      },
      "periodName": {
        "title": "Nombre del período",
        "body": "Identificador del intervalo fiscal."
      },
      "lock": {
        "title": "Bloquear período",
        "body": "Solicita bloquear operaciones contables del período. No se ejecuta al consultar ayuda."
      },
      "backup": {
        "title": "Crear respaldo",
        "body": "Genera un respaldo protegido de la empresa con las credenciales requeridas."
      },
      "restore": {
        "title": "Restaurar respaldo",
        "body": "Solicita recuperar datos desde un respaldo. Revisá empresa y archivo antes de confirmar; la ayuda no restaura."
      },
      "backupHistory": {
        "title": "Historial de respaldos",
        "body": "Muestra los respaldos registrados y sus opciones disponibles."
      },
      "download": {
        "title": "Descargar respaldo",
        "body": "Descarga el archivo de respaldo seleccionado. Conservá su protección."
      },
      "portable": {
        "title": "Restauración portable",
        "body": "Proceso de validación de identidad y autorización para restaurar un respaldo portable."
      },
      "token": {
        "title": "Código de autorización",
        "body": "Código requerido para verificar la restauración; la ayuda nunca muestra su valor."
      },
      "diagnostics": {
        "title": "Diagnóstico",
        "body": "Consulta el estado y comprobaciones del sistema según permisos."
      },
      "runDiagnostic": {
        "title": "Ejecutar diagnóstico",
        "body": "Inicia las comprobaciones del sistema, no las realiza al consultar ayuda."
      },
      "provider": {
        "title": "Proveedor de IA",
        "body": "Elegí el proveedor externo o la opción E5 local, si está disponible en tu equipo. Un proveedor externo tiene sus propias claves, permisos y cupos. E5 local es experimental y no requiere clave API."
      },
      "model": {
        "title": "Modelo",
        "body": "En proveedores externos seleccioná un modelo que tu cuenta pueda utilizar. E5 local usa el modelo instalado; no depende de una clave ni de un modelo remoto."
      },
      "key": {
        "title": "Clave de API",
        "body": "Credencial privada del proveedor. La ayuda nunca lee ni muestra su valor."
      },
      "showKey": {
        "title": "Mostrar u ocultar clave",
        "body": "Alterna la visibilidad del campo; no revela la clave mientras se consulta ayuda."
      },
      "verify": {
        "title": "Verificar conexión",
        "body": "Comprueba que la IA configurada pueda responder. Un proveedor externo puede consumir su cuota; E5 local comprueba el modelo instalado sin pedir clave API. Verificar no activa la configuración."
      },
      "activateAI": {
        "title": "Guardar y activar IA",
        "body": "Activa la configuración verificada. Si cambiás proveedor, modelo o clave, volvé a comprobar. La IA es opcional: las operaciones manuales y los controles contables siguen disponibles."
      },
      "connectAI": {
        "title": "Conectar proveedor",
        "body": "Abre el proceso de autorización del proveedor; no se inicia durante ayuda."
      },
      "entity": {
        "title": "Entidades",
        "body": "Administra personas y empresas conocidas, la relación confirmada y los recuerdos de la empresa. Identificar una entidad no asigna una cuenta ni contabiliza movimientos."
      },
      "newEntity": {
        "title": "Nueva entidad",
        "body": "Abre el formulario de creación de una entidad."
      },
      "deleteEntity": {
        "title": "Eliminar entidad",
        "body": "Solicita eliminar la información de la entidad según las validaciones del sistema."
      },
      "reclassifyEntity": {
        "title": "Reclasificar entidades",
        "body": "Prepara el cambio de clasificación de las entidades seleccionadas."
      },
      "selected": {
        "title": "Seleccionar registros",
        "body": "Marca los registros para una operación posterior; no confirma la operación."
      }
    },
    "workflow": {
      "heading": {
        "title": "Flujo contable de la empresa",
        "body": "Representa las etapas reales del sistema. Verde indica etapa completa, naranja indica pendientes o actividad parcial y gris indica etapa bloqueada o no iniciada."
      },
      "accounts": {
        "title": "Plan de Cuentas",
        "body": "Organiza las cuentas de la empresa antes de imputar movimientos."
      },
      "banks": {
        "title": "Bancos",
        "body": "Registra las cuentas bancarias y su vinculación contable."
      },
      "import": {
        "title": "Importación",
        "body": "Registra los extractos y movimientos bancarios."
      },
      "rules": {
        "title": "Reglas de clasificación",
        "body": "Las reglas automatizan asignaciones. Los grupos analizados, reglas creadas y movimientos asignados son métricas distintas."
      },
      "reconciliation": {
        "title": "Conciliación",
        "body": "Muestra el avance de conciliación de movimientos, independiente de la creación de reglas."
      },
      "journal": {
        "title": "Asientos de diario",
        "body": "Distingue movimientos contabilizados y asientos todavía pendientes de confirmar."
      },
      "reports": {
        "title": "Reportes",
        "body": "Indica si existe información para reportes completos o parciales, según las etapas contables previas."
      },
      "edge": {
        "title": "Conexión del flujo",
        "body": "Representa una ruta operativa posible entre las etapas; los atajos no eliminan las validaciones de cada operación."
      }
    },
    "structure": {
      "summary": {"title":"Resumen de estructura","body":"Presenta los mismos datos confirmados del diagrama, sin inferir relaciones adicionales."},
      "summaryCounts": {
        "title": "Entidades y categorías",
        "body": "Cuenta entidades únicas y categorías con datos confirmados, incluidas categorías propias de cada empresa. Una entidad puede pertenecer a más de un grupo: no sumes los grupos para obtener el total."
      },
      "summaryGroup": {"title":"Detalle por categoría","body":"Muestra la cantidad y los nombres de las entidades registradas bajo esta relación. Los grupos no son necesariamente excluyentes."},
      "summaryGuide": {"title":"Cómo leer el diagrama","body":"Explica el significado de las tarjetas y ramas. No representa porcentajes de propiedad ni movimientos de dinero."},
      "heading": {
        "title": "Estructura de empresa",
        "body": "Muestra personas y empresas conocidas según entidades y relaciones confirmadas de la empresa activa. Los recuentos se basan en esa misma información, no en suposiciones ni roles fijos."
      },
      "company": {
        "title": "Empresa activa",
        "body": "Nombre de la empresa y cantidad de entidades registradas en esta vista."
      },
      "category": {
        "title": "Grupo de entidades",
        "body": "Agrupa las entidades por su relación registrada. Pulsar abre el listado de ese grupo."
      },
      "entity": {
        "title": "Entidad registrada",
        "body": "Nombre o patrón y relación guardada; no implica una cuenta contable asignada ni una regla activa."
      },
      "refresh": {
        "title": "Reintentar",
        "body": "Vuelve a consultar la estructura de la empresa activa."
      }
    },
    "assistant": {
      "ruleWorkflow": {
        "title": "Cómo crear una regla: Reglas Bancarias",
        "body": "Abrí Asistente IA y elegí Crear Regla, o entrá en Reglas Bancarias para revisar un movimiento. Entender y guardar el significado no imputa nada.",
        "unavailable": "La creación de reglas bancarias no está habilitada en esta empresa. Revisá sus módulos y permisos."
      },
      "processing": {
        "title": "Analizando",
        "body": "El cerebro animado indica que se está procesando la consulta. Desaparece al terminar; no significa que se haya guardado información ni imputado un movimiento."
      },
      "activeEngine": {
        "title": "IA conectada",
        "body": "Muestra el proveedor y modelo activo. El saludo no depende de su nombre. Si es local, no utiliza la cuota de un proveedor externo; es experimental y puede no resolver algunas consultas."
      },
      "heading": {
        "title": "Asistente IA",
        "body": "Consultá información de la empresa activa o prepará una regla. Arriba se indica la IA conectada. Sus respuestas requieren revisión; no genera asientos por conversar. F1 es ayuda local sin IA."
      },
      "chat": {
        "title": "Conversación",
        "body": "Preguntá en lenguaje natural sobre la empresa activa, por ejemplo reglas, movimientos, cuentas y entidades. El asistente usa las herramientas habilitadas y puede pedir una aclaración o no resolver la consulta."
      },
      "rule": {
        "title": "Crear regla",
        "body": "Prepara un borrador por conversación. En IA local, indicá texto exacto, criterio, dirección y cuenta existente si la propuesta no puede inferirlos. Revisá el resultado; no activa ni aplica reglas automáticamente."
      },
      "message": {
        "title": "Escribir consulta",
        "body": "Campo para escribir la consulta o respuesta que se enviaría al asistente; F1 no envía nada."
      },
      "send": {
        "title": "Enviar consulta",
        "body": "Envía el texto al asistente según la configuración de IA. No lo ejecuta durante la ayuda."
      },
      "prepareAccount": {
        "title": "Preparar cuenta",
        "body": "Abre el asistente de creación de una cuenta contable para revisión."
      },
      "saveAccount": {
        "title": "Guardar cuenta",
        "body": "Solicita crear la cuenta propuesta después de la confirmación."
      },
      "memory": {
        "title": "Propuesta de memoria",
        "body": "Muestra información para recordar en esta empresa. Revisá su contenido antes de guardar; recordar no crea una cuenta, no activa una regla ni imputa movimientos."
      },
      "saveMemory": {
        "title": "Guardar memoria",
        "body": "Confirma la información propuesta para la memoria de esta empresa."
      },
      "discardMemory": {
        "title": "Descartar memoria",
        "body": "Descarta la propuesta sin guardarla."
      },
      "saveRule": {
        "title": "Guardar regla",
        "body": "Guarda el borrador revisado, sin activarlo ni aplicarlo al historial por esa sola acción. Comprobá condiciones, dirección, cuentas y concepto."
      },
      "activate": {
        "title": "Activar regla",
        "body": "Activa la regla revisada para futuras coincidencias. No aplica al historial ni genera asientos. Para aplicar al historial necesitás una nueva vista previa real."
      },
      "apply": {
        "title": "Aplicar al historial",
        "body": "Seleccioná el período y revisá los movimientos exactos, importes y cuentas. Si no hay movimientos, evidencia o vista previa válida, Aplicar queda deshabilitado. Solo una confirmación válida autoriza contabilizar."
      },
      "period": {
        "title": "Período revisado",
        "body": "Selecciona el intervalo que se utilizará para preparar la vista previa del historial."
      },
      "close": {
        "title": "Cerrar asistente",
        "body": "Cierra la ventana del asistente; consultar ayuda no la cierra."
      }
    },
    "selection": {
      "heading": {
        "title": "Seleccionar empresa",
        "body": "Elegí una empresa a la que tenés acceso para entrar a su espacio contable. La selección no cambia sus datos."
      },
      "choose": {
        "title": "Entrar a la empresa",
        "body": "Selecciona esta empresa como activa y abre su Panel."
      },
      "console": {
        "title": "Consola de Administración",
        "body": "Acceso de superadministrador para gestionar empresas, usuarios y bitácoras globales. No es el panel contable de una empresa."
      },
      "logout": {
        "title": "Cerrar sesión",
        "body": "Finaliza la sesión actual; no elimina datos."
      },
      "retry": {
        "title": "Reintentar",
        "body": "Vuelve a consultar las empresas disponibles sin crear ninguna."
      },
      "create": {
        "title": "Crear primera empresa",
        "body": "Definí al menos una condición válida, la dirección y la cuenta del plan. Se guarda como borrador salvo activación expresamente confirmada. Crear no imputa movimientos."
      }
    },
    "admin": {
      "heading": {
        "title": "Consola de Administración",
        "body": "Supervisa empresas, usuarios y bitácora de todo el sistema según los permisos de superadministrador. Se distingue del Panel contable de una empresa."
      },
      "dashboard": {
        "title": "Panel de control",
        "body": "Resumen global de empresas, usuarios y registros de actividad."
      },
      "companies": {
        "title": "Empresas globales",
        "body": "Acceso a las empresas registradas y a sus detalles y controles administrativos."
      },
      "users": {
        "title": "Usuarios globales",
        "body": "Acceso a la administración global de usuarios y sus roles."
      },
      "logs": {
        "title": "Bitácora de logs",
        "body": "Historial global de eventos y operaciones registrados en el sistema."
      },
      "companiesCount": {
        "title": "Total de empresas",
        "body": "Cantidad de empresas registradas en el sistema. Pulsar abre Empresas Globales."
      },
      "usersCount": {
        "title": "Usuarios globales",
        "body": "Cantidad de usuarios registrados en todo el sistema. Pulsar abre su administración."
      },
      "logsCount": {
        "title": "Registros de actividad",
        "body": "Cantidad de registros de bitácora informados por el sistema. Pulsar abre la bitácora."
      },
      "load": {
        "title": "Carga del servidor",
        "body": "Este indicador aún no recibe una medición de carga; el guion significa dato no disponible, no cero."
      },
      "authorized": {
        "title": "Acceso autorizado",
        "body": "Identifica que se está en la consola global de superadministrador; la ayuda no concede permisos."
      },
      "selectCompany": {
        "title": "Seleccionar empresa",
        "body": "Regresa al selector para entrar a una empresa, sin cerrar la sesión."
      }
    },
    "adminCompanies": {
      "heading": {
        "title": "Empresas Globales",
        "body": "Administra la información de empresas registradas respetando los permisos. No se hacen cambios mientras está activa la ayuda."
      },
      "search": {
        "title": "Buscar empresas",
        "body": "Filtra la lista de empresas por los criterios de búsqueda."
      },
      "card": {
        "title": "Empresa registrada",
        "body": "Datos de identificación y estado de la empresa; las acciones permiten editar, eliminar o revisar accesos."
      },
      "edit": {
        "title": "Editar empresa",
        "body": "Abre el formulario de edición de la empresa seleccionada."
      },
      "delete": {
        "title": "Eliminar empresa",
        "body": "Solicita la eliminación permanente de la empresa, sujeta a confirmación y restricciones. F1 no la elimina."
      },
      "access": {
        "title": "Accesos de empresa",
        "body": "Abre el detalle de la empresa y de los usuarios con acceso autorizado."
      },
      "assign": {
        "title": "Asignar usuario",
        "body": "Prepara la asignación explícita de un usuario y su rol en la empresa elegida."
      },
      "revoke": {
        "title": "Revocar acceso",
        "body": "Solicita retirar el acceso del usuario a esta empresa; no equivale a eliminar su usuario global."
      },
      "chooseUser": {
        "title": "Seleccionar usuario",
        "body": "Selecciona el usuario global al que se quiere dar acceso a esta empresa."
      },
      "created": {
        "title": "Fecha de creación",
        "body": "Fecha registrada de creación de la empresa en el sistema."
      },
      "restore": {
        "title": "Restaurar empresa desde respaldo",
        "body": "Abre la recuperación autorizada de un respaldo portable. La ayuda no accede al archivo ni inicia la restauración."
      }
    },
    "adminUsers": {
      "heading": {
        "title": "Usuarios Globales",
        "body": "Administra usuarios del sistema y sus roles globales. Los permisos se controlan por las validaciones existentes, que la ayuda no modifica."
      },
      "search": {
        "title": "Buscar usuarios",
        "body": "Filtra los usuarios por los datos disponibles en el listado."
      },
      "new": {
        "title": "Nuevo usuario",
        "body": "Abre el formulario para registrar un usuario global."
      },
      "card": {
        "title": "Usuario registrado",
        "body": "Muestra la identidad, rol y estado del usuario. La ayuda no modifica accesos."
      },
      "edit": {
        "title": "Editar usuario",
        "body": "Abre los datos editables del usuario seleccionado."
      },
      "delete": {
        "title": "Eliminar usuario",
        "body": "Solicita eliminar el usuario global según las restricciones del sistema. La operación requiere confirmación y puede ser rechazada."
      },
      "showPassword": {
        "title": "Mostrar u ocultar contraseña",
        "body": "Controla la visibilidad de la contraseña escrita, sin revelarla al consultar ayuda."
      },
      "confirmPassword": {
        "title": "Confirmar contraseña",
        "body": "Repite la contraseña para comprobar que coincide. La ayuda no muestra el valor."
      },
      "role": {
        "title": "Rol global",
        "body": "Permiso de ámbito global del usuario. El superadministrador puede acceder a la consola de administración; asignar un rol no concede otros accesos automáticamente."
      }
    },
    "adminLogs": {
      "heading": {
        "title": "Bitácora de Logs",
        "body": "Consulta el historial global de eventos registrados. La ayuda es informativa y no modifica los registros de auditoría."
      },
      "search": {
        "title": "Buscar en bitácora",
        "body": "Filtra los registros cargados por usuario, acción, entidad, empresa o detalles."
      },
      "date": {
        "title": "Fecha y hora",
        "body": "Momento registrado del evento de auditoría, distinto de una fecha contable."
      },
      "user": {
        "title": "Usuario",
        "body": "Identidad asociada al evento o sistema cuando no hay un usuario identificado."
      },
      "action": {
        "title": "Acción y entidad",
        "body": "Tipo de operación registrada y objeto sobre el que se realizó."
      },
      "company": {
        "title": "Empresa",
        "body": "Empresa asociada al evento, cuando corresponde."
      },
      "details": {
        "title": "Detalles",
        "body": "Información adicional guardada para el evento. La ayuda no copia su contenido ni modifica la bitácora."
      }
    },
    "accounts": {
      "heading": {
        "title": "Plan de Cuentas",
        "body": "Organiza las cuentas contables de la empresa por tipo y jerarquía. Consultar la ayuda no modifica ninguna cuenta."
      },
      "count": {
        "title": "Cantidad de cuentas",
        "body": "Cantidad de cuentas cargadas en la vista actual; puede depender de la búsqueda o filtro."
      },
      "newAccount": {
        "title": "Nueva cuenta",
        "body": "Abre el formulario para crear una cuenta contable. Nada se guarda hasta confirmar el formulario."
      },
      "newSubaccount": {
        "title": "Nueva subcuenta",
        "body": "Abre un formulario bajo la cuenta seleccionada, con código sugerido, tipo y saldo normal heredados."
      },
      "search": {
        "title": "Buscar cuentas",
        "body": "Filtra por texto de cuenta; no cambia la jerarquía guardada."
      },
      "filter": {
        "title": "Filtrar por tipo",
        "body": "Limita la vista a un tipo contable o muestra todos los tipos."
      },
      "expandAll": {
        "title": "Vista expandida",
        "body": "Despliega las secciones y ramas para ver sus subcuentas."
      },
      "collapseAll": {
        "title": "Vista contraída",
        "body": "Contrae las ramas y secciones sin eliminar ni modificar las cuentas."
      },
      "typeFilter": {
        "title": "Resumen por tipo",
        "body": "Muestra cuántas cuentas cargadas corresponden a este tipo; permite activar o quitar su filtro."
      },
      "section": {
        "title": "Sección de cuentas",
        "body": "Agrupa cuentas de este tipo; al pulsar se despliega o contrae la sección."
      },
      "row": {
        "title": "Cuenta contable",
        "body": "Selecciona la cuenta para trabajar con ella. Insert permite preparar una subcuenta, Enter editar y Delete solicitar eliminación cuando está seleccionada."
      },
      "expand": {
        "title": "Expandir o contraer",
        "body": "Muestra u oculta las subcuentas de esta cuenta; no cambia su pertenencia."
      },
      "code": {
        "title": "Código contable",
        "body": "Identificador de la cuenta en el plan; permite reconocerla dentro de la jerarquía."
      },
      "name": {
        "title": "Nombre de la cuenta",
        "body": "Descripción con la que se reconoce la cuenta en el plan y en las operaciones contables."
      },
      "system": {
        "title": "Cuenta del sistema",
        "body": "El candado indica una cuenta protegida del sistema; su eliminación está restringida."
      },
      "balance": {
        "title": "Saldo mostrado",
        "body": "Importe de saldo que el sistema muestra para esta cuenta. No es necesariamente el saldo de una cuenta bancaria."
      },
      "accountType": {
        "title": "Tipo de cuenta",
        "body": "Determina el grupo contable de la cuenta, por ejemplo activo, pasivo, patrimonio, ingreso o gasto."
      },
      "inactive": {
        "title": "Cuenta inactiva",
        "body": "Esta cuenta está marcada como inactiva. No equivale a borrar sus registros históricos."
      },
      "activate": {
        "title": "Activar cuenta",
        "body": "Solicita habilitar la cuenta para su uso; no modifica asientos anteriores."
      },
      "deactivate": {
        "title": "Desactivar cuenta",
        "body": "Solicita deshabilitar la cuenta para nuevas operaciones; no equivale a eliminarla."
      },
      "edit": {
        "title": "Editar cuenta",
        "body": "Abre el formulario para revisar sus datos y jerarquía. No guarda cambios automáticamente."
      },
      "delete": {
        "title": "Eliminar cuenta",
        "body": "Solicita la eliminación de la cuenta, sujeta a las validaciones del sistema. No es lo mismo que desactivarla."
      },
      "form": {
        "title": "Formulario de cuenta",
        "body": "Permite preparar o editar los datos de una cuenta contable. Los cambios se guardan al confirmar."
      },
      "normalBalance": {
        "title": "Saldo normal",
        "body": "Indica el lado contable (debe o haber) en que normalmente aumenta el saldo de la cuenta, no el signo de un movimiento bancario."
      },
      "parent": {
        "title": "Cuenta padre",
        "body": "Agrupa la cuenta debajo de otra cuenta. Sin padre queda como cuenta raíz."
      },
      "cancel": {
        "title": "Cancelar",
        "body": "Cierra la ventana sin confirmar la operación pendiente."
      },
      "save": {
        "title": "Guardar cuenta",
        "body": "Valida y solicita guardar los datos del formulario. En modo ayuda no ejecuta el guardado."
      },
      "confirmDelete": {
        "title": "Confirmar eliminación",
        "body": "Solicita eliminar la cuenta indicada. Las restricciones del sistema determinan si se permite; en modo ayuda no se ejecuta."
      }
    },
    "activity": {
      "heading": {
        "title": "Actividad bancaria",
        "body": "Consultá entradas, salidas y saldos de la cuenta y el año elegidos. No es un estado de resultados contable."
      },
      "account": {
        "title": "Cuenta bancaria",
        "body": "Selecciona la cuenta cuyos extractos y movimientos se muestran."
      },
      "year": {
        "title": "Año",
        "body": "Selecciona el año de las fechas bancarias de los movimientos, no el año de importación."
      },
      "refresh": {
        "title": "Actualizar",
        "body": "Vuelve a consultar la actividad de la cuenta y año seleccionados; no modifica los extractos."
      },
      "import": {
        "title": "Importar extractos",
        "body": "Abre la sección de bancos para gestionar cuentas y sus extractos."
      },
      "overviewTab": {
        "title": "Resumen",
        "body": "Muestra saldos originales, totales de movimientos y preparación contable de la cuenta."
      },
      "movementsTab": {
        "title": "Movimientos",
        "body": "Abre los filtros, indicadores y listado de movimientos de la consulta."
      },
      "chartsTab": {
        "title": "Gráficos",
        "body": "Muestra representaciones visuales de los movimientos y saldos; cada gráfico indica su alcance."
      },
      "monthlyTab": {
        "title": "Resumen mensual",
        "body": "Agrupa entradas, salidas y diferencia por mes, junto al saldo original del extracto."
      },
      "filtersActive": {
        "title": "Filtros activos",
        "body": "Los filtros modifican los movimientos incluidos y sus subtotales, no los saldos originales del banco."
      },
      "source": {
        "title": "Saldos de los extractos",
        "body": "Los saldos proceden de los extractos importados, independientemente de los filtros."
      },
      "opening": {
        "title": "Saldo inicial",
        "body": "Importe original al inicio del período cubierto por los extractos, sin aplicar filtros."
      },
      "closing": {
        "title": "Saldo final",
        "body": "Saldo original al cierre del extracto correspondiente; no se recalcula con los filtros ni se sustituye por cero si falta."
      },
      "coverage": {
        "title": "Cobertura de extractos",
        "body": "Advierte si el período no está completo o no se puede verificar la continuidad de los saldos."
      },
      "activity": {
        "title": "Actividad del período",
        "body": "Totales bancarios de los movimientos incluidos, no ingresos y gastos contables."
      },
      "count": {
        "title": "Cantidad de movimientos",
        "body": "Cuenta los movimientos incluidos en la consulta; el total corresponde a la cuenta y año cargados."
      },
      "incoming": {
        "title": "Entradas",
        "body": "Suma el dinero ingresado en los movimientos incluidos; no significa necesariamente ingresos contables."
      },
      "outgoing": {
        "title": "Salidas",
        "body": "Suma el dinero retirado en los movimientos incluidos; no significa necesariamente gastos deducibles."
      },
      "net": {
        "title": "Diferencia",
        "body": "Entradas menos salidas de los movimientos incluidos. No representa ganancia ni saldo bancario final."
      },
      "preparation": {
        "title": "Preparación contable",
        "body": "Los indicadores cuentan todos los movimientos de la cuenta y año cargados; no dependen de los filtros del listado."
      },
      "unclassified": {
        "title": "Sin clasificación guardada",
        "body": "Cantidad de movimientos sin clasificación guardada según los datos del sistema."
      },
      "pending": {
        "title": "Pendientes de conciliación",
        "body": "Movimientos cuyo estado de conciliación aún no está marcado como conciliado."
      },
      "reconciled": {
        "title": "Conciliados",
        "body": "Movimientos marcados como conciliados en el sistema."
      },
      "ignored": {
        "title": "Ignorados",
        "body": "Cuenta movimientos marcados como ignorados; no los elimina del extracto."
      },
      "unclassifiedQuick": {
        "title": "Ver sin clasificación",
        "body": "Restablece los demás filtros y muestra los movimientos sin clasificación guardada."
      },
      "pendingQuick": {
        "title": "Ver pendientes",
        "body": "Restablece los demás filtros y muestra movimientos sin conciliar."
      },
      "indicators": {
        "title": "Indicadores",
        "body": "Expande un resumen de cantidades, conciliación e importes destacados de los movimientos incluidos."
      },
      "creditCount": {
        "title": "Cantidad de entradas",
        "body": "Número de movimientos incluidos cuyo tipo es crédito."
      },
      "debitCount": {
        "title": "Cantidad de salidas",
        "body": "Número de movimientos incluidos cuyo tipo es débito."
      },
      "progress": {
        "title": "Porcentaje conciliado",
        "body": "Proporción de movimientos incluidos que figuran como conciliados."
      },
      "largestIn": {
        "title": "Mayor entrada",
        "body": "Mayor importe de un movimiento de entrada incluido en la consulta."
      },
      "largestOut": {
        "title": "Mayor salida",
        "body": "Mayor importe de un movimiento de salida incluido en la consulta."
      },
      "fees": {
        "title": "Comisiones bancarias",
        "body": "Presenta comisiones identificadas por la clasificación guardada; forman parte de las salidas. Sin identificación no se presume que sean cero."
      },
      "filters": {
        "title": "Filtros",
        "body": "Permiten limitar la consulta por fechas, meses, estado y clasificación, sin alterar los movimientos."
      },
      "from": {
        "title": "Desde",
        "body": "Fecha bancaria inicial incluida en la consulta."
      },
      "until": {
        "title": "Hasta",
        "body": "Fecha bancaria final incluida en la consulta."
      },
      "statusFilter": {
        "title": "Estado de conciliación",
        "body": "Filtra los movimientos por su estado de conciliación, sin cambiarlo."
      },
      "monthFilter": {
        "title": "Meses",
        "body": "Incluye únicamente los meses seleccionados, dentro del rango de fechas."
      },
      "incomeFilter": {
        "title": "Clasificación de entradas",
        "body": "Incluye las entradas con las clasificaciones seleccionadas; no asigna cuentas ni categorías."
      },
      "expenseFilter": {
        "title": "Clasificación de salidas",
        "body": "Incluye las salidas con las clasificaciones seleccionadas; no asigna cuentas ni categorías."
      },
      "reset": {
        "title": "Restablecer filtros",
        "body": "Vuelve a la consulta inicial de la cuenta y año seleccionados."
      },
      "movementsTable": {
        "title": "Listado de movimientos",
        "body": "Muestra las operaciones incluidas y sus datos guardados. Los encabezados permiten ordenar el listado."
      },
      "date": {
        "title": "Fecha",
        "body": "Fecha bancaria del movimiento, presentada según la configuración de la empresa."
      },
      "description": {
        "title": "Descripción",
        "body": "Texto del movimiento tal como figura en los datos importados."
      },
      "direction": {
        "title": "Dirección",
        "body": "Distingue crédito (entrada de dinero) de débito (salida de dinero), sin definir su tratamiento contable."
      },
      "amount": {
        "title": "Importe",
        "body": "Magnitud monetaria del movimiento; la columna Dirección indica si es una entrada o salida."
      },
      "category": {
        "title": "Clasificación guardada",
        "body": "Muestra la clasificación disponible en el sistema. Sin asignar indica que todavía no hay una guardada."
      },
      "status": {
        "title": "Estado",
        "body": "Indica si el movimiento está marcado como conciliado o permanece pendiente."
      },
      "more": {
        "title": "Mostrar más",
        "body": "Amplía el listado con más movimientos incluidos en la misma consulta."
      },
      "exports": {
        "title": "Exportaciones",
        "body": "Descarga archivos CSV para consulta externa; no crea asientos ni modifica los datos."
      },
      "exportRows": {
        "title": "Exportar movimientos",
        "body": "Descarga todos los movimientos incluidos por los filtros actuales, no solo las filas visibles en pantalla."
      },
      "exportMonths": {
        "title": "Exportar resumen mensual",
        "body": "Descarga el resumen de todo el año sin filtros, cuando los extractos están verificados. No es un informe contable oficial."
      },
      "categories": {
        "title": "Clasificaciones",
        "body": "Agrupa los movimientos incluidos por clasificación guardada y dirección."
      },
      "categoryShare": {
        "title": "Participación de la clasificación",
        "body": "Importe de la clasificación y porcentaje respecto del total incluido de su misma dirección."
      },
      "monthly": {
        "title": "Resumen mensual",
        "body": "Agrupa los importes filtrados por mes y conserva el saldo original informado por los extractos."
      },
      "month": {
        "title": "Mes",
        "body": "Mes del año seleccionado al que corresponde el resumen."
      },
      "closingDate": {
        "title": "Fecha de cierre",
        "body": "Fecha original de cierre del extracto utilizado para el saldo del mes."
      },
      "chartFlow": {
        "title": "Entradas y salidas",
        "body": "Compara por mes las entradas y salidas incluidas en la consulta."
      },
      "chartBalances": {
        "title": "Saldos bancarios",
        "body": "Traza los cierres originales de los últimos extractos de cada mes; los meses sin extracto quedan sin dato."
      },
      "chartCategories": {
        "title": "Clasificaciones por importe",
        "body": "Muestra la participación de cada clasificación dentro de su dirección, según los movimientos incluidos."
      },
      "chartNet": {
        "title": "Diferencia mensual",
        "body": "Muestra entradas menos salidas incluidas por mes; no equivale al resultado contable."
      },
      "chartTop": {
        "title": "Evolución por clasificación",
        "body": "Compara la evolución mensual de las clasificaciones con mayores importes de la consulta."
      },
      "chartAverage": {
        "title": "Saldo promedio diario",
        "body": "Se calcula con todos los movimientos y un saldo inicial comprobado; solo en meses completos, sin aplicar los filtros."
      },
      "chartReview": {
        "title": "Estado de revisión",
        "body": "Compara por mes cantidades de movimientos incluidos según su estado de conciliación."
      },
      "chartGroup": {
        "overview": {
          "title": "Vista general",
          "body": "Compara entradas y salidas filtradas y saldos originales."
        },
        "categories": {
          "title": "Clasificaciones",
          "body": "Distribuye los importes incluidos por clasificación y dirección."
        },
        "difference": {
          "title": "Diferencia",
          "body": "Muestra el efecto neto de las entradas y salidas incluidas."
        },
        "trends": {
          "title": "Evolución",
          "body": "Compara por mes las clasificaciones de mayor importe."
        },
        "average": {
          "title": "Saldo promedio",
          "body": "Muestra promedios de saldo diario de meses completos y verificados, independientes de los filtros."
        },
        "review": {
          "title": "Revisión",
          "body": "Muestra cantidades de movimientos por conciliación."
        }
      }
    },
    "dashboard": {
      "heading": {
        "title": "Panel",
        "body": "Resumen de la empresa activa: saldos contables, flujo, conciliación, movimientos recientes y accesos rápidos."
      },
      "error": {
        "title": "Carga incompleta",
        "body": "No se pudieron obtener los datos del Panel. Los valores de respaldo no representan una consulta exitosa."
      },
      "flowError": {
        "title": "Flujo no disponible",
        "body": "La consulta del flujo de caja falló. Podés reintentar sin cambiar ningún asiento."
      },
      "assets": {
        "title": "Total de activos",
        "body": "Suma histórica de los saldos registrados como activos, incluidos ajustes de movimientos conciliados sin asiento. No es solamente efectivo."
      },
      "liabilities": {
        "title": "Total de pasivos",
        "body": "Saldo histórico de las obligaciones registradas. Se muestra su magnitud, no necesariamente el importe a pagar hoy."
      },
      "revenue": {
        "title": "Ingresos del período",
        "body": "Ingresos contables del período fiscal vigente o, si no existe, del mes actual. No son todas las entradas bancarias."
      },
      "expenses": {
        "title": "Gastos del período",
        "body": "Gastos contables del período fiscal vigente o del mes actual cuando no hay uno configurado. No incluyen automáticamente toda salida bancaria."
      },
      "delta": {
        "title": "Variación porcentual",
        "body": "Compara con el valor de referencia anterior. Activos y pasivos se comparan con el inicio del período; ingresos y gastos con el período anterior. No se calcula si la referencia es cero."
      },
      "cashBalance": {
        "title": "Saldo bancario",
        "body": "Suma de los saldos registrados de las cuentas bancarias activas de esta empresa. Es distinto del total de activos."
      },
      "reconciled": {
        "title": "Movimientos conciliados",
        "body": "Cantidad de movimientos de la empresa marcados como conciliados; no equivale al número de asientos publicados."
      },
      "unreconciled": {
        "title": "Movimientos sin conciliar",
        "body": "Cantidad de movimientos bancarios de la empresa que todavía no están marcados como conciliados. No son reglas pendientes."
      },
      "posted": {
        "title": "Asientos publicados",
        "body": "Cantidad de asientos con estado publicado, del período fiscal vigente si existe; si no, de toda la empresa. Excluye borradores."
      },
      "flow": {
        "title": "Flujo de caja",
        "body": "Consolida asientos publicados y movimientos bancarios conciliados sin duplicar registros vinculados, para el período que usa el Panel."
      },
      "inflows": {
        "title": "Entradas de fondos",
        "body": "Importe total de entradas incluido en el flujo del período. No todas las entradas son ingresos contables."
      },
      "outflows": {
        "title": "Salidas de fondos",
        "body": "Importe total de salidas incluido en el flujo del período. No todas las salidas son gastos contables."
      },
      "netFlow": {
        "title": "Flujo neto",
        "body": "Diferencia entre entradas y salidas del flujo consolidado. No equivale a utilidad contable ni a saldo bancario."
      },
      "flowCount": {
        "title": "Transacciones del flujo",
        "body": "Número de registros incluidos en el flujo consolidado del período. No es el total de extractos importados."
      },
      "refreshFlow": {
        "title": "Actualizar flujo",
        "body": "Vuelve a consultar el flujo del período seleccionado. Consultar la ayuda no ejecuta esa actualización."
      },
      "exportFlow": {
        "title": "Exportar flujo",
        "body": "Descarga el flujo consolidado del período en CSV. Consultar la ayuda no descarga archivos."
      },
      "assistant": {
        "title": "Asistente financiero",
        "body": "Presenta los avisos disponibles de la empresa, como pendientes o desviaciones. No es una certificación contable ni ejecuta correcciones."
      },
      "insight": {
        "title": "Aviso financiero",
        "body": "Describe una situación detectada por el sistema y sus datos de contexto. Revisá el origen antes de decidir cómo actuar."
      },
      "severity": {
        "title": "Nivel del aviso",
        "body": "Indica si el aviso es informativo, de advertencia o crítico. No cambia el estado de la contabilidad."
      },
      "audit": {
        "title": "Auditoría del flujo",
        "body": "Permite revisar movimientos bancarios incluidos en el flujo que no están vinculados con un asiento. La tarjeta abre o cierra su detalle."
      },
      "auditPending": {
        "title": "Candidatos pendientes",
        "body": "Cantidad de movimientos del flujo que se presentan para revisar su posible vínculo con asientos. No es el total de movimientos sin conciliar."
      },
      "auditTable": {
        "title": "Listado de auditoría",
        "body": "Muestra fecha, descripción e importe de los candidatos pendientes, con acciones para revisar coincidencias."
      },
      "searchMatches": {
        "title": "Buscar coincidencias",
        "body": "Busca asientos con datos similares a este movimiento. Las coincidencias son propuestas, no vínculos confirmados."
      },
      "manualLink": {
        "title": "Vinculación manual",
        "body": "Abre la selección de un asiento para revisar y vincular el movimiento. La ayuda no realiza el vínculo."
      },
      "match": {
        "title": "Coincidencia sugerida",
        "body": "Muestra un asiento candidato y su similitud con el movimiento. Verificá los datos antes de vincularlo."
      },
      "confidence": {
        "title": "Similitud",
        "body": "Porcentaje de similitud estimado por la búsqueda. No es una certeza de que se trate de la misma operación."
      },
      "autoLink": {
        "title": "Vincular coincidencia",
        "body": "Vincula con la línea de asiento indicada. Esta acción altera la vinculación contable; el modo ayuda la bloquea."
      },
      "balanceChart": {
        "title": "Saldos por tipo de cuenta",
        "body": "Gráfico de magnitudes de saldos de activos, pasivos, patrimonio, ingresos y gastos. Las barras muestran valores absolutos."
      },
      "trendIncome": {"title":"Entradas mensuales","body":"La línea de entradas representa el total de movimientos positivos de cada mes; no todos son ingresos contables."},
      "trendExpenses": {"title":"Salidas mensuales","body":"La línea de salidas representa la magnitud de los movimientos negativos por mes; no todos son gastos contables."},
      "trendChart": {
        "title": "Tendencia mensual",
        "body": "Compara entradas y salidas de movimientos bancarios agrupadas por mes en los últimos doce meses; no equivale a un estado de resultados."
      },
      "recent": {
        "title": "Movimientos recientes",
        "body": "Hasta diez movimientos bancarios de la empresa, ordenados por fecha de más reciente a más antigua. No es un listado de asientos de diario."
      },
      "date": {
        "title": "Fecha del movimiento",
        "body": "Fecha contable del movimiento, presentada en el formato elegido por la empresa."
      },
      "description": {
        "title": "Descripción del movimiento",
        "body": "Texto registrado del extracto bancario. Ayuda a reconocer la operación, pero no confirma su significado contable."
      },
      "account": {
        "title": "Cuenta contable",
        "body": "Cuenta asignada al movimiento si existe. Su presencia no garantiza que el asiento esté publicado."
      },
      "amount": {
        "title": "Importe del movimiento",
        "body": "Valor del movimiento bancario: positivo para una entrada, negativo para una salida."
      },
      "status": {
        "title": "Estado de conciliación",
        "body": "Indica si el movimiento está marcado como conciliado. No indica por sí solo una aprobación del contador."
      },
      "banks": {
        "title": "Cuentas bancarias",
        "body": "Lista de cuentas bancarias activas de la empresa y sus saldos registrados."
      },
      "bankAccount": {
        "title": "Cuenta bancaria",
        "body": "Nombre de la cuenta, institución bancaria y saldo registrado. No es una consulta en vivo al banco."
      },
      "quickActions": {
        "title": "Acciones rápidas",
        "body": "Accesos a las pantallas de diario, bancos y reportes. No ejecutan una operación financiera por el solo hecho de consultarlos en ayuda."
      },
      "newEntry": {
        "title": "Nuevo asiento",
        "body": "Abre la pantalla del diario para trabajar con asientos. Consultar la ayuda no crea un asiento."
      },
      "import": {
        "title": "Importar extracto",
        "body": "Lleva a la pantalla de bancos desde donde se puede cargar un extracto. La ayuda no importa movimientos."
      },
      "reports": {
        "title": "Reportes",
        "body": "Abre el módulo de reportes para consultar información contable. La ayuda no genera ni publica reportes."
      },
      "periodAlert": {
        "title": "Vencimiento de período",
        "body": "Advierte sobre períodos fiscales no bloqueados que finalizan en los próximos treinta días. Consultar este aviso no cierra ningún período."
      }
    },
    "rules": {
      "correctClarification": {
        "title": "Corregir una aclaración",
        "body": "Usá Editar o Responder para corregir o completar el dato. Enter guarda la aclaración y reanaliza la ficha; una respuesta idéntica solo reanaliza. La identidad y la cuenta elegida no prueban el propósito. Confirmá por separado si el servicio ya se prestó, fue un anticipo o canceló un saldo anterior. Recordar para futuros movimientos es opcional y requiere una explicación respaldada. No cambia cuentas ni asientos."
      },
      "subaccountCreate": {
        "title": "Crear subcuenta",
        "body": "Revisá el código, nombre y cuenta madre. Confirmar crea la subcuenta en el plan cuando corresponda, pero no aplica reglas ni registra movimientos."
      },
      "subaccountParent": {
        "title": "Cuenta madre de la subcuenta",
        "body": "Elegí el nivel correcto del plan de cuentas. La cuenta resaltada es la madre de la nueva subcuenta; no confundas otra cuenta relacionada con la madre elegida."
      },
      "subaccountChoice": {
        "title": "Elegir subcuenta",
        "body": "Revisá el código y nombre de la cuenta existente, y el nivel del árbol. Elegir una cuenta no imputa ni crea una regla."
      },
      "postingMovements": {
        "title": "Ver movimientos y montos",
        "body": "Revisá los movimientos, importes y fechas. Si solo querés avanzar con algunos, marcalos y generá una nueva vista previa de esa selección. Consultar o seleccionar no cambia datos."
      },
      "reviewRule": {
        "title": "Revisar regla",
        "body": "Abre la regla indicada para verificar su cuenta y condiciones. Si ya generó asientos, solo se permite consultar su contrato protegido. El enlace no cambia ni ejecuta nada."
      },
      "postingReview": {
        "title": "Revisión antes de imputar",
        "body": "Revisa los movimientos exactos, cuentas, importes y razones de bloqueo. Si cambia la selección o la evidencia, generá otra vista previa. Solo clasificar no crea asientos; contabilizar requiere confirmación."
      },
      "saveConcepts": {
        "title": "Guardar conceptos",
        "body": "Confirma solo el significado mostrado de cada regla. No modifica cuentas, movimientos, estados ni asientos. Si quedan verificaciones, seguís sin poder imputar hasta resolverlas."
      },
      "recoverConcepts": {
        "title": "Revisar conceptos recuperados",
        "body": "Muestra únicamente conceptos ya confirmados en el historial y vinculados a las reglas seleccionadas. No guarda nada al abrir. Un concepto recuperado no garantiza que la cuenta esté lista para imputar."
      },
      "auditResult": {
        "title": "Resultado del reanálisis",
        "body": "El resumen separa cuentas respaldadas, reglas que necesitan una acción, revisión manual y reglas con asientos protegidos. Abrí Ver detalle para entender qué falta; una cuenta respaldada no autoriza contabilizar."
      },
      "audit": {
        "title": "Reanalizar reglas",
        "body": "Revisa con datos del sistema las reglas marcadas, o todas si no marcaste ninguna. Usa historial, condiciones, dirección, cuentas y coincidencias; no llama a la IA ni cambia registros."
      },
      "heading": {
        "title": "Reglas Bancarias",
        "body": "Administrá reglas que reconocen movimientos y proponen una cuenta. Revisá sus condiciones y el concepto antes de imputar; una regla no es un asiento."
      },
      "description": {
        "title": "Finalidad de esta pantalla",
        "body": "Reduce la clasificación repetitiva. Las decisiones y aplicaciones dependen de las condiciones y confirmaciones correspondientes."
      },
      "analyze": {
        "title": "Analizar extracto",
        "body": "Agrupa los movimientos de los extractos seleccionados por entidad y muestra los asignados, coincidencias y pendientes. Analizar no guarda clasificaciones ni genera asientos."
      },
      "apply": {
        "title": "Aplicar todas",
        "body": "Seleccioná las reglas que querés revisar y comprobá movimientos y cuentas antes de confirmar. Los conflictos o evidencia insuficiente bloquean la imputación. No se generan asientos en modo solo clasificar."
      },
      "create": {
        "title": "Nueva regla",
        "body": "Abre el formulario para definir la condición, dirección y cuenta contable. Crear una regla no aplica automáticamente el historial."
      },
      "selectAll": {
        "title": "Seleccionar todas las reglas",
        "body": "Marca o desmarca las reglas del listado para una acción en conjunto. Seleccionar no las aplica ni las elimina."
      },
      "selectOne": {
        "title": "Seleccionar regla",
        "body": "Marca esta regla para operar en conjunto. No modifica su condición ni cuenta."
      },
      "bulkActivate": {
        "title": "Activar seleccionadas",
        "body": "Habilita las reglas marcadas para futuras coincidencias después de confirmar; no aplica movimientos anteriores ni omite la revisión previa a imputar."
      },
      "bulkDeactivate": {
        "title": "Desactivar seleccionadas",
        "body": "Prepara la desactivación de las reglas marcadas. Se conservan sus condiciones."
      },
      "bulkDelete": {
        "title": "Eliminar seleccionadas",
        "body": "Una regla sin historial puede eliminarse tras confirmación. Las reglas ya utilizadas conservan su historial, incluso si se revirtieron sus asientos: desactivalas."
      },
      "table": {
        "title": "Listado de reglas",
        "body": "Una fila por regla guardada. Incluye condición, cuenta de destino, estado y coincidencias. Las columnas ordenables permiten organizar la vista sin cambiar datos."
      },
      "row": {
        "title": "Regla bancaria",
        "body": "Esta es una regla guardada. Sus criterios, cuenta y estado se detallan a continuación. La coincidencia no implica necesariamente contabilización."
      },
      "name": {
        "title": "Nombre de la regla",
        "body": "Identifica la regla. Un mismo grupo de movimientos puede necesitar varias reglas si existen condiciones diferentes."
      },
      "condition": {
        "title": "Condición de la regla",
        "body": "La regla reconoce movimientos que cumplen todas las condiciones configuradas, incluida la dirección y, cuando se elige, la cuenta bancaria de origen. Una coincidencia no equivale a imputar."
      },
      "account": {
        "title": "Cuenta de destino",
        "body": "Cuenta contable configurada para esta regla. La asignación depende de la dirección y condiciones; no acredita por sí sola la existencia de un asiento."
      },
      "status": {
        "title": "Estado de la regla",
        "body": "Activa: puede participar en coincidencias. Inactiva: queda guardada sin participar. La activación no equivale a contabilizar, y una regla utilizada conserva su historial."
      },
      "matches": {
        "title": "Auto-coincidencias",
        "body": "Cantidad de coincidencias nuevas que indica el listado con los datos actuales. No es la cantidad histórica procesada ni el número de asientos."
      },
      "actions": {
        "title": "Acciones de regla",
        "body": "Controles para editar la regla o solicitar su eliminación. Consultarlos en modo ayuda no ejecuta acciones."
      },
      "edit": {
        "title": "Editar regla",
        "body": "Revisa los datos modificables de una regla sin uso. Si ya generó asientos no anulados, su contrato contable queda protegido contra cambios históricos. No se guarda nada al abrir."
      },
      "delete": {
        "title": "Eliminar regla",
        "body": "Una regla sin historial puede eliminarse con confirmación. Una regla que ya se utilizó conserva su trazabilidad: desactivala para que no se use nuevamente. Eliminar no revierte asientos."
      },
      "empty": {
        "title": "Sin reglas",
        "body": "No hay reglas guardadas para esta empresa. Podés preparar una desde Nueva regla o analizar extractos."
      },
      "recent": {
        "title": "Aplicaciones recientes",
        "body": "Historial de aplicaciones de reglas. Cada fila registra cuándo y cuántos movimientos se procesaron; deshacer está sujeto a las protecciones del sistema."
      },
      "recentRule": {
        "title": "Regla aplicada",
        "body": "Identifica la regla asociada a esta aplicación del historial."
      },
      "when": {
        "title": "Cuándo",
        "body": "Fecha y hora en que se registró la aplicación. Su presentación respeta la preferencia de la empresa."
      },
      "movements": {
        "title": "Movimientos",
        "body": "Cantidad de movimientos procesados en esa aplicación; no es la cantidad de reglas."
      },
      "undo": {
        "title": "Deshacer aplicación",
        "body": "Devuelve a pendiente únicamente las operaciones de esa aplicación que pueden revertirse. Los asientos originales se conservan anulados. La conciliación, un período cerrado o un cambio posterior impiden la reversión automática."
      },
      "conflicts": {
        "title": "Conflictos de reglas",
        "body": "Muestra coincidencias incompatibles o definiciones inválidas que podrían afectar un movimiento. Corregí la definición antes de usarla; el sistema no elige una regla a escondidas."
      },
      "keep": {
        "title": "Conservar regla activa",
        "body": "Permite revisar qué regla conservar activa ante un conflicto. No se ejecuta durante la ayuda."
      },
      "analysis": {
        "title": "Análisis de extractos",
        "body": "Vista de revisión de los extractos elegidos. No guarda clasificaciones ni genera asientos al abrirse."
      },
      "analysisBack": {
        "title": "Volver a reglas",
        "body": "Regresa al listado de reglas sin aplicar movimientos automáticamente."
      },
      "scope": {
        "title": "Seleccionar extractos",
        "body": "Define qué extractos se revisarán. Elegirlos no altera el contenido del banco."
      },
      "bankBalances": {
        "title": "Saldos del extracto",
        "body": "Muestra saldos de apertura y cierre de los extractos elegidos; no son asientos contables nuevos."
      },
      "groupSummary": {
        "title": "Resumen de grupos",
        "body": "Diferencia reglas guardadas, grupos cubiertos, grupos pendientes y movimientos con cuenta asignada. No son la misma unidad."
      },
      "groupsPending": {
        "title": "Grupos pendientes",
        "body": "Grupos del análisis que tienen movimientos o conflictos sin resolver. No indica cuántas reglas hay que crear."
      },
      "groupCoverage": {
        "title": "Grupos cubiertos",
        "body": "Grupos sin pendientes de cobertura detectados. No significa que todos los movimientos estén contabilizados."
      },
      "rulesSaved": {
        "title": "Reglas guardadas",
        "body": "Número de reglas existentes en la empresa, activas e inactivas. Varias pueden corresponder al mismo grupo."
      },
      "assigned": {
        "title": "Movimientos asignados",
        "body": "Movimientos que ya tienen cuenta contable guardada. No implica por sí solo conciliación o contabilización."
      },
      "pendingReview": {
        "title": "Pendientes de revisión",
        "body": "Cantidad de movimientos que aún requieren revisión en el análisis. No representa el número de grupos ni de reglas."
      },
      "entity": {
        "title": "Grupo de movimientos",
        "body": "Movimientos agrupados por la entidad reconocida. Revisalos en conjunto o por separado cuando el concepto difiere."
      },
      "relation": {
        "title": "Identidad y relación",
        "body": "Primero confirmá quién es la persona o empresa y su relación con tu empresa. Si se busca una empresa en fuentes públicas, se envía solo el nombre comercial. Identidad no equivale a concepto ni cuenta."
      },
      "suggestAccount": {
        "title": "Sugerir cuentas",
        "body": "Usa los movimientos seleccionados, su dirección, relaciones, historial confirmado y plan de cuentas. Revisá la propuesta; solo se pregunta un dato faltante decisivo. Sugerir no imputa."
      },
      "selectGroupMovements": {
        "title": "Seleccionar grupo",
        "body": "Marca los movimientos visibles de este grupo para revisarlos en conjunto. No los clasifica ni contabiliza."
      },
      "selectMovement": {
        "title": "Seleccionar movimiento",
        "body": "Incluye esta fila en la revisión actual. Marcarla no guarda una asignación ni crea asientos."
      },
      "savedMovements": {
        "title": "Asignaciones guardadas",
        "body": "Expande o pliega el detalle de los movimientos ya asignados sin modificar sus cuentas."
      },
      "suggestRule": {
        "title": "Sugerir regla",
        "body": "Prepara una regla para los movimientos seleccionados que comparten concepto y cuenta. Revisá coincidencias y excluidos; guardado, activación e imputación son acciones separadas."
      },
      "transaction": {
        "title": "Movimiento de extracto",
        "body": "Muestra fecha, descripción, importe y cuenta del movimiento para revisarlo. No es un asiento de diario por sí solo."
      },
      "assign": {
        "title": "Asignar cuenta",
        "body": "Guarda o prepara la cuenta indicada según el flujo de revisión. Una cuenta asignada no equivale a un asiento publicado. Revisá el concepto y la dirección antes de crear una regla."
      },
      "form": {
        "title": "Formulario de regla",
        "body": "Permite configurar los criterios y destino antes de guardar. No aplica movimientos al historial automáticamente."
      },
      "formName": {
        "title": "Nombre",
        "body": "Nombre descriptivo que permite reconocer la regla."
      },
      "formType": {
        "title": "Tipo de condición",
        "body": "Define cómo se compara el valor con el movimiento, por ejemplo si la descripción contiene un texto o el importe coincide."
      },
      "formValue": {
        "title": "Valor de condición",
        "body": "Dato que la regla debe buscar o comparar según el tipo indicado."
      },
      "direction": {
        "title": "Dirección",
        "body": "Limita la regla a entradas, salidas o ambas, según la configuración. El signo del movimiento no define por sí solo su tratamiento contable."
      },
      "formAccount": {
        "title": "Cuenta de destino",
        "body": "Elegí la cuenta correspondiente a la dirección del movimiento. Solo se guardará al confirmar el formulario."
      },
      "priority": {
        "title": "Prioridad",
        "body": "Ordena las propuestas para revisar. Si varias reglas coinciden, se muestra un conflicto; la prioridad no elige una regla a escondidas."
      },
      "preview": {
        "title": "Vista previa",
        "body": "Muestra las coincidencias de todos los criterios. La vista previa del historial no cambia datos. Tras activar, pedí una vista previa nueva; Aplicar queda deshabilitado si no hay movimientos elegibles o la revisión está bloqueada."
      },
      "save": {
        "title": "Guardar regla",
        "body": "Guarda condiciones, dirección y cuenta, y el concepto confirmado cuando está disponible. Una propuesta se guarda inactiva; al elegir activar una regla se requiere confirmación. Guardar no aplica el historial; los asientos previos están protegidos."
      },
      "cancel": {
        "title": "Cancelar",
        "body": "Cierra la operación sin confirmar los cambios pendientes."
      },
      "confirmation": {
        "title": "Confirmar imputación",
        "body": "La vista previa identifica qué movimientos y cuentas se usarán. Si hay bloqueos, revisá la regla indicada y volvé a comprobar. Cancelar no imputa nada; confirmar exige una vista previa vigente."
      }
    }
  },
  workflow: {
    title: 'Flujo Contable de la Empresa',
    menuTitle: 'Flujo Contable',
    subtitle:
      'Visualizá el estado del ciclo contable y accedé directamente a cada etapa para completar las tareas pendientes.',
    selectCompany:
      'Por favor, seleccione una empresa activa para visualizar el flujo de trabajo contable.',
    loading: 'Cargando ciclo de trabajo...',
    step: 'Paso {num}',
    initialSetup: '1. Configuración Inicial',
    recordTransactions: '2. Registro y clasificación',
    reconciliationJournal: '3. Conciliación y Libros',
    reportsClose: '4. Reportes y Cierre',

    accountsTitle: 'Plan de Cuentas',
    accountsDesc: 'Categorías de ingresos y gastos',
    banksTitle: 'Cuentas Bancarias',
    banksDesc: 'Bancos y tarjetas vinculados',
    importTitle: 'Importar Extracto',
    importDesc: 'Cargar transacciones bancarias',
    rulesTitle: 'Reglas de clasificación',
    rulesDesc: 'Automatizar categorización',
    reconciliationTitle: 'Conciliación',
    reconciliationDesc: 'Emparejar banco y sistema',
    journalTitle: 'Asiento de Diario',
    journalDesc: 'Registro oficial en libros',
    reportsTitle: 'Reportes',
    reportsDesc: 'Balances y estado financiero',

    pending: 'Pendiente',
    nextStep: 'Siguiente paso',
    locked: 'Bloqueado',
    ready: 'Listos',
    pendingCount: '{count} pend.',
    groupsPending: '{count} grupos pendientes',
    groupsProgress: '{count} de {total} grupos cubiertos',
    summaryUnknown: 'Sin resumen',
    unreconciledCount: '{count} sin conc.',
    unpostedMovements: '{count} mov. sin asiento publ.',
    pendingEntries: '{count} borradores/revisión',
    partial: 'Parciales',
    rulesProgress: '{count}/{total} mov. asignados',
    reconciliationProgress: '{count}/{total} conciliados',
    journalProgress: '{count}/{total} mov. contabilizados',
    accountsCount: '{count} cuentas',
    banksCount: '{count} bancos',
    txsCount: '{count} txs',
    rulesCount: '{count} reglas',
    reconcCount: '{count} conc.',
    entriesCount: '{count} asientos',
  },
  entityManagement: {
    rememberedTitle: 'Relaciones confirmadas en el análisis bancario',
    rememberedTitleOne: "1 relación confirmada en el análisis bancario",
    rememberedTitleCount: "{count} relaciones confirmadas en el análisis bancario",
    rememberedTitleShown: "{count} relaciones confirmadas mostradas (hay más)",
    rememberedDescription: 'Estas relaciones están recordadas; no representan reglas activadas ni movimientos contabilizados.',
    rememberedMore: 'Hay más relaciones. Usá la búsqueda para encontrarlas.',
    noRegisteredEntities: 'Todavía no hay entidades registradas aparte de las relaciones recordadas.',
    title: 'Gestión de Entidades',
    description: 'Administra las entidades detectadas y sus clasificaciones',
    search: {
      label: 'Patrón de búsqueda',
      placeholder: 'Escriba para buscar...',
    },
    filter: {
      roleLabel: 'Filtrar por Relación',
      allRoles: 'Todas las relaciones',
      unclassified: 'Sin clasificar / Sin Relación',
    },
    columns: {
      pattern: 'Patrón',
      role: 'Relación',
      description: 'Descripción',
      glAccount: 'Cuenta Contable',
      source: 'Origen',
      createdAt: 'Creado',
      actions: 'Acciones',
    },
    actions: {
      edit: 'Editar',
      delete: 'Eliminar',
      bulkDelete: 'Eliminar Seleccionados',
      bulkReclassify: 'Reclasificar Seleccionados',
      reclassify: 'Reclasificar',
    },
    otrosReview: "Entidades pendientes",
    allEntities: "Entidades registradas",
    pendingTitleOne: "1 entidad pendiente de identificación",
    pendingTitleCount: "{count} entidades pendientes de identificación",
    pendingGroupsBreakdown: "En Reglas Bancarias: {groups} grupos pendientes = {count} sin identificar, {registered} ya registrados y {ungrouped} sin agrupar.",
    pendingDescription: "Nombres detectados en los extractos que todavía necesitan identificación.",
    pendingMovements: "Movimientos",
    pendingAnalyze: "Analizar empresa",
    pendingAnalyzePrivacy: "Primero se revisan las reglas y relaciones existentes. Si no hay coincidencias, se consulta Wikipedia y, si no alcanza, Wikidata y GLEIF. Solo se busca el nombre comercial público; no busques nombres privados.",
    pendingInternalFound: "Información encontrada en el sistema (referencia, no asignación).",
    pendingRuleCount: "{count} reglas existentes",
    pendingPublicFound: "Información pública encontrada. Revisala antes de definir la relación con tu empresa.",
    pendingPublicNotFound: "No encontramos una coincidencia verificable en las fuentes consultadas.",
    pendingIdentityOnly: "Identidad legal encontrada. Indicá manualmente la actividad o relación.",
    pendingIdentifyEntity: "Identifique la entidad",
    pendingRefineName: "Afinar nombre comercial y volver a analizar",
    pendingManualRelation: "Indicá arriba a qué se dedica o qué relación tiene con tu empresa. Guardá la respuesta cuando estés seguro.",
    pendingProbableMatch: "Coincidencia sugerida. Confirmá que se trata de la misma entidad.",
    pendingPublicUnavailable: "La búsqueda pública no está disponible. Podés escribir la relación.",
    pendingAnalysisFailed: "No se pudo completar el análisis. No se envió información bancaria.",
    pendingChanged: "La entidad cambió o ya está registrada. Volvé a revisar el listado.",
    pendingUseDescription: "Usar descripción",
    pendingEssentialActivity: "Actividad principal",
    reviewInRules: "Revisar en Reglas Bancarias",
    otrosRegistered: "Entidades registradas pendientes de reclasificación",
    pendingEmpty: "No se encontraron entidades pendientes en los extractos.",
    memoryChanged: "Relación actualizada.",
    memoryDeleteWarning: "Solo cambia la relación recordada. Las reglas, cuentas y transacciones existentes no se modifican.",
    reclassify: {
      title: 'Reclasificar Entidades OTRO',
      description: 'Asigná un nuevo rol a {count} entidad(es) actualmente marcadas como Otro.',
      roleLabel: 'Nuevo Rol',
      submit: 'Asignar Rol',
      success: '{count} entidad(es) reclasificada(s) exitosamente.',
      noSelection: 'Seleccioná entidades para reclasificar.',
      noOtros: 'No hay entidades OTRO pendientes de revisión.',
    },
    edit: {
      title: 'Editar Entidad',
      roleLabel: 'Relación',
      glAccountLabel: 'Cuenta Contable',
      rolesLabel: 'Roles (JSON)',
      save: 'Guardar Cambios',
      titleClassify: 'Clasificar Entidad',
    },
    delete: {
      confirm:
        'Eliminar esta entidad detendrá la generación futura de reglas combinadas. Las transacciones existentes no se ven afectadas.',
      title: 'Eliminar Entidad',
    },
    bulkDelete: {
      title: 'Eliminar Entidades Seleccionadas',
      confirm:
        '¿Estás seguro de que deseas eliminar las {count} entidades seleccionadas? Esto detendrá la generación futura de reglas combinadas para estas entidades. Las transacciones existentes no se ven afectadas.',
    },
    emptyState:
      'No se encontraron entidades. Las entidades se crean automáticamente al clasificar transacciones.',
    warning: {
      combinedRules:
        'Los cambios de relación afectan solo a futuras reglas combinadas. Las transacciones históricas no se alteran.',
    },
    role: {
      INQUILINO: 'Inquilino / Pago de Renta',
      PROVEEDOR: 'Proveedor / Servicios',
      SOCIO: 'Socio / Extracción',
      CLIENTE: 'Cliente / Ventas',
      EMPLEADO: 'Empleado / Salarios',
      TARJETA_CREDITO: 'Tarjeta de Crédito',
      PRESTAMO: 'Préstamo',
      GASTO_OPERATIVO: 'Gasto Operativo',
      INGRESO: 'Ingreso',
      OTRO: 'Otro',
      unclassified: 'Sin clasificar (Pendiente)',
    },
    create: {
      title: 'Agregar Entidad',
      patternLabel: 'Patrón',
      roleLabel: 'Relación',
      glAccountLabel: 'Cuenta Contable (opcional)',
      submit: 'Crear Entidad',
      success: 'Entidad creada exitosamente',
      duplicateError: 'Ya existe una entidad con este patrón.',
      validationError: 'Por favor, completa todos los campos requeridos.',
    },
    errors: {
      loadFailed: 'Error al cargar entidades',
      updateFailed: 'Error al actualizar entidad',
      deleteFailed: 'Error al eliminar entidad',
      bulkDeleteFailed: 'Error al eliminar entidades',
      glAccountNotFound: 'Cuenta contable no encontrada o inactiva',
    },
  },
  sidebar: {
    logoTooltip: 'Visualización del flujo contable de la empresa',
    dashboard: "Panel principal: flujo contable, avance y accesos de la empresa activa",
    financialDashboard: "Entradas, salidas y saldos bancarios por cuenta y año; no son resultados contables",
    accounts: "Plan de cuentas por niveles: revisar cuentas, subcuentas y sus saldos",
    journal: "Registro de asientos: revisar borradores y contabilizarlos mediante confirmación",
    banks: "Cuentas bancarias, extractos y movimientos importados; importar no equivale a imputar",
    bankRules: "Crear, reanalizar y revisar reglas antes de imputar movimientos a cuentas",
    reconciliation: "Revisar coincidencias banco-contabilidad; conciliar no publica un asiento",
    movementSummary: "Consultar movimientos y saldos por período y cuenta, sin modificar registros",
    reports: "Informes financieros y de conciliación; pueden ser parciales si quedan pendientes",
    export: "Exportar información de la empresa y período elegidos; no modifica registros",
    entityManagement: "Personas, empresas y relaciones confirmadas; revisar las entidades pendientes",
    settings: "Preferencias de empresa, usuarios, permisos, respaldo e IA",
    aiAssistantTooltip: "Consultar datos y preparar propuestas con la IA activa; no contabiliza automáticamente",
    logoutTooltip: 'Cerrar sesión y salir del sistema',
  },
  userProfile: {
    title: 'Perfil de Usuario',
    description:
      'Administre sus datos personales, información de contacto y domicilio fiscal en EE.UU.',
    profilePhoto: 'Foto de Perfil',
    changePhoto: 'Cambiar',
    deletePhoto: 'Eliminar foto',
    photoFormats: 'PNG, JPG o SVG. Máximo 1MB.',
    firstName: 'Nombre',
    lastName: 'Apellido',
    emailNotEditable: 'Correo Electrónico (No modificable)',
    phone: 'Teléfono',
    addressStreet: 'Domicilio (Calle y Número)',
    addressSearchPlaceholder: 'Buscar domicilio en EE.UU...',
    addressSuite: 'Suite / Depto / Unidad (Opcional)',
    city: 'Ciudad',
    state: 'Estado',
    selectState: 'Seleccione Estado',
    zipCode: 'Código Postal (ZIP Code)',
    fullName: 'Nombre Completo',
    email: 'Correo Electrónico',
    registeredTaxAddress: 'Domicilio Fiscal Registrado (EE.UU.)',
    noAddressRegistered: 'Ningún domicilio registrado',
    invalidAddress: 'Datos de dirección inválidos.',
  },
  audit: {
    loadMatchesFailed: 'No se pudieron buscar coincidencias para esta transacción',
    linkSuccess: 'Transacción contable vinculada exitosamente',
    loadJournalFailed: 'Error al cargar los asientos contables',
  },
  apiErrors: {
    fiscalPeriods: {
      missingFields: 'Faltan campos obligatorios',
      overlap: 'Solapamiento con períodos existentes',
      duplicateName: 'Nombre de período duplicado',
      conflict: 'Conflicto de período o nombre duplicado',
    },
    import: {
      noFile: 'No se subió ningún archivo. Proporcione un campo "file".',
      tooLarge: 'El archivo es demasiado grande. El tamaño máximo es 10 MB.',
    },
    accountingFlow: {
      datesRequired: 'Los parámetros startDate y endDate son requeridos en formato YYYY-MM-DD',
      invalidDates: 'Fechas inválidas. Use el formato YYYY-MM-DD',
    },
  },
  // S3 — códigos de error estables para los flujos principales (importación,
  // respaldo, fiscal, autenticación). La clave es el código, no el idioma:
  // `src/i18n/errors.ts` resuelve `errors.<CODE>` en el idioma elegido y, si el
  // código no está aquí, muestra el mensaje del servidor tal cual.
  errors: {
    FISCAL_PERIOD_LOCKED:
      'El período fiscal está cerrado: no se pueden registrar movimientos en él. Reabrí el período o elegí otra fecha.',
    FISCAL_DATE_INVALID:
      'La fecha del movimiento no es válida. Revisá el formato (AAAA-MM-DD) e intentá nuevamente.',
    IMPORT_TIMEOUT:
      'La importación tardó más de lo permitido y no se guardó ningún dato. Dividí el archivo en partes más pequeñas e intentá nuevamente.',
    IMPORT_TOO_LARGE: 'El archivo es demasiado grande. El tamaño máximo por archivo es 10 MB.',
    IMPORT_TOO_MANY_FILES:
      'No se pueden importar más de 10 archivos en una sola petición. Divídalos en lotes más pequeños.',
    IMPORT_NO_FILE:
      'No se subió ningún archivo. Adjuntá un extracto bancario (.csv, .ofx, .qfx o .pdf) e intentá nuevamente.',
    CONFLICT:
      'Ya existe un registro para ese período. Eliminá el anterior o usá un período diferente.',
    AI_CONFIG_MISSING: 'Configurá la IA para interpretar este documento.',
    AI_CONFIG_UNAVAILABLE:
      'No se pudo leer la configuración de IA. Revisá la configuración o contactá al administrador.',
    AI_PROVIDER_UNAVAILABLE:
      'El proveedor de IA no pudo completar la lectura. Revisá la conexión, la cuenta y el modelo antes de reintentar.',
    DATABASE_ERROR:
      'No se pudo guardar el cambio en la base de datos. Revisá los datos e intentá nuevamente.',
    // S8 — la base no está disponible (corte/overload), no un problema de datos:
    // es reintentable, por eso el 503 y no un 400.
    DATABASE_UNAVAILABLE:
      'La base de datos no está disponible en este momento. Intentá nuevamente en unos segundos.',
    FORBIDDEN: 'No tenés permisos para realizar esta acción.',
    // Texto idéntico al que el backend devuelve hoy en el 401 de login, para que
    // el formulario no cambie de mensaje (fijado por tests/identity/registration-ui).
    UNAUTHORIZED: 'Correo electrónico o contraseña inválidos',
    RATE_LIMIT_EXCEEDED: 'Demasiados intentos de inicio de sesión. Intentá nuevamente más tarde.',
    // S7 — una anulación exige motivo: el backend responde 400 VALIDATION_ERROR
    // con details.code = VOID_REASON_REQUIRED para que la UI lo traduzca.
    VOID_REASON_REQUIRED:
      'Indicá el motivo de la anulación: entre 5 y 500 caracteres.',
    // Restauración en la instalación inicial: la contraseña de recuperación es
    // obligatoria (mínimo 8 caracteres) y define la clave del dueño restaurado.
    RECOVERY_PASSWORD_REQUIRED:
      'La contraseña de recuperación es obligatoria y debe tener al menos 8 caracteres.',
    // Recuperación portable (S2/S3/S15): cada rechazo del flujo se muestra en el
    // idioma elegido y con la acción concreta que destraba el caso. El código
    // `RECOVERY_PASSWORD_MISMATCH` queda FUERA a propósito: el mismo código lo
    // devuelve la exportación del propietario por una contraseña realmente
    // incorrecta, así que su guía vive en `BootstrapPage` (contexto del
    // formulario) y no en este catálogo global.
    RECOVERY_TOKEN_EXPIRED:
      'El código de confirmación venció. Pedí uno nuevo para continuar con la recuperación.',
    RECOVERY_TOKEN_USED:
      'Ese código de confirmación ya se usó. Pedí uno nuevo: cada recuperación necesita un código distinto.',
    RECOVERY_TOO_MANY_ATTEMPTS:
      'Hubo demasiados intentos con este archivo. Esperá unos minutos y volvé a intentarlo.',
    RECOVERY_MAIL_UNAVAILABLE:
      'No se pudo enviar el correo con el código de confirmación. Revisá el canal de correo configurado y volvé a intentarlo: sin ese código no se recupera nada.',
    RECOVERY_FILE_UNSUPPORTED:
      'Este archivo no se puede leer como un respaldo cifrado válido. Verificá que sea el archivo completo que descargaste y volvé a intentarlo.',
    RECOVERY_FORMAT_UNSUPPORTED:
      'Este respaldo se creó con un formato anterior. Generá un respaldo cifrado nuevo desde el sistema de origen y usá ese archivo.',
    RECOVERY_CHALLENGE_ROTATED:
      'Otro pedido de recuperación reemplazó este código. Pedí uno nuevo.',
    RECOVERY_IDENTITY_REQUIRED:
      'Faltan datos para abrir el respaldo: escribí el email del propietario, el nombre exacto de la empresa y la contraseña del propietario.',
    RECOVERY_COMPANY_MISMATCH:
      'El nombre de la empresa no coincide con el que está guardado en el respaldo. Escribilo exactamente como figura en el sistema de origen.',
    RECOVERY_OWNER_UNAVAILABLE:
      'Este respaldo no permite demostrar un superadministrador propietario con email verificado, así que no se puede enviar el código de recuperación.',
    RECOVERY_IN_PROGRESS:
      'Ya hay otra recuperación en curso en esta instalación. Esperá a que termine.',
    // S4: la cuenta local ya existe y su contraseña es distinta de la que abre el
    // respaldo. Entrar a la sesión local no cambia nada: lo que destraba el caso
    // es que AMBAS contraseñas coincidan.
    RECOVERY_LOCAL_ACCOUNT_LOGIN_REQUIRED:
      'Esta instalación ya tiene una cuenta local con el email del propietario y su contraseña es distinta de la que abre este respaldo. La recuperación necesita que sea la misma contraseña: entrá en la cuenta local, cambiala por la que abre el respaldo y volvé a iniciar la recuperación. No se modificó nada.',
    INTERNAL_SERVER_ERROR:
      'Ocurrió un error inesperado. Intentá nuevamente; si el problema persiste, contactá al administrador.',
  },
  adminUsers: {
    passwordChangeWarning: 'Si guardás la nueva contraseña, se cerrará tu sesión y deberás volver a ingresar.',
    passwordUpdatedTitle: 'Contraseña actualizada',
    passwordUpdatedLoginNotice: 'Tu contraseña se cambió correctamente. Por seguridad, se cerró tu sesión. Volvé a ingresar con tu correo electrónico y tu nueva contraseña.',
    title: 'Usuarios Globales',
    subtitle: 'Administración completa y control de accesos del sistema AccountExpress.',
    createBtn: 'Crear Usuario',
    searchPlaceholder: 'Buscar usuarios por nombre o correo electrónico...',
    loading: 'Cargando directorio de usuarios...',
    noUsers: 'No se encontraron usuarios.',
    roleSuperAdmin: 'Super Admin',
    roleCompanyAdmin: 'Admin de Empresa',
    roleUser: 'Usuario',
    statusActive: 'Activo',
    statusSuspended: 'Suspendido',
    registeredDate: 'Registrado:',
    editTitle: 'Editar Usuario',
    newTitle: 'Nuevo Usuario',
    labelFirstName: 'Nombre *',
    labelLastName: 'Apellido *',
    labelEmail: 'Email de Contacto *',
    labelPassword: 'Contraseña',
    confirmPassword: 'Confirmar contraseña',
    passwordMismatch: 'Las contraseñas no coinciden.',
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
    showConfirmation: 'Mostrar confirmación de contraseña',
    hideConfirmation: 'Ocultar confirmación de contraseña',
    passwordHint: '(dejar en blanco para mantener actual)',
    labelRole: 'Rol de Sistema',
    labelActive: 'Usuario Activo',
    cancelBtn: 'Cancelar',
    saveBtn: 'Guardar Usuario',
    savingBtn: 'Guardando...',
    deleteTitle: 'Advertencia: Eliminar Usuario',
    deleteConfirm: '¿Estás seguro de que deseas eliminar permanentemente el usuario "{name}"?',
    deleteWarning:
      'Esta acción revocará todos sus accesos a empresas. Esta operación es irreversible.',
    deleteBtn: 'Sí, Eliminar Usuario',
    deleteBlockedTitle: 'No se puede eliminar este usuario',
    lastSuperAdminMessage: 'La eliminación dejaría una o más empresas sin su último superusuario activo. Antes de continuar, debe existir otro superusuario activo con acceso habilitado para administrar esas empresas.',
    deleteNoChanges: 'No se realizó ningún cambio.',
    deleteFailedTitle: 'No se pudo eliminar el usuario',
    deleteFailedMessage: 'No fue posible completar la solicitud. Compruebe la conexión y sus permisos antes de volver a intentarlo.',
    acknowledgeBtn: 'Entendido',
    deletingBtn: 'Eliminando...',
    placeholderFirstName: 'Nombre',
    placeholderLastName: 'Apellido',
    placeholderEmail: 'ejemplo@correo.com',
    placeholderPassword: 'Contraseña',
  },
  adminCompanies: {
    title: 'Empresas Globales',
    subtitle: 'Administración centralizada y aislamiento de entidades en AccountExpress.',
    createBtn: 'Crear Empresa',
    searchPlaceholder: 'Buscar empresa por nombre o EIN/Tax ID...',
    loading: 'Cargando catálogo de empresas...',
    noCompanies: 'No se encontraron empresas.',
    restoreBackupTitle: 'Restaurar desde backup',
    restoreBackupDesc:
      'Recupera una empresa desde un archivo portable cifrado del propietario. La empresa del respaldo se crea si todavía no existe; si ya existe, sus datos se restauran desde Configuración → Respaldos del Sistema.',
    restoreBackupZeroHint:
      'Este sistema todavía no tiene empresas: podés recuperar la información desde un backup del propietario.',
    restoreOwnerEmailLabel: 'Email del propietario registrado en el respaldo',
    restoreCompanyNameLabel: 'Nombre de la empresa tal como estaba en el respaldo',
    restoreOwnerPasswordLabel: 'Contraseña del propietario',
    restoreSendCode: 'Enviar código de confirmación',
    restoreCodeLabel: 'Código recibido por email',
    restoreConfirm: 'Restaurar la empresa desde este archivo',
    restoreCodeSent: 'Te enviamos un código al email del propietario registrado en el respaldo.',
    restoreSuccess: 'Empresa restaurada desde el backup',
    restoreFailed: 'No se pudo restaurar el backup del propietario',
    restoreCredentialsInvalid:
      'No se pudo abrir el respaldo. Verificá el correo del propietario, el nombre de la empresa tal como figura en el respaldo y la contraseña original. Si los datos son correctos, el archivo podría estar incompleto o dañado.',
    restoreIdentityMismatch:
      'La sesión iniciada no es la del propietario registrado en este respaldo. Iniciá sesión con ese email y volvé a intentar.',
    restoreCompanyExists:
      'Este sistema ya tiene esa empresa. Restaurá sus datos desde Configuración → Respaldos del Sistema en lugar de agregarla otra vez.',
    restoreFileUnsupported: 'El archivo seleccionado no es un respaldo portable cifrado del propietario.',
    statusActive: 'Activa',
    statusInactive: 'Inactiva',
    createdDate: 'Creado el:',
    editTitle: 'Editar Empresa',
    newTitle: 'Nueva Empresa',
    labelLegalName: 'Nombre Legal *',
    labelTaxId: 'EIN / Tax ID',
    labelEmail: 'Email de Contacto',
    labelPhone: 'Teléfono',
    labelAddress: 'Dirección Física',
    labelActive: 'Empresa Activa',
    cancelBtn: 'Cancelar',
    saveBtn: 'Guardar Empresa',
    savingBtn: 'Guardando...',
    deleteTitle: 'Advertencia: Eliminar Empresa',
    deleteConfirm: '¿Estás seguro de que deseas eliminar permanentemente la empresa "{name}"?',
    deleteWarning:
      'Esta acción purgará todo el catálogo si es seguro hacerlo. Esta operación es irreversible.',
    deleteBtn: 'Sí, Eliminar Empresa',
    deletingBtn: 'Eliminando...',
    placeholderLegalName: 'Ej. AccountExpress S.A.',
    placeholderTaxId: 'Ej. 12-3456789',
    placeholderEmail: 'Ej. admin@empresa.com',
    placeholderPhone: 'Ej. +1 555-0199',
    placeholderAddress: 'Ej. Calle Principal 123',
  },
  adminAuditLogs: {
    title: 'Bitácora de Auditoría',
    subtitle:
      'Registro global de acciones administrativas e integridad del sistema AccountExpress.',
    searchPlaceholder: 'Buscar logs por acción, entidad, usuario o empresa...',
    loading: 'Cargando bitácora de auditoría...',
    noLogs: 'No se encontraron logs de auditoría.',
    thTimestamp: 'Fecha y Hora',
    thUser: 'Usuario',
    thAction: 'Acción / Módulo',
    thCompany: 'Empresa',
    thDetails: 'Detalles',
    systemAnonymous: 'Sistema / Anónimo',
    entityLabel: 'Entidad:',
  },
  reasoning: {
    entityContextHigh: 'Se clasificó como {role} porque ya existe un contexto previo para esta entidad (confianza: {confidence}%).',
    entityContextMedium: 'Se clasificó como {role} según el contexto previo, sin cuenta contable asignada (confianza: {confidence}%).',
    heuristicMatch: 'Se clasificó como {role} porque coincide con el patrón conocido \'{matchedKeyword}\' (confianza: {confidence}%).',
    aiSuggestion: 'Se clasificó como {role} según el análisis del asistente inteligente (confianza: {confidence}%).',
    sinClasificar: 'No se pudo clasificar con certeza. Motivos: {reasons}. Revisión manual requerida.',
    uncertaintyNoContext: 'No hay un contexto previo para esta entidad',
    uncertaintyNoHeuristic: 'La descripción del usuario no coincide con patrones conocidos',
    uncertaintyNoAI: 'El asistente inteligente no pudo determinar la clasificación',
    allLowConfidence: 'Todas las señales tienen confianza baja',
  },
  bootstrap: {
    title: 'Sistema vacío detectado',
    subtitle: 'La base de datos no tiene datos. Elegí cómo querés inicializar el sistema:',
    startFresh: 'Empezar desde cero',
    startFreshDesc: 'Creá un nuevo usuario y empresa para comenzar con el sistema.',
    restoreBackup: 'Restaurar desde respaldo',
    restoreBackupDesc: 'Cargá un respaldo previo para restaurar todos los datos.',
    selectFile: 'Seleccionar archivo de respaldo',
    restoring: 'Restaurando sistema...',
    restoreSuccess: 'Sistema restaurado exitosamente',
    restoreFailed: 'Error al restaurar el sistema',
    dbNotEmpty: 'El sistema ya tiene datos. No se puede inicializar desde un respaldo.',
    invalidFile: 'Archivo inválido. Seleccioná un respaldo válido de AccountExpress.',
    recoveryPasswordLabel: 'Contraseña de recuperación',
    recoveryPasswordPlaceholder: 'Mínimo 8 caracteres',
    recoveryPasswordHint:
      'Definí la contraseña con la que vas a iniciar sesión como dueño del sistema restaurado. No se guarda en el respaldo.',
    recoveryPasswordTooShort: 'La contraseña de recuperación debe tener al menos 8 caracteres.',
    overwriteWarning:
      'Esto reemplazará permanentemente TODOS los datos actuales. Esta acción no se puede deshacer.',
    restoredRecords: 'registros restaurados',
    ownerPasswordLabel: 'Contraseña del propietario en el respaldo',
    ownerPasswordHint:
      'Es la contraseña del superadministrador original, la misma que tenía en la máquina de origen. No se guarda en el respaldo.',
    ownerEmailLabel: 'Email del propietario en el respaldo',
    ownerEmailPlaceholder: 'superadmin@tuempresa.com',
    ownerEmailHint:
      'Es el email del superadministrador que creó el respaldo. Junto con la contraseña y el nombre de la empresa abre el archivo cifrado.',
    ownerEmailRequired: 'Escribí el email del propietario registrado en el respaldo.',
    companyNameLabel: 'Nombre de la empresa',
    companyNamePlaceholder: 'Tal como estaba cargado en el respaldo',
    companyNameHint:
      'Escribí el nombre exacto de la empresa del respaldo: confirma que sos el mismo dueño de la misma empresa.',
    companyNameRequired: 'Escribí el nombre de la empresa para continuar.',
    // S20 — texto solo para el formulario de recuperación. El código de la API
    // es `RECOVERY_PASSWORD_MISMATCH` (nombre heredado por compatibilidad), pero
    // ese código también lo devuelve la exportación del propietario de origen,
    // donde la contraseña sí es el único dato incorrecto. Por eso NO es una
    // entrada `errors.<CODE>`: `BootstrapPage` lo mapea a esta clave de contexto
    // y el resto de las pantallas conserva el fallback al mensaje del servidor.
    recoveryCredentialMismatch:
      'No se pudo abrir el archivo de respaldo. Tienen que coincidir la contraseña del superadministrador propietario, su email, el nombre exacto de la empresa tal como estaba cargado en el respaldo y la integridad del archivo (completo y sin modificar). El archivo está cifrado, así que no se puede saber cuál de esos datos es el incorrecto: revisá los tres datos y, si el archivo está dañado, volvé a descargar el respaldo.',
    sendToken: 'Enviar código al email del propietario',
    tokenLabel: 'Código de confirmación',
    tokenPlaceholder: 'Código recibido por email',
    tokenHint:
      'Se envió un código de un solo uso al email del propietario registrado en el respaldo. Vence en 15 minutos.',
    tokenRequired: 'Ingresá el código que recibió el propietario.',
    ownerUnavailable:
      'El respaldo no acredita un superadministrador propietario con email verificado. No se puede enviar el código de recuperación.',
    retainedHistoryUnverified:
      'La instalación conserva auditoría que no se puede certificar con esta clave ni con el archivo de recuperación. No se restauró nada.',
    tokenSent: 'Código enviado',
    tokenSentDesc: 'Revisá el email del propietario para completar la recuperación.',
    completeRestore: 'Completar recuperación',
  },
  superAdmin: {
    superAdmin: 'Super Admin',
    dashboard: 'Panel de Control',
    companies: 'Empresas Globales',
    users: 'Usuarios Globales',
    logs: 'Bitácora de Logs',
    selectCompany: 'Seleccionar Empresa',
    mainDashboardTitle: 'Panel de Control Principal',
    manageCompaniesTitle: 'Gestión de Empresas',
    companyDetailTitle: 'Detalle de la Empresa',
    manageUsersTitle: 'Gestión de Usuarios',
    logsTitle: 'Bitácora de Logs',
    roleSuperAdmin: 'Super Administrador',
    authorizedAccess: 'Acceso Autorizado',
    welcomeBack: '¡Bienvenido de vuelta, {name}!',
    heroDesc:
      'Este es tu centro de control global. Desde aquí puedes supervisar todas las empresas registradas, administrar las cuentas de usuario y revisar la auditoría de logs del sistema de forma segura.',
    totalCompanies: 'Total de Empresas',
    totalCompaniesDesc: 'Registradas en el sistema',
    globalUsers: 'Usuarios Globales',
    globalUsersDesc: 'Administradores y operadores',
    auditLogs: 'Bitácora de Logs',
    auditLogsDesc: 'Registros de actividad',
    serverLoad: 'Carga del Servidor',
    serverLoadDesc: 'Recursos consumidos',
    companiesCardTitle: 'Empresas',
    companiesCardDesc: 'Crea, edita, desactiva o elimina empresas de forma permanente.',
    usersCardTitle: 'Usuarios',
    usersCardDesc: 'Administra los accesos y roles de super admin y operadores de empresas.',
    logsCardTitle: 'Bitácora',
    logsCardDesc: 'Revisa el historial de acciones y operaciones detalladas del sistema.',
    manageBtn: 'Gestionar',
  },
};

export default es;

export type TranslationKeys = typeof es;
