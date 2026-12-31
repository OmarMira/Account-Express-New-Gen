const en = {
  common: {
    appName: 'Account Express New Gen',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    create: 'Create',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    import: 'Import',
    refresh: 'Refresh',
    loading: 'Loading...',
    noData: 'No data',
    confirm: 'Confirm',
    close: 'Close',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    actions: 'Actions',
    status: 'Status',
    date: 'Date',
    amount: 'Amount',
    total: 'Total',
    balance: 'Balance',
    description: 'Description',
    reference: 'Reference',
    type: 'Type',
    name: 'Name',
    code: 'Code',
    active: 'Active',
    inactive: 'Inactive',
    all: 'All',
    success: 'Success',
    error: 'Error',
    retry: 'Retry',
    warning: 'Warning',
    yes: 'Yes',
    no: 'No',
    companyActive: 'Active Company',
    change: 'Change',
    changeCompanyHint: 'Click to return to the menu and choose another company to work with.',
    languageHint: 'Interface language: Spanish or English.',
    themeToggleHint: 'Interface theme: switch between light and dark.',
    userMenu: 'User menu',
    accountMenuHint: 'Your account: profile, company settings and sign out.',
    viewCompanyStructure: 'View company structure',
    viewCompanyStructureDetail: 'Opens the company structure: its users, their roles and the permissions they operate with.',
    processing: 'Processing...',
    pleaseWait: 'Please wait a moment.',
    didacticSupport: 'Didactic Support',
    viewError: 'Error rendering this view',
    viewErrorDesc: 'A rendering failure occurred. The rest of the modules remain operational.',
  },
  companyStructure: {
    roleSingular: {
      INQUILINO: 'Tenant', PROVEEDOR: 'Vendor', SOCIO: 'Partner', CLIENTE: 'Customer', EMPLEADO: 'Employee',
      TARJETA_CREDITO: 'Credit card', PRESTAMO: 'Loan', GASTO_OPERATIVO: 'Operating expense', INGRESO: 'Income', OTRO: 'Other',
    },
    rolePlural: {
      INQUILINO: 'Tenants', PROVEEDOR: 'Vendors', SOCIO: 'Partners', CLIENTE: 'Customers', EMPLEADO: 'Employees',
      TARJETA_CREDITO: 'Credit cards', PRESTAMO: 'Loans', GASTO_OPERATIVO: 'Operating expenses', INGRESO: 'Income', OTRO: 'Others',
    },
    confirmedRelationship: 'Confirmed relationship: {relationship}',
    title: 'Company Structure',
    subtitle: 'Overview of your confirmed business entities grouped by category.',
    categoryPeople: 'People',
    categoryCompanies: 'Companies',
    categoryFinancial: 'Financial',
    categoryPlatforms: 'Platforms',
    categoryOther: 'Other',
    andMore: 'and {count} more...',
    emptyTitle: 'No entities yet',
    emptyDescription: 'Classify entities in the onboarding or entity management screens to build your company structure automatically.',
    totalEntities: 'entities',
    activeCategories: 'active categories',
    entityCount: '{count} entity',
    entityCountPlural: '{count} entities',
    summaryTitle: 'Business structure overview',
    summaryEntities: 'Confirmed entities',
    summaryCategories: 'Categories',
    summaryOverlap: 'An entity may appear in more than one category; the total counts unique entities.',
    summaryReadTitle: 'How to read the diagram',
    summaryRead: 'The top card represents the active company. Branches show recorded relationships; numbers show how many entities belong to each category.',
    summaryLimits: 'The arrows do not represent ownership percentages or money movements.',
  },
  auth: {
    login: 'Log In',
    register: 'Register',
    logout: 'Log Out',
    email: 'Email',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    firstName: 'First Name',
    lastName: 'Last Name',
    companyName: 'Company Name',
    taxId: 'Tax ID',
    entityType: 'Entity Type',
    individual: 'Individual',
    business: 'Business',
    forgotPassword: 'Forgot Password?',
    forgotTitle: 'Recover access',
    forgotHelp: 'Enter the account email. If it belongs to the installation administrator, you will receive a code.',
    forgotSend: 'Send code',
    resetHaveCode: 'I already have a code',
    resetCode: 'Recovery code',
    resetValidate: 'Verify code',
    resetBackToLogin: 'Return to sign in',
    resetTitle: 'Reset password',
    resetSubtitle: 'Choose a new password of at least 8 characters.',
    resetNewPassword: 'New password',
    resetSubmit: 'Change password',
    resetChecking: 'Checking the code…',
    resetInvalid: 'The code is invalid or expired. Request a new one.',
    resetDone: 'Password updated. You can sign in now.',
    noAccount: "Don't have an account?",
    hasAccount: 'Already have an account?',
    loginSuccess: 'Login successful',
    registerSuccess: 'Registration successful',
    logoutSuccess: 'Logged out successfully',
    invalidCredentials: 'Invalid email or password',
    emailExists: 'An account with this email already exists',
    passwordMismatch: 'Passwords do not match',
    welcome: 'Welcome',
    welcomeBack: 'Welcome back',
    createAccount: 'Create Account',
    selectCompany: 'Select a Company',
    noCompanies: 'No companies found',
    landingTitle: 'Professional Accounting Made Simple',
    landingSubtitle:
      'Streamline your financial management with powerful tools for accounts, journals, bank reconciliation, and reporting.',
    getStarted: 'Get Started',
    learnMore: 'Learn More',
    features: 'Features',
    featureAccounts: 'Chart of Accounts',
    featureAccountsDesc: 'Manage a complete hierarchical chart of accounts with US GAAP standards.',
    featureJournal: 'Journal Entries',
    featureJournalDesc: 'Create and manage double-entry journal entries with automatic validation.',
    featureReconciliation: 'Bank Reconciliation',
    featureReconciliationDesc: 'Match bank transactions with your records automatically.',
    featureReports: 'Financial Reports',
    featureReportsDesc: 'Generate balance sheets, income statements, and trial balances.',
  },
  register: {
    subtitle: 'Enter your details to create an account.',
    passwordMin: 'Password must be at least 8 characters.',
    optional: 'Optional',
    verifyTitle: 'Verify your email',
    verify: 'Verify',
    codeLabel: 'Verification code',
    codeRequired: 'Enter the 6-digit code you received by email.',
    codeSent: 'A 6-digit code was sent to {email}. Enter it to complete registration.',
    deliveryFailed: 'The code could not be sent. Try requesting another code.',
    authorizationFailed: 'Verification could not be authorized. Please try again.',
    verificationFailed: 'The code could not be verified. Please try again.',
    invalidCode: 'The verification code is invalid or has expired.',
    unavailable: 'Email verification is unavailable. Please try again later.',
    tooManyAttempts: 'Too many attempts. Please try again later.',
    resend: 'Resend code',
    resendAccepted: 'If an account is pending for that email, you will receive a new code.',
    checkSpam: 'Check your spam folder or request another code if the email is missing.',
    resumePassword: 'Enter your password again to continue. We do not save it in this browser.',
    resumeExisting: 'Your account needs email confirmation. Enter your code or request a new one.',
  },
  dashboard: {
    title: 'Dashboard',
    overview: 'Overview',
    loadError: 'Dashboard data could not be loaded',
    totalAssets: 'Total Assets',
    totalLiabilities: 'Total Liabilities',
    netEquity: "Owner's Equity",
    currentRevenue: 'Current Revenue',
    currentExpenses: 'Current Expenses',
    netIncome: 'Net Income',
    recentEntries: 'Recent Journal Entries',
    quickActions: 'Quick Actions',
    accountBalance: 'Account Balances',
    period: 'Period',
    cashBalance: 'Cash Balance',
    receivables: 'Accounts Receivable',
    monthlyTrend: 'Monthly Trend',
    income: 'Income',
    expenses: 'Expenses',
    periodEnds: '{name} — ends {date}',
    vsPreviousPeriod: 'vs previous period',
    flowLoadError: 'Cash flow data could not be loaded',
    flowDegraded: 'Partial data: the flow was computed with an internal error',
    assetLabel: 'Assets',
    liabilityLabel: 'Liabilities',
    equityLabel: 'Equity',
    revenueLabel: 'Revenue',
    expenseLabel: 'Expenses',
  },
  accounts: {
    title: 'Chart of Accounts',
    newAccount: 'New Account',
    newSubaccount: "New subaccount",
    couldNotPrepareAccount: "Could not prepare the account. Try again.",
    selectionActive: "Selected",
    editAccount: 'Edit Account',
    deleteAccount: 'Delete Account',
    accountCode: 'Account Code',
    accountName: 'Account Name',
    accountType: 'Account Type',
    normalBalance: 'Normal Balance',
    normalDebit: "Debit balance",
    normalCredit: "Credit balance",
    parentAccount: 'Parent Account',
    unclassified: 'Unclassified Account',
    balance: 'Balance',
    debit: 'Debit',
    credit: 'Credit',
    asset: 'Asset',
    liability: 'Liability',
    equity: 'Equity',
    revenue: 'Revenue',
    expense: 'Expense',
    headerAccount: 'Header Account',
    detailAccount: 'Detail Account',
    confirmDelete: 'Are you sure you want to delete this account?',
    hasChildren: 'This account has sub-accounts and cannot be deleted.',
    hasTransactions: 'This account has transactions and cannot be deleted.',
    systemAccountCannotBeDeleted: 'This is a system required account and cannot be deleted.',
    accountHasBalanceCannotBeDeleted:
      'This account has active balance assigned and cannot be deleted.',
    expandedView: 'Expanded View',
    collapsedView: 'Collapsed View',
    searchAccounts: 'Search accounts...',
    importAccounts: 'Import Accounts',
    exportAccounts: 'Export Accounts',
    activate: 'Activate',
    deactivate: 'Deactivate',
  },
  journal: {
    confirmSelectedDrafts: "Post selected drafts",
    selectAllDraftsLabel: "Select all",
    selectFilteredDrafts: "Select all eligible drafts matching the filters",
    selectDraftsFailed: "Could not load all filter results. No additional drafts were selected.",
    selectDraft: "Select draft: {description}",
    loadMoreEntries: "Load more entries",
    batchComplete: "Entries posted: {count}.",
    batchInterrupted: "Confirmation stopped: {posted} of {count} verified. Review the journal before retrying.",
    title: 'Journal Entries',
    subtitle: 'Create and manage double-entry journal entries.',
    newEntry: 'New Entry',
    newEntryDesc: 'Create a new journal entry with debit and credit lines.',
    editEntry: 'Edit Entry',
    editEntryDesc: 'Modify this draft journal entry.',
    deleteEntry: 'Delete Entry',
    viewEntry: 'View Details',
    postEntry: 'Post Entry',
    voidEntry: 'Void Entry',
    entryDate: 'Entry Date',
    entryDescription: 'Description',
    entryReference: 'Reference',
    entryStatus: 'Status',
    lines: 'Lines',
    addLine: 'Add Line',
    removeLine: 'Remove Line',
    selectAccount: 'Select account',
    noAccountsFound: 'No accounts found.',
    account: 'Account',
    debitTotal: 'Total Debits',
    creditTotal: 'Total Credits',
    mustBalance: 'Debits and credits must be equal.',
    dateRequired: 'Date is required',
    descriptionRequired: 'Description is required',
    atLeastTwoLines: 'At least 2 lines are required',
    allLinesNeedAccount: 'All lines must have an account selected',
    cannotRegisterLockedPeriod: 'Cannot register entries in locked fiscal periods. Contact accounting.',
    cannotPostLockedPeriod: 'Cannot post entries in locked fiscal periods.',
    posted: 'Posted',
    draft: 'Draft',
    void: 'Void',
    saveDraft: 'Save as Draft',
    saveAndPost: 'Save & Post',
    confirmPost: 'Post this journal entry?',
    confirmPostDesc:
      'This will change the entry status to "Posted". Posted entries cannot be edited.',
    confirmVoid: 'Void this journal entry?',
    confirmVoidDesc: 'This will mark the entry as "Void". This action cannot be undone.',
    confirmDelete: 'Are you sure you want to delete this entry?',
    noLines: 'Entry must have at least two lines.',
    noEntries: 'No journal entries found.',
    periodLocked: 'This fiscal period is locked.',
    fromDate: 'From',
    toDate: 'To',
  },
  importPage: {
    profileTitle: 'Review statement format',
    profileDescription: 'AI proposed this format. Review the preview before approving; no transactions from this file have been imported yet.',
    profileBank: 'Detected bank',
    profileTransactions: 'Transactions',
    profileOpeningBalance: 'Opening balance',
    profileInflows: 'Inflows',
    profileOutflows: 'Outflows',
    profileClosingBalance: 'Closing balance',
    profileMathMatches: 'The amounts reconcile.',
    profileMathMismatch: 'The amounts do not reconcile. Review the statement before continuing.',
    profileWarnings: 'Warnings',
    suspiciousStatementWarning: 'The statement contains text that may attempt to instruct the AI. Review the document; the original text was preserved.',
    profileTechnicalDetails: 'View proposed format details',
    profileApprove: 'Approve profile',
    profileReject: 'Reject profile',
    profileApprovedRetry: 'Profile approved. Select Import to continue with the reviewed file.',
    profileRejected: 'Profile rejected. No transactions from this file were imported.',
    dateOrderTitle: "Confirm the statement's date format",
    dateOrderDescription: "The file contains ambiguous dates. Choose the order printed in this file, not your company's display preference.",
    dateOrderExample: "Example from this file: {example}",
    dateOrderMDY: "Month / day / year (MM/DD/YYYY)",
    dateOrderDMY: "Day / month / year (DD/MM/YYYY)",
    dateOrderConflict: "The statement contains incompatible or invalid dates. Review the original file before importing.",
    profileReviewFailed: 'The profile decision could not be verified or saved. Please try again.',
    accountNamePlaceholder: 'e.g. Business Checking',
    bankNamePlaceholder: 'e.g. Chase Bank',
    accountNumberPlaceholder: 'e.g. 123456789',
    routingNumberPlaceholder: 'e.g. 021000021',
    glAccountLabel: 'GL Account (Chart of Accounts)',
    createNewAuto: 'Create New (Auto)',
    linkExisting: 'Link Existing',
    autoConfigTitle: 'Auto-Accounting Configuration:',
    autoConfigDesc: 'The system will automatically create the asset sub-account:',
    bankRetryUsesCreatedGl: 'The ledger account was already created. Saving again will retry only the bank setup.',
    glCodeLabel: 'GL Code:',
    glNameLabel: 'GL Name:',
    accountLabel: 'Account',
    defaultAccountName: 'Account',
    defaultBankAccountName: 'Bank - Account',
    parentAccountLabel: 'Parent Account:',
    selectAssetAccount: 'Select asset account',
    strictValidationTitle: 'Validation Blocked (Strict Mode)',
    holderMismatchTitle: 'Account Holder Does Not Match',
    strictBlockedDesc: 'The following files have been blocked due to strict holder discrepancy:',
    holderMismatchDesc: 'Differences were detected in the account holder of the following files:',
    tableFile: 'File',
    tablePdfHolder: 'PDF Holder',
    tableSimilarity: 'Similarity',
    strictErrorTitle: 'Strict Compliance Error:',
    strictErrorDesc:
      'The system is configured in Strict Mode. Importing bank statements belonging to a holder different from {company} is not allowed (detected "{holders}" in the document).',
    strictErrorAction:
      'To continue, upload the correct files or change the configuration in rules/import-config.json.',
    integrityWarningTitle: 'Accounting Integrity Warning:',
    integrityWarningDesc:
      'The documents do not fully match {company} (detected "{holders}" in the document). This may be due to abbreviations or name changes at the bank, but if they correspond to the company you can accept them.',
    integrityWarningAction: 'Do you want to accept the files and start the import?',
    close: 'Close',
    rejectAndCancel: 'Reject and Cancel',
    acceptAndImport: 'Accept and Import',
    allMonthsSkipped: 'Months {months} were already imported. No new data.',
    skippedMonthsNote: '({months} were already imported)',
    serverError: '{file}: Server error ({status})',
    accountNameRequired: 'Account name is required',
    bankNameRequired: 'Bank name is required',
    linkedAccountRequired: 'Linked GL account is required',
    fetchAccountsFailed: 'Could not fetch chart of accounts',
    parentAccountNotFound: 'Base account "1010 - Cash & Cash Equivalents" not found',
    createAccountFailed: 'Could not create account in chart of accounts',
    childCodeRefreshed: 'The suggested account code is no longer available. Review the updated code and save again.',
    saveBankFailed: 'Could not save bank account',
    clearAll: 'Clear All',
  },
  banks: {
    title: 'Bank Accounts',
    newBankAccount: 'New Bank Account',
    editBankAccount: 'Edit Bank Account',
    bankName: 'Bank Name',
    accountNumber: 'Account Number',
    routingNumber: 'Routing Number',
    linkedAccount: 'Linked GL Account',
    currentBalance: 'Current Balance',
    statements: 'Statements',
    uploadStatement: 'Upload Statement',
    transactions: 'Transactions',
    reconcile: 'Reconcile',
    lastReconciliation: 'Last Reconciliation',
    noBankAccounts: 'No bank accounts configured.',
    accountName: 'Account Name',
    importStatement: 'Import Statement',
    importHistory: 'Import History',
    importSuccess: 'Import Successful',
    importFailed: 'Import Failed',
    autoCategorized: 'Auto-categorized',
    autoDetect: 'Auto-detect from file',
    newAccountCreated: 'A new bank account was auto-created',
    goToReconciliation: 'Go to Reconciliation',
    noImportHistory: 'No import history yet. Upload your first bank statement above.',
    dragDrop: 'Drag & drop a file here, or click to browse',
    supportedFormats: 'Supported formats: .csv, .ofx, .qfx, .pdf',
    selectBankAccount: 'Import to Bank Account',
    processing: 'Processing...',
    categorizationProgress: 'Categorization Progress',
    transactionsImported: 'Transactions Imported',
    importSuccessMessage:
      'Your bank statement has been imported and transactions have been created.',
    uncategorizedNote:
      'need manual categorization. Set up bank rules to improve auto-categorization.',
    selectAssetAccount: 'Select asset account',
    saveFailed: 'Failed to save',
    unexpectedError: 'An unexpected error occurred',
    reclassifyTx: {
      title: 'Reclassify transaction',
      description:
        'Change the GL account assigned to this transaction. The previous journal entry is voided and re-posted, and the system learns from your correction.',
      currentAccount: 'Current account',
      noAccount: 'No account',
      newAccount: 'New GL account',
      selectAccount: 'Select GL account',
      sameAccount: 'The selected account is the same as the current one.',
      confirm: 'Confirm reclassification',
      submitting: 'Reclassifying...',
      cancel: 'Cancel',
      success: 'Transaction reclassified',
      failed: 'Failed to reclassify transaction',
      identityTitle: 'Confirm entity identity',
      identityHelp:
        'This description does not match a known entity yet. Confirming the identity lets the system reuse this entity and its GL account on the next occurrence.',
      identityToggle: 'I confirm this transaction belongs to the entity named below',
      canonicalNameLabel: 'Official entity name',
      canonicalNamePlaceholder: 'For example: ACME Corp',
      entityTypeLabel: 'Entity type',
      entityTypes: {
        person: 'Person',
        company: 'Company',
        financial_product: 'Financial product',
        platform: 'Platform',
        asset: 'Asset',
      },
    },
    importReview: {
      title: 'Uncategorized transactions',
      description:
        'Assign a GL account to each transaction. Correcting also teaches the system to classify better next time.',
      loading: 'Loading transactions...',
      loadError: 'Failed to load transactions',
      retry: 'Retry',
      empty: 'No transactions pending classification',
      date: 'Date',
      descriptionLabel: 'Description',
      amount: 'Amount',
      account: 'Bank account',
      classifyTitle: 'Classify transaction',
      selectAccount: 'Select GL account',
      confirm: 'Confirm classification',
      submitting: 'Classifying...',
      classified: 'Transaction classified',
      classifyFailed: 'Failed to classify transaction',
      reviewAction: 'Review uncategorized transactions',
      reconciled: 'Reconciled',
    },
    aiProposals: {
      title: 'AI classification proposals',
      loading: 'Loading AI proposals...',
      loadError: 'Failed to load AI proposals',
      empty: 'No pending AI proposals',
      pendingBadge: 'AI proposal pending',
      proposedAccount: 'Proposed account',
      role: 'Role',
      proposedEntity: 'Proposed entity',
      accept: 'Accept',
      correct: 'Correct',
      reject: 'Reject',
      correctTitle: 'Correct the proposed classification',
      confirmCorrect: 'Confirm correction',
      accepted: 'Proposal accepted',
      corrected: 'Proposal corrected',
      rejected: 'Proposal rejected',
      decisionFailed: 'Failed to apply the decision',
      alreadyResolved: 'The proposal was already resolved',
      notFound: 'The proposal no longer exists',
      accessError: 'You are not allowed to decide this proposal',
    },
    authorityConflicts: {
      title: 'Accounting authority conflicts',
      loading: 'Loading authority conflicts...',
      loadError: 'Failed to load pending authority conflicts',
      empty: 'No pending authority conflicts',
      pendingBadge: 'Authority conflict pending',
      blockedWhileUnavailable:
        'Manual classification is temporarily locked until pending conflicts finish loading.',
      ruleProposal: 'Active bank rule',
      patternProposal: 'Authorized S10 pattern',
      manualGlOption: 'Choose a manual GL account (MANUAL_GL)',
      staleNotice: 'One or more original options changed and are no longer valid',
      unavailableOption: 'Unavailable / stale',
      reasonLabel: 'Reason',
      reasons: {
        rule_vs_authorized_pattern: 'Active bank rule disagrees with authorized S10 pattern',
        rule_engine_ambiguous_vs_knowledge: 'Rule engine is ambiguous against S10 pattern',
        active_rule_missing_effective_gl_vs_knowledge: 'Active rule has no effective GL account against S10 pattern',
        rule_engine_unavailable_vs_knowledge: 'Rule engine was unavailable against S10 pattern',
      },
      chooseApplyRule: 'Apply rule',
      chooseApplyPattern: 'Apply pattern',
      chooseManualGl: 'Choose manual account',
      selectedActionLabel: 'Selected decision (awaiting confirmation)',
      confirmResolution: 'Confirm resolution',
      confirming: 'Confirming...',
      cancelSelection: 'Cancel selection',
      resolvedSuccess: 'Conflict resolved and movement posted',
      staleError: 'The original rule or pattern changed; the conflict remains pending and locked',
      alreadyResolved: 'This conflict was already resolved',
      notFound: 'The conflict does not exist for this company',
      accessError: 'Only a company administrator can resolve authority conflicts',
      resolveFailed: 'Failed to resolve authority conflict',
    },
    editAccountDesc: 'Update bank account information',
    newAccountDesc: 'Add a new bank account for your company',
    linkedAccountHelp: 'Bank accounts must be linked to an asset-type GL account',
    startingBalance: 'Starting Balance',
    currency: 'Currency',
    deactivateTitle: 'Deactivate Bank Account',
    deactivateDesc:
      'Are you sure you want to deactivate "{name}" at "{bank}"? This will mark the account as inactive. Existing statements and transactions will be preserved.',
    deactivateAction: 'Deactivate',
    newBankAccountDetectDesc:
      'A bank account was detected in the statement. Please confirm and link it to a GL account before importing.',
  },
  bankRules: {
    postingReview: {
      ruleMode: "Rule action",
      movement_breakdown_required: "Verify the breakdown before generating a journal entry.",
      classifyOnly: "Classify only (no journal entry)",
      createEntry: "Generate journal entry",
      previewSelected: "Review selected rules",
      previewSelectedMovements:"Review selected movements",
      selectMovement:"Select movement",
      drafts: "Draft journal entries awaiting posting",
      reconciliationPending: "The application was saved. Reconciliation is still pending.",
      importPending: "Matching rules await confirmation. Their postings were not generated automatically.",
      blocked: "Posting is blocked: review these rules.",
      ready: "Preview of the proposed postings.",
      description: "Review the movements, rules, and assigned accounts before confirming. Nothing will post without your confirmation.",
      reviewRule: "Review rule",
      viewUsedRule: "View previously used rule",
      historicalLocked: "This rule has previous postings. Existing journal entries are not changed.",
      movements: "View movements and amounts",
      rule_not_postable: "The rule is inactive or classification-only.",
      fiscal_period_locked: "The movement belongs to a closed fiscal period. It cannot be posted.",
      bank_counterparty_same: "The counterparty account matches the bank account; this is not a valid posting.",
      already_assigned: "The movement is already assigned and cannot be posted again.",
      preview: "Review before posting",
    },
    audit: {
      all: 'Recheck all',
      selected: 'Recheck ({count})',
      title: "Recheck rules",
      description: "Review which rules are supported and what still needs attention. Nothing is posted from this window.",
      error: "The recheck could not be completed.",
      retry: "Retry",
      loading: "Checking rules and previous answers\u2026",
      risk: "Risk detected",
      review: "Needs review",
      checks_passed: "Checks passed",
      empty: "No rules to recheck.",
      active: "Active",
      inactive: "Inactive",
      incoming: "Matching inflows",
      outgoing: "Matching outflows",
      assigned: "Already assigned",
      debit: "Outflow",
      credit: "Inflow",
      any: "Inflow or outflow",
      intent: "Recorded purpose",
      invalid_conditions: "Invalid conditions or direction.",
      invalid_account_or_direction: "Missing, inactive, or incompatible ledger account.",
      invalid_bank_scope: "Invalid source bank account.",
      intent_direction: "Recorded intent contradicts the direction.",
      assigned_mismatch: "Assigned movements no longer match the current rule or account.",
      overlap: "Overlaps other active rules with a different destination.",
      no_matches: "No historical movements match.",
      missing_intent: "The transaction purpose is not yet saved in the rule. Review the available evidence.",
      already_posted: "Entries already generated",
      already_posted_explanation: "Rules with draft or posted entries are shown locked. Historical postings are not reanalyzed for modification.",
      workflow_ready: "Supported accounts",
      workflow_action: "Action required",
      workflow_manual: "Manual review",
      workflow_protected: "With entries",
      workflow_protected_detail: "This rule already has {count} movements with journal entries. It cannot be changed here.",
      workflow_reason: "Why this status applies",
      workflow_reanalyze: "Reanalyze rule",
      workflow_edit_answer: "Correct the previous answer that does not describe the movement. Then save and reanalyze.",
      workflow_edit_rule: "Correct rule",
      workflow_manual_split: "The purpose is identified, but one rule cannot divide a payment across multiple accounts. Review the movements when you have the breakdown; journal entries must be handled separately. No further question is pending.",
      workflow_manual_receipt: "This receipt does not establish new revenue. Review the advance or outstanding receivable against accounting evidence; this workflow cannot post it automatically.",
      workflow_manual_reason: "The system cannot verify the account with the available evidence. Review the reason and saved answers before changing the rule.",
      workflow_saved_ready: "Answer saved. The account is supported.",
      workflow_saved_action: "Answer saved. An action remains; review this rule.",
      workflow_saved_manual: "Answer saved. This rule moved to manual review; nothing was posted.",
      workflow_saved_protected: "Answer saved. Existing entries were detected and this rule is protected.",
      workflow_refreshed_ready: "Reanalysis complete. The account is supported.",
      workflow_refreshed_action: "Reanalysis complete. An action remains.",
      workflow_refreshed_manual: "Reanalysis complete. Manual review is still needed; do not answer again.",
      workflow_refreshed_protected: "Reanalysis complete. This rule has protected entries.",
      workflow_matched_movements: "View matching movements",
      workflow_open_journal: "Open Journal (manual entry)",
      technical_title: "Technical checks",
      intent_pending: "Purpose not saved",
      recovered_rent_receipt: "Rental receipt",
      recovered_customer_receipt: "Customer receipt",
      intent_recovery_available: "Recover {count} intents from already confirmed evidence without asking again.",
      intent_recovery_prepare: "Review recovered intents",
      intent_recovery_title: "Confirm recovered intents only",
      intent_recovery_explanation: "Only structured intent metadata is saved. Accounts, rule status and movements are not changed; posting blocks remain in effect.",
      intent_recovery_unknown: "Purpose not demonstrated",
      intent_recovery_review_remains: "Posting still requires review",
      intent_recovery_confirm: "Save {count} intents",
      intent_recovery_saved: "Saved {count} intents without changing accounts or movements.",
      intent_recovery_stale: "Evidence changed. Review the updated proposal; nothing was saved.",
      intent_recovery_error: "Could not consolidate the intent. No accounting changes are applied.",
      intent_recovery_candidate: "Recovered intent, not yet saved",
      intent_recovery_reason_historical_locked: "The rule already generated entries.",
      intent_recovery_reason_existing_intent: "The intent is already recorded.",
      intent_recovery_reason_missing_confirmed_intent: "There is not enough evidence to propose an intent.",
      intent_recovery_reason_incompatible_rule: "The rule has an unresolved incompatibility.",
      intent_pending_explanation: "The purpose explains what the transaction was for (for example, rent or a loan installment). If it is not yet saved, the account may still be supported by evidence.",
      intent_pending_supported_detail: "The account has historical support. Only the confirmed purpose remains to be saved; there is no need to ask again.",
      economic_title: "Economic validation (separate from technical checks)",
      economic_supported: "Account supported by evidence",
      economic_conflict: "Account conflicts with evidence",
      economic_review: "Account needs review",
      economic_unverified: "Whether the account correctly represents the transaction still needs to be checked.",
      economic_reason_exact_account: "Historical clarification matches the chart account; this does not certify a journal entry.",
      economic_reason_compatible_branch: "The account family is compatible; the specific account still needs verification.",
      economic_reason_account_mismatch: "The evidence points to another account or account family.",
      economic_reason_intent_mismatch: "The recorded intent contradicts the direction or account family.",
      economic_reason_scope_mismatch: "The subaccount could not be linked to the same counterparty.",
      economic_reason_split_required: "The transaction contains distinct components; an amount breakdown is required.",
      economic_reason_missing_purpose: "No clarification is linked to these movements.",
      economic_reason_incomplete_history: "Exact clarification is unavailable for some matching groups.",
      economic_reason_conflicting_evidence: "The evidence does not support a unique conclusion without resolving differences.",
      economic_reason_account_not_resolved: "The recovered evidence did not establish a specific account.",
      economic_reason_intent_only: "The recorded intent alone does not establish the specific account.",
      economic_reason_owner_disposition: "Determine whether the money is a permanent withdrawal or repayable amount.",
      economic_reason_financing_breakdown: "Financing is supported by evidence; distinguish principal, interest and other charges before confirming the full allocation.",
      economic_reason_receipt_requires_manual_accounting: "Advance or previously recorded receivable: specific accounting review required.",
      economic_reason_recognition_basis: "Check whether the receipt settles an existing balance, is an advance, or recognizes income.",
      missing_evidence: "No linked historical evidence was found.",
      relationships: "Recorded relationship",
      history: "Previous clarifications for exact movements",
      clarify: "Only if confirmation is missing",
      question: "For this {direction} recorded in {account}, what specific obligation, income or purpose does it represent?",
      no_account: "an unassigned account",
      view_detail: "View details",
      hide_detail: "Hide details",
      correction_edit: "Edit answer",
      correction_answer: "Corrected answer",
      correction_previous: "View previous answers",
      correction_explanation: "Enter the specific fact and press Enter or Save and reanalyze. The previous answer is retained; accounts, rules and transactions are not changed.",
      correction_scope_reusable: "Purpose confirmed for future movements with the same verifiable purpose, rule, bank account and direction.",
      correction_scope_selection_only: "The answer was saved for this selection only; future reuse needs confirmed purpose.",
      receipt_facts_hint: "If the earlier explanation does not establish the revenue, verify these facts. Leave it in review if the evidence is unavailable.",
      receipt_facts_recorded: "Confirmed service facts",
      receipt_service_description: "What service was actually provided",
      receipt_service_date: "Date the service was provided",
      receipt_facts_confirm: "I confirm the service was provided on that date, revenue was not previously recorded, and this clarification corrects any incompatible earlier interpretation.",
      correction_scope_checkbox: "Also remember this confirmed purpose for future movements with the same verifiable purpose, rule, bank account and direction. This does not post anything.",
      correction_save: "Save and reanalyze",
      correction_saved: "Answer saved. This rule was reanalyzed without changing accounts or transactions.",
      correction_saved_pending: "Answer saved. The analysis could not be refreshed; reanalyze this rule.",
      correction_retry: "Reanalyze this rule",
      correction_error: "The correction could not be confirmed. Review its result before retrying.",
      correction_evidence_unavailable: "Answer saved: the breakdown is unavailable. The rule remains pending that evidence; nothing was posted.",
      correction_breakdown_recorded: "Answer recorded. The breakdown is still needed to verify the account; update the answer when supporting evidence is available. No need to answer again.",
      correction_evidence_hint: "If you do not have the breakdown, answer No. You can edit the answer when it becomes available.",
      correction_incomplete: "Describe the specific fact, not just yes or no.",
      correction_stale: "The answer or transactions changed. Reanalyze before correcting.",
      correction_unchanged: "The answer did not change.",
      correction_followup_title: "Additional fact to confirm",
      correction_followup_answer: "Answer",
      movements_label: "transactions",
      followup_owner_disposition: "Was this a permanent owner withdrawal or an advance the owners must repay to the company? State who must repay it, if applicable.",
      followup_missing_purpose: "What were these transactions for? Explain what the company paid or received.",
      followup_recognition_basis: "Was this receipt income for services already provided, an advance for future services, or settlement of a previously recorded receivable balance?",
      followup_financing_breakdown: "Do you have a verifiable breakdown of principal, interest and other charges for each installment? Give the amounts or supporting document.",
      followup_split_required: "What distinct purposes make up these transactions and what amount belongs to each? Provide a verifiable breakdown.",
      correction_refreshed: "Rule refreshed using saved evidence. No new answer was saved during this reanalysis.",
    },
    scopedEditHint: 'You can activate or deactivate this rule here. To change its scope, conditions or account, prepare a rule from Analyze statement.',
    title: 'Bank Rules',
    processing: {
      validatingHolder: 'Validating account holder...',
      importingStatement: 'Importing statement...',
    },
    newRule: 'New Rule',
    aiActions: 'AI Tools',
    analyzeStatement: 'Analyze statement',
    statementAnalysis: {
      existingSubaccountsUnder: "Existing subaccounts under {parent}",
      useExistingSubaccount: "Use {code} · {name}",
      createSubaccountInChart: "Create subaccount in chart",
      createSubaccountNote: "Account {code} · {name} will be created in the chart.",
      createSubaccountMovementNote: "Transactions do not change until you accept the suggestion in the preview.",
      subaccountCreated: "Subaccount created: {code} · {name}. No transactions were assigned.",
      assignBatchOne: "Assign {code} to 1 transaction",
      assignBatchMany: "Assign {code} to {count} transactions",
      assignBatchPreview: "Preview only; no saved transactions are changed.",
      accountWithdrawalMissing: "I understood this was an owner withdrawal, but found no withdrawal account in the chart.",
      accountOwnerAdvanceChoices: "The owners must repay the money. Choose the appropriate owner receivable account.",
      accountWithdrawalChoices: "I understood this was an owner withdrawal. There are several withdrawal accounts; choose one in the row.",
      accountMixedTitle: "The selection contains different transactions",
      accountMixedSelection: "Review the rows marked in red. Select similar transactions or choose an account in each row.",
      accountMixedRow: "Review selection",
      accountGroupSuggested: "The suggestion appears beside the checked transactions. Nothing has been assigned.",
      accountSuggestedLabel: "Suggested: {account}",
      accountStartOver: "Change the explanation",
      accountLookUp: "Suggest accounts",
      accountAnswer: "Answer",
      accountInterpretation: "I understood: {interpretation}",
      accountPreviewMissing: "I did not find a suitable account in your chart.",
      accountPreviewNoParent: "I did not find a suitable account or a compatible parent for a new subaccount.",
      accountPreviewRejected: "The proposed account did not pass chart validation. No account was suggested.",
      accountPreviewUnresolved: "I kept your explanation but could not determine the account. The transactions remain pending; you do not need to repeat yourself.",
      relationshipRateLimited: "The AI provider reached its request limit. Your text is still here. Try again in a little while.",
      accountPreviewInvalid: "The AI did not return a suggestion I could verify.",
      accountSubaccountProposal: "You can create “{name}” under {code} · {parent}. Nothing has been created or assigned.",
      accountPurposeQuestion: "What were the selected transactions for?",
      accountUnknownMovement: "Bank transaction",
      accountPreviewPrivacy: "When you ask for a suggestion, AI receives the description without reference numbers, the relationship, money direction, and account names. It does not receive the amount.",
      accountNoMatch: "I could not suggest an account. You can choose one in each row.",
      relationshipTitle: "Identify entity",
      identityKindQuestion: "Is {name} a person or a business?",
      identityPerson: "Person",
      identityCompany: "Business",
      identityCandidateQuestion: "Is the business {name}?",
      identityYes: "Yes",
      identityNo: "No",
      identityPersonQuestion: "Who is {name} in relation to your business?",
      identityCompanyQuestion: "What does {name} do, or how does it relate to your business?",
      identityCorrectName: "What is its public business name?",
      identityContinue: "Continue",
      identityUnknownName: "I do not know the name",
      identityEdit: "Edit identification",
      identityBack: "Back",
      identitySaveFailed: "Identification could not be saved. Your answer is still on screen.",
      relationshipQuestion: "If you know how {name} relates to your business, add an explanation (optional).",
      relationshipPrivacy: "When you select Interpret with AI, the provider receives only counts, generic statement clues, your text and the public information you selected. No statement amounts, private names, full descriptions or bank references are sent. Do not enter sensitive data.",
      relationshipEvidenceOutgoingAch: "{count} outgoing ACH payments associated in the statement with {name}. Money left your business. The statement alone does not identify the obligation.",
      publicLookupAnalyzeName: "Identify {name} and analyze",
      publicLookupAnalyzePrivacy: "Use only if the detected name is a public business name. Looks up that name and analyzes statement clues without sending private descriptions.",
      relationshipManualEntry: "Add information or correct the name (optional)",
      relationshipEvidenceUnknown: "The public identity is available, but the statement clues do not establish a specific purpose. Add your explanation or consult AI.",
      relationshipMemoInterpretation: "The statement contains the memo \"{memo}\" in all selected transactions.",
      relationshipMemoQuestion: "Do these transactions relate to \"{memo}\"?",
      relationshipMemoOutgoing: "Your company makes payments with the memo \"{memo}\".",
      relationshipMemoIncoming: "Your company receives funds with the memo \"{memo}\".",
      relationshipHypothesisYes: "Yes, that is the purpose",
      relationshipHypothesisNo: "No, another purpose",
      relationshipHistoryTitle: "Information you already answered",
      relationshipYourAnswer: "Your answer:",
      relationshipRepeatedQuestion: "The AI repeated a question already answered. Your answer is preserved. Retry the interpretation without entering it again.",
      relationshipMultipleQuestions: "The AI asked more than one question at once. Retry; no classification has been saved.",
      relationshipHistoryLimit: "This review already has several clarifications. Review the information or correct the explanation manually.",
      relationshipUseMyAnswer: "Use my explanation as a proposal",
      relationshipRetry: "Retry interpretation",
      relationshipInterpretation: "Preliminary interpretation",
      relationshipEvidenceTitle: "What the statement shows",
      relationshipEvidenceCounts: "{total} transactions analyzed: {debit} outflows, {credit} inflows, {zero} zero amounts.",
      relationshipEvidencePayments: "Payment wording in {count} of {total} transactions.",
      relationshipEvidenceChannel: "{name}: {count} of {total} transactions.",
      relationshipEvidenceClue: "Description clue: {name} ({count} of {total}).",
      participantsTitle: "Detected participants",
      participantKind: { merchant: "Merchant", transfer: "Transfer name", indn: "Associated name (INDN)" },
      participantRuleReference: "Existing rules: {count} (reference, not assignment)",
      relationshipEvidenceLimit: "These are statement clues, not a classification; the actual purpose is interpreted from the information you confirm.",
      relationshipEvidenceTooLarge: "Too many transactions for one AI request. Select a shorter period or enter a clarification.",
      publicLookupUseObservedName: "Search detected name (if public and commercial)",
      relationshipChannel: { ach: "ACH", edi: "EDI", wire: "Bank transfer", card: "Card mentioned" },
      relationshipAnalyze: "Interpret with AI",
      relationshipWorking: "Interpreting…",
      relationshipUnderstood: "Proposed interpretation:",
      relationshipConfirm: "Confirm for this review",
      relationshipSharedOwners: "Shared owners",
      relationshipConfirmed: "Confirmed for this review:",
      relationshipUnavailable: "AI is not configured. Your text is still on screen.",
      relationshipConfigureAi: "Configure AI",
      relationshipConfigureAiDescription: "Set up your provider and model. Close this window to continue without losing your text.",
      relationshipFailed: "I could not interpret the response. Your text is still on screen.",
      chooseAccount: "Ledger account",
      assign: "Assign",
      assignedPreview: "Assigned in preview",
      suggestRule: "Suggest rule",
      editSuggestedRule: "Review or edit the suggestion. It will be saved inactive without changing transactions.",
      identityConfirmed: 'Confirmed identity:',
      publicLookupWorking: 'Searching…',
      publicLookupCommercialName: 'Public business name (optional)',
      publicLookupCommercialPrivacy: 'Only what you enter here goes to the search provider. Do not enter personal names or bank details.',
      publicLookupCommercialSearch: 'Search the web',
      publicLookupNotFound: 'No reliable information found.',
      publicLookupCached: "Previously consulted public source. Reused without another connection.",
      publicLookupRefresh: "Refresh public lookup",
      publicLookupRetry: "Retry identification",
      publicLookupUnavailable: 'The search is unavailable.',
      publicLookupSource: 'View source',
      publicLookupSummaryUnavailable: 'Summary unavailable in English.',
      publicLookupChoose: 'Which one matches?',
      publicLookupNone: 'None',
      ruleInactiveName: "Inactive rule: {rule}",
      ruleActiveName: "Active rule: {rule}",
      ruleAccountNotApplied: "Rule account · not applied",
      ruleMatchedOne: "1 match · not applied",
      ruleMatchedCount: "{count} matches · not applied",
      ruleDraftMatchedOne: "1 inactive rule match · not applied",
      ruleDraftMatchedCount: "{count} inactive rule matches · not applied",
      rulePendingOne: "1 pending assignment",
      rulePendingCount: "{count} pending assignment",
      ruleSavedGroup: 'Rule saved',
      draftMatch: 'Matches inactive rule · {account} · not applied',
      ruleAlsoEndsWith: 'And the description must also end with:',
      ruleAlsoContains: "And the description must also contain:",
      ruleSourceExamples: "Selected transactions: {count}",
      selectPendingHint: "Select the pending transaction to suggest an account and prepare its rule.",
      ruleSelectSimilar: "Select movements with the same bank pattern to suggest a rule.",
      description: 'Groups by entity and shows matches with your active rules. It does not save classifications or post journal entries.',
      savedAssignment: "Already assigned",
      savedAssignmentDetail: "Already assigned ({count}) · View details",
      savedByAccount: "Breakdown by account",
      savedMovementOne: "1 assigned to:",
      savedMovementCount: "{count} assigned to:",
      savedRole: { SOCIO: "Partner", EMPLEADO: "Employee", PROVEEDOR: "Vendor", CLIENTE: "Customer", INQUILINO: "Tenant", PRESTAMO: "Lender", TARJETA_CREDITO: "Card issuer" },
      ungrouped: 'Ungrouped transactions',
      selectMovement: 'Select transaction on {date}: {description}',
      selectVisibleMovements: "Select visible transactions",
      selectGroup: 'Select all transactions in {group}',
      loading: 'Loading statement…',
      error: 'Could not load the analysis. No transactions were changed.',
      empty: 'No imported statements for this company.',
      choose: 'Choose one or more statements',
      selectedOne: '1 statement selected',
      selectedMany: '{count} statements selected',
      all: 'All imported statements',
      back: 'Back to rules',
      total: '{count} transactions in the statement',
      totalMultiple: '{count} transactions across {statements} statements',
      totalOneBank: '{count} transactions in the statement from {banks}',
      totalMultipleBanks: '{count} transactions across {statements} statements from {banks}',
      openingBalance: 'Opening balance',
      closingBalance: 'Closing balance',
      categorized: 'Already categorized',
      suggested: 'Recognized by a rule',
      pending: 'Needs review',
      conflict: 'Multiple rules match',
      ignored: 'Excluded',
    },
    editRule: 'Edit Rule',
    ruleName: 'Rule Name',
    condition: 'Condition',
    conditionType: 'Condition Type',
    conditionValue: 'Condition Value',
    direction: 'Applies to?',
    assignToAccount: 'Assign to Account',
    debitAccount: 'Debit account',
    creditAccount: 'Credit account',
    priority: 'Priority',
    contains: 'Contains',
    startsWith: 'Starts with',
    recurringRent: 'Recurring rent (payer and tenant)',
    reviewedVariants: 'Reviewed movement variants',
    endsWith: 'Ends with',
    equals: 'Equals',
    amountGreater: 'Amount greater than',
    amountLess: 'Amount less than',
    debit: 'Debit',
    credit: 'Credit',
    anyDirection: 'Both',
    confirmDelete: 'Are you sure you want to delete this rule?',
    noRules: 'No bank matching rules configured.',
    applyNoneNothingPending: 'No pending transactions: they are all already categorized.',
    applyNoneNoMatch: 'Active rules did not match any pending transaction.',
    rulesDescription: 'Automatically categorize bank transactions based on rules.',
    applyAll: 'Apply All Rules',
    applyAllTitle: 'Apply Bank Rules',
    applyAllDesc:
      'Apply all active rules to unmatched transactions. Rules are processed in priority order — first match wins.',
    applyAllCapWarning:
      'Applied {applied} of {total} transactions. {remaining} remaining require manual review.',
    applying: 'Processing...',
    confirmationRequired: 'Confirmation Required',
    reason: 'Reason',
    readiness: 'Readiness',
    transactionsToProcess: 'Transactions to process',
    matchedRules: 'Matched rules',
    applyAllReasons: {
      insufficientSample: 'Insufficient history',
      readinessNotMet: 'Readiness requirements not met',
      highRisk: 'High risk',
      conditionsWorsened: 'Conditions worsened',
      generic: 'Manual review required',
    },
    applyAllReadiness: {
      ready: 'Ready',
      notReady: 'Not ready',
      insufficientData: 'Insufficient data',
      generic: 'Not determined',
    },
    applyAllConfirmDesc: {
      insufficientHistory:
        'There is not enough history yet to apply these rules automatically without confirmation. Review the data and confirm if you want to continue.',
      generic: 'Manual confirmation is required before applying these rules.',
    },
    policyWarningSuffix: 'Policy warning issued — applying anyway',
    applyAllBlocked: 'Apply All Blocked',
    applyAllBlockedDesc: 'The operation was blocked by the enforcement policy.',
    rulesApplied: 'Rules applied',
    confidenceHigh: 'High',
    confidenceMedium: 'Medium',
    confidenceLow: 'Low',
    ambiguousTxTitle: 'Ambiguous transactions',
    transaction: 'Transaction',
    applySelectedRule: 'Apply',
    ambiguityResolved: 'Ambiguity resolved successfully',
    conflicts: {
      definitionReviewReason:'A rule definition needs review. The movement was not applied.',
      reviewDefinition:'Review definition',
      title: 'Conflicting rules',
      description:
        'More than one active rule matches these movements, so they were not applied. Choose which rule stays active: the others are deactivated.',
      blockedCount: '{count} movements blocked by a rule conflict',
      reason: 'The same movement matches more than one active rule',
      keepActive: 'Keep «{name}» active',
      hint: 'Choosing a rule deactivates the others. Nothing is applied again automatically.',
    },
    transactionsCategorized: 'transactions auto-categorized',
    appliedBatches: {
      title: 'Recent applications',
      description:
        'Each application can be undone while its movements are not reconciled.',
      ruleLabel: 'Rule',
      appliedAtLabel: 'When',
      movementsLabel: 'Movements',
      unknownRule: 'Deleted rule',
      undo: 'Undo application',
      undoConfirmTitle: 'Undo application',
      undoConfirmDesc:
        'This will undo the movements applied by the rule "{rule}". Affected movements: {count}.',
      undoConfirmAction: 'Yes, undo',
      undoSuccess: 'Application undone',
      undoFailed: 'The application could not be undone',
    },
    autoMatches: 'Auto-matches',
    priorityCritical: 'Critical',
    priorityHigh: 'High',
    priorityMedium: 'Medium',
    priorityLow: 'Low',
    description: 'Description',
    conditionPreview: 'Condition Preview',
    conditionPreviewHint: 'Enter a condition value to preview',
    previewMatches: 'Matches {count} movements',
    activateConfirmMatches: 'Movements it will start applying to:',
    previewNone: 'Matches no movements',
    previewWindow: 'Over {count} unclassified movements ({from} to {to})',
    previewWindowEmpty: 'There are no unclassified movements in this company',
    newRuleDesc: 'Create a new bank rule to automatically categorize transactions.',
    editRuleDesc: 'Modify this bank rule.',
    ruleNamePlaceholder: 'e.g., Rent Payment',
    deleteWarning: 'This will permanently delete the rule',
    deleteWarning2: ' Only unused rules can be deleted. Deactivate previously used rules to preserve their history.',
    historyProtected: 'No rules were deleted: accounting history exists ({count} currently linked movements). Deactivate used rules instead.',
    duplicateRuleError: 'A rule with identical conditions and direction already exists.',
    bulkActivate: "Activate ({count})",
    bulkDeactivate: "Deactivate ({count})",
    bulkActivated: "Rules activated: {count}.",
    bulkDeactivated: "Rules deactivated: {count}.",
    bulkStatusConfirm: "Only these rule statuses will change. No rules will be applied to existing transactions.",
    bulkStatusFailed: "Could not change the status of: {names}.",
    deleteSelected: 'Delete Selected',
    confirmBulkDelete: 'Delete Selected Rules',
    bulkDeleteWarning:
      'Are you sure you want to delete the {count} selected rules? This action cannot be undone.',
    selectAllAria: 'Select all rules',
    selectRuleAria: 'Select rule {name}',
    toggleActiveAria: 'Activate or deactivate rule {name}',
    errors: {
      loadFailed: 'Failed to load rules',
      loadAccountsFailed: 'Failed to load accounts',
      createFailed: 'Failed to create rule',
      updateFailed: 'Failed to update rule',
      applyFailed: 'Failed to apply rule',
      deleteFailed: 'Failed to delete rule',
      applyAllFailed: 'Failed to apply all rules',
      resolveFailed: 'Error resolving ambiguity',
      bulkDeleteFailed: 'Failed to delete rules',
      activationMissing: 'The rule was not found. Refresh the list and try again.',
      activationConflict: 'The rule changed or is already active. Refresh the list and check its status.',
      activationValidation: 'The rule could not be activated. Check the bank account, ledger account, and transaction direction.',
      scopedEditRequiresReview: 'To change the conditions or account of this bank rule, prepare a new rule from Analyze statement. You can only activate or deactivate here.',
      savedInactiveActivationFailed: 'The rule was saved inactive. Check its status before retrying activation.',
      toggleFailed: 'Failed to toggle rule',
      duplicateName: 'A rule with this name already exists.',
      amountValueMustBeNumber: 'The amount condition value must be a number.',
      bifurcatedAccountsIncomplete:
        'Give both the debit and the credit account this rule direction needs, or clear the pair and use the single account.',
      anyDirectionNeedsTwoAccounts:
        'The "Both" option needs a debit account and a credit account. Pick a specific direction or give both accounts.',
      accountNormalBalanceMismatchDebit:
        'The selected account has a credit normal balance and cannot be used for debit transactions. Pick an account of debit nature or change the direction to credit.',
      accountNormalBalanceMismatchCredit:
        'The selected account has a debit normal balance and cannot be used for credit transactions. Pick an account of credit nature or change the direction to debit.',
    },
  },
  reconciliation: {
    report: {
      title: "Bank information for accounting review",
      subtitle: "Organize transactions and prepare working information for your accountant.",
      statementPeriod: "Statement period",
      opening: "Opening balance of selected statements",
      statementCount: "{count} selected statements",
      importedCount: "{count} transactions imported into this account",
      noStatements: "No imported statements are available to determine a period yet.",
      importDateHelp: "The import date does not change the statement period. Statements can be imported at any time.",
      listScope: "Filtered list preparation: {count} transactions",
      unclassified: "No saved classification: {count}",
      unposted: "No linked journal entry: {count}",
      reviewHelp: "Working information for your accountant's review: not an official filing or evidence of accounting approval.",
      cutoff: "Cutoff date: {date}",
      noCutoff: "no date limit",
      bookHelp: "Posted journal entries only. Entries after the cutoff are excluded; importing does not post transactions.",
      differenceHelp: "A difference alone does not mean an import error. Review cutoffs and unposted transactions; do not create adjustments just to force it to zero.",
      differentCutoffs: "The balances have different cutoff dates. The Until filter changes the book cutoff, not the bank statement closing date.",
      pendingReview: "Pending internal review",
      pendingReviewHelp: "Pending internal review: transactions requiring approval inside the system. This is different from draft journal entries.",
      statusHelp: "Reconciliation counters cover the whole account. Reconciliation or internal review approval does not mean accountant approval.",
      counterpart: "Transaction counterpart account",
      counterpartHelp: "Each row's account classifies the transaction; it does not change the bank account's GL link.",
      from: "From (transactions)",
      until: "Until (transactions)",
      statementFilter: "Statements for this control",
      postingOn: "Confirmation requests posted journal entries only for transactions without a linked entry. Existing drafts are preserved; changing this option alone does not create entries.",
      postingOff: "Confirmation will not request new journal entries. This option does not delete existing entries.",
      exportWorking: "Export working report",
      exportHelp: "TXT download of the filtered list and displayed balances. Not a signed annual report or an official filing.",
      adjustmentHelp: "An adjustment changes the ledger. It is not required to import statements or download working information.",
    },
    title: 'Bank Reconciliation',
    selectAccount: 'Select Bank Account',
    selectPeriod: 'Select Period',
    statementBalance: 'Statement Balance',
    bookBalance: 'Book Balance',
    difference: 'Difference',
    reconciled: 'Reconciled',
    unreconciled: 'Unreconciled',
    cleared: 'Cleared',
    startReconciliation: 'Start Reconciliation',
    finishReconciliation: 'Finish Reconciliation',
    cancelReconciliation: 'Cancel Reconciliation',
    autoMatch: 'Reconcile automatically',
    progressTitle: 'Transaction progress',
    progressHelp: 'Classification, posting and reconciliation are separate steps. Review automatic matching before confirming it.',
    progressOfTotal: '{count} of {total}',
    progressClassified: 'Assigned to accounts',
    progressDraft: 'Linked to draft entries',
    progressReviewDrafts: 'Review drafts',
    progressPosted: 'Linked to posted entries',
    progressAllReconciled: 'No transactions remain to reconcile.',
    progressPreviewPending: 'Match preview pending.',
    progressNoMatches: 'There are no movements to reconcile automatically right now.',
    progressMatches: '{count} transactions can be matched across this bank account.',
    progressDraftHelp: 'Draft entries do not affect the book balance and are not posted by matching. Existing entries are not duplicated.',
    transactionsToReconcile: 'Transactions to Reconcile',
    noTransactions: 'No transactions to reconcile.',
    reconcileSuccess: 'Reconciliation completed successfully.',
    autoMatchError: 'Error during auto-match',
    networkError: 'Network error during auto-match',
    mustMatch: 'Statement and book balances must match to complete reconciliation.',
    reconciliationSubtitle: 'Match bank transactions with your general ledger records.',
    exportReport: 'Export Report',
    noAccounts: 'No bank accounts available.',
    selectAccountToStart: 'Select a bank account to begin reconciliation.',
    selectGlAccount: 'Select GL Account',
    matchedRule: 'Matched Rule',
    glAccount: 'GL Account',
    depositsCredits: 'Deposits / Credits',
    paymentsDebits: 'Payments / Debits',
    total: 'Total',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    reconcileSelected: 'Reconcile Selected',
    autoMatchTitle: 'Reconcile automatically',
    autoMatchDesc:
      'Apply bank rules to automatically categorize and match unreconciled transactions.',
    transactionsMatched: 'transactions matched',
    stillUnmatched: 'transactions still unmatched',
    confirmReconcile: 'Confirm Reconciliation',
    confirmReconcileDesc:
      'Mark {count} selected transaction(s) as reconciled. This action updates their status to reconciled.',
    transactionsReconciled: 'transactions reconciled',
    // New features
    showReconciled: 'Show Reconciled',
    showUnreconciled: 'Show Unreconciled',
    showAll: 'Show All',
    searchPlaceholder: 'Search by description or reference...',
    filterByDate: 'Filter by Date',
    filterByStatement: 'Filter by Statement',
    allStatements: 'All Statements',
    unreconcileSelected: 'Unreconcile Selected',
    confirmUnreconcile: 'Confirm Undo Reconciliation',
    confirmUnreconcileDesc:
      'Remove reconciliation status from {count} transaction(s). This will not delete any journal entries that were created.',
    transactionsUnreconciled: 'transactions un-reconciled',
    createAdjustment: 'Create Adjustment',
    adjustmentTitle: 'Reconciliation Adjustment',
    adjustmentDesc:
      'Create a journal entry to adjust the book balance and reconcile the difference.',
    adjustmentDate: 'Date',
    adjustmentDescription: 'Description',
    adjustmentDebitAccount: 'Debit Account',
    adjustmentCreditAccount: 'Credit Account',
    adjustmentAmount: 'Amount',
    adjustmentNotes: 'Notes (optional)',
    adjustmentCreated: 'Adjustment entry created successfully',
    createJournalEntries: 'Create Journal Entries',
    createJournalEntriesDesc:
      'Automatically create posted journal entries for each reconciled transaction.',
    startPeriod: 'Start Period',
    completePeriod: 'Complete Period',
    cancelPeriod: 'Cancel Period',
    periodActive: 'Reconciliation period is active',
    periodStarted: 'Period started on {date}',
    periodCompleted: 'Completed on {date} by {user}',
    periodTransactions: 'Transactions in this period',
    noOpenPeriod: 'No active reconciliation period',
    history: 'History',
    historyTitle: 'Reconciliation History',
    splitTransaction: 'Split Transaction',
    splitTransactionDesc: 'Split the amount of {amount} into multiple accounts.',
    addSplit: 'Add Split',
    confirmSplit: 'Confirm Split',
    totalSplit: 'Total Split',
    pendingDifference: 'Pending Difference',
    noHistory: 'No reconciliation history found.',
    startedBy: 'Started by',
    periodStatus: 'Status',
    periodOpen: 'Open',
    periodCompletedStatus: 'Completed',
    periodCancelled: 'Cancelled',
    matchedByRule: 'Matched by Rule',
    matchedByAmount: 'Matched by Amount',
    amountMatch: 'Amount Match',
    duplicatesSkipped: 'duplicates skipped',
    endDateFrom: 'to',
    approveSuccess: 'Transaction approved successfully',
    rejectSuccess: 'Transaction rejected and moved to suspense',
    approveError: 'Failed to approve transaction',
    rejectError: 'Failed to reject transaction',
    errorLoadingData: 'Error loading configuration or data.',
    bankBalance: '{name} — Bank Balance: ${balance}',
    openPeriod: 'Open Period',
    closedPeriod: 'Closed / Locked Period',
    selectedStatus: 'Selected: {txCount} transaction(s) | {jeCount} journal entry',
    linking: 'Linking...',
    linkButton: 'Link',
  },
  installation: {
    title: 'Installation assistant',
    intro: 'One step at a time. No technical knowledge required.',
    steps: {
      welcome: 'Welcome',
      business: 'Your business',
      accounting: 'Accounting start',
      email: 'Email',
      review: 'Review',
    },
    welcome: 'Start here',
    welcomeBody: 'Prepare your company and verify your email before creating system access.',
    local:
      'The application and accounting records stay on this PC. The email service verifies and recovers access and records one activation per authorized installation.',
    business: 'Company legal name',
    currency: 'Working currency',
    bank: 'Bank balances are recorded when each statement is imported. Missing balances are not treated as confirmed zero.',
    fiscal: 'When does your fiscal year start?',
    year: 'Fiscal start year',
    month: 'Fiscal start month',
    period: 'Accounting period type',
    calendar: 'Calendar',
    custom: 'Custom months',
    weeks: '52/53 weeks',
    admin: 'Your system access',
    first: 'First name',
    last: 'Last name',
    email: 'Email address',
    password: 'Password',
    confirm: 'Confirm password',
    passwordHelp: 'Use at least 8 characters. Your password is not stored in this browser.',
    review: 'Review your details',
    before:
      'Verify your email first. The company and account are created only after the code is accepted.',
    code: 'Verification code',
    delivered: 'The service accepted the message. Check your inbox and spam folder.',
    mailFailed: 'Email could not be sent. Check the mail configuration before trying again.',
    resendNote: 'A new code was requested. This does not confirm inbox delivery.',
    start: 'Start',
    next: 'Continue',
    back: 'Back',
    reviewButton: 'Review',
    send: 'Send code',
    verify: 'Verify and finish',
    resend: 'Request another code',
    retry: 'Retry setup',
    busy: 'Working…',
    error: 'The operation could not be completed. Check your details and try again.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    showConfirmation: 'Show password confirmation',
    hideConfirmation: 'Hide password confirmation',
    mismatch: 'Passwords do not match.',
    complete: 'Setup completed',
    ready: 'The system confirmed the saved configuration.',
  },
  budget: {
    loading: 'Loading budget analysis...',
    varianceTitle: 'Variance Analysis: {period}',
    budgetLabel: 'Budget',
    actualLabel: 'Actual',
    varianceLabel: 'Variance',
  },
  reports: {
    accountantHandoff: 'Accountant handoff',
    accountantScope: 'Uses the selected dates and all bank accounts for this company. It does not send the report to anyone.',
    accountantDescriptions: 'Include descriptions (may contain personal information)',
    accountantCsv: 'Download handoff CSV',
    accountantPrint: 'Open to print / save PDF',
    title: 'Reports',
    exportModalTitle: 'Export Financial Reports',
    balanceSheet: 'Balance Sheet',
    incomeStatement: 'Income Statement',
    trialBalance: 'Trial Balance',
    generalLedger: 'General Ledger',
    cashFlow: 'Cash Flow',
    transactionListing: 'Transaction Listing',
    reconciliationSummary: 'Reconciliation Summary',
    selectReport: 'Select Report',
    asOf: 'As of',
    asOfDate: 'As of Date',
    from: 'From',
    to: 'To',
    dateRange: 'Date Range',
    generate: 'Generate',
    print: 'Print',
    pdf: 'Export PDF',
    csv: 'Export CSV',
    excel: 'Export Excel',
    assets: 'Assets',
    liabilities: 'Liabilities',
    equity: "Owner's Equity",
    revenue: 'Revenue',
    expenses: 'Expenses',
    netIncome: 'Net Income',
    totalDebits: 'Total Debits',
    totalCredits: 'Total Credits',
    net: 'Net',
    comparative: 'Comparative',
    noData: 'No data available for the selected period.',
    accountCode: 'Account Code',
    accountName: 'Account Name',
    accountType: 'Account Type',
    debit: 'Debit',
    credit: 'Credit',
    netBalance: 'Net Balance',
    bankAccount: 'Bank Account',
    selectBankAccount: 'Select Bank Account',
    reconciledCount: 'Reconciled',
    unreconciledCount: 'Unreconciled',
    reconciledPercentage: 'Reconciled %',
    totalTransactions: 'Total Transactions',
    reconciledTotal: 'Reconciled Total',
    unreconciledTotal: 'Unreconciled Total',
    glAccountFilter: 'GL Account',
    allAccounts: 'All Accounts',
    page: 'Page',
    of: 'of',
    showing: 'Showing',
    entries: 'entries',
    noReconciledData: 'No reconciliation data available.',
    exportSuccess: 'Report exported successfully.',
    generating: 'Generating report...',
    exportModalDescription:
      'Generate accounting statements with an integrity fingerprint in CSV, or open the browser print view to save them as PDF.',
    reportType: 'Report',
    reportTypePlaceholder: 'Select report',
    incomeStatementPL: 'Income Statement (P&L)',
    format: 'Format',
    formatPlaceholder: 'Select format',
    formatCsv: 'CSV (with SHA-256 hash)',
    formatPrint: 'Print / Save as PDF',
    internalUseOnly: 'INTERNAL USE ONLY',
    draftDisclaimer:
      'Internal draft document. It is not digitally signed and is not valid for official filing with tax or government entities.',
    exporting: 'Exporting...',
    exportReport: 'Export Report',
  },
  knowledgeEngine: {
    title: 'Knowledge Engine',
    subtitle: 'Review and control what the system has learned.',
    conflictsTitle: 'Classification Conflicts',
    conflictsDescription:
      'Pending deterministic conflicts. Resolve them and rehabilitate affected knowledge explicitly.',
    generalizationTitle: 'Structural Generalization',
    generalizationDescription:
      'Discover structural patterns from accumulated observations and authorize them explicitly.',
  },
  settings: {
    title: 'Settings',
    company: 'Company',
    companyInfo: 'Company Information',
    dateFormat: 'Date format',
    dateFormatDescription: 'Display preference for this company. Does not change existing dates.',
    dateFormatMDY: 'Month / day / year',
    dateFormatDMY: 'Day / month / year',
    dateFormatISO: 'Year / month / day (ISO)',
    dateFormatSaved: 'Date format saved',
    legalName: 'Legal Name',
    taxId: 'Tax ID (EIN)',
    address: 'Address',
    phone: 'Phone',
    email: 'Email',
    logo: 'Logo',
    fiscalYear: 'Fiscal Year',
    fiscalPeriods: 'Fiscal Periods',
    addPeriod: 'Add Period',
    periodName: 'Period Name',
    startDate: 'Start Date',
    endDate: 'End Date',
    lockPeriod: 'Lock Period',
    unlockPeriod: 'Unlock Period',
    locked: 'Locked',
    unlocked: 'Unlocked',
    users: 'Users',
    inviteUser: 'Invite User',
    userRole: 'Role',
    removeUser: 'Remove User',
    general: 'General',
    language: 'Language',
    theme: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System default',
    dangerZone: 'Danger Zone',
    deleteCompany: 'Delete Company',
    deleteCompanyWarning: 'This action cannot be undone. All data will be permanently deleted.',
    saveSuccess: 'Settings saved successfully.',
    saveError: 'An error occurred while saving.',
    profileUpdated: 'User profile updated successfully.',
    nameRequired: 'First and Last name are required.',
    changePassword: 'Change Password',
    currentPassword: 'Current Password',
    newPassword: 'New Password',
    confirmPassword: 'Confirm New Password',
    passwordChanged: 'Password changed successfully.',
    passwordMinLength: 'Password must be at least 8 characters.',
    passwordMismatch: 'New passwords do not match.',
    wrongPassword: 'Current password is incorrect.',
    userProfile: 'User Profile',
    userProfileTooltip: 'Personal data and your login password',
    companyDataTooltip: "Company legal and tax data and date preferences",
    userManagementTooltip: 'Create and manage team accounts',
    rolesPermissionsTooltip: 'Permissions and access level for each user',
    modulesTabTooltip: 'Enable or disable system features',
    entityManagementTooltip: "Known entities, saved relationships and groups awaiting identification",
    knowledgeEngineTooltip: 'Automatic learning of your accounting',
    fiscalPeriodsTabTooltip: 'Fiscal years and accounting periods',
    systemBackupTooltip: 'Backups and restore',
    diagnosticsTabTooltip: 'System health and status',
    aiConfigTabTooltip: "Select, verify and activate available local AI or an external provider",
    memberCount: 'Members',
    accountCount: 'GL Accounts',
    periodCount: 'Fiscal Periods',
    deactivateAccount: 'Deactivate Account',
    deactivateWarning: 'Deactivating your account will remove access. You can reactivate later.',
    deactivateConfirm: 'Are you sure you want to deactivate your account?',
    companyUpdated: 'Company information updated successfully.',
    saving: 'Saving...',
    systemTitle: 'System Configuration',
    systemSubtitle: 'Preferences, security and administration for {company}',
    companyData: 'Company Data',
    userManagement: 'User Management',
    rolesPermissions: 'Roles & Permissions',
    knowledgeEngine: 'Knowledge Engine',
    fiscalPeriodsTab: 'Fiscal Periods',
    systemBackup: 'System Backups',
    aiRuleGenerator: 'AI Rule Generator',
    entityFirstMode: 'Entity-First Mode',
    entityFirstDesc:
      'Prioritize entities over patterns: avoids false matches when a partner appears as an individual in merchant transactions (e.g., AMEX + SOCIO).',
    diagnosticsTab: 'Diagnostics',
    aiConfigTab: 'AI Configuration',
    modulesTab: 'Modules',
    modules: {
      description: 'Enable or disable commercial modules for this company.',
      dependsOn: 'Depends on',
      enabled: 'Enabled',
      disabled: 'Disabled',
      readOnly: 'Only company administrators can change modules.',
      missingDependency: 'Missing dependency',
      activationError: 'Could not update the module',
      status: {
        AVAILABLE: 'AVAILABLE',
        PARTIAL: 'PARTIAL',
        UNAVAILABLE: 'UNAVAILABLE',
      },
      statusDescription: {
        AVAILABLE: 'Fully implemented',
        PARTIAL: 'Partial implementation',
        UNAVAILABLE: 'Not available yet',
      },
      reason: {
        EFFECTIVE_ENABLED: 'Active',
        NOT_CONFIGURED: 'Not configured',
        COMMERCIALLY_DISABLED: 'Disabled',
        IMPLEMENTATION_UNAVAILABLE: 'Not available yet',
        MISSING_DEPENDENCY: 'Configured, but not active due to a missing dependency',
      },
    },
    backup: {
      createBackup: 'Create Backup',
      createBackupDesc: 'Generate a complete backup of all company data.',
      creating: 'Creating backup...',
      backupCreated: 'Backup created successfully',
      backupFailed: 'Failed to create backup',
      restoreBackup: 'Restore Backup',
      restoreBackupDesc: 'Restore data from a previous backup file.',
      restoreWarning: 'WARNING: This will replace all current data. This action cannot be undone.',
      selectFile: 'Select backup file',
      restoring: 'Restoring...',
      restoreSuccess: 'Backup restored successfully',
      restoreFailed: 'Failed to restore backup',
      backupHistory: 'Backup History',
      noBackups: 'No previous backups available.',
      tooltipCompany: 'Company',
      tooltipCreatedBy: 'Created by',
      tooltipCreatedByUnknown: 'User unavailable',
      tooltipWhen: 'Date and time',
      tooltipWhere: 'Disk location',
      tooltipWhereUnknown: 'Not recorded',
      unreadableBackupsTitle: 'Some backups cannot be read',
      unreadableBackupsDesc:
        'These files are kept unchanged on disk, but they cannot be listed, downloaded or restored until the cause is fixed.',
      catalogUnverifiedTitle: 'Backup created, with a storage warning',
      catalogUnverifiedDesc:
        'At least one stored backup file could not be read, so the backup index and retention cleanup were skipped. Your new backup is saved and listed; no existing file was changed or deleted.',
      download: 'Download',
      date: 'Date',
      size: 'Size',
      type: 'Type',
      manual: 'Manual',
      automatic: 'Automatic',
      databasePersistent: 'Persistent database',
      persistentDesc: 'Your data is stored permanently.',
      recordsIncluded: 'Records included',
      deleteConfirm: 'Are you sure you want to delete this backup?',
      deleteSuccess: 'Backup deleted',
      deleteFailed: 'Failed to delete backup',
      restoredCounts: 'Records restored',
      dragDrop: 'Drag & drop a backup file here, or click to browse',
      supportedFormats: 'Supported format: .json (AccountExpress backup)',
      recoveryPasswordLabel: 'Owner password',
      recoveryPasswordHint:
        'The backup is protected with the original super administrator password. Without it the backup cannot be recovered on another machine.',
      recoveryPasswordRequired: 'Enter the owner password to create the backup.',
      records: 'records',
      confirmRestore: 'Confirm Restore',
      confirmRestoreDesc:
        'This will permanently replace ALL current data with the backup. This action cannot be undone.',
      lastBackup: 'Last backup',
      noRecords: 'No records',
      errorInvalidFile: 'Invalid backup file. Please select a valid AccountExpress backup.',
      errorCompanyIdMismatch: 'This backup belongs to a different company.',
      portableDetected: 'Owner recovery file detected',
      portableDesc:
        'This file is an encrypted owner backup. The owner password, the owner email and the exact company name open it, and the system sends a confirmation code to the email registered in the backup.',
      portableActiveCompanyNotice:
        'This restore replaces the data of the active company. If the file belongs to another company, the system refuses it before sending any code.',
      portableOwnerEmailLabel: 'Owner email registered in the backup',
      portableCompanyNameLabel: 'Company name exactly as it was in the backup',
      portableOwnerPasswordLabel: 'Owner password',
      portableSendCode: 'Send confirmation code',
      portableCodeLabel: 'Code received by email',
      portableRestore: 'Restore from this file',
      portableCodeSent: 'We sent a code to the owner email registered in the backup.',
      portableRestoreSuccess: 'Information restored for the active company',
      portableRestoreFailed: 'The portable backup could not be restored',
      portableIdentityMismatch:
        'The signed-in session is not the owner recorded in this backup. Sign in with that email and try again.',
      portableActiveCompanyMismatch:
        'This backup belongs to a different company than the active one. Activate that company and try again from Settings → System backups, or add it from Company administration.',
      portableCompanyExists:
        'This system already has that company. Restore its data from Settings → System backups instead of adding it again.',
      portableCompanyNotFound: 'The target company of this restore does not exist on this system.',
    },
    aiRules: {
      title: 'AI Rule Generator',
      subtitle: 'Patterns detected automatically using local AI',
      created: 'created',
      noPatterns: 'No repetitive patterns found to suggest rules.',
      scanTransactions: 'Scan Transactions',
      scanning: 'Scanning transactions...',
      scanComplete: 'Scan complete',
      saveRule: 'Save Rule',
      saveAllRules: 'Save All',
      patternFound: 'Pattern found',
      occurrences: 'occurrences',
      suggestedAccount: 'Suggested account',
      selectCompanyFirst: 'Select a company to begin.',
      conversationalDescription:
        'The assistant will detect recurring entities and ask you in natural language how to classify them.',
    },
    diag: {
      title: 'System Diagnostics',
      runDiagnostic: 'Run Diagnostics',
      running: 'Running...',
      database: 'Database',
      accounts: 'Chart of Accounts',
      journalEntries: 'Journal Entries',
      bankAccounts: 'Bank Accounts',
      bankRules: 'Bank Rules',
      transactions: 'Transactions',
      system: 'System',
      status: 'Status',
      connected: 'Connected',
      size: 'Size',
      tables: 'Tables',
      total: 'Total',
      active: 'Active',
      posted: 'Posted',
      draft: 'Drafts',
      reconciled: 'Reconciled',
      unreconciled: 'Unreconciled',
      uptime: 'Uptime',
      version: 'Version',
      allChecksPassed: 'All checks passed successfully',
      issuesFound: '{count} issues found',
    },
    roles: {
      title: 'Roles & Permissions',
      superAdmin: 'Super Administrator',
      superAdminDesc: 'Full access to all companies and system functions.',
      companyAdmin: 'Company Administrator',
      companyAdminDesc: 'Full access to a specific company and its data.',
      permissions: 'Permissions',
    },
    companies: {
      title: 'Company Management',
      newCompany: 'New Company',
      ein: 'EIN',
      contact: 'Contact',
      status: 'Status',
      actions: 'Actions',
      active: 'ACTIVE',
      inactive: 'INACTIVE',
      createCompany: 'Create Company',
      companyCreated: 'Company created successfully',
    },
    companyProfile: {
      corporateLogo: 'Corporate Logo',
      logoPreview: 'Logo Preview',
      changeLogo: 'Change',
      removeLogo: 'Delete logo',
      logoFormats: 'Formats: PNG, JPG, SVG. Maximum 1MB.',
      streetAddress: 'Address (Street and Number)',
      suiteUnit: 'Suite / Office / Unit (Optional)',
      suitePlaceholder: 'Apt 2B',
      city: 'City / Locality',
      cityPlaceholder: 'Miami',
      state: 'State',
      selectState: 'Select State',
      zipCode: 'ZIP Code',
      zipPlaceholder: '33101',
      registeredAddress: 'Registered Tax Address (US)',
      noAddressRegistered: 'No address registered',
      invalidAddress: 'Invalid address data',
      errors: {
        streetLine1: 'Street address is required.',
        city: 'City is required.',
        state: 'State must be a 2-letter code.',
        zipCode: 'Invalid ZIP Code.',
        phone: 'Invalid US phone number.',
      },
    },
    periods: {
      addPeriod: 'Add Period',
      periodName: 'Period Name',
      startDate: 'Start Date',
      endDate: 'End Date',
      locked: 'Locked',
      unlocked: 'Open',
      lockPeriod: 'Lock Period',
      unlockPeriod: 'Unlock Period',
      confirmLock: 'Lock this period?',
      confirmLockDesc:
        'No journal entries can be created or modified in this period. This action is irreversible.',
      noPeriods: 'No fiscal periods configured.',
      periodCreated: 'Period created successfully',
      closingAccountPlaceholder: 'E.g. 3000',
      periodNamePlaceholder: 'E.g., January 2025',
      lockWarning:
        'WARNING: This action is irreversible. You will not be able to unlock this period.',
    },
  },
  exportData: {
    title: 'Export Data',
    subtitle: 'Export your accounting data for your CPA or accountant.',
    selectFormat: 'Select Format',
    selectModule: 'Select Module',
    accounts: 'Chart of Accounts',
    journalEntries: 'Journal Entries',
    bankTransactions: 'Bank Transactions',
    reports: 'Reports',
    csv: 'CSV',
    excel: 'Excel',
    pdf: 'PDF',
    export: 'Export',
    downloading: 'Downloading...',
    exportSuccess: 'Export completed successfully.',
    trialBalance: 'Trial Balance',
    generalLedger: 'General Ledger',
    transactionDetail: 'Transaction Detail',
    reconciliationReport: 'Reconciliation Report',
    allData: 'All Company Data',
    trialBalanceDesc: 'Complete trial balance with all account balances as of a selected date.',
    generalLedgerDesc: 'Detailed journal entries with all debit/credit lines for a date range.',
    transactionDetailDesc: 'Individual transaction lines with account codes and amounts.',
    reconciliationReportDesc:
      'Bank reconciliation status showing reconciled vs unreconciled transactions.',
    allDataDesc:
      'Complete export of all company data including accounts, entries, and transactions.',
    recentExports: 'Recent Exports',
    noRecentExports: 'No recent exports.',
    format: 'Format',
    dateRange: 'Date Range',
    startDate: 'Start Date',
    endDate: 'End Date',
    asOf: 'As of Date',
    selectBankAccount: 'Select Bank Account',
    exportStarted: 'Export started. Your download will begin shortly.',
    failedToExport: 'Failed to start export.',
  },
  users: {
    title: 'Users',
    newUser: 'New User',
    editUser: 'Edit User',
    deleteUser: 'Delete User',
    role: 'Role',
    superAdmin: 'Super Admin',
    companyAdmin: 'Company Admin',
    lastActive: 'Last Active',
    joinedAt: 'Joined At',
    confirmDelete: 'Are you sure you want to delete this user?',
    inviteUser: 'Invite User',
    inviteTitle: 'Invite New User',
    inviteDesc: 'Create a new user and add them to this company.',
    userCreated: 'User created successfully.',
    email: 'Email',
    firstName: 'First Name',
    lastName: 'Last Name',
    password: 'Password',
    noUsers: 'No users found.',
    status: 'Status',
    active: 'Active',
    inactive: 'Inactive',
    accessDenied: 'Only admins can manage users.',
  },
  landing: {
    featuresSubtitle: 'Everything you need to manage your finances in one powerful platform.',
    featureImport: 'Bulk Import',
    featureImportDesc:
      'Import accounts, journal entries, and bank statements from CSV, OFX, and Excel files.',
    featureMultilang: 'Multi-Language',
    featureMultilangDesc:
      'Full English and Spanish support with locale-specific formats for dates and currency.',
    trustSecurity: 'Enterprise-grade security with 256-bit encryption',
    trustFast: 'Lightning-fast performance optimized for large datasets',
    trustUptime: '99.9% uptime guarantee with redundant infrastructure',
    trustUsers: 'Trusted by thousands of accountants worldwide',
    ctaTitle: 'Ready to Simplify Your Accounting?',
    ctaSubtitle:
      'Join thousands of businesses that trust AccountExpress for their financial management.',
    copyright: 'All rights reserved.',
    comingSoon: 'Coming soon...',
    loginSubtitle: 'Enter your credentials to access your account',
    statsTitle: 'Trusted by Businesses Worldwide',
    statsSubtitle: 'Numbers that speak for themselves',
    statBusinesses: '10,000+',
    statBusinessesLabel: 'Businesses',
    statReconciled: '$2B+',
    statReconciledLabel: 'Reconciled',
    statUptime: '99.9%',
    statUptimeLabel: 'Uptime',
    statSupport: '24/7',
    statSupportLabel: 'Support',
    howItWorksTitle: 'Get Started in Minutes',
    howItWorksSubtitle: 'Three simple steps to transform your accounting workflow.',
    step1Title: 'Register',
    step1Desc: 'Create your free account and set up your company profile in under 2 minutes.',
    step2Title: 'Connect Banks',
    step2Desc: 'Link your bank accounts and import transactions automatically from statements.',
    step3Title: 'Automate',
    step3Desc: 'Set up rules, reconcile, and generate reports — all on autopilot.',
    socialProofTitle: 'Enterprise-Grade Security & Compliance',
    socialProofSubtitle: 'Your data is protected with the highest industry standards.',
    badgeSoc2: 'SOC 2 Compliant',
    badgeGdpr: 'GDPR Ready',
    badgeEncryption: '256-bit Encryption',
    badgeBackup: 'Daily Backups',
    badgeAudit: 'Full Audit Trail',
    badgeSso: 'SSO Support',
  },
  movementSummary: {
    title: 'Movement Summary',
    subtitle: 'Consolidated summary of all accounting movements',
    totalDebits: 'Total Debits',
    totalCredits: 'Total Credits',
    netMovement: 'Net Movement',
    totalTransactions: 'Total Transactions',
    byAccount: 'By Account',
    byType: 'By Type',
    recentMovements: 'Recent Movements',
    account: 'Account',
    debit: 'Debit',
    credit: 'Credit',
    noData: 'No movements found for the selected period.',
    fromDate: 'From',
    toDate: 'To',
    allAccounts: 'All Accounts',
    filter: 'Filter',
    loadError: 'Failed to load the movement summary',
  },
  aiAssistant: {
    memoryProposal: 'Proposed memory: review its contents before saving',
    memoryType: 'Type',
    memoryKeywords: 'Keywords',
    memorySave: 'Save memory',
    memoryDiscard: 'Discard',
    memorySaved: 'Memory saved.',
    memorySaveFailed: 'Could not save the memory.',
    errorDisabled: 'AI features are disabled.',
    errorBudgetExceeded: 'This company has reached its daily AI usage limit.',
    errorQuotaUnavailable: 'AI usage could not be verified. Please try again later.',
    title: 'AI Assistant',
    greeting: 'Hello, I am your accounting assistant.',
    subtitle: 'Ask me about your finances.',
    chat: 'Chat',
    createRule: 'Create Rule',
    inputPlaceholder: 'Type your question... (Enter to send)',
    shiftEnterHint: 'Shift+Enter for new line',
    ruleTitle: 'To create a bank rule:',
    ruleInstructions:
      'Describe the rule in natural language. Use quotes (") to highlight key terms the AI should identify as conditions.',
    ruleExample: 'E.g.: If transaction contains "AMAZON" assign to "Office Supplies"',
    createRuleButton: 'Create Rule',
    saveRule: 'Save Rule',
    ruleCreated: 'Rule created successfully',
    analyzing: 'Analyzing...',
    error: 'Error processing. Please try again.',
    errorNotConfigured: 'AI not configured. Set it up in Settings → AI.',
    errorRequestFailed: 'AI service did not respond. Please try again.',
    saveRuleButton: 'Save Rule',
    parsedRule: 'Suggested Rule',
    ruleName: 'Name',
    condition: 'Condition',
    account: 'Account',
    priority: 'Priority',
    direction: 'Direction',
    configTitle: 'AI Assistant Configuration',
    configDescription:
      'Follow these simple steps to activate artificial intelligence in your system.',
    assistantActivated: 'Assistant Activated!',
    savedSuccessDesc:
      'The configuration was saved successfully. Artificial intelligence is now integrated into the system.',
    editSettings: 'Edit Configuration',
    step1Title: 'Obtain your access key',
    step1Desc: 'Register or log in to OpenRouter to generate a secure free or paid API key.',
    createKeyOpenRouter: 'Create Key on OpenRouter ↗',
    step2Title: 'Enter the obtained key',
    step2Desc: 'Copy the key generated in OpenRouter (starts with "sk-or-...") and paste it below.',
    hide: 'Hide',
    show: 'Show',
    step3Title: 'Select AI Model',
    step3Desc: 'Choose the model that best fits your needs. We recommend Qwen 2.5 72B.',
    step4Title: 'Test and Activate',
    step4Desc: 'First verify if the key works correctly, then save it to activate the assistant.',
    verifyConnection: 'Verify Connection',
    saveAndActivate: 'Save and Activate',
    verificationFailed: 'Verification failed: ',
    invalidKeyNoSave: 'Invalid key. Not saved.',
    configSaveSuccess: 'Saved successfully! AI is now active.',
    configSaveError: 'Error: Could not save the key.',
    configNetworkError: 'Network error: Verify your connection.',
    connectionSuccess: 'Connection successful! The key is valid.',
    invalidKey: 'Invalid key.',
    networkErrorVerify: 'Network error during verification.',
    notConfiguredTitle: 'AI Assistant not configured',
    notConfiguredDesc: 'Set up a provider and API key to activate AI features.',
    accountWizardTitle: 'Chart of Accounts Assistant',
  },
  onboarding: {
    title: 'Welcome to AccountExpress',
    subtitle: "Let's set up your accounting in a few steps.",
    step: 'Step',
    step1: {
      legalName: 'Company Legal Name',
      currency: 'Reporting Currency (Base Currency)',
    },
    step2: {
      startYear: 'Fiscal Start Year',
      startMonth: 'Fiscal Start Month',
      periodType: 'Accounting Period Type',
    },
    step3: {
      description:
        'A Standard Chart of Accounts under the hierarchical US GAAP structure (Assets, Liabilities, Equity, Revenue, Expenses) will be automatically seeded.',
      note: 'Press next to confirm and inject the standard catalog.',
    },
    step4: {
      description:
        'Tax Configuration Disabled. To ensure strict internal controls and prevent tax compliance risks, all tax entries are to be manually recorded into their respective General Ledger accounts.',
      note: 'The standard tax module will remain disabled per system guidelines.',
    },
    bankBalances: {
      title: 'No need to look up your balances now',
      description: 'You can start without entering an opening balance. Balances for each bank account are incorporated when you import its statements; there is no single balance for the whole company.',
      missing: 'If a file does not include that information or cannot be read correctly, it will need to be reviewed during import.',
    },
    step6: {
      ready: 'All ready to activate the system!',
      confirm:
        'Pressing "Finish" will create the periods and prepare the chart of accounts. This assistant will not record a company-wide opening balance or capital contribution.',
    },
    adminStep: {
      firstName: 'First Name',
      lastName: 'Last Name',
      email: 'Email',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      codeLabel: 'Verification Code',
      codeSent: 'A 6-digit code was sent to {email}. Enter it to complete registration.',
    },
    reviewStep: {
      title: 'Review your information',
      company: 'Company',
      fiscal: 'Fiscal Period',
      admin: 'Administrator',
    },
    success: {
      title: 'Setup Completed Successfully!',
      description:
        'The accounting engine is now active. Your periods and accounts have been successfully created in the database.',
    },
    processing: 'Processing Accounting Setup...',
    complete: 'Finish Onboarding',
    skip: 'Skip for now',
    finish: 'Finish Setup',
    addCompanyInfo: 'Tell us about your company.',
    chooseAccounts: 'Choose your chart of accounts template.',
    addBanks: 'Connect your bank accounts.',
    setPeriods: 'Configure your fiscal year periods.',
    readyLabel: "You're all set!",
  },
  selectCompany: {
    subtitle: 'Please select a company to continue.',
    welcome: 'Welcome',
    noCompanies: 'No associated companies',
    loadFailed: 'Your companies could not be loaded. Retry before creating another.',
    createFirstCompany: 'Create your first company below to start',
    companyName: 'Company Name',
    taxIdPlaceholder: 'e.g. Tax ID 12345',
    createCompanyBtn: 'Create Company & Continue',
    adminConsole: 'Administration Console',
    adminConsoleDesc: 'Manage companies, user access, and system audit logs',
  },
  financialDashboard: {
    title: 'Bank activity',
    subtitle: 'Money in, money out and bank statement balances',
    syncing: 'Syncing Financial Status...',
    export: 'Export Data',
    revenue: 'Total Revenue',
    operating: 'Operating Expenses',
    profit: 'Net Profit',
    margin: 'Profit Margin',
    incomeVsExpenses: 'Revenue vs Expenses',
    monthlyCashFlow: 'Consolidated Monthly Cash Flow',
    revenueLabel: 'Revenue',
    expensesLabel: 'Expenses',
    profitTrend: 'Profit Trend',
    profitMarginPerformance: 'Profit margin performance',
    profitLabel: 'Profit',
    monthlyAuditLog: 'Monthly Audit Log',
    historicalSync: 'Historical ledger synchronization',
    periods: {
      '6m': 'Last 6 Months',
      ytd: 'Year to Date',
      '12m': '12 Month History',
    },
    months: {
      jan: 'Jan',
      feb: 'Feb',
      mar: 'Mar',
      abr: 'Apr',
      may: 'May',
      jun: 'Jun',
      jul: 'Jul',
      ago: 'Aug',
      sep: 'Sep',
      oct: 'Oct',
      nov: 'Nov',
      dic: 'Dec',
    },
  },
  address: {
    searchPlaceholder: 'Search US address...',
    searching: 'Searching address...',
    noResults: 'No results found. You can type manually.',
    loadingSuggestions: 'Searching for suggestions...',
  },
  utc: {
    modal: {
      title: 'Why do we use UTC?',
      description:
        'To ensure your reports are accurate regardless of your timezone or the server location, the system standardizes all fiscal periods to Coordinated Universal Time (UTC). This prevents a month from being "cut off" or automatically changing its name.',
      benefit: '✅ Your data always balances. Reports are identical in Miami, Madrid, or Tokyo.',
      action: 'View period configurations',
      close: 'Got it',
    },
  },
  learning: {
    modalTitle: 'Entity Context',
    modalDesc: 'To classify transactions correctly, tell us who or what "{pattern}" is.',
    tabManual: 'Manual Selection',
    tabConversational: 'AI Assistant',
    promptLabel: 'Describe the relationship in natural language',
    promptPlaceholder: 'e.g. John Doe is the tenant paying rent for the commercial local...',
    analyzeBtn: 'Analyze with AI',
    analyzing: 'Analyzing...',
    roleLabel: 'What is their relationship with the business?',
    roleTenant: 'Tenant / Rent Payment',
    roleVendor: 'Vendor / Services',
    rolePartner: 'Partner / Outflow',
    roleCustomer: 'Customer / Sales',
    roleEmployee: 'Employee / Salaries',
    roleOther: 'Other...',
    customRoleLabel: 'Specify Relationship',
    customRolePlaceholder: 'e.g. INSURANCE, TAXI, ADVERTISING',
    accountLabel: 'Linked GL Account',
    accountDesc: 'Transactions for this entity will be automatically assigned to this account.',
    confirmBtn: 'Confirm & Apply',
    cancelBtn: 'Cancel',
    aiSuccess: 'AI suggested relationship "{role}" and account "{account}".',
    aiError: 'Could not process the description. You can retry or assign manually.',
    aiNotConfigured: 'AI not configured. Set it up in Settings → AI.',
    onboardingTitle: 'Classify entities',
    reviewMovementsTitle: 'Review movements',
    reviewMovementsDesc:
      'Understand pending movements, remember decisions, and prepare bank rules from one place.',
    freeRuleModeAction: 'Describe rule by text',
    backToReviewMovements: 'Back to review movements',
    rememberMeaningAction: 'Remember meaning',
    rememberingMeaning: 'Remembering...',
    meaningRememberedSuccess: 'Meaning remembered (no rule or journal entry created).',
    meaningRememberFailed: 'Could not remember meaning.',
    meaningMissingRequirements:
      'Confirm identity, movement group, meaning, and a GL account to remember this meaning.',
    onboardingDesc:
      'These entities have eligible movements pending accounting classification, even when their relationship is already known. Review each concept; incoming and outgoing movements need not use the same account.',
    allClassified: 'No eligible pending movements.',
    noPendingEntities: 'No eligible movement groups to review. Knowing an entity alone does not resolve its movements.',
    recordedRelationship: 'Recorded relationship (name match, review identity): {role}',
    behaviorMemoryConfirmedTitle: 'Confirmed meaning for this group',
    behaviorMemoryConfirmedHint: 'Recorded from a prior review. Not posted or applied automatically.',
    behaviorMemoryTentativeTitle: 'Provisional knowledge for this group',
    behaviorMemoryTentativeHint: 'Provisional observation only; pending explicit review with no automatic accounting effect.',
    behaviorMemoryMultipleTitle: 'Multiple remembered behaviors for this group',
    behaviorMemoryMultipleHint: 'No account was selected automatically. Review the available options for this group.',
    behaviorMemoryConflictTitle: 'Knowledge conflict requiring review',
    behaviorMemoryConflictHint: 'Conflicting records exist for this group. No winning account is shown until reviewed.',
    behaviorMemoryPendingLabel: 'No remembered meaning for this group (pending)',
    behaviorMemoryAccount: 'Suggested account',
    behaviorMemoryIntent: 'Intent',
    behaviorMemoryScope: 'Scope',
    behaviorMemoryScopeCompany: 'Entire company',
    behaviorMemoryScopeBankAccount: 'Specific bank account',
    behaviorMemoryCriteria: 'Matching criteria',
    behaviorMemoryEvidence: 'Prior evidence',
    reviewDetails: 'View details',
    relationshipConsequence: 'Saving a relationship records the link. It does not create a rule or apply changes to movements.',
    ruleConsequence: 'Creating a rule saves automation for this concept and account. Applying it to movements is a separate step; nothing is applied here.',
    relationshipSavedPending: 'Relationship saved; accounting pending.',
    ruleSavedPending: 'Rule created; accounting pending.',
    relationshipNeedsReview: 'Relationship saved; rule needs review. Accounting pending.',
    ruleSavedInactive: "Rule saved but inactive. You can activate it when you're ready to use it.",
    applicationPending: 'No movements were applied here. Review the concept and account before applying through the accounting workflow.',
    editRelationship: 'Edit relationship',
    createRuleAction: 'Create rule',
    transactions: '{count} transactions',
    suggestAI: 'Suggest with AI',
    role: 'Role',
    glAccount: 'GL Account',
    directionCredit: 'Credit (income)',
    directionDebit: 'Debit (expense)',
    directionMixed: 'Mixed',
    aiSuggested: 'AI suggested: {role} → {account}',
    classifiedCount: '{count} entities classified',
    classifyCount: 'Classify {count} entities',
    saving: 'Saving...',
    customRoleName: 'Custom relationship name...',
    customRoleRequired: 'Enter a name for the custom relationship',
    customRoleMissing: '{count} skipped — check ones that need a custom name',
    close: 'Close',
    classifyEntities: 'Classify entities',
    fetchError: 'Failed to load candidates.',
    loadError: 'Failed to load data.',
    rolePlaceholder: 'Who is this entity to your business?',
    accountPlaceholder: 'Select an account...',
    ruleDirectionLabel: 'Which movement direction should this rule cover?',
    ruleDirectionDebit: 'Outgoing movements (debit)',
    ruleDirectionCredit: 'Incoming movements (credit)',
    ruleDirectionScope: 'This rule covers only the selected direction, concept and account, not every movement from this entity. Saving does not apply it to movements.',
    automationToggle: 'Do you want to automate these transactions?',
    saveEntity: 'Save relationship',
    saveEntityAndRule: 'Save relationship and create rule',
    conflictError: 'This entity already has a rule for this intent with a different GL account.',
    noAccounts: 'No GL accounts available',
    loadingAccounts: 'Loading accounts...',
    accountsError: 'Failed to load GL accounts.',
    intentRequired: 'Intent is required when creating a rule.',
    glAccountRequired: 'GL Account is required when creating a rule.',
    intentSelectorPlaceholder: 'What does this movement represent?',
    aiConfigError: 'AI not configured. Set it up in Settings → AI.',
    promptInjectionError: 'Blocked content detected in user input.',
    aiHttpError: 'AI API returned status {status}',
    aiEmptyResponse: 'AI response missing content',
    aiIncompleteResult: 'AI returned incomplete result',
    aiAllFailed: 'All AI models failed. Using default fallback.',
    aiRequestFailed: 'AI service did not respond. Please try again.',
    aiInvalidData: 'AI returned unexpected data. Please try again.',
    aiUnexpectedError: 'An unexpected error occurred. Please try again.',
    movementDirectionRequired: 'Select debit or credit for this movement and provide its context before proposing an account.',
    movementDirectionInvalid: 'Movement direction must be debit or credit.',
    movementProfileInvalid: 'Movement direction proportions must be between zero and one and total no more than one.',
    directionCreditError:
      'The suggested account is not valid for INCOME transactions. Adjust the relationship or select an Income/Liability account.',
    directionDebitError:
      'The suggested account is not valid for EXPENSE transactions. Adjust the relationship or select an Expense/Asset account.',
    patternRequired: 'Pattern is required.',
    serverError: 'Internal server error.',

    // F2 — Direction warning
    directionWarningCredit:
      '{entityName} has {pct}% debits but relationship {roleName} expects only credits. Assign anyway?',
    directionWarningDebit:
      '{entityName} has {pct}% credits but relationship {roleName} expects only debits. Assign anyway?',
    directionOverride: 'Assign anyway',
    directionOverrideAcknowledge: 'Forced assignment recorded.',

    // F3 — Split UI
    splitTitle:
      'This entity has payments (debits) and collections (credits). Create two separate entities?',
    splitCredit: 'Credits only',
    splitDebit: 'Debits only',
    splitBoth: 'Both (no split)',

    // Batch classification
    otroDescription: 'Describe the relationship with your business...',
    assignAsOther: 'Assign as Other',
    accept: 'Accept',
    preClassify: 'Get suggestion',
    newSuggestion: 'Get new suggestion',
    rentReceipt: 'Rent received',
    customRoleOption: 'Custom...',
    accountGuidance: {
      title: 'Suggested GL account',
      useSuggested: 'Use suggested account',
      chooseExisting: 'Choose an existing account',
      createChild: 'I want a separate account for this purpose',
      category: 'What does this represent?',
      revenue: 'Money I earn', expense: 'Expenses', asset: 'Money and things I own', liability: 'Debts', equity: 'Owner’s capital',
      noParent: 'There is no clear grouping account for this category. Choose an existing account.',
      duplicateName: 'An account with that name already exists. Choose the existing account.',
      confirmCreate: 'Confirm subaccount creation',
      childName: 'Subaccount name',
      cancel: 'Cancel creation',
      createError: 'Could not create the subaccount. Check your connection and try again in a few seconds.',
      matchQuestion: 'I found accounts with a similar name. Is it one of these?',
      matchParent: 'Parent account: {code} - {name}',
      matchNoParent: 'Top-level account (no parent)',
      matchReuse: 'Yes, use {code}',
      foreignParent: "That account belongs to another participant. Choose a compatible parent account.",
      matchIncompatible: 'Different category ({category}) or normal balance. Not available for this selection.',
      matchDifferent: 'No, it is a different account',
      codeConflict: 'This code already exists. Refresh the account list before creating the subaccount again.',
      clarification: 'Movement clarification',
      clarificationPlaceholder: 'Explain these payments, then request a new suggestion',
      caution: 'Review before saving. One entity can have movements with different purposes. The account is saved as a reference; automation requires your separate confirmation.',
    },
    preClassifyPlural: 'Identify entities',
    saveClassificationSingular: 'Save classification',
    saveClassificationPlural: 'Save classifications',
    classify: 'Classify entities',
    suggestionBanner: {
      title: 'Suggested identification: {role}',
      confidence: 'Confidence: {percent}%',
      lowConfidence: 'Low confidence: {percent}%',
      accept: 'Assign',
      discard: 'Discard',
      edit: 'Edit relationship manually',
      error: 'Could not determine the relationship. Explain in your own words what this entity does.',
      errorNotConfigured: 'AI not configured. Set it up in Settings → AI.',
      errorRequestFailed: 'AI service did not respond. You can retry or assign manually.',
      retry: 'Retry',
      assigned: 'Relationship assigned: {role}',
      pending: 'Classifying...',
      newRoleTitle: 'New category suggested',
      newRoleDesc: 'AI suggests creating this category for this company: {role}',
      newRoleUse: 'Use',
      newRoleCancel: 'Cancel',
    },
    batch: {
      loading: 'Classifying entities...',
      error: 'Error classifying some entities',
    },
    intentLabel: 'Intent (optional)',
    intentPlaceholder: 'No intent',
    actorTypeLabel: 'Actor Type',
    selectRole: 'Who is this entity to your business?',
    describeRelationship: 'Describe the relationship with your business:',
    manualSelection: 'Assign relationship manually',
    splitReasoning: 'No rule matching pattern "{pattern}" found. Suggested intent: {intent}.',

    // KE-GENERALIZATION-UI-001 — structural candidate surface
    structuralCandidates: {
      title: 'Structural Patterns',
      runDiscovery: 'Run discovery',
      discovering: 'Discovering...',
      loading: 'Loading candidates...',
      empty: 'No pending structural candidates. Run discovery to propose patterns from accumulated observations.',
      pattern: 'Proposed pattern',
      treatment: 'Treatment',
      evidence: 'Evidence',
      actions: 'Actions',
      observationsCount: '{count} observations',
      authorize: 'Authorize',
      detailTitle: 'Candidate detail',
      detailEntity: 'Entity',
      detailDirection: 'Direction',
      detailEvidence: 'Supporting observations',
      fetchError: 'Failed to load structural candidates',
      discoverError: 'Discovery failed',
      discoverSuccess: 'Discovery finished: {found} candidate(s) found, {recorded} new.',
      authorizeError: 'Authorization failed',
      authorizeSuccess: 'Structural pattern authorized',
    },

    // KE-CONFLICT-UI-001 — classification conflict lifecycle surface
    conflicts: {
      title: 'Classification Conflicts',
      subtitle: 'Pending deterministic conflicts recorded by the knowledge engine. Resolution is a human decision; rehabilitation is a separate explicit action.',
      empty: 'No pending classification conflicts.',
      fetchError: 'Failed to load pending conflicts.',
      kindLabel: 'Kind',
      glAccountLabel: 'Conflicting GL account',
      detectedAtLabel: 'Detected at',
      observationIdsLabel: 'Observations',
      authorizedPatternsLabel: 'Authorized patterns',
      exactTreatmentsLabel: 'Exact treatments',
      reasonLabel: 'Resolution reason (mandatory)',
      reasonPlaceholder: 'Why is this treatment the correct one?',
      resolveBtn: 'RESOLVE CONFLICT',
      resolving: 'Resolving...',
      resolved: 'Conflict resolved. Knowledge rehabilitation remains a separate step.',
      alreadyResolved: 'Conflict was already resolved.',
      resolutionRecorded: 'Resolution recorded. You may now explicitly rehabilitate implicated knowledge if appropriate.',
      rehabilitateLabel: 'Rehabilitate knowledge (explicit, separate action)',
      selectTarget: 'Select an implicated knowledge item...',
      rehabilitateBtn: 'REHABILITATE KNOWLEDGE',
      rehabilitating: 'Rehabilitating...',
      rehabilitated: 'Knowledge rehabilitated to certain',
      alreadyCertain: 'Knowledge is already certain',
      rehabilitateDisabledHint: 'Resolve the conflict first. Rehabilitation is never automatic.',
      rehabilitateRefused: 'Rehabilitation was not applied.',
      rehabilitateFailed: 'Rehabilitation failed.',
      resolveFailed: 'Resolution failed.',
    },
  },
  transactionIntent: {
    LOAN_PAYMENT: 'Loan Payment',
    CREDIT_CARD_PAYMENT: 'Credit Card Payment',
    RENT_PAYMENT: 'Rent Payment',
    OPERATING_EXPENSE: 'Operating Expense',
    OWNER_CONTRIBUTION: 'Owner Contribution',
    CUSTOMER_PAYMENT: 'Customer Payment',
    TRANSFER: 'Transfer',
    TAX_PAYMENT: 'Tax Payment',
    OTHER: 'Other',
  },
  ruleBuilder: {
    invalidObservedProfile:'There is no valid evidence of movement direction. Scan the movements again.',
    missingSelectionEvidence:'The selected movements could not be verified to save your explanation. Review the group again.',
    existingRuleReview:'{count} movements require review of existing rules. No automatic rule will be proposed for them.',
    accountSelectionQuestion: 'Which account did you select?',
    confirmedMeaningWillBeSaved:'Confirming saves your explanation for the reviewed movements, without activating or posting the rule.',
    title: 'Smart Classification Assistant',
    description:
      'Analyzes recurring entities and generates precise accounting rules with conversational context.',
    loadingCandidates: 'Scanning transactions...',
    highConfidence: 'High confidence',
    mediumConfidence: 'Medium confidence',
    lowConfidence: 'Unclassified',
    noCandidates: 'No pending classification patterns detected.',
    noCandidatesHint: 'No pending transactions to classify. Import a bank statement to get started.',
    uncertaintyTitle: 'Uncertain classification',
    uncertaintyReason: 'Reason: {reason}',
    allProcessed: '✅ All entities have been processed successfully.',
    fetchError: 'Failed to load pending candidates.',
    interpretError: 'Could not interpret response. Please try again.',
    createError: 'Failed to save rule. The suggested GL account does not exist in this company.',
    unknownError: 'Unexpected error.',
    occurrences: 'occurrences',
    directionCredit: 'Income Only (Credit)',
    directionDebit: 'Expense Only (Debit)',
    mixedDirectionSelect: 'There are incoming and outgoing movements, or direction is unknown. Review them separately before creating a rule.',
    directionMixed: 'Mixed (Requires review)',
    question: 'Who or what is "{entity}" for your business?',
    questionContext: 'We previously identified "{entity}" as a {role}. Has this changed?',
    answerPlaceholder: 'E.g., a tenant, my partner, income platform...',
    answerHint: 'AI will interpret your answer and suggest the correct GL account.',
    interpretBtn: 'Interpret',
    aiUnderstood: 'Understood. Inferred classification:',
    suggestedAccount: 'Suggested GL Account:',
    subAccountHint: 'Recommended to create a sub-account for "{name}" under this parent account.',
    confirmBtn: 'Confirm & Generate Rule',
    autoPrefix: '[Auto]',
    doubleClickConfirm: 'Double click to confirm!',
    editBtn: 'Edit response',
    skipBtn: 'Skip for now',
    cpaDisclaimer:
      'Suggested accounts are operational drafts. Final semantic validation, closing adjustments, and tax forms are the exclusive responsibility of a licensed CPA.',
    conditionsTitle: 'Match Conditions (AND):',
    addCondition: 'Add Condition',
    noConditions: 'No conditions defined. This rule will match all transactions.',
    fieldDescription: 'Description',
    fieldAmount: 'Amount',
    fieldReference: 'Reference',
    opEquals: 'Equals',
    opGreaterThan: 'Greater Than',
    opLessThan: 'Less Than',
    opContains: 'Contains',
    opStartsWith: 'Starts With',
    opEndsWith: 'Ends With',
    valuePlaceholder: 'Value...',
    simulation: 'Simulation:',
    evaluating: 'Evaluating...',
    matchesSingle: 'Matches 1 transaction',
    matchesPlural: 'Matches {count} transactions',
    simulationPreview: 'Simulation Preview',
    simulationDescription:
      'Showing up to 5 sample unreconciled transactions that match your conditions:',
    noMatchingTransactions: 'No matching unreconciled transactions found.',
    refLabel: 'Ref:',
    validationErrorDetail: 'Validation error: {details}',
    validationFailed: 'Validation error. Please check the entered data.',
    patternOrConditionRequired: 'A pattern or at least one condition is required.',
    accountTypeEquity: 'Equity',
    accountTypeRevenue: 'Revenue',
    accountTypeAsset: 'Asset',
    accountTypeLiability: 'Liability',
    accountTypeExpense: 'Expense',
    accountCreationFailed:
      'Could not create account {code}. Please create it manually and try again.',
    selectExistingAccount: 'Select an existing GL account',
    accountCreationError: 'Error creating GL account',
    chipCollection: 'Customer collection',
    chipCollectionValue: 'Collection from a customer for services',
    chipRent: 'Rent',
    chipRentValue: 'Rent collection',
    chipPartnerContribution: 'Partner contribution',
    chipPartnerContributionValue: 'Capital contribution from a partner',
    chipInternalTransfer: 'Internal transfer',
    chipInternalTransferValue: 'Transfer from another of our accounts',
    chipGeneralExpense: 'General expense',
    chipGeneralExpenseValue: 'General business expense',
    chipCarLoan: 'Car loan payment',
    chipCarLoanValue: 'Vehicle loan payment',
    chipPartnerWithdrawal: 'Partner withdrawal',
    chipPartnerWithdrawalValue: 'Money withdrawal by partner',
    chipOfficeRent: 'Office rent',
    chipOfficeRentValue: 'Office or premises rent payment',
    chipSalary: 'Salary',
    chipSalaryValue: 'Employee salary or payroll payment',
    chipCreditCard: 'Credit card',
    chipCreditCardValue: 'Credit card payment or expense',
    groupingLabel: 'Grouping',
    groupUnder: 'Group under {code}',
    groupIndividual: 'Individual',
    chartOfAccountsLabel: 'GL Account (Chart of Accounts)',
    createNewAuto: 'Create New (Auto)',
    linkExisting: 'Link Existing',
    codeLabel: 'Code',
    nameLabel: 'Name',
    selectAccountPlaceholder: 'Select a GL account',
    accountNotFoundTitle: 'GL account not found',
    accountNotFoundDescription:
      'Account {code} does not exist in this company. Create it or link an existing one.',
    accountCodePlaceholder: 'Account code',
    accountNamePlaceholder: 'Account name',
    autoConfigTitle: 'Auto-Accounting Configuration:',
    hierarchicalAccountsInfo: 'Hierarchical accounts will be created:',
    glCodeLabel: 'GL Code:',
    bothTypesLabel: 'Type for both:',
    standaloneAccountInfo: 'The GL account will be created with type:',
    glNameLabel: 'GL Name:',
    typeLabel: 'Type:',
    existingAccountLabel: 'Existing account',
    filteredByTypeHint: 'Only showing accounts of the same type ({type})',
    cancelBtn: 'Cancel',
    saveAndContinueBtn: 'Save & Continue',
    contextInfo:
      'Entity "{entity}" is already classified as {role}. Confirm or change the GL account below before saving the rule.',
    confirmContextBtn: 'Confirm Rule',
  },
  contextHelp: {
    "menuTooltip": "Contextual help to learn what each element does (F1).",
    "label": "Help",
    "button": "Help · F1",
    "close": "Close help",
    "hint": "Help mode · F1 or Escape to exit",
    "ruleDetail": "Rule: {name}\nCondition: {condition}\nDisplayed account: {account}\nStatus: {status}\nMatches: {matches}",
    "noAccount": "No account displayed",
    "overview": {
      "title": "Contextual help",
      "body": "Point to an element to learn what it does. Operations are not executed while help mode is active."
    },
    "start": {
      "title": "Help enabled",
      "body": "Point to or tap any marked element. The bubble explains what it does; F1 or Escape returns to normal mode."
    },
    "unavailable": {
      "title": "Help not yet available",
      "body": "Detailed help is not yet available on this screen. Controls continue to work normally."
    },
    "company": {
      "title": "Active company",
      "body": "The data and rules shown belong to this company. Selecting its name opens its structure."
    },
    "changeCompany": {
      "title": "Change company",
      "body": "Returns to company selection. It does not transfer transactions between companies."
    },
    "aes": {
      "title": "AES protection",
      "body": "Identifies the system's encryption indicator."
    },
    "language": {
      "title": "Language",
      "body": "Changes the display language. It does not modify transactions or their accounting dates."
    },
    "theme": {
      "title": "Theme",
      "body": "Switches between light and dark appearance. It does not change data."
    },
    "user": {
      "title": "User menu",
      "body": "Provides access to the profile, settings and sign-out."
    },
    "sidebar": {
      "title": "Sidebar",
      "body": "Shows enabled modules and allows navigation between them."
    },
    "collapse": {
      "title": "Collapse menu",
      "body": "Expands or reduces the sidebar without closing the current screen."
    },
    "menu": {
      "title": "Navigation menu",
      "body": "Opens navigation on smaller screens."
    },
    "journal": {
      "heading": {
        "title": "Journal entries",
        "body": "Records double-entry transactions and distinguishes drafts, posted and voided entries."
      },
      "newEntry": {
        "title": "New entry",
        "body": "Opens a form to prepare a manual journal entry."
      },
      "batch": {
        "title": "Post selected drafts",
        "body": "Posts selected eligible drafts, respecting locked periods. Does not create new rules."
      },
      "allDrafts": {
        "title": "Select drafts",
        "body": "Selects eligible drafts on all filtered pages; does not post any."
      },
      "select": {
        "title": "Select draft",
        "body": "Selects this entry for later posting without posting it."
      },
      "search": {
        "title": "Search entries",
        "body": "Filters the list by the search text."
      },
      "filter": {
        "title": "Filter status",
        "body": "Displays entries of the selected status without changing them."
      },
      "from": {
        "title": "From date",
        "body": "Limits the query from this accounting date."
      },
      "to": {
        "title": "To date",
        "body": "Limits the query through this accounting date."
      },
      "clear": {
        "title": "Clear filters",
        "body": "Resets status and dates; does not change entries."
      },
      "row": {
        "title": "Journal entry",
        "body": "Opens details of its lines and status."
      },
      "date": {
        "title": "Accounting date",
        "body": "Accounting day of the entry, displayed in the company's format."
      },
      "reference": {
        "title": "Reference",
        "body": "Optional identifier relating the entry to its supporting record or origin."
      },
      "description": {
        "title": "Description",
        "body": "Explains the purpose of an entry or line."
      },
      "totalDebit": {
        "title": "Total debits",
        "body": "Sum of debit amounts across the journal entry lines."
      },
      "totalCredit": {
        "title": "Total credits",
        "body": "Sum of credit amounts across the journal entry lines."
      },
      "status": {
        "title": "Entry status",
        "body": "Unposted draft, posted entry or voided entry."
      },
      "draft": {
        "title": "Draft",
        "body": "Prepared entry that has not yet been posted."
      },
      "posted": {
        "title": "Posted",
        "body": "Posted journal entry; direct editing is no longer appropriate."
      },
      "void": {
        "title": "Voided",
        "body": "The entry remains in history with voided status."
      },
      "actions": {
        "title": "Actions",
        "body": "Provides actions allowed for the entry's status."
      },
      "view": {
        "title": "View details",
        "body": "Reviews the entry's lines, accounts, amounts and totals."
      },
      "edit": {
        "title": "Edit draft",
        "body": "Opens a draft for review and changes before posting."
      },
      "post": {
        "title": "Post entry",
        "body": "Requests posting the entry, subject to balance and other validations."
      },
      "voidAction": {
        "title": "Void entry",
        "body": "Requests voiding a posted entry and entering a reason, preserving traceability."
      },
      "more": {
        "title": "Load more",
        "body": "Loads the next results page."
      },
      "form": {
        "title": "Entry form",
        "body": "Prepares double-entry lines; nothing is saved until a save option is confirmed."
      },
      "account": {
        "title": "Ledger account",
        "body": "Selects the chart of accounts entry for this line."
      },
      "debit": {
        "title": "Debit",
        "body": "Amount on the debit side of this line; not necessarily a bank outflow."
      },
      "credit": {
        "title": "Credit",
        "body": "Amount on the credit side of this line; not necessarily a bank inflow."
      },
      "add": {
        "title": "Add line",
        "body": "Adds another line to the form without posting."
      },
      "remove": {
        "title": "Remove line",
        "body": "Removes this form line, retaining the required minimum lines."
      },
      "balance": {
        "title": "Entry balance",
        "body": "Indicates whether debit and credit totals match; posting also requires the other validations."
      },
      "saveDraft": {
        "title": "Save draft",
        "body": "Saves the entry for later review without posting it."
      },
      "savePosted": {
        "title": "Save and post",
        "body": "Requests saving and posting when the entry balances and meets validation."
      },
      "reason": {
        "title": "Void reason",
        "body": "Required explanation documenting why the entry is voided."
      },
      "cancel": {
        "title": "Cancel",
        "body": "Closes the window without executing the pending action."
      },
      "back": {
        "title": "Back",
        "body": "Returns to the list without modifying the entry."
      }
    },
    "banks": {
      "heading": {
        "title": "Banks and imports",
        "body": "Manage bank accounts and imported statements."
      },
      "active": {
        "title": "Active accounts",
        "body": "Number of enabled bank accounts."
      },
      "inactive": {
        "title": "Inactive accounts",
        "body": "Disabled accounts retain their historical information."
      },
      "total": {
        "title": "Total balance",
        "body": "Displayed sum of active account balances; not profit."
      },
      "import": {
        "title": "Import statement",
        "body": "Opens the bank file selection and processing screen."
      },
      "new": {
        "title": "New bank account",
        "body": "Opens a form to link a bank account to the chart of accounts."
      },
      "card": {
        "title": "Bank account",
        "body": "Selects the account to review details and transactions."
      },
      "name": {
        "title": "Account name",
        "body": "Name identifying this bank account."
      },
      "bank": {
        "title": "Bank",
        "body": "Financial institution associated with the account."
      },
      "number": {
        "title": "Account number",
        "body": "Bank identifier; masked in the list."
      },
      "routing": {
        "title": "Routing number",
        "body": "Bank routing identifier, when applicable."
      },
      "currency": {
        "title": "Currency",
        "body": "Currency registered for the account."
      },
      "balance": {
        "title": "Balance",
        "body": "Recorded bank balance for this account; not accounting profit."
      },
      "initial": {
        "title": "Opening balance",
        "body": "Starting amount specified for tracking this account."
      },
      "linked": {
        "title": "Linked ledger account",
        "body": "Chart of accounts entry associated with the bank account."
      },
      "statements": {
        "title": "Statements",
        "body": "Number of statements recorded for the account."
      },
      "view": {
        "title": "View details",
        "body": "Reviews account information and transactions."
      },
      "edit": {
        "title": "Edit bank account",
        "body": "Opens editable details without automatically saving."
      },
      "deactivate": {
        "title": "Deactivate account",
        "body": "Requests deactivating the account; does not mean deleting statements."
      },
      "save": {
        "title": "Save account",
        "body": "Validates and saves entered information when confirmed."
      },
      "cancel": {
        "title": "Cancel",
        "body": "Closes the window without confirming the pending action."
      },
      "back": {
        "title": "Back",
        "body": "Returns to the bank account list."
      },
      "recent": {
        "title": "Recent transactions",
        "body": "Lists recent movements for this bank account."
      },
      "date": {
        "title": "Date",
        "body": "Bank date displayed using the company's format."
      },
      "description": {
        "title": "Description",
        "body": "Transaction text imported from the bank."
      },
      "amount": {
        "title": "Amount",
        "body": "Transaction amount; its sign indicates a bank inflow or outflow."
      },
      "status": {
        "title": "Reconciliation",
        "body": "Indicates whether the transaction is marked reconciled or pending."
      },
      "reclassify": {
        "title": "Reclassify",
        "body": "Opens classification review for the assigned transaction."
      },
      "understand": {
        "title": "Understand transaction",
        "body": "Opens analysis of this transaction; contextual help does not initiate analysis."
      }
    },
    "imports": {
      "authorityConflict": {
        "title": "Classification conflict",
        "body": "Review alternatives when a rule and another suggestion disagree. Choosing a rule first reviews transactions and accounts; execution requires confirmation and no blocking issues."
      },
      "deferredRules": {
        "title": "Rules awaiting review after import",
        "body": "The statement was imported, but matching transactions requiring posting were left pending. Open the rule and confirm a current preview before posting. The transaction is retained."
      },
      "heading": {
        "title": "Import statements",
        "body": "Select bank files to detect account, format and transactions. Import requires the appropriate action."
      },
      "drop": {
        "title": "Select files",
        "body": "Drag or choose supported files to prepare import; this alone does not import."
      },
      "file": {
        "title": "Selected file",
        "body": "Name and size of the file awaiting processing."
      },
      "remove": {
        "title": "Remove file",
        "body": "Removes the file from the selection without deleting previous statements."
      },
      "clear": {
        "title": "Clear selection",
        "body": "Removes all files from the current selection."
      },
      "run": {
        "title": "Import",
        "body": "Processes selected files, validates format, dates and duplicates, and records accepted transactions. A rule proposing posting awaits review before entries can be created."
      },
      "history": {
        "title": "Import history",
        "body": "Lists recorded statements and their import information."
      },
      "refresh": {
        "title": "Refresh history",
        "body": "Reloads history without importing files."
      },
      "date": {
        "title": "Import date",
        "body": "Date shown in history for the imported record."
      },
      "name": {
        "title": "File",
        "body": "Name of the recorded statement file."
      },
      "type": {
        "title": "Format",
        "body": "File format recognized by the system."
      },
      "bank": {
        "title": "Bank account",
        "body": "Bank account associated with the recorded statement."
      },
      "count": {
        "title": "Imported transactions",
        "body": "Number of transactions recorded for the statement."
      },
      "percent": {
        "title": "Automatic classification",
        "body": "Recorded percentage of automatically classified transactions on import; not reconciliation."
      },
      "dateOrder": {
        "title": "Date order",
        "body": "Selects month/day/year or day/month/year according to the original statement text; does not change accounting display format."
      },
      "profile": {
        "title": "Reading profile",
        "body": "Preview of detected statement parsing parameters; review the data before approval."
      },
      "approve": {
        "title": "Approve profile",
        "body": "Accepts displayed parsing parameters and allows import to continue according to the system."
      },
      "reject": {
        "title": "Reject profile",
        "body": "Rejects proposed parsing parameters; does not approve them for use."
      },
      "result": {
        "title": "Import result",
        "body": "Summarizes processed files, recorded transactions and pending items. Rules proposing posting may be deferred: review them before authorizing posting."
      },
      "review": {
        "title": "Review unclassified",
        "body": "Opens transactions that require ledger account review."
      },
      "classify": {
        "title": "Classify entities",
        "body": "Opens entity review; does not confirm all automatically."
      },
      "reconcile": {
        "title": "Go to reconciliation",
        "body": "Opens the bank reconciliation review screen."
      },
      "createLink": {
        "title": "Create ledger account",
        "body": "Prepares a new ledger account to link to the detected bank account."
      },
      "useLink": {
        "title": "Link existing account",
        "body": "Selects an existing ledger account for the detected bank account."
      },
      "mismatch": {
        "title": "Account holder warning",
        "body": "Compares statement information with the company; review differences before continuing."
      },
      "acceptMismatch": {
        "title": "Accept warning",
        "body": "Continues following an explicit user decision; does not remove the detected discrepancy."
      }
    },
    "reconcile": {
      "heading": {
        "title": "Bank reconciliation",
        "body": "Compares bank transactions with accounting and allows reviewing differences."
      },
      "account": {
        "title": "Bank account",
        "body": "Selects the account under review."
      },
      "history": {
        "title": "History",
        "body": "Reviews recorded reconciliation periods."
      },
      "export": {
        "title": "Export review",
        "body": "Downloads a working report, not an official filing."
      },
      "progress": {
        "title": "Reconciliation progress",
        "body": "Distinguishes classification, drafts, posted entries and reconciliation; these are different states."
      },
      "auto": {
        "title": "Auto reconcile",
        "body": "Review available matches. Only eligible existing entries may be linked; an entry already linked to another transaction is not reused. Rules creating journal entries require the same preview and confirmation. Classify only neither reconciles nor posts."
      },
      "classified": {
        "title": "Classified",
        "body": "Transactions with assigned ledger account."
      },
      "draft": {
        "title": "Drafts",
        "body": "Linked entries not yet posted."
      },
      "posted": {
        "title": "Posted entries",
        "body": "Linked posted journal entries."
      },
      "reviewDrafts": {
        "title": "Review drafts",
        "body": "Opens the journal filtered to drafts without posting them."
      },
      "reconciled": {
        "title": "Reconciled",
        "body": "Transactions marked as reconciled."
      },
      "statementBalance": {
        "title": "Statement balance",
        "body": "Original bank balance reported at the cutoff date."
      },
      "bookBalance": {
        "title": "Book balance",
        "body": "Balance of the linked ledger account based on posted entries at cutoff."
      },
      "difference": {
        "title": "Difference",
        "body": "Difference between statement and book balances. It does not by itself prove an import error."
      },
      "cutoff": {
        "title": "Cutoff date",
        "body": "Date through which the displayed balance applies; different cutoffs are not directly comparable."
      },
      "preparation": {
        "title": "Accounting preparation",
        "body": "Summarizes statement coverage, imported transactions and pending review."
      },
      "start": {
        "title": "Start period",
        "body": "Opens a reconciliation period for the account."
      },
      "complete": {
        "title": "Complete period",
        "body": "Requests completing the active period subject to system validation."
      },
      "cancelPeriod": {
        "title": "Cancel period",
        "body": "Requests canceling the active reconciliation period."
      },
      "unreconciled": {
        "title": "Unreconciled",
        "body": "Filters transactions awaiting reconciliation."
      },
      "pending_review": {
        "title": "Internal review",
        "body": "Selects transactions pending internal review."
      },
      "all": {
        "title": "All",
        "body": "Shows transactions of all statuses in the query."
      },
      "search": {
        "title": "Search",
        "body": "Filters by text without altering transactions."
      },
      "statementFilter": {
        "title": "Statement filter",
        "body": "Restricts the list to the selected statement."
      },
      "dates": {
        "title": "Date range",
        "body": "Limits the transaction period being queried."
      },
      "select": {
        "title": "Select transaction",
        "body": "Marks the transaction for a later operation; does not reconcile it."
      },
      "reconcile": {
        "title": "Reconcile selected",
        "body": "Opens confirmation for selected transactions."
      },
      "unreconcile": {
        "title": "Unreconcile",
        "body": "Requests reversing reconciliation of selected transactions, subject to checks."
      },
      "adjust": {
        "title": "Adjustment",
        "body": "Opens an adjustment form for explicit review and confirmation."
      },
      "createJE": {
        "title": "Create journal entries",
        "body": "Determines whether posted entries are requested on confirmation; toggling alone does not post."
      },
      "deposits": {
        "title": "Deposits and credits",
        "body": "Bank inflows in the query."
      },
      "payments": {
        "title": "Payments and debits",
        "body": "Bank outflows in the query."
      },
      "selectAll": {
        "title": "Select all",
        "body": "Selects visible transactions in this list; does not execute reconciliation."
      },
      "date": {
        "title": "Bank date",
        "body": "Transaction date, not import date."
      },
      "description": {
        "title": "Description",
        "body": "Bank transaction text and reference."
      },
      "amount": {
        "title": "Amount",
        "body": "Bank amount of the selected transaction."
      },
      "counterpart": {
        "title": "Counterpart account",
        "body": "Ledger account assigned to the transaction, distinct from the bank account itself."
      },
      "matchedRule": {
        "title": "Matched rule",
        "body": "Rule or match indicated by the system for this transaction."
      },
      "split": {
        "title": "Split transaction",
        "body": "Allows distributing a transaction across accounts while preserving the total."
      },
      "approve": {
        "title": "Approve review",
        "body": "Approves a transaction submitted for internal review."
      },
      "reject": {
        "title": "Reject review",
        "body": "Rejects internal review for the transaction."
      },
      "cancel": {
        "title": "Cancel",
        "body": "Closes the window without confirming the pending action."
      }
    },
    "movements": {
      "heading": {
        "title": "Movement summary",
        "body": "Consolidates posted journal lines and reconciled bank transactions without an equivalent posted entry, avoiding duplicate accounting."
      },
      "retry": {
        "title": "Retry",
        "body": "Reloads the summary if a query failed."
      },
      "from": {
        "title": "From",
        "body": "First accounting date in the query period."
      },
      "to": {
        "title": "To",
        "body": "Last accounting date in the query period."
      },
      "filter": {
        "title": "Filter",
        "body": "Refreshes the summary according to selected dates and account."
      },
      "account": {
        "title": "Ledger account",
        "body": "Chart of accounts entry being queried; All includes available accounts within scope."
      },
      "debit": {
        "title": "Debit",
        "body": "Debit-side amount of included movements. Not equivalent to a bank inflow."
      },
      "credit": {
        "title": "Credit",
        "body": "Credit-side amount of included movements. Not equivalent to a bank outflow."
      },
      "net": {
        "title": "Net movement",
        "body": "Total debits minus credits of included movements, not profit or bank balance."
      },
      "count": {
        "title": "Total transactions",
        "body": "Number of transactions counted by the query without double-counting reconciled transactions with a posted entry."
      },
      "recent": {
        "title": "Recent movements",
        "body": "Recent movements from the query; does not necessarily contain every result."
      },
      "chart": {
        "title": "By type",
        "body": "Compares debits and credits by account type."
      },
      "byAccount": {
        "title": "By account",
        "body": "Groups debits, credits and their difference by ledger account."
      },
      "date": {
        "title": "Date",
        "body": "Accounting date of the movement."
      },
      "description": {
        "title": "Description",
        "body": "Description of the accounting movement."
      },
      "reference": {
        "title": "Reference",
        "body": "Auxiliary movement identifier, when provided."
      },
      "code": {
        "title": "Code",
        "body": "Ledger account identifying code."
      },
      "name": {
        "title": "Name",
        "body": "Ledger account name."
      },
      "type": {
        "title": "Type",
        "body": "Accounting group of the account."
      }
    },
    "reports": {
      "heading": {
        "title": "Reports",
        "body": "Reviews company accounting and reconciliation reports; filters and exports do not change transactions."
      },
      "trial": {
        "title": "Trial balance",
        "body": "Displays debits, credits and net balance by account at the selected cutoff."
      },
      "transactions": {
        "title": "Transaction listing",
        "body": "Displays accounting lines for the selected period and account."
      },
      "reconciliation": {
        "title": "Reconciliation summary",
        "body": "Shows indicators and pending transactions for the selected bank account."
      },
      "asOf": {
        "title": "As-of date",
        "body": "Report includes data through this accounting date."
      },
      "refresh": {
        "title": "Refresh",
        "body": "Reloads the selected report."
      },
      "csv": {
        "title": "Download CSV",
        "body": "Exports report data in tabular form without posting journal entries."
      },
      "pdf": {
        "title": "Download PDF",
        "body": "Generates a readable or shareable report without altering records."
      },
      "print": {
        "title": "Print",
        "body": "Opens the print version of the report."
      },
      "handoff": {
        "title": "Accountant handoff",
        "body": "Prepares working information for the accountant, not an official tax filing."
      },
      "descriptions": {
        "title": "Include descriptions",
        "body": "Includes detailed transaction descriptions in the accountant handoff when selected."
      },
      "handoffCsv": {
        "title": "Accountant CSV",
        "body": "Generates the working handoff as CSV for the selected period."
      },
      "handoffPdf": {
        "title": "Accountant document",
        "body": "Generates the working report for the accountant."
      },
      "prev": {
        "title": "Previous page",
        "body": "Loads the previous results page."
      },
      "next": {
        "title": "Next page",
        "body": "Loads the next results page without modifying data."
      },
      "total": {
        "title": "Total transactions",
        "body": "Total transactions reported for the selected bank account."
      },
      "reconciled": {
        "title": "Reconciled",
        "body": "Count and amount of reconciled transactions."
      },
      "pending": {
        "title": "Unreconciled",
        "body": "Count and amount of pending transactions."
      },
      "percentage": {
        "title": "Reconciled percentage",
        "body": "Share of reconciled transactions out of the total."
      },
      "balance": {
        "title": "Net balance",
        "body": "Difference between displayed debits and credits for the account."
      },
      "type": {
        "title": "Report type",
        "body": "Selects the financial report to generate."
      },
      "format": {
        "title": "Output format",
        "body": "Selects export or print format."
      },
      "generate": {
        "title": "Generate report",
        "body": "Requests the selected report in the chosen format and period."
      }
    },
    "exports": {
      "allData": {"title":"Chart of accounts export","body":"This option currently exports the chart of accounts in CSV. It is not a full database backup."},
      "heading": {
        "title": "Export data",
        "body": "Generates company working files. Exporting does not change accounting records."
      },
      "csv": {
        "title": "Select CSV",
        "body": "Selects a tabular format for the file to generate."
      },
      "pdf": {
        "title": "Select PDF",
        "body": "Selects a document for reading and printing."
      },
      "from": {
        "title": "From",
        "body": "First date requested for this export."
      },
      "to": {
        "title": "To",
        "body": "Last date requested for this export."
      },
      "generate": {
        "title": "Export",
        "body": "Generates a file of the selected type, format and scope. Exported data may be sensitive; review scope before sharing."
      },
      "history": {
        "title": "Recent exports",
        "body": "History of exports with type, format and creation date."
      }
    },
    "settings": {
      "entityMemory": {
        "title": "Save confirmed relationship",
        "body": "Confirms the entered meaning or relationship for this entity in the active company. It does not change accounts or execute rules. Cancel if the information is incorrect."
      },
      "entityLookup": {
        "title": "Find business identity",
        "body": "Checks saved information first. If needed, searches only the commercial name in a public source, not amounts or bank descriptions. Confirm the match and relationship."
      },
      "pendingEntities": {
        "title": "Pending entities",
        "body": "Shows groups not yet identified or without a confirmed relationship. Group count differs from transaction count. Review each case without automatically changing its rules."
      },
      "localAI": {
        "title": "Experimental local AI",
        "body": "E5 runs on this computer when available. It needs no API key or external provider quota. Loading may take time or some questions may remain unresolved; always review its proposals."
      },
      "heading": {
        "title": "Settings",
        "body": "Manage profile, company, users, permissions, fiscal periods, backups and available tools. Help does not change settings."
      },
      "profile": {
        "title": "User profile",
        "body": "Personal information for the signed-in user."
      },
      "editProfile": {
        "title": "Edit profile",
        "body": "Enables the form to review and change personal details."
      },
      "name": {
        "title": "Name",
        "body": "Given or family name registered to identify the user."
      },
      "email": {
        "title": "Email",
        "body": "Registered email address. In the personal profile it is displayed as non-editable."
      },
      "phone": {
        "title": "Phone",
        "body": "Registered contact number."
      },
      "address": {
        "title": "Address",
        "body": "Registered street, city, state and postal code details."
      },
      "photo": {
        "title": "Image",
        "body": "Profile photo or logo identifying the user or company."
      },
      "save": {
        "title": "Save changes",
        "body": "Requests saving form data. Does not execute in help mode."
      },
      "cancel": {
        "title": "Cancel",
        "body": "Closes the form without confirming pending changes."
      },
      "company": {
        "title": "Company data",
        "body": "Identification and contact details for the active company."
      },
      "legal": {
        "title": "Legal name",
        "body": "Registered legal name of the company."
      },
      "tax": {
        "title": "Tax identifier",
        "body": "Company tax identification number."
      },
      "entityFirst": {
        "title": "Entity mode",
        "body": "Controls the company's entity review mode; does not change transactions by itself."
      },
      "dateFormat": {
        "title": "Date format",
        "body": "Choose month/day/year, day/month/year or ISO for the active company. It changes presentation, not accounting dates, valid filters or balances. Ambiguous statement dates require separate format confirmation."
      },
      "companies": {
        "title": "Registered companies",
        "body": "Shows companies accessible according to permissions."
      },
      "newCompany": {
        "title": "Create company",
        "body": "Opens or confirms registration of another company depending on the selected control."
      },
      "users": {
        "title": "Users",
        "body": "Shows managed users and their status."
      },
      "invite": {
        "title": "Invite user",
        "body": "Prepares adding a user with the required details."
      },
      "password": {
        "title": "Password",
        "body": "Authentication information. Help explains the field without displaying its value."
      },
      "role": {
        "title": "Role",
        "body": "Assigned access level; does not imply granting all permissions."
      },
      "status": {
        "title": "Status",
        "body": "Identifies whether the record is active or inactive."
      },
      "periods": {
        "title": "Fiscal periods",
        "body": "Defines and reviews accounting work periods and their lock status."
      },
      "year": {
        "title": "Fiscal year",
        "body": "Year for which fiscal periods are generated or closed."
      },
      "closingAccount": {
        "title": "Closing account",
        "body": "Ledger account specified for fiscal closing."
      },
      "strategy": {
        "title": "Period strategy",
        "body": "Determines how the fiscal calendar is generated."
      },
      "month": {
        "title": "Starting month",
        "body": "Starting month for the custom fiscal calendar."
      },
      "generate": {
        "title": "Generate periods",
        "body": "Requests generating periods using the selected year and strategy."
      },
      "closeYear": {
        "title": "Close fiscal year",
        "body": "Requests year-end closing subject to system validations; requires review."
      },
      "newPeriod": {
        "title": "Add period",
        "body": "Prepares a fiscal period with name and dates."
      },
      "periodName": {
        "title": "Period name",
        "body": "Identifier of the fiscal interval."
      },
      "lock": {
        "title": "Lock period",
        "body": "Requests locking accounting operations for the period. Help does not execute it."
      },
      "backup": {
        "title": "Create backup",
        "body": "Generates a protected company backup with the required credentials."
      },
      "restore": {
        "title": "Restore backup",
        "body": "Requests restoring data from a backup. Review company and file before confirming; help never restores."
      },
      "backupHistory": {
        "title": "Backup history",
        "body": "Shows recorded backups and available options."
      },
      "download": {
        "title": "Download backup",
        "body": "Downloads the selected backup file. Keep its protection intact."
      },
      "portable": {
        "title": "Portable restore",
        "body": "Identity verification and authorization process for restoring a portable backup."
      },
      "token": {
        "title": "Authorization code",
        "body": "Code required to verify the restore; help never displays its value."
      },
      "diagnostics": {
        "title": "Diagnostics",
        "body": "Reviews system status and checks according to permissions."
      },
      "runDiagnostic": {
        "title": "Run diagnostics",
        "body": "Starts system checks; consulting help does not run them."
      },
      "provider": {
        "title": "AI provider",
        "body": "Choose an external provider or the E5 local option if available on this computer. External providers have their own keys, permissions and quotas. Local E5 is experimental and needs no API key."
      },
      "model": {
        "title": "Model",
        "body": "For external providers select a model your account can access. Local E5 uses the installed model, not an API key or remote model."
      },
      "key": {
        "title": "API key",
        "body": "Private provider credential. Help never reads or displays its value."
      },
      "showKey": {
        "title": "Show or hide key",
        "body": "Toggles field visibility; help does not reveal the key."
      },
      "verify": {
        "title": "Verify connection",
        "body": "Checks that the configured AI can respond. External providers may consume quota; local E5 checks the installed model without asking for an API key. Verification does not activate the configuration."
      },
      "activateAI": {
        "title": "Save and activate AI",
        "body": "Activates the verified configuration. If provider, model or key changes, verify again. AI is optional: manual operations and accounting safeguards remain available."
      },
      "connectAI": {
        "title": "Connect provider",
        "body": "Opens provider authorization; not launched during help."
      },
      "entity": {
        "title": "Entities",
        "body": "Manages known people and businesses, confirmed relationships and company memories. Identifying an entity does not assign an account or post transactions."
      },
      "newEntity": {
        "title": "New entity",
        "body": "Opens the entity creation form."
      },
      "deleteEntity": {
        "title": "Delete entity",
        "body": "Requests deleting entity information subject to validation."
      },
      "reclassifyEntity": {
        "title": "Reclassify entities",
        "body": "Prepares changing the classification of selected entities."
      },
      "selected": {
        "title": "Select records",
        "body": "Selects records for a later operation without confirming it."
      }
    },
    "workflow": {
      "heading": {
        "title": "Company accounting workflow",
        "body": "Represents the system's actual stages. Green means complete, orange indicates pending or partial activity and gray indicates locked or not started."
      },
      "accounts": {
        "title": "Chart of accounts",
        "body": "Organizes company accounts before assigning transactions."
      },
      "banks": {
        "title": "Banks",
        "body": "Records bank accounts and their ledger links."
      },
      "import": {
        "title": "Import",
        "body": "Records bank statements and transactions."
      },
      "rules": {
        "title": "Classification rules",
        "body": "Rules automate assignments. Analyzed groups, created rules and assigned transactions are separate metrics."
      },
      "reconciliation": {
        "title": "Reconciliation",
        "body": "Shows transaction reconciliation progress independently of rule creation."
      },
      "journal": {
        "title": "Journal entries",
        "body": "Distinguishes posted transactions from entries still awaiting confirmation."
      },
      "reports": {
        "title": "Reports",
        "body": "Indicates whether information for complete or partial reports is available, according to prior accounting stages."
      },
      "edge": {
        "title": "Workflow connection",
        "body": "Represents a possible operational path between stages; shortcuts do not bypass operation validation."
      }
    },
    "structure": {
      "summary": {"title":"Structure overview","body":"Presents the same confirmed data as the diagram without inferring additional relationships."},
      "summaryCounts": {
        "title": "Entities and categories",
        "body": "Counts unique entities and categories with confirmed data, including company-specific categories. One entity may belong to several groups: do not add group counts to get the total."
      },
      "summaryGroup": {"title":"Category details","body":"Shows the count and names of entities recorded under this relationship. Groups are not necessarily exclusive."},
      "summaryGuide": {"title":"How to read the diagram","body":"Explains the meaning of cards and branches. It does not show ownership percentages or money movements."},
      "heading": {
        "title": "Company structure",
        "body": "Shows known people and businesses from confirmed entities and relationships of the active company. Counts use that same information, not assumptions or fixed roles."
      },
      "company": {
        "title": "Active company",
        "body": "Name of the company and count of entities recorded in this view."
      },
      "category": {
        "title": "Entity group",
        "body": "Groups entities by recorded relationship. Selecting opens the group list."
      },
      "entity": {
        "title": "Recorded entity",
        "body": "Saved name or pattern and relationship; does not imply an assigned ledger account or active rule."
      },
      "refresh": {
        "title": "Retry",
        "body": "Reloads the active company's structure."
      }
    },
    "assistant": {
      "ruleWorkflow": {
        "title": "How to create a bank rule: Bank Rules",
        "body": "Open the AI Assistant and choose Create Rule, or open Bank Rules to review a transaction. Understanding and saving its purpose does not post anything.",
        "unavailable": "Creating bank rules is not enabled for this company. Review its modules and permissions."
      },
      "processing": {
        "title": "Analyzing",
        "body": "The animated brain shows an active query. It disappears when processing finishes; it does not mean information was saved or a transaction posted."
      },
      "activeEngine": {
        "title": "Connected AI",
        "body": "Shows the active provider and model. The greeting is independent of the model name. A local model uses no external provider quota; it is experimental and may not resolve every query."
      },
      "heading": {
        "title": "AI assistant",
        "body": "Ask about the active company or prepare a rule. The active AI is shown at the top. Review its answers; chatting does not create entries. F1 is local help without AI."
      },
      "chat": {
        "title": "Chat",
        "body": "Ask in natural language about the active company, such as rules, transactions, accounts and entities. The assistant uses enabled tools and may ask for clarification or fail to resolve a query."
      },
      "rule": {
        "title": "Create rule",
        "body": "Prepare a draft through conversation. With local AI, provide exact text, matching criterion, direction and an existing account if the proposal needs clarification. Review the result; it neither activates nor applies rules automatically."
      },
      "message": {
        "title": "Write message",
        "body": "Field for a query or response to the assistant; F1 sends nothing."
      },
      "send": {
        "title": "Send message",
        "body": "Sends the text to the assistant according to AI settings. Not executed during help."
      },
      "prepareAccount": {
        "title": "Prepare account",
        "body": "Opens the ledger account creation wizard for review."
      },
      "saveAccount": {
        "title": "Save account",
        "body": "Requests creating the proposed account after confirmation."
      },
      "memory": {
        "title": "Memory proposal",
        "body": "Shows information proposed for this company's memory. Review it before saving; remembering does not create an account, activate a rule or post transactions."
      },
      "saveMemory": {
        "title": "Save memory",
        "body": "Confirms proposed memory information for this company."
      },
      "discardMemory": {
        "title": "Discard memory",
        "body": "Discards the proposal without saving it."
      },
      "saveRule": {
        "title": "Save rule",
        "body": "Saves the reviewed draft without activating it or applying it to history by that action alone. Check conditions, direction, accounts and purpose."
      },
      "activate": {
        "title": "Activate rule",
        "body": "Activates the reviewed rule for future matches. It does not apply historical transactions or create journals. Request a new real preview before historical application."
      },
      "apply": {
        "title": "Apply to history",
        "body": "Choose the period and verify exact transactions, amounts and accounts. Apply is disabled if there are no transactions, sufficient evidence or a valid preview. Only valid confirmation authorizes posting."
      },
      "period": {
        "title": "Reviewed period",
        "body": "Selects the interval used to prepare the historical preview."
      },
      "close": {
        "title": "Close assistant",
        "body": "Closes the assistant window; consulting help does not close it."
      }
    },
    "selection": {
      "heading": {
        "title": "Select company",
        "body": "Choose an accessible company to enter its accounting workspace. Selecting does not change data."
      },
      "choose": {
        "title": "Enter company",
        "body": "Selects this company as active and opens its Dashboard."
      },
      "console": {
        "title": "Administration console",
        "body": "Super administrator access to manage global companies, users and logs. This is not a company's accounting dashboard."
      },
      "logout": {
        "title": "Sign out",
        "body": "Ends the current session without deleting data."
      },
      "retry": {
        "title": "Retry",
        "body": "Reloads available companies without creating any."
      },
      "create": {
        "title": "Create first company",
        "body": "Define at least one valid condition, direction and chart account. The rule remains a draft unless activation is explicitly confirmed. Creating does not post transactions."
      }
    },
    "admin": {
      "heading": {
        "title": "Administration console",
        "body": "Oversees system-wide companies, users and audit logs according to super administrator permissions. This differs from a company's accounting Dashboard."
      },
      "dashboard": {
        "title": "Control panel",
        "body": "Global overview of companies, users and activity records."
      },
      "companies": {
        "title": "Global companies",
        "body": "Access to registered companies and their administrative details and controls."
      },
      "users": {
        "title": "Global users",
        "body": "Access to global user administration and roles."
      },
      "logs": {
        "title": "Audit logs",
        "body": "Global history of recorded system events and operations."
      },
      "companiesCount": {
        "title": "Total companies",
        "body": "Number of companies registered in the system. Selecting opens Global Companies."
      },
      "usersCount": {
        "title": "Global users",
        "body": "Number of users registered across the system. Selecting opens their administration."
      },
      "logsCount": {
        "title": "Activity records",
        "body": "Number of audit records reported by the system. Selecting opens the audit log."
      },
      "load": {
        "title": "Server load",
        "body": "This indicator does not yet receive a load measurement; a dash means unavailable, not zero."
      },
      "authorized": {
        "title": "Authorized access",
        "body": "Indicates the global super administrator console; help does not grant permissions."
      },
      "selectCompany": {
        "title": "Select company",
        "body": "Returns to company selection without signing out."
      }
    },
    "adminCompanies": {
      "heading": {
        "title": "Global companies",
        "body": "Manages registered company information according to permissions. Help mode does not make changes."
      },
      "search": {
        "title": "Search companies",
        "body": "Filters the company list by the search criteria."
      },
      "card": {
        "title": "Registered company",
        "body": "Company identification and status; actions allow editing, deletion or access review."
      },
      "edit": {
        "title": "Edit company",
        "body": "Opens the edit form for the selected company."
      },
      "delete": {
        "title": "Delete company",
        "body": "Requests permanent company deletion, subject to confirmation and restrictions. F1 does not delete it."
      },
      "access": {
        "title": "Company access",
        "body": "Opens company details and authorized users."
      },
      "assign": {
        "title": "Assign user",
        "body": "Prepares explicitly assigning a user and role to the selected company."
      },
      "revoke": {
        "title": "Revoke access",
        "body": "Requests removing a user's access to this company; does not delete their global user."
      },
      "chooseUser": {
        "title": "Select user",
        "body": "Selects the global user to grant access to this company."
      },
      "created": {
        "title": "Creation date",
        "body": "Registered date the company was created in the system."
      },
      "restore": {
        "title": "Restore company from backup",
        "body": "Opens authorized recovery of a portable backup. Help does not access the file or initiate restoration."
      }
    },
    "adminUsers": {
      "heading": {
        "title": "Global users",
        "body": "Manages system users and their global roles. Permissions are controlled by existing checks, which help does not change."
      },
      "search": {
        "title": "Search users",
        "body": "Filters users by available list information."
      },
      "new": {
        "title": "New user",
        "body": "Opens the form to register a global user."
      },
      "card": {
        "title": "Registered user",
        "body": "Shows a user's identity, role and status. Help does not modify access."
      },
      "edit": {
        "title": "Edit user",
        "body": "Opens editable details for the selected user."
      },
      "delete": {
        "title": "Delete user",
        "body": "Requests deleting the global user subject to system constraints. Requires confirmation and may be refused."
      },
      "showPassword": {
        "title": "Show or hide password",
        "body": "Controls visibility of the entered password, without revealing it during help."
      },
      "confirmPassword": {
        "title": "Confirm password",
        "body": "Repeats the password to check it matches. Help does not display the value."
      },
      "role": {
        "title": "Global role",
        "body": "User's system-wide role. A super administrator can access the console; assigning a role does not automatically grant unrelated access."
      }
    },
    "adminLogs": {
      "heading": {
        "title": "Audit logs",
        "body": "Reviews the global history of recorded events. Help is informational and does not alter audit records."
      },
      "search": {
        "title": "Search logs",
        "body": "Filters loaded records by user, action, entity, company or details."
      },
      "date": {
        "title": "Timestamp",
        "body": "Recorded time of the audit event, distinct from an accounting date."
      },
      "user": {
        "title": "User",
        "body": "Identity associated with the event, or system when no user is identified."
      },
      "action": {
        "title": "Action and entity",
        "body": "Recorded operation type and object it affected."
      },
      "company": {
        "title": "Company",
        "body": "Company associated with the event, when applicable."
      },
      "details": {
        "title": "Details",
        "body": "Additional information saved for the event. Help does not copy its contents or modify the log."
      }
    },
    "accounts": {
      "heading": {
        "title": "Chart of accounts",
        "body": "Organizes the company's ledger accounts by type and hierarchy. Consulting help does not modify any account."
      },
      "count": {
        "title": "Account count",
        "body": "Number of accounts loaded in the current view; it can depend on search or filters."
      },
      "newAccount": {
        "title": "New account",
        "body": "Opens the form to create a ledger account. Nothing is saved until the form is confirmed."
      },
      "newSubaccount": {
        "title": "New subaccount",
        "body": "Opens a form under the selected account, with a suggested code, inherited type and normal balance."
      },
      "search": {
        "title": "Search accounts",
        "body": "Filters accounts by text; does not alter the saved hierarchy."
      },
      "filter": {
        "title": "Filter by type",
        "body": "Limits the view to one account type or shows all types."
      },
      "expandAll": {
        "title": "Expanded view",
        "body": "Expands sections and branches to show their subaccounts."
      },
      "collapseAll": {
        "title": "Collapsed view",
        "body": "Collapses branches and sections without deleting or modifying accounts."
      },
      "typeFilter": {
        "title": "Count by type",
        "body": "Shows how many loaded accounts belong to this type; toggles its filter."
      },
      "section": {
        "title": "Account section",
        "body": "Groups accounts of this type; selecting it expands or collapses the section."
      },
      "row": {
        "title": "Ledger account",
        "body": "Selects the account to work with it. With a selection, Insert prepares a subaccount, Enter edits and Delete requests removal."
      },
      "expand": {
        "title": "Expand or collapse",
        "body": "Shows or hides this account's subaccounts without changing their hierarchy."
      },
      "code": {
        "title": "Account code",
        "body": "Account identifier in the chart; helps identify it within the hierarchy."
      },
      "name": {
        "title": "Account name",
        "body": "Description used to identify the account in the chart and accounting transactions."
      },
      "system": {
        "title": "System account",
        "body": "The lock identifies a protected system account; deletion is restricted."
      },
      "balance": {
        "title": "Displayed balance",
        "body": "Balance amount shown by the system for this account. It is not necessarily a bank account balance."
      },
      "accountType": {
        "title": "Account type",
        "body": "Determines the accounting group, such as asset, liability, equity, revenue or expense."
      },
      "inactive": {
        "title": "Inactive account",
        "body": "This account is marked inactive. This does not mean its historical records are deleted."
      },
      "activate": {
        "title": "Activate account",
        "body": "Requests enabling the account for use; does not change previous journal entries."
      },
      "deactivate": {
        "title": "Deactivate account",
        "body": "Requests disabling the account for new operations; this is not deletion."
      },
      "edit": {
        "title": "Edit account",
        "body": "Opens the form to review its details and hierarchy. It does not save changes automatically."
      },
      "delete": {
        "title": "Delete account",
        "body": "Requests account deletion, subject to system validation. This is not the same as disabling it."
      },
      "form": {
        "title": "Account form",
        "body": "Prepares or edits a ledger account's details. Changes are saved when confirmed."
      },
      "normalBalance": {
        "title": "Normal balance",
        "body": "Indicates the accounting side (debit or credit) on which the account normally increases, not the sign of a bank transaction."
      },
      "parent": {
        "title": "Parent account",
        "body": "Groups the account beneath another account. Without a parent, it is a root account."
      },
      "cancel": {
        "title": "Cancel",
        "body": "Closes the window without confirming the pending operation."
      },
      "save": {
        "title": "Save account",
        "body": "Validates and requests saving the form data. Help mode does not execute the save."
      },
      "confirmDelete": {
        "title": "Confirm deletion",
        "body": "Requests deleting the indicated account. System restrictions determine whether it is allowed; help mode does not execute it."
      }
    },
    "activity": {
      "heading": {
        "title": "Bank activity",
        "body": "Review inflows, outflows and balances for the selected account and year. This is not an accounting income statement."
      },
      "account": {
        "title": "Bank account",
        "body": "Selects the account whose statements and transactions are displayed."
      },
      "year": {
        "title": "Year",
        "body": "Selects the year of the bank transaction dates, not the import year."
      },
      "refresh": {
        "title": "Refresh",
        "body": "Reloads activity for the selected account and year; does not modify statements."
      },
      "import": {
        "title": "Import statements",
        "body": "Opens the banking section to manage accounts and their statements."
      },
      "overviewTab": {
        "title": "Overview",
        "body": "Shows original balances, transaction totals and accounting preparation for the account."
      },
      "movementsTab": {
        "title": "Transactions",
        "body": "Opens the query filters, indicators and list of bank transactions."
      },
      "chartsTab": {
        "title": "Charts",
        "body": "Shows visual summaries of transactions and balances; each chart explains its scope."
      },
      "monthlyTab": {
        "title": "Monthly summary",
        "body": "Groups inflows, outflows and their difference by month, alongside the original statement balance."
      },
      "filtersActive": {
        "title": "Active filters",
        "body": "Filters change the included transactions and subtotals, not the original bank balances."
      },
      "source": {
        "title": "Statement balances",
        "body": "Balances come from imported statements, independently of filters."
      },
      "opening": {
        "title": "Opening balance",
        "body": "Original amount at the start of the period covered by statements, without filters."
      },
      "closing": {
        "title": "Closing balance",
        "body": "Original closing balance of the relevant statement; filters do not recalculate it, and missing balances are not replaced with zero."
      },
      "coverage": {
        "title": "Statement coverage",
        "body": "Warns when the period is incomplete or balance continuity cannot be verified."
      },
      "activity": {
        "title": "Period activity",
        "body": "Bank totals for included transactions, not accounting revenue and expenses."
      },
      "count": {
        "title": "Transaction count",
        "body": "Counts transactions included in the query; the total refers to the loaded account and year."
      },
      "incoming": {
        "title": "Inflows",
        "body": "Totals money received in included transactions; it does not necessarily represent accounting revenue."
      },
      "outgoing": {
        "title": "Outflows",
        "body": "Totals money paid out in included transactions; it does not necessarily represent deductible expenses."
      },
      "net": {
        "title": "Net movement",
        "body": "Inflows minus outflows for included transactions. It is not profit or the final bank balance."
      },
      "preparation": {
        "title": "Accounting preparation",
        "body": "Indicators count all transactions for the loaded account and year, independent of list filters."
      },
      "unclassified": {
        "title": "No saved classification",
        "body": "Number of transactions without a saved classification in the system."
      },
      "pending": {
        "title": "Pending reconciliation",
        "body": "Transactions whose reconciliation status is not marked as reconciled."
      },
      "reconciled": {
        "title": "Reconciled",
        "body": "Transactions marked as reconciled in the system."
      },
      "ignored": {
        "title": "Ignored",
        "body": "Counts transactions marked as ignored; does not delete them from the statement."
      },
      "unclassifiedQuick": {
        "title": "View unclassified",
        "body": "Resets the other filters and shows transactions without a saved classification."
      },
      "pendingQuick": {
        "title": "View pending",
        "body": "Resets the other filters and shows unreconciled transactions."
      },
      "indicators": {
        "title": "Indicators",
        "body": "Expands a summary of counts, reconciliation and notable amounts for included transactions."
      },
      "creditCount": {
        "title": "Inflow count",
        "body": "Number of included transactions with credit direction."
      },
      "debitCount": {
        "title": "Outflow count",
        "body": "Number of included transactions with debit direction."
      },
      "progress": {
        "title": "Reconciliation percentage",
        "body": "Share of included transactions marked as reconciled."
      },
      "largestIn": {
        "title": "Largest inflow",
        "body": "Largest single inflow amount included in the query."
      },
      "largestOut": {
        "title": "Largest outflow",
        "body": "Largest single outflow amount included in the query."
      },
      "fees": {
        "title": "Bank fees",
        "body": "Shows fees identified by saved classification; they are part of outflows. Unidentified fees are not assumed to be zero."
      },
      "filters": {
        "title": "Filters",
        "body": "Limit the query by dates, months, status and classification without altering transactions."
      },
      "from": {
        "title": "From",
        "body": "First bank date included in the query."
      },
      "until": {
        "title": "To",
        "body": "Last bank date included in the query."
      },
      "statusFilter": {
        "title": "Reconciliation status",
        "body": "Filters transactions by reconciliation status without changing it."
      },
      "monthFilter": {
        "title": "Months",
        "body": "Includes only selected months within the date range."
      },
      "incomeFilter": {
        "title": "Inflow classification",
        "body": "Includes inflows with selected classifications; does not assign accounts or categories."
      },
      "expenseFilter": {
        "title": "Outflow classification",
        "body": "Includes outflows with selected classifications; does not assign accounts or categories."
      },
      "reset": {
        "title": "Reset filters",
        "body": "Restores the initial query for the selected account and year."
      },
      "movementsTable": {
        "title": "Transaction list",
        "body": "Shows included transactions and their saved data. Column headings sort the list."
      },
      "date": {
        "title": "Date",
        "body": "Bank transaction date, displayed according to the company's settings."
      },
      "description": {
        "title": "Description",
        "body": "Transaction text as shown in the imported data."
      },
      "direction": {
        "title": "Direction",
        "body": "Distinguishes credit (money in) from debit (money out), without determining its accounting treatment."
      },
      "amount": {
        "title": "Amount",
        "body": "Monetary magnitude of the transaction; the Direction column indicates whether it is an inflow or outflow."
      },
      "category": {
        "title": "Saved classification",
        "body": "Shows the available saved classification. Unassigned means none has been saved yet."
      },
      "status": {
        "title": "Status",
        "body": "Indicates whether the transaction is marked as reconciled or remains pending."
      },
      "more": {
        "title": "Show more",
        "body": "Displays more transactions included in the same query."
      },
      "exports": {
        "title": "Exports",
        "body": "Downloads CSV files for external review; does not create journal entries or modify data."
      },
      "exportRows": {
        "title": "Export transactions",
        "body": "Downloads all transactions included by current filters, not just the rows visible on screen."
      },
      "exportMonths": {
        "title": "Export monthly summary",
        "body": "Downloads the unfiltered annual summary when statements are verified. It is not an official accounting report."
      },
      "categories": {
        "title": "Classifications",
        "body": "Groups included transactions by saved classification and direction."
      },
      "categoryShare": {
        "title": "Classification share",
        "body": "Classification amount and percentage of the included total for the same direction."
      },
      "monthly": {
        "title": "Monthly summary",
        "body": "Groups filtered amounts by month and preserves original balances reported by statements."
      },
      "month": {
        "title": "Month",
        "body": "Month of the selected year covered by the summary."
      },
      "closingDate": {
        "title": "Closing date",
        "body": "Original closing date of the statement used for the monthly balance."
      },
      "chartFlow": {
        "title": "Inflows and outflows",
        "body": "Compares included inflows and outflows by month."
      },
      "chartBalances": {
        "title": "Bank balances",
        "body": "Plots the original closing balances of each month's last statement; months without statements remain missing."
      },
      "chartCategories": {
        "title": "Classifications by amount",
        "body": "Shows each classification's share of its direction, based on included transactions."
      },
      "chartNet": {
        "title": "Monthly net movement",
        "body": "Shows included inflows minus outflows by month; it is not accounting profit."
      },
      "chartTop": {
        "title": "Classification trends",
        "body": "Compares monthly trends of classifications with the largest amounts in the query."
      },
      "chartAverage": {
        "title": "Average daily balance",
        "body": "Calculated using all transactions and a verified opening balance; only for complete months, without filters."
      },
      "chartReview": {
        "title": "Review status",
        "body": "Compares included transaction counts by reconciliation status for each month."
      },
      "chartGroup": {
        "overview": {
          "title": "Overview",
          "body": "Compares filtered inflows and outflows and original balances."
        },
        "categories": {
          "title": "Classifications",
          "body": "Breaks down included amounts by classification and direction."
        },
        "difference": {
          "title": "Net movement",
          "body": "Shows the net effect of included inflows and outflows."
        },
        "trends": {
          "title": "Trends",
          "body": "Compares classifications with the largest amounts by month."
        },
        "average": {
          "title": "Average balance",
          "body": "Shows average daily balances for complete verified months, independent of filters."
        },
        "review": {
          "title": "Review",
          "body": "Shows transaction counts by reconciliation status."
        }
      }
    },
    "dashboard": {
      "heading": {
        "title": "Dashboard",
        "body": "Summary of the active company: balances, cash flow, reconciliation, recent transactions and shortcuts."
      },
      "error": {
        "title": "Load incomplete",
        "body": "Dashboard data could not be loaded. Fallback values do not represent a successful query."
      },
      "flowError": {
        "title": "Cash flow unavailable",
        "body": "The cash flow query failed. You can retry without changing journal entries."
      },
      "assets": {
        "title": "Total assets",
        "body": "Historical balances recorded as assets, including adjustments for reconciled transactions without journal entries. This is not just cash."
      },
      "liabilities": {
        "title": "Total liabilities",
        "body": "Historical balance of recorded obligations. The amount shown is its magnitude, not necessarily what is due today."
      },
      "revenue": {
        "title": "Period revenue",
        "body": "Accounting revenue for the active fiscal period or, if none exists, the current month. Not every bank deposit is revenue."
      },
      "expenses": {
        "title": "Period expenses",
        "body": "Accounting expenses for the active fiscal period, or current month if none is configured. Not every bank withdrawal is an expense."
      },
      "delta": {
        "title": "Percentage change",
        "body": "Compares against a previous reference. Assets and liabilities use the start of the period; revenue and expenses use the previous period. No percentage is shown if the reference is zero."
      },
      "cashBalance": {
        "title": "Bank balance",
        "body": "Sum of recorded balances of active bank accounts for this company. It differs from total assets."
      },
      "reconciled": {
        "title": "Reconciled transactions",
        "body": "Number of company transactions marked reconciled; not the number of posted journal entries."
      },
      "unreconciled": {
        "title": "Unreconciled transactions",
        "body": "Number of company bank transactions not marked reconciled. These are not pending rules."
      },
      "posted": {
        "title": "Posted journal entries",
        "body": "Number of posted journal entries in the active fiscal period if configured; otherwise across the company. Excludes drafts."
      },
      "flow": {
        "title": "Cash flow",
        "body": "Consolidates posted journal entries and reconciled bank transactions without duplicating linked records, for the Dashboard period."
      },
      "inflows": {
        "title": "Cash inflows",
        "body": "Total incoming funds included in the period cash flow. Not every inflow is accounting revenue."
      },
      "outflows": {
        "title": "Cash outflows",
        "body": "Total outgoing funds included in the period cash flow. Not every outflow is an accounting expense."
      },
      "netFlow": {
        "title": "Net cash flow",
        "body": "Difference between inflows and outflows of the consolidated cash flow. Not the same as accounting profit or bank balance."
      },
      "flowCount": {
        "title": "Cash flow transactions",
        "body": "Number of records included in the consolidated period cash flow. Not the total number of imported statements."
      },
      "refreshFlow": {
        "title": "Refresh cash flow",
        "body": "Fetches the cash flow for the selected period again. Consulting help does not refresh it."
      },
      "exportFlow": {
        "title": "Export cash flow",
        "body": "Downloads the consolidated period cash flow as CSV. Consulting help does not download files."
      },
      "assistant": {
        "title": "Financial assistant",
        "body": "Displays available company alerts such as outstanding items or deviations. This is not an accounting certification and does not make corrections."
      },
      "insight": {
        "title": "Financial alert",
        "body": "Describes a situation detected by the system and its context. Review its source before deciding what to do."
      },
      "severity": {
        "title": "Alert severity",
        "body": "Indicates whether the alert is informational, a warning or critical. Does not change accounting status."
      },
      "audit": {
        "title": "Cash flow audit",
        "body": "Reviews bank transactions included in cash flow that are not linked to a journal entry. The card expands or collapses details."
      },
      "auditPending": {
        "title": "Pending audit candidates",
        "body": "Number of cash flow transactions presented for possible linking to journal entries. Not the total of unreconciled transactions."
      },
      "auditTable": {
        "title": "Audit list",
        "body": "Shows date, description and amount of pending candidates, with actions to review possible matches."
      },
      "searchMatches": {
        "title": "Find matches",
        "body": "Searches for journal entries with similar data. Matches are suggestions, not confirmed links."
      },
      "manualLink": {
        "title": "Manual link",
        "body": "Opens journal entry selection for reviewing and linking this transaction. Help does not create the link."
      },
      "match": {
        "title": "Suggested match",
        "body": "Shows a candidate journal entry and its similarity to the transaction. Verify details before linking."
      },
      "confidence": {
        "title": "Similarity",
        "body": "Estimated similarity percentage from matching. It is not proof of the same transaction."
      },
      "autoLink": {
        "title": "Link match",
        "body": "Links to the indicated journal entry line. This changes the accounting link; help mode blocks it."
      },
      "balanceChart": {
        "title": "Balances by account type",
        "body": "Chart of the magnitude of assets, liabilities, equity, revenue and expense balances. Bars show absolute values."
      },
      "trendIncome": {"title":"Monthly inflows","body":"The inflow line represents positive bank transactions each month; not all are accounting revenue."},
      "trendExpenses": {"title":"Monthly outflows","body":"The outflow line represents the magnitude of negative bank transactions each month; not all are accounting expenses."},
      "trendChart": {
        "title": "Monthly trend",
        "body": "Compares incoming and outgoing bank transactions grouped by month over the last twelve months; not an income statement."
      },
      "recent": {
        "title": "Recent transactions",
        "body": "Up to ten company bank transactions, ordered from newest to oldest. Not a journal entry list."
      },
      "date": {
        "title": "Transaction date",
        "body": "The transaction's accounting date, displayed using the company's chosen format."
      },
      "description": {
        "title": "Transaction description",
        "body": "Text recorded from the bank statement. Helps identify the transaction but does not confirm its accounting meaning."
      },
      "account": {
        "title": "General ledger account",
        "body": "Account assigned to the transaction if available. Its presence does not guarantee the journal entry is posted."
      },
      "amount": {
        "title": "Transaction amount",
        "body": "Bank transaction amount: positive for incoming funds, negative for outgoing funds."
      },
      "status": {
        "title": "Reconciliation status",
        "body": "Indicates whether the transaction is marked reconciled. It does not indicate accountant approval by itself."
      },
      "banks": {
        "title": "Bank accounts",
        "body": "List of the company's active bank accounts and their recorded balances."
      },
      "bankAccount": {
        "title": "Bank account",
        "body": "Account name, bank institution and recorded balance. This is not a live bank query."
      },
      "quickActions": {
        "title": "Quick actions",
        "body": "Shortcuts to journal, banking and reports. Consulting them in help mode does not execute a financial operation."
      },
      "newEntry": {
        "title": "New journal entry",
        "body": "Opens the journal screen to work with entries. Consulting help does not create an entry."
      },
      "import": {
        "title": "Import statement",
        "body": "Opens the banking screen where a statement can be uploaded. Help mode does not import transactions."
      },
      "reports": {
        "title": "Reports",
        "body": "Opens the reports module to review accounting information. Help does not generate or publish reports."
      },
      "periodAlert": {
        "title": "Period end alert",
        "body": "Warns about unlocked fiscal periods ending within the next thirty days. Consulting this alert does not close any period."
      }
    },
    "rules": {
      "correctClarification": {
        "title": "Correct a clarification",
        "body": "Use Edit or Answer to correct or provide the missing fact. Enter saves and reanalyzes; an identical reply only reanalyzes. Identity and account choice do not prove purpose. Separately confirm whether a service was delivered, prepaid, or settled an existing receivable. Future reuse is optional and requires supported evidence. Accounts and journal entries remain unchanged."
      },
      "subaccountCreate": {
        "title": "Create subaccount",
        "body": "Review the code, name and parent account. Confirming creates the subaccount in the chart where applicable, but does not apply rules or record transactions."
      },
      "subaccountParent": {
        "title": "Parent account",
        "body": "Choose the correct chart-of-accounts level. The highlighted account is the new subaccount's parent; do not confuse a related account with the selected parent."
      },
      "subaccountChoice": {
        "title": "Choose subaccount",
        "body": "Review the existing account code, name and tree level. Choosing an account does not post or create a rule."
      },
      "postingMovements": {
        "title": "View transactions and amounts",
        "body": "Review the transactions, amounts and dates. To proceed with only some transactions, select them and generate a new preview for that selection. Viewing or selecting does not change data."
      },
      "reviewRule": {
        "title": "Review rule",
        "body": "Opens the indicated rule to review its account and conditions. If it has generated entries, its protected contract is read-only. The link does not change or execute anything."
      },
      "postingReview": {
        "title": "Review before posting",
        "body": "Review the exact transactions, accounts, amounts and blocking reasons. If the selection or evidence changes, request another preview. Classify only creates no entry; posting requires confirmation."
      },
      "saveConcepts": {
        "title": "Save purposes",
        "body": "Confirms only the displayed purpose of each rule. It does not change accounts, transactions, statuses or entries. Posting remains blocked until outstanding checks are resolved."
      },
      "recoverConcepts": {
        "title": "Review recovered purposes",
        "body": "Displays only previously confirmed purposes linked to the selected rules. Opening the preview saves nothing. A recovered purpose does not mean the account is ready to post."
      },
      "auditResult": {
        "title": "Reanalysis result",
        "body": "The summary separates supported accounts, rules requiring action, manual review, and rules with protected entries. Open View details to understand what remains; a supported account does not authorize posting."
      },
      "audit": {
        "title": "Reanalyze rules",
        "body": "Checks selected rules, or all rules if none are selected, against system data: history, conditions, direction, accounts and matches. It does not call AI or change records."
      },
      "heading": {
        "title": "Bank Rules",
        "body": "Manage rules that recognize transactions and propose accounts. Review their conditions and purpose before posting; a rule is not a journal entry."
      },
      "description": {
        "title": "Purpose of this screen",
        "body": "Reduces repetitive classification. Decisions and application depend on the relevant conditions and confirmations."
      },
      "analyze": {
        "title": "Analyze statement",
        "body": "Groups transactions from selected statements by entity and shows assigned items, matches, and unresolved items. Analysis does not save classifications or create entries."
      },
      "apply": {
        "title": "Apply all",
        "body": "Select the rules to review and verify transactions and accounts before confirming. Conflicts or insufficient evidence block posting. Classify-only mode creates no journal entries."
      },
      "create": {
        "title": "New rule",
        "body": "Opens the form to define a condition, direction and ledger account. Creating a rule does not automatically apply it to historical transactions."
      },
      "selectAll": {
        "title": "Select all rules",
        "body": "Selects or deselects listed rules for a bulk action. Selecting does not apply or delete them."
      },
      "selectOne": {
        "title": "Select rule",
        "body": "Selects this rule for a bulk action. It does not change its condition or account."
      },
      "bulkActivate": {
        "title": "Activate selected",
        "body": "Enables selected rules for future matches after confirmation; it neither applies prior transactions nor bypasses posting review."
      },
      "bulkDeactivate": {
        "title": "Deactivate selected",
        "body": "Prepares deactivation of selected rules. Their conditions are retained."
      },
      "bulkDelete": {
        "title": "Delete selected",
        "body": "An unused rule may be removed after confirmation. Previously used rules retain their history even if entries were reversed; deactivate them instead."
      },
      "table": {
        "title": "Rules list",
        "body": "One row per saved rule: condition, destination account, status and matches. Sortable columns organize the view without altering data."
      },
      "row": {
        "title": "Bank rule",
        "body": "This is a saved rule. Its criteria, account and status appear below. A match does not necessarily mean posting."
      },
      "name": {
        "title": "Rule name",
        "body": "Identifies the rule. A transaction group can need several rules when criteria differ."
      },
      "condition": {
        "title": "Rule condition",
        "body": "The rule matches transactions satisfying all configured conditions, including direction and the selected source bank account, if any. A match does not authorize posting."
      },
      "account": {
        "title": "Destination account",
        "body": "The ledger account configured for this rule. Assignment depends on direction and conditions; it does not by itself prove that an entry exists."
      },
      "status": {
        "title": "Rule status",
        "body": "Active: may participate in matching. Inactive: remains saved without participating. Activation does not post entries, and previously used rules retain their history."
      },
      "matches": {
        "title": "Auto-matches",
        "body": "Number of new matches reported by the list with current data. It is not historical processed transactions or entries."
      },
      "actions": {
        "title": "Rule actions",
        "body": "Controls for editing the rule or requesting its deletion. Viewing them in help mode does not execute actions."
      },
      "edit": {
        "title": "Edit rule",
        "body": "Review editable details of an unused rule. A rule with non-void entries has a protected accounting contract. Opening the editor saves nothing."
      },
      "delete": {
        "title": "Delete rule",
        "body": "An unused rule may be deleted after confirmation. A previously used rule retains its traceability: deactivate it to prevent future use. Deleting does not reverse journal entries."
      },
      "empty": {
        "title": "No rules",
        "body": "No rules are saved for this company. You can prepare one from New rule or analyze statements."
      },
      "recent": {
        "title": "Recent applications",
        "body": "History of rule applications. Each row records when and how many transactions were processed; undo is subject to system safeguards."
      },
      "recentRule": {
        "title": "Applied rule",
        "body": "Identifies the rule associated with this historical application."
      },
      "when": {
        "title": "When",
        "body": "Date and time the application was recorded. Display follows the company preference."
      },
      "movements": {
        "title": "Transactions",
        "body": "Number of transactions processed in that application; not the number of rules."
      },
      "undo": {
        "title": "Undo application",
        "body": "Returns only eligible transactions from that application to pending. Original journal entries remain as voided. A reconciliation, closed period, or subsequent change prevents automatic reversal."
      },
      "conflicts": {
        "title": "Rule conflicts",
        "body": "Shows incompatible matches or invalid definitions that may affect a transaction. Correct the definition before use; the system never selects a rule silently."
      },
      "keep": {
        "title": "Keep rule active",
        "body": "Allows review of which rule to keep active for a conflict. No action is executed during help."
      },
      "analysis": {
        "title": "Statement analysis",
        "body": "Review of selected statements. Opening it does not save classifications or create entries."
      },
      "analysisBack": {
        "title": "Back to rules",
        "body": "Returns to the rules list without automatically applying transactions."
      },
      "scope": {
        "title": "Select statements",
        "body": "Defines which statements will be reviewed. Selecting them does not change bank data."
      },
      "bankBalances": {
        "title": "Statement balances",
        "body": "Shows opening and closing balances of selected statements; they are not new journal entries."
      },
      "groupSummary": {
        "title": "Group summary",
        "body": "Distinguishes saved rules, covered groups, pending groups and transactions with an assigned account. They are different units."
      },
      "groupsPending": {
        "title": "Pending groups",
        "body": "Analysis groups with unresolved transactions or conflicts. This does not state how many rules must be created."
      },
      "groupCoverage": {
        "title": "Covered groups",
        "body": "Groups without unresolved coverage detected. It does not mean every transaction is posted."
      },
      "rulesSaved": {
        "title": "Saved rules",
        "body": "Number of existing company rules, active and inactive. Several may apply to the same group."
      },
      "assigned": {
        "title": "Assigned transactions",
        "body": "Transactions with a saved ledger account. This alone does not imply reconciliation or posting."
      },
      "pendingReview": {
        "title": "Pending review",
        "body": "Number of transactions still requiring review in the analysis. Not the number of groups or rules."
      },
      "entity": {
        "title": "Transaction group",
        "body": "Transactions grouped by recognized entity. Review them together or separately when their purposes differ."
      },
      "relation": {
        "title": "Identity and relationship",
        "body": "First confirm who the person or business is and its relationship to your company. Public business lookup sends only the commercial name. Identity is not the transaction purpose or account."
      },
      "suggestAccount": {
        "title": "Suggest accounts",
        "body": "Uses selected transactions, direction, relationships, confirmed history and the chart of accounts. Review the proposal; only decisive missing information should require clarification. Suggestions do not post."
      },
      "selectGroupMovements": {
        "title": "Select group",
        "body": "Selects the visible transactions in this group for review. It does not classify or post them."
      },
      "selectMovement": {
        "title": "Select transaction",
        "body": "Includes this row in the current review. Selecting it does not save an assignment or create journal entries."
      },
      "savedMovements": {
        "title": "Saved assignments",
        "body": "Expands or collapses the transactions that already have an assignment without changing their accounts."
      },
      "suggestRule": {
        "title": "Suggest rule",
        "body": "Prepares a rule for selected transactions sharing a purpose and account. Review matches and exclusions; saving, activating and posting are separate actions."
      },
      "transaction": {
        "title": "Statement transaction",
        "body": "Shows date, description, amount and account for reviewing a transaction. It is not itself a journal entry."
      },
      "assign": {
        "title": "Assign account",
        "body": "Saves or prepares the selected account according to the review flow. An assigned account is not a posted entry. Review the purpose and direction before creating a rule."
      },
      "form": {
        "title": "Rule form",
        "body": "Configures criteria and destination before saving. It does not automatically apply transactions to history."
      },
      "formName": {
        "title": "Name",
        "body": "Descriptive name used to identify the rule."
      },
      "formType": {
        "title": "Condition type",
        "body": "Defines how the value is compared with a transaction, such as text in a description or matching amount."
      },
      "formValue": {
        "title": "Condition value",
        "body": "Value the rule must search or compare according to its type."
      },
      "direction": {
        "title": "Direction",
        "body": "Limits the rule to inflows, outflows or both depending on configuration. The sign alone does not define accounting treatment."
      },
      "formAccount": {
        "title": "Destination account",
        "body": "Choose the account for the transaction direction. It will be saved only when the form is confirmed."
      },
      "priority": {
        "title": "Priority",
        "body": "Orders proposals for review. If several rules match, the system reports a conflict; priority does not silently choose a winner."
      },
      "preview": {
        "title": "Preview",
        "body": "Shows the matches for all conditions. Historical preview makes no changes. After activation, request a new preview; Apply is disabled when there are no eligible transactions or review is blocked."
      },
      "save": {
        "title": "Save rule",
        "body": "Saves conditions, direction and account, plus the confirmed purpose when available. A proposed rule is saved inactive; selecting activation requires confirmation. Saving does not apply history; prior entries are protected."
      },
      "cancel": {
        "title": "Cancel",
        "body": "Closes the operation without confirming pending changes."
      },
      "confirmation": {
        "title": "Confirm posting",
        "body": "The preview lists the transactions and accounts to be used. If blocked, review the indicated rule and check again. Canceling posts nothing; confirming requires a current preview."
      }
    }
  },
  workflow: {
    title: 'Company Accounting Flow',
    menuTitle: 'Accounting Flow',
    subtitle:
      'View the status of your accounting cycle and click on any stage to complete pending tasks.',
    selectCompany: 'Please select an active company to view the accounting workflow.',
    loading: 'Loading accounting cycle...',
    step: 'Step {num}',
    initialSetup: '1. Initial Setup',
    recordTransactions: '2. Records & Rules',
    reconciliationJournal: '3. Reconcile & Ledger',
    reportsClose: '4. Reports & Close',

    accountsTitle: 'Chart of Accounts',
    accountsDesc: 'Income & expense categories',
    banksTitle: 'Bank Accounts',
    banksDesc: 'Linked banks & cards',
    importTitle: 'Import Statement',
    importDesc: 'Upload bank transactions',
    rulesTitle: 'Bank Rules',
    rulesDesc: 'Automate transaction tagging',
    reconciliationTitle: 'Reconciliation',
    reconciliationDesc: 'Match bank statement with ledger',
    journalTitle: 'Journal Entries',
    journalDesc: 'Official records in ledger',
    reportsTitle: 'Reports',
    reportsDesc: 'Financial statements & balances',

    pending: 'Pending',
    nextStep: 'Next Step',
    locked: 'Locked',
    ready: 'Ready',
    pendingCount: '{count} pending',
    groupsPending: '{count} pending groups',
    groupsProgress: '{count} of {total} groups covered',
    summaryUnknown: 'No summary',
    unreconciledCount: '{count} unreconc.',
    unpostedMovements: '{count} without posted entry',
    pendingEntries: '{count} draft/review',
    partial: 'Partial',
    rulesProgress: '{count}/{total} movements assigned',
    reconciliationProgress: '{count}/{total} reconciled',
    journalProgress: '{count}/{total} movements posted',
    accountsCount: '{count} accounts',
    banksCount: '{count} banks',
    txsCount: '{count} txs',
    rulesCount: '{count} rules',
    reconcCount: '{count} reconc.',
    entriesCount: '{count} entries',
  },
  entityManagement: {
    rememberedTitle: 'Relationships confirmed in bank analysis',
    rememberedTitleOne: "1 confirmed relationship in bank analysis",
    rememberedTitleCount: "{count} confirmed relationships in bank analysis",
    rememberedTitleShown: "{count} confirmed relationships shown (more available)",
    rememberedDescription: 'These relationships are remembered; they do not represent active rules or posted transactions.',
    rememberedMore: 'More relationships exist. Use search to find them.',
    noRegisteredEntities: 'There are no registered entities apart from the remembered relationships yet.',
    title: 'Entity Management',
    description: 'Manage detected entities and their classifications',
    search: {
      label: 'Search Pattern',
      placeholder: 'Type to search...',
    },
    filter: {
      roleLabel: 'Filter by Relationship',
      allRoles: 'All Relationships',
      unclassified: 'Unclassified / No Relationship',
    },
    columns: {
      pattern: 'Pattern',
      role: 'Relationship',
      description: 'Description',
      glAccount: 'GL Account',
      source: 'Source',
      createdAt: 'Created',
      actions: 'Actions',
    },
    actions: {
      edit: 'Edit',
      delete: 'Delete',
      bulkDelete: 'Delete Selected',
      bulkReclassify: 'Reclassify Selected',
      reclassify: 'Reclassify',
    },
    otrosReview: "Pending entities",
    allEntities: "Registered entities",
    pendingTitleOne: "1 entity awaiting identification",
    pendingTitleCount: "{count} entities awaiting identification",
    pendingGroupsBreakdown: "In Bank Rules: {groups} pending groups = {count} unidentified, {registered} already registered and {ungrouped} ungrouped.",
    pendingDescription: "Names detected in statements that still need identification.",
    pendingMovements: "Transactions",
    pendingAnalyze: "Analyze business",
    pendingAnalyzePrivacy: "Existing rules and relationships are checked first. If no match is found, Wikipedia is searched, then Wikidata and GLEIF if needed. Only the public business name is searched; do not search private names.",
    pendingInternalFound: "Information found in the system (reference only, not an assignment).",
    pendingRuleCount: "{count} existing rules",
    pendingPublicFound: "Public information found. Review it before defining the relationship with your company.",
    pendingPublicNotFound: "No verifiable match was found in the sources searched.",
    pendingIdentityOnly: "Legal identity found. Enter the business activity or relationship manually.",
    pendingIdentifyEntity: "Identify the entity",
    pendingRefineName: "Refine the business name and analyze again",
    pendingManualRelation: "Enter its activity or relationship with your company above. Save the answer when you are sure.",
    pendingProbableMatch: "Suggested match. Confirm that this is the same entity.",
    pendingPublicUnavailable: "Public search is unavailable. You can enter the relationship.",
    pendingAnalysisFailed: "The analysis could not be completed. No banking information was sent.",
    pendingChanged: "The entity changed or is already registered. Review the list again.",
    pendingUseDescription: "Use description",
    pendingEssentialActivity: "Main activity",
    reviewInRules: "Review in Bank Rules",
    otrosRegistered: "Registered entities awaiting reclassification",
    pendingEmpty: "No pending entities found in the statements.",
    memoryChanged: "Relationship updated.",
    memoryDeleteWarning: "Only the remembered relationship changes. Existing rules, accounts and transactions are not modified.",
    reclassify: {
      title: 'Reclassify OTRO Entities',
      description: 'Assign a new role to {count} entity(s) currently labeled as Other.',
      roleLabel: 'New Role',
      submit: 'Assign Role',
      success: '{count} entity(s) reclassified successfully.',
      noSelection: 'Select entities to reclassify.',
      noOtros: 'No OTRO entities pending review.',
    },
    edit: {
      title: 'Edit Entity',
      roleLabel: 'Relationship',
      glAccountLabel: 'GL Account',
      rolesLabel: 'Roles (JSON)',
      save: 'Save Changes',
      titleClassify: 'Classify Entity',
    },
    delete: {
      confirm:
        'Deleting this entity will stop future combined rule generation. Existing transactions are not affected.',
      title: 'Delete Entity',
    },
    bulkDelete: {
      title: 'Delete Selected Entities',
      confirm:
        'Are you sure you want to delete {count} selected entities? This will stop future combined rule generation for these entities. Existing transactions are not affected.',
    },
    emptyState:
      'No entities found. Entities are created automatically when classifying transactions.',
    warning: {
      combinedRules:
        'Relationship changes affect future combined rules only. Historical transactions are not altered.',
    },
    role: {
      INQUILINO: 'Tenant / Rent Payment',
      PROVEEDOR: 'Vendor / Services',
      SOCIO: 'Partner / Outflow',
      CLIENTE: 'Customer / Sales',
      EMPLEADO: 'Employee / Salaries',
      TARJETA_CREDITO: 'Credit Card',
      PRESTAMO: 'Loan',
      GASTO_OPERATIVO: 'Operating Expense',
      INGRESO: 'Income',
      OTRO: 'Other',
      unclassified: 'Unclassified (Pending)',
    },
    create: {
      title: 'Add Entity',
      patternLabel: 'Pattern',
      roleLabel: 'Relationship',
      glAccountLabel: 'GL Account (optional)',
      submit: 'Create Entity',
      success: 'Entity created successfully',
      duplicateError: 'An entity with this pattern already exists.',
      validationError: 'Please complete all required fields.',
    },
    errors: {
      loadFailed: 'Failed to load entities',
      updateFailed: 'Failed to update entity',
      deleteFailed: 'Failed to delete entity',
      bulkDeleteFailed: 'Failed to delete entities',
      glAccountNotFound: 'GL Account not found or inactive',
    },
  },
  sidebar: {
    logoTooltip: "View of the company's accounting flow",
    dashboard: "Main dashboard: accounting workflow, progress and shortcuts for the active company",
    financialDashboard: "Bank inflows, outflows and balances by account and year; not accounting profit",
    accounts: "Chart of accounts by level: review accounts, subaccounts and balances",
    journal: "Journal entries: review drafts and post them by explicit confirmation",
    banks: "Bank accounts, statements and imported transactions; import does not equal posting",
    bankRules: "Create, reanalyze and review rules before posting transactions to accounts",
    reconciliation: "Review bank-to-ledger matches; reconciliation does not post an entry",
    movementSummary: "Review movements and balances by period and account without changing records",
    reports: "Financial and reconciliation reports; they may be partial when work remains",
    export: "Export information for the selected company and period; records are unchanged",
    entityManagement: "People, businesses and confirmed relationships; review pending entities",
    settings: "Company preferences, users, permissions, backups and AI",
    aiAssistantTooltip: "Query data and prepare proposals with the active AI; does not post automatically",
    logoutTooltip: 'Log out and exit the system',
  },
  userProfile: {
    title: 'User Profile',
    description: 'Manage your personal data, contact information, and US tax address.',
    profilePhoto: 'Profile Photo',
    changePhoto: 'Change',
    deletePhoto: 'Delete photo',
    photoFormats: 'PNG, JPG or SVG. Maximum 1MB.',
    firstName: 'First Name',
    lastName: 'Last Name',
    emailNotEditable: 'Email (Not editable)',
    phone: 'Phone',
    addressStreet: 'Address (Street & Number)',
    addressSearchPlaceholder: 'Search US address...',
    addressSuite: 'Suite / Apt / Unit (Optional)',
    city: 'City',
    state: 'State',
    selectState: 'Select State',
    zipCode: 'Zip Code (ZIP Code)',
    fullName: 'Full Name',
    email: 'Email',
    registeredTaxAddress: 'Registered Tax Address (US)',
    noAddressRegistered: 'No address registered',
    invalidAddress: 'Invalid address data.',
  },
  audit: {
    loadMatchesFailed: 'Failed to search for matches for this transaction',
    linkSuccess: 'Accounting transaction linked successfully',
    loadJournalFailed: 'Failed to load journal entries',
  },
  apiErrors: {
    fiscalPeriods: {
      missingFields: 'Missing required fields',
      overlap: 'Overlap with existing periods',
      duplicateName: 'Duplicate period name',
      conflict: 'Period conflict or duplicate name',
    },
    import: {
      noFile: 'No file uploaded. Provide a "file" field.',
      tooLarge: 'File too large. Maximum size is 10 MB.',
    },
    accountingFlow: {
      datesRequired: 'startDate and endDate parameters are required in YYYY-MM-DD format',
      invalidDates: 'Invalid dates. Use YYYY-MM-DD format',
    },
  },
  // S3 — stable machine codes for the top user-facing flows (import, backup,
  // fiscal, auth). The key is the code, not the language: `src/i18n/errors.ts`
  // resolves `errors.<CODE>` in the selected locale and shows the server
  // message verbatim when the code is not listed here.
  errors: {
    FISCAL_PERIOD_LOCKED:
      'This fiscal period is locked, so no entries can be recorded in it. Reopen the period or choose another date.',
    FISCAL_DATE_INVALID:
      'The movement date is not valid. Check the format (YYYY-MM-DD) and try again.',
    IMPORT_TIMEOUT:
      'The import took longer than allowed and nothing was saved. Split the file into smaller parts and try again.',
    IMPORT_TOO_LARGE: 'The file is too large. The maximum size per file is 10 MB.',
    IMPORT_TOO_MANY_FILES:
      'No more than 10 files can be imported in a single request. Split them into smaller batches.',
    IMPORT_NO_FILE: 'No file was uploaded. Attach a bank statement (.csv, .ofx, .qfx or .pdf) and try again.',
    CONFLICT: 'A record already exists for that period. Delete the previous one or use a different period.',
    AI_CONFIG_MISSING: 'Configure AI to interpret this document.',
    AI_CONFIG_UNAVAILABLE:
      'The AI configuration could not be read. Check the configuration or contact your administrator.',
    AI_PROVIDER_UNAVAILABLE:
      'The AI provider could not complete the reading. Check the connection, the account and the model before retrying.',
    DATABASE_ERROR: 'The change could not be saved to the database. Review the data and try again.',
    // S8 — the database is unavailable (outage/overload), not the data: retryable.
    DATABASE_UNAVAILABLE: 'The database is not available right now. Try again in a few seconds.',
    FORBIDDEN: 'You do not have permission to perform this action.',
    UNAUTHORIZED: 'Invalid email or password',
    RATE_LIMIT_EXCEEDED: 'Too many sign-in attempts. Try again later.',
    VOID_REASON_REQUIRED: 'Enter the void reason: between 5 and 500 characters.',
    RECOVERY_PASSWORD_REQUIRED:
      'The recovery password is required and must be at least 8 characters long.',
    // Portable recovery (S2/S3/S15): every refusal states the action that
    // unblocks it. `RECOVERY_PASSWORD_MISMATCH` is deliberately NOT listed here:
    // the source-owner export flow answers a genuinely password-only mismatch
    // with the same code, so its multi-input guidance stays in `BootstrapPage`.
    RECOVERY_TOKEN_EXPIRED:
      'The confirmation code has expired. Request a new one to continue with the recovery.',
    RECOVERY_TOKEN_USED:
      'That confirmation code was already used. Request a new one: every recovery needs a different code.',
    RECOVERY_TOO_MANY_ATTEMPTS:
      'Too many attempts with this file. Wait a few minutes and try again.',
    RECOVERY_MAIL_UNAVAILABLE:
      'The confirmation email could not be sent. Check the configured mail channel and try again: without that code nothing is recovered.',
    RECOVERY_FILE_UNSUPPORTED:
      'This file cannot be read as a valid encrypted backup. Check that it is the complete file you downloaded and try again.',
    RECOVERY_FORMAT_UNSUPPORTED:
      'This backup was created with an older format. Export a new encrypted backup from the source system and use that file.',
    RECOVERY_CHALLENGE_ROTATED:
      'Another recovery request replaced this code. Request a new one.',
    RECOVERY_IDENTITY_REQUIRED:
      'Some data needed to open the backup is missing: enter the owner email, the exact company name and the owner password.',
    RECOVERY_COMPANY_MISMATCH:
      'The company name does not match the one recorded in the backup. Type it exactly as it appears in the source system.',
    RECOVERY_OWNER_UNAVAILABLE:
      'This backup does not prove a super administrator owner with a verified email, so no recovery code can be sent.',
    RECOVERY_IN_PROGRESS:
      'Another recovery is already running on this installation. Wait for it to finish.',
    // S4: the local account already exists with a DIFFERENT password. Signing in
    // to it changes nothing; what unblocks the case is that both passwords match.
    RECOVERY_LOCAL_ACCOUNT_LOGIN_REQUIRED:
      'This installation already has a local account with the owner email and its password differs from the one that opens this backup. Recovery needs BOTH to be the same password: sign in to the local account, change it to the password that opens the backup and start the recovery again. Nothing was changed.',
    INTERNAL_SERVER_ERROR:
      'An unexpected error occurred. Try again; if the problem persists, contact your administrator.',
  },
  adminUsers: {
    passwordChangeWarning: 'If you save the new password, you will be signed out and need to sign in again.',
    passwordUpdatedTitle: 'Password updated',
    passwordUpdatedLoginNotice: 'Your password was changed successfully. For security, you have been signed out. Sign in again with your email address and new password.',
    title: 'Global Users',
    subtitle: 'Complete administration and access control of the AccountExpress system.',
    createBtn: 'Create User',
    searchPlaceholder: 'Search users by name or email...',
    loading: 'Loading users directory...',
    noUsers: 'No users found.',
    roleSuperAdmin: 'Super Admin',
    roleCompanyAdmin: 'Company Admin',
    roleUser: 'User',
    statusActive: 'Active',
    statusSuspended: 'Suspended',
    registeredDate: 'Registered:',
    editTitle: 'Edit User',
    newTitle: 'New User',
    labelFirstName: 'First Name *',
    labelLastName: 'Last Name *',
    labelEmail: 'Contact Email *',
    labelPassword: 'Password',
    confirmPassword: 'Confirm password',
    passwordMismatch: 'Passwords do not match.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    showConfirmation: 'Show password confirmation',
    hideConfirmation: 'Hide password confirmation',
    passwordHint: '(leave blank to keep current)',
    labelRole: 'System Role',
    labelActive: 'Active User',
    cancelBtn: 'Cancel',
    saveBtn: 'Save User',
    savingBtn: 'Saving...',
    deleteTitle: 'Warning: Delete User',
    deleteConfirm: 'Are you sure you want to permanently delete the user "{name}"?',
    deleteWarning:
      'This action will revoke all their company accesses. This operation is irreversible.',
    deleteBtn: 'Yes, Delete User',
    deleteBlockedTitle: 'This user cannot be deleted',
    lastSuperAdminMessage: 'Deleting this user would leave one or more companies without their last active superadmin. Another active superadmin with enabled access must be available to administer those companies first.',
    deleteNoChanges: 'No changes were made.',
    deleteFailedTitle: 'The user could not be deleted',
    deleteFailedMessage: 'The request could not be completed. Check your connection and permissions before trying again.',
    acknowledgeBtn: 'Understood',
    deletingBtn: 'Deleting...',
    placeholderFirstName: 'First name',
    placeholderLastName: 'Last name',
    placeholderEmail: 'email@example.com',
    placeholderPassword: 'Password',
  },
  adminCompanies: {
    title: 'Global Companies',
    subtitle: 'Centralized administration and entity isolation in AccountExpress.',
    createBtn: 'Create Company',
    searchPlaceholder: 'Search company by name or EIN/Tax ID...',
    loading: 'Loading companies catalog...',
    noCompanies: 'No companies found.',
    restoreBackupTitle: 'Restore from backup',
    restoreBackupDesc:
      'Recovers a company from an encrypted owner backup file. The backup company is created when it does not exist yet; when it already exists, its data is restored from Settings → System backups.',
    restoreBackupZeroHint:
      'This system has no companies yet: you can recover the information from an owner backup.',
    restoreOwnerEmailLabel: 'Owner email registered in the backup',
    restoreCompanyNameLabel: 'Company name exactly as it was in the backup',
    restoreOwnerPasswordLabel: 'Owner password',
    restoreSendCode: 'Send confirmation code',
    restoreCodeLabel: 'Code received by email',
    restoreConfirm: 'Restore the company from this file',
    restoreCodeSent: 'We sent a code to the owner email registered in the backup.',
    restoreSuccess: 'Company restored from the backup',
    restoreFailed: 'The owner backup could not be restored',
    restoreCredentialsInvalid:
      'The backup could not be opened. Check the owner email, the company name as recorded in the backup, and the original password. If these details are correct, the file may be incomplete or damaged.',
    restoreIdentityMismatch:
      'The signed-in session is not the owner recorded in this backup. Sign in with that email and try again.',
    restoreCompanyExists:
      'This system already has that company. Restore its data from Settings → System backups instead of adding it again.',
    restoreFileUnsupported: 'The selected file is not an encrypted owner recovery backup.',
    statusActive: 'Active',
    statusInactive: 'Inactive',
    createdDate: 'Created:',
    editTitle: 'Edit Company',
    newTitle: 'New Company',
    labelLegalName: 'Legal Name *',
    labelTaxId: 'EIN / Tax ID',
    labelEmail: 'Contact Email',
    labelPhone: 'Phone',
    labelAddress: 'Physical Address',
    labelActive: 'Active Company',
    cancelBtn: 'Cancel',
    saveBtn: 'Save Company',
    savingBtn: 'Saving...',
    deleteTitle: 'Warning: Delete Company',
    deleteConfirm: 'Are you sure you want to permanently delete the company "{name}"?',
    deleteWarning:
      'This action will purge all catalogs if it is safe to do so. This operation is irreversible.',
    deleteBtn: 'Yes, Delete Company',
    deletingBtn: 'Deleting...',
    placeholderLegalName: 'e.g. AccountExpress Inc.',
    placeholderTaxId: 'e.g. 12-3456789',
    placeholderEmail: 'e.g. admin@company.com',
    placeholderPhone: 'e.g. +1 555-0199',
    placeholderAddress: 'e.g. 123 Main Street',
  },
  adminAuditLogs: {
    title: 'Audit Trail',
    subtitle:
      'Global register of administrative actions and integrity of the AccountExpress system.',
    searchPlaceholder: 'Search logs by action, entity, user or company...',
    loading: 'Loading audit trail...',
    noLogs: 'No audit logs found.',
    thTimestamp: 'Date & Time',
    thUser: 'User',
    thAction: 'Action / Module',
    thCompany: 'Company',
    thDetails: 'Details',
    systemAnonymous: 'System / Anonymous',
    entityLabel: 'Entity:',
  },
  reasoning: {
    entityContextHigh: 'Classified as {role} because previous context exists for this entity (confidence: {confidence}%).',
    entityContextMedium: 'Classified as {role} based on previous context, without assigned GL account (confidence: {confidence}%).',
    heuristicMatch: 'Classified as {role} because it matches the known pattern \'{matchedKeyword}\' (confidence: {confidence}%).',
    aiSuggestion: 'Classified as {role} based on intelligent assistant analysis (confidence: {confidence}%).',
    sinClasificar: 'Could not classify with certainty. Reasons: {reasons}. Manual review required.',
    uncertaintyNoContext: 'No previous context exists for this entity',
    uncertaintyNoHeuristic: 'User description does not match known patterns',
    uncertaintyNoAI: 'Intelligent assistant could not determine classification',
    allLowConfidence: 'All signals have low confidence',
  },
  bootstrap: {
    title: 'Empty system detected',
    subtitle: 'The database is empty. Choose how to initialize the system:',
    startFresh: 'Start from scratch',
    startFreshDesc: 'Create a new user and company to start fresh.',
    restoreBackup: 'Restore from backup',
    restoreBackupDesc: 'Load a previous backup to restore all data.',
    selectFile: 'Select backup file',
    restoring: 'Restoring system...',
    restoreSuccess: 'System restored successfully',
    restoreFailed: 'Failed to restore system',
    dbNotEmpty: 'System already has data. Cannot restore from backup.',
    invalidFile: 'Invalid file. Select a valid AccountExpress backup.',
    recoveryPasswordLabel: 'Recovery password',
    recoveryPasswordPlaceholder: 'At least 8 characters',
    recoveryPasswordHint:
      'Choose the password you will use to sign in as the owner of the restored system. It is not stored in the backup.',
    recoveryPasswordTooShort: 'The recovery password must be at least 8 characters long.',
    overwriteWarning:
      'This will permanently replace ALL current data. This action cannot be undone.',
    restoredRecords: 'records restored',
    ownerPasswordLabel: 'Owner password in the backup',
    ownerPasswordHint:
      'This is the original super administrator password, the same one used on the source machine. It is never stored in the backup.',
    ownerEmailLabel: 'Owner email in the backup',
    ownerEmailPlaceholder: 'superadmin@yourcompany.com',
    ownerEmailHint:
      'The email of the super administrator who created the backup. Together with the password and the company name it unlocks the encrypted file.',
    ownerEmailRequired: 'Type the owner email recorded in the backup.',
    companyNameLabel: 'Company name',
    companyNamePlaceholder: 'Exactly as it was loaded in the backup',
    companyNameHint:
      'Type the exact company name from the backup: it confirms you are the same owner of the same company.',
    companyNameRequired: 'Type the company name to continue.',
    // S20 — recovery-form copy only. The API code is `RECOVERY_PASSWORD_MISMATCH`
    // (legacy compatibility name), but that code is ALSO returned by the
    // source-owner export flow, where the password really is the only failing
    // input. It is therefore NOT an `errors.<CODE>` entry: `BootstrapPage` maps
    // it to this context key, and every other surface keeps the shared
    // translator's fallback to the server message.
    recoveryCredentialMismatch:
      'The backup file could not be opened. The owner password, the owner email, the exact company name recorded in the backup and the integrity of the file (complete and unmodified) must all match. The file is encrypted, so the specific input that failed cannot be identified: check all three values and, if the file is damaged, download the backup again.',
    sendToken: 'Send code to the owner email',
    tokenLabel: 'Confirmation code',
    tokenPlaceholder: 'Code received by email',
    tokenHint:
      'A single-use code was sent to the owner email recorded in the backup. It expires in 15 minutes.',
    tokenRequired: 'Enter the code the owner received.',
    ownerUnavailable:
      'This backup does not prove a super administrator owner with a verified email, so no recovery code can be sent.',
    retainedHistoryUnverified:
      'This installation keeps audit history that cannot be certified with this key or with the recovery archive. Nothing was restored.',
    tokenSent: 'Code sent',
    tokenSentDesc: 'Check the owner email to complete the recovery.',
    completeRestore: 'Complete recovery',
  },
  superAdmin: {
    superAdmin: 'Super Admin',
    dashboard: 'Control Panel',
    companies: 'Global Companies',
    users: 'Global Users',
    logs: 'Audit Logs',
    selectCompany: 'Select Company',
    mainDashboardTitle: 'Main Control Panel',
    manageCompaniesTitle: 'Company Management',
    companyDetailTitle: 'Company Details',
    manageUsersTitle: 'User Management',
    logsTitle: 'System Audit Logs',
    roleSuperAdmin: 'Super Administrator',
    authorizedAccess: 'Authorized Access',
    welcomeBack: 'Welcome back, {name}!',
    heroDesc:
      'This is your global control center. From here you can securely monitor all registered companies, manage user accounts, and review system audit logs.',
    totalCompanies: 'Total Companies',
    totalCompaniesDesc: 'Registered in the system',
    globalUsers: 'Global Users',
    globalUsersDesc: 'Administrators and operators',
    auditLogs: 'Audit Logs',
    auditLogsDesc: 'Activity logs',
    serverLoad: 'Server Load',
    serverLoadDesc: 'Consumed resources',
    companiesCardTitle: 'Companies',
    companiesCardDesc: 'Create, edit, deactivate, or delete companies permanently.',
    usersCardTitle: 'Users',
    usersCardDesc: 'Manage access and roles for super admins and company operators.',
    logsCardTitle: 'Audit Log',
    logsCardDesc: 'Review the detailed history of system actions and operations.',
    manageBtn: 'Manage',
  },
};

export default en;

export type TranslationKeys = typeof en;
