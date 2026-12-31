export const receiptBases = ['earned_service','advance','recorded_receivable','unknown'] as const;
export type ReceiptBasis = typeof receiptBases[number];
export const receiptBasisLabels: Record<ReceiptBasis, {es:string;en:string}> = {
 earned_service:{es:'Ingreso por un servicio ya prestado',en:'Income for a service already provided'},
 advance:{es:'Anticipo por un servicio futuro',en:'Advance for a future service'},
 recorded_receivable:{es:'Cancelación de un saldo por cobrar ya contabilizado',en:'Settlement of a previously recorded receivable'},
 unknown:{es:'No lo sé / requiere revisión',en:'I do not know / requires review'},
};

// Structured operator statement, separate from the economic label. The server
// attaches the exact movement IDs; a client cannot grant future coverage.
export type ReceiptFacts = { providedOn:string; serviceDescription:string; notPreviouslyRecognized:true; correctsPriorPurpose:true };
export type ReceiptProof = ReceiptFacts & { movementIds:string[];purposeHash:string };
export function validReceiptDate(value:string):boolean {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00.000Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
