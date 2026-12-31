import { normalizePreviewQuestion } from './owner-account-evidence';

export const acquisitionPaymentQuestion=(locale: 'es'|'en') => locale==='es'
  ? '\u00bfEs una cuota de una financiaci\u00f3n o una compra pagada directamente? (Respond\u00e9 deuda o compra directa)'
  : 'Is this an installment on financing or an asset paid for directly? (Answer debt or cash purchase)';

export function readExplicitOperatorPurpose(confirmedTurns: readonly {answer:string}[]){
  return confirmedTurns.map(turn => normalizePreviewQuestion(turn.answer))
      .filter(text => text.length >= 5 && !/^(?:si|yes|correcto|correct|exacto|exactly|asi es|es correcto|afirmativo|no|distintos|different)$/.test(text));
}

export function readConfirmedAssetAcquisition(confirmedTurns: readonly {answer:string;question:string}[], locale:'es'|'en'){
  const explicitOperatorPurpose = readExplicitOperatorPurpose(confirmedTurns);
    const assetPurchase = [...explicitOperatorPurpose].reverse().find(text =>
      /\b(?:adquisicion|adquirir|compra|comprar|purchase|acquisition|buying)\b/.test(text) &&
      /\b(?:vehiculo|vehiculos|vehicle|vehicles|automovil|auto|car|equipment|equipo|equipos|maquinaria|machinery|inmueble|property|building)\b/.test(text) &&
      /\b(?:empresa|negocio|company|business)\b/.test(text) &&
      !/\b(?:no es|no fue|no se|no estoy seguro|not sure|not a|maybe|quizas|en nombre de|por cuenta de|on behalf of)\b/.test(text));
  if(!assetPurchase)return null;
  const question=acquisitionPaymentQuestion(locale);
  const answer = [...confirmedTurns].reverse().find(turn =>
        normalizePreviewQuestion(turn.question) === normalizePreviewQuestion(question));
      const selected = normalizePreviewQuestion(answer?.answer ?? '');
      const installment = explicitOperatorPurpose.some(fact =>
        /\b(?:cuotas?|installments?|financiacion|financiamiento|financing|prestamo|loan)\b/.test(fact) &&
        !/\b(?:no es|no son|no fue|sin financiacion|not a|not an|no financing)\b/.test(fact));
      // A payment in installments towards an acquired company asset is a
      // liability repayment candidate, even when the liability is not yet
      // entered in this ledger. An empty ledger cannot prove a cash purchase.
      const debt = /^(?:deuda|debito de deuda|prestamo|debt|loan|si|yes)$/.test(selected) || (!answer && installment);
      const purchase = /^(?:compra directa|compra al contado|contado|cash purchase|paid in full|compra nueva|new purchase)$/.test(selected) ||
        (!answer && !installment && explicitOperatorPurpose.some(fact =>
          /\b(?:al contado|pago completo|pagado en su totalidad|cash purchase|paid in full)\b/.test(fact)));
  return {assetPurchase,answer,debt,purchase,question};
}

// Preserve the distinction between purpose and prior recording.
export function asksPriorReceivable(question: string) {
  return /\b(?:cuentas? por cobrar|accounts? receivable|facturas?.{0,45}(?:registrad[ao]s?|contabilizad[ao]s?)|(?:already|previously).{0,35}(?:recorded|booked)|ya.{0,35}(?:registrad[ao]s?|contabilizad[ao]s?))\b/.test(normalizePreviewQuestion(question));
}
