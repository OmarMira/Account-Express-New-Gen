export const receiptBases = ['earned_service','advance','recorded_receivable','unknown'] as const;
export type ReceiptBasis = typeof receiptBases[number];
export const receiptBasisLabels: Record<ReceiptBasis, {es:string;en:string}> = {
 earned_service:{es:'Ingreso por un servicio ya prestado',en:'Income for a service already provided'},
 advance:{es:'Anticipo por un servicio futuro',en:'Advance for a future service'},
 recorded_receivable:{es:'Cancelación de un saldo por cobrar ya contabilizado',en:'Settlement of a previously recorded receivable'},
 unknown:{es:'No lo sé / requiere revisión',en:'I do not know / requires review'},
};
