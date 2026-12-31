import {expect,it} from 'vitest';
import {hasLiteralAmountEvidence,parseE5PreviewRows} from '@/lib/services/e5-lab-preview';
const text='Principal $100.00; interest $20.00';
const model={status:'review',hypotheses:['loan_principal','loan_interest'],extraction:{status:'candidate',write:false,parts:[{purpose:'loan_principal',cents:10000,quote:'Principal $100.00'},{purpose:'loan_interest',cents:2000,quote:'interest $20.00'}]}};
it('identifies actual literal money but never treats a reference number as a verified split',()=>{expect(hasLiteralAmountEvidence(text)).toBe(true);expect(hasLiteralAmountEvidence('Principal and interest ref 100200')).toBe(false)});
it('allows a locally proposed split only when actual quotes match and totals reconcile',()=>{expect(parseE5PreviewRows([model],[text],'en',12000).parts.map(p=>p.cents)).toEqual([10000,2000]);expect(parseE5PreviewRows([model],[text],'en',11999).parts).toEqual([])});
it('rejects invented amount quotes even when model cents happen to add up',()=>{expect(parseE5PreviewRows([model],['Principal and interest reference 100200'],'en',12000).parts).toEqual([])});
