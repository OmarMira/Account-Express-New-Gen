'use client';
import {useEffect,useState} from 'react';
import { Button } from '@/components/ui/button';
import { useLanguageStore } from '@/store/language-store';
import type { PostingReview } from '@/lib/services/bank-rule-posting-review';
export function PostingReviewPanel({review,onReviewRule,onPreviewSelected,onPreviewMovements}:{review:PostingReview;onReviewRule:(id:string,locked:boolean)=>void;onPreviewSelected?:(ids:string[])=>void;onPreviewMovements?:(ids:string[])=>void}){
 const t=useLanguageStore(s=>s.t);
 const ruleIds=[...new Set(review.rows.map(row=>row.ruleId))];
 const readyIds=ruleIds.filter(id=>review.rows.every(row=>row.ruleId!==id||row.reasons.length===0));
 const [selected,setSelected]=useState<string[]>(readyIds);
 useEffect(()=>{setSelected([...new Set(review.rows.filter(row=>review.rows.every(other=>other.ruleId!==row.ruleId||other.reasons.length===0)).map(row=>row.ruleId))])},[review.snapshot,review.rows]);
 const toggle=(id:string)=>setSelected(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
 const movementIds=[...new Set(review.rows.flatMap(row=>row.transactionIds))];
 const readyMovements=()=>[...new Set(review.rows.filter(row=>row.reasons.length===0).flatMap(row=>row.transactionIds))];
 const [selectedMovements,setSelectedMovements]=useState<string[]>(readyMovements);
 useEffect(()=>{setSelectedMovements([...new Set(review.rows.filter(row=>row.reasons.length===0).flatMap(row=>row.transactionIds))]);},[review.snapshot,review.rows]);
 const toggleMovement=(id:string)=>setSelectedMovements(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
 return <section className="space-y-3" data-context-help="rules.postingReview" data-testid="posting-review">
  <div className={'rounded-lg border p-3 text-sm '+(review.blocked?'border-amber-500/60 bg-amber-500/10':'border-emerald-500/60 bg-emerald-500/10')}>
    <strong>{t(review.blocked?'bankRules.postingReview.blocked':'bankRules.postingReview.ready')}</strong>
    <p>{t('bankRules.postingReview.description')}</p>
  </div>
  <div className="max-h-[48vh] overflow-y-auto space-y-2 pr-1">
   {review.rows.map(row=><article key={row.ruleId+':'+row.direction} className={'rounded-md border p-3 space-y-2 text-sm '+(row.reasons.length?'border-amber-500/50':'border-emerald-500/50')}>
    <div className="flex flex-wrap justify-between gap-2 font-medium"><span className="flex items-center gap-2">{!onPreviewMovements&&onPreviewSelected&&review.rows.find(r=>r.ruleId===row.ruleId)===row&&<input type="checkbox" aria-label={row.ruleName} checked={selected.includes(row.ruleId)} disabled={!readyIds.includes(row.ruleId)} onChange={()=>toggle(row.ruleId)}/>}{row.ruleName}</span><span>{t('bankRules.audit.'+row.direction)} · {row.transactionIds.length}</span></div>
    <p className="font-medium text-xs">{t(row.postingMode==='classify_only'?'bankRules.postingReview.classifyOnly':'bankRules.postingReview.createEntry')}</p>
    <p>{t('bankRules.assignToAccount')}: {row.account?row.account.code+' · '+row.account.name:t('bankRules.audit.no_account')}</p>
    {row.reasons.length>0&&<ul className="list-disc pl-5 text-amber-700 dark:text-amber-200">{row.reasons.map(reason=><li key={reason}>{t(reason==='movement_breakdown_required'||reason==='rule_not_postable'||reason==='already_assigned'||reason==='bank_counterparty_same'||reason==='fiscal_period_locked'?'bankRules.postingReview.'+reason:'bankRules.audit.'+reason)}</li>)}</ul>}
    <details open={onPreviewMovements&&row.reasons.length>0?true:undefined}><summary data-context-help="rules.postingMovements" className="cursor-pointer font-medium">{t('bankRules.postingReview.movements')}</summary>
     <ul className="mt-2 space-y-1">{row.movements.map(m=><li key={m.id} className="flex justify-between gap-2 border-t pt-1"><span className="flex items-center gap-2">{onPreviewMovements&&<input type="checkbox" aria-label={t('bankRules.postingReview.selectMovement')+': '+m.description} checked={selectedMovements.includes(m.id)} onChange={()=>toggleMovement(m.id)}/>}{m.date} · {m.description}</span><span className="shrink-0 tabular-nums">{m.amount.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span></li>)}</ul>
    </details>
    {row.reasons.some(reason=>reason!=='fiscal_period_locked')&&<Button type="button" variant="link" className="h-auto p-0" data-context-help="rules.reviewRule" onClick={()=>onReviewRule(row.ruleId,row.historicalUse)}>{t(row.historicalUse?'bankRules.postingReview.viewUsedRule':'bankRules.postingReview.reviewRule')}</Button>}
    {row.historicalUse&&<p className="text-xs text-muted-foreground">{t('bankRules.postingReview.historicalLocked')}</p>}
   </article>)}
  </div>
  {onPreviewMovements&&selectedMovements.length!==movementIds.length&&<Button type="button" variant="outline" disabled={!selectedMovements.length} onClick={()=>onPreviewMovements(selectedMovements)}>{t('bankRules.postingReview.previewSelectedMovements')} ({selectedMovements.length})</Button>}
  {!onPreviewMovements&&onPreviewSelected&&selected.length!==ruleIds.length&&<Button type="button" variant="outline" disabled={!selected.length} onClick={()=>onPreviewSelected(selected)}>{t('bankRules.postingReview.previewSelected')} ({selected.length})</Button>}
 </section>;
}
