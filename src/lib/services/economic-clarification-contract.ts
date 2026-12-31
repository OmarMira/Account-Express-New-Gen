import { hasCapability, type CompanyCapabilityContext } from './company-capabilities';
export type EconomicClarificationKey = 'missing_purpose' | 'owner_disposition' | 'recognition_basis' | 'financing_breakdown' | 'split_required';
export {receiptBases,receiptBasisLabels,type ReceiptBasis} from '@/lib/constants/bank-receipt-basis';
export type ClarificationAnswerKind = 'detail' | 'evidence_availability' | 'receipt_basis';
type Question = { requires: readonly string[]; answerKind: ClarificationAnswerKind; es: string; en: string };
export const economicClarificationQuestions: Record<EconomicClarificationKey, Question> = {
  missing_purpose: { answerKind:'detail', requires:['bank_rules.review'], es:'¿A qué corresponden estos movimientos? Explicá qué pagó o cobró la empresa.', en:'What were these transactions for? Explain what the company paid or received.' },
  owner_disposition: { answerKind:'detail', requires:['bank_rules.review'], es:'¿Este dinero fue un retiro definitivo de los socios o un adelanto que tienen que devolver a la empresa? Indicá quién debe devolverlo, si corresponde.', en:'Was this a permanent owner withdrawal or an advance the owners must repay to the company? State who must repay it, if applicable.' },
  recognition_basis: { answerKind:'receipt_basis', requires:['journal.read','obligations.read','bank_rules.review'], es:'¿El cobro corresponde a un ingreso por un servicio ya prestado, a un anticipo por un servicio futuro o a la cancelación de un saldo por cobrar previamente contabilizado?', en:'Was this receipt income for services already provided, an advance for future services, or settlement of a previously recorded receivable balance?' },
  financing_breakdown: { answerKind:'evidence_availability', requires:['bank_rules.review'], es:'¿Tenés el desglose verificable de capital, intereses y otros cargos de cada cuota? Indicá los importes o el documento que los demuestra.', en:'Do you have a verifiable breakdown of principal, interest and other charges for each installment? Give the amounts or supporting document.' },
  split_required: { answerKind:'detail', requires:['bank_rules.review'], es:'¿Qué conceptos distintos componen estos movimientos y cuál es el importe de cada uno? Indicá un desglose verificable.', en:'What distinct purposes make up these transactions and what amount belongs to each? Provide a verifiable breakdown.' },
};
export function availableClarification(context:CompanyCapabilityContext,key:EconomicClarificationKey):boolean{
  return economicClarificationQuestions[key].requires.every(feature=>hasCapability(context,feature));
}

/** Only a question that asks whether evidence is available permits a negative
 * availability answer. A missing fact never establishes a posting treatment. */
export function clarificationKeyForQuestion(question:string):EconomicClarificationKey|undefined {
  return (Object.keys(economicClarificationQuestions) as EconomicClarificationKey[]).find(key=>
    [economicClarificationQuestions[key].es,economicClarificationQuestions[key].en].includes(question.trim()));
}
export function isEvidenceAvailabilityQuestion(question:string):boolean {
  const key=clarificationKeyForQuestion(question);
  return key!==undefined&&economicClarificationQuestions[key].answerKind==='evidence_availability';
}
export function isEvidenceUnavailableAnswer(key:EconomicClarificationKey|undefined, normalized:string):boolean {
  return Boolean(key&&economicClarificationQuestions[key].answerKind==='evidence_availability'&&
    /^(?:no|nope|negativo|negative|no tengo|no lo tengo|no dispongo|no disponible|not available|i don t have it|i do not have it)$/.test(normalized));
}
