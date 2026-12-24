# Private bank statement corpus (optional local regression)

Original bank statements contain private banking information and are deliberately excluded from version control.
The automated suite uses deterministic fictional PDFs generated in memory by ../synthetic-boa.ts, including multi-page geometry, dated transactions, references, credits/debits and balanced totals.
The optional authorized local corpus can only run with RUN_BANK_PDF_CORPUS=1 and files already available locally; it is not a requirement for a clean clone or CI. Never commit real bank statements.