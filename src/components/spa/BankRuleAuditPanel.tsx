'use client';
import { useEffect,useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import {useCompanyDates} from '@/hooks/use-company-dates';
import { useLanguageStore } from '@/store/language-store';
import {reviewWorkflow,type RuleReviewStage} from '@/lib/services/bank-rule-review-workflow';
import {receiptBases,receiptBasisLabels,type ReceiptBasis} from '@/lib/constants/bank-receipt-basis';
import type { BankRuleAuditRow } from '@/lib/services/bank-rule-audit';
import type { IntentRecoveryReview } from '@/lib/services/bank-rule-intent-recovery';
import { ShieldCheck,Loader2,CheckCircle2,AlertTriangle,XCircle,Pencil } from 'lucide-react';

// Presentation only: distinguish the economic result, formal checks and pending metadata.
const tone = {
  supported: {card:'border-emerald-600/50 bg-emerald-50 text-emerald-800 dark:border-emerald-500/60 dark:bg-emerald-500/15 dark:text-emerald-200',row:'border-emerald-500/50 border-l-4 border-l-emerald-500 bg-emerald-50/60 dark:bg-emerald-500/5',Icon:CheckCircle2},
  review: {card:'border-amber-600/50 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-500/15 dark:text-amber-200',row:'border-amber-500/50 border-l-4 border-l-amber-500 bg-amber-50/60 dark:bg-amber-500/5',Icon:AlertTriangle},
  conflict: {card:'border-red-600/50 bg-red-50 text-red-800 dark:border-red-400/60 dark:bg-red-500/15 dark:text-red-200',row:'border-red-500/50 border-l-4 border-l-red-500 bg-red-50/60 dark:bg-red-500/5',Icon:XCircle},
} as const;
const metadataTone='border-sky-500/50 bg-sky-50 text-sky-800 dark:border-sky-400/50 dark:bg-sky-500/15 dark:text-sky-200';
const formalRisk=new Set(['invalid_conditions','invalid_account_or_direction','invalid_bank_scope','intent_direction']);
const formalReview=new Set(['assigned_mismatch','overlap','no_matches']);
function formalStatus(row:BankRuleAuditRow){
  return row.findings.some(f=>formalRisk.has(f))?'conflict':row.findings.some(f=>formalReview.has(f))?'review':'supported';
}

export function BankRuleAuditPanel({companyId,selectedIds=[],onReviewRule,resumeReview=0,onOpenJournal}:{companyId:string;selectedIds?:readonly string[];onReviewRule?:(ruleId:string)=>boolean;resumeReview?:number;onOpenJournal?:()=>void}){
 const t=useLanguageStore(s=>s.t);
 const language=useLanguageStore(s=>s.language);
 const {formatAccountingDate}=useCompanyDates();
 const displayAmount=(amount:number,currency?:string)=>{const locale=language==='es'?'es':'en';try{return currency?new Intl.NumberFormat(locale,{style:'currency',currency}).format(amount):new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}).format(amount)}catch{return String(amount)+' '+(currency??'')}};
 const [open,setOpen]=useState(false);
 const [scope,setScope]=useState<string[]>([]);
 const [rows,setRows]=useState<BankRuleAuditRow[]|null>(null);
 const [error,setError]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [intentReview,setIntentReview]=useState<IntentRecoveryReview|null>(null);
 const [intentBusy,setIntentBusy]=useState(false);
 const [intentMessage,setIntentMessage]=useState<string|null>(null);
 const [intentError,setIntentError]=useState(false);
 const [editor,setEditor]=useState<{ruleId:string;ref:string;answer:string;original?:string;basisQuestion?:boolean;receiptBasis?:ReceiptBasis;originalBasis?:ReceiptBasis;reuseForRule?:boolean;providedOn?:string;serviceDescription?:string;correctsPriorPurpose?:boolean}|null>(null);
 const [clarificationBusy,setClarificationBusy]=useState(false);
 const [clarificationMessage,setClarificationMessage]=useState<{ruleId:string;text:string;retry?:boolean;error?:boolean;saved?:boolean}|null>(null);
 async function reanalyzeOne(ruleId:string){
   const response=await fetch('/api/bank-rules/audit?companyId='+encodeURIComponent(companyId),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ruleIds:[ruleId]})});
   if(!response.ok)throw Error('reanalysis');
   const {data}=await response.json();
   if(!Array.isArray(data)||data.length!==1||data[0].id!==ruleId)throw Error('reanalysis');
   setRows(previous=>previous?.map(r=>r.id===ruleId?data[0]:r)??null);
   return data[0] as BankRuleAuditRow;
 }
 const receiptFactsIncomplete=editor?.receiptBasis==='earned_service'&&Boolean(editor.providedOn||editor.serviceDescription||editor.correctsPriorPurpose)&&(!editor.providedOn||!editor.serviceDescription?.trim()||!editor.correctsPriorPurpose);
 async function saveClarification(){
   if(!editor||clarificationBusy||intentBusy||!editor.answer.trim()||receiptFactsIncomplete)return;
   const {ruleId,ref,answer,original,receiptBasis,originalBasis,reuseForRule,providedOn,serviceDescription,correctsPriorPurpose}=editor;
   const receiptFacts=receiptBasis==='earned_service'&&providedOn&&serviceDescription?.trim()&&correctsPriorPurpose?{providedOn,serviceDescription:serviceDescription.trim(),notPreviouslyRecognized:true,correctsPriorPurpose:true}:undefined;
   setClarificationBusy(true);setClarificationMessage(null);setIntentReview(null);setIntentMessage(null);
   try{
     if(original!==undefined&&original.trim()===answer.trim()&&receiptBasis===originalBasis&&!reuseForRule&&!receiptFacts){
       const row=await reanalyzeOne(ruleId);setEditor(null);
       setClarificationMessage({ruleId,text:t('bankRules.audit.workflow_refreshed_'+reviewWorkflow(row).stage)});
       return;
     }
     const response=await fetch('/api/bank-rules/clarification-correction?companyId='+encodeURIComponent(companyId),{method:'POST',headers:{'Content-Type':'application/json','x-locale':language==='en'?'en':'es'},body:JSON.stringify({ruleId,editRef:ref,answer:answer.trim(),confirmed:true,...(receiptBasis?{receiptBasis}:{}),...(reuseForRule?{reuseForRule}:{}),...(receiptFacts?{receiptFacts}:{})})});
     const result=await response.json();
     if(!response.ok||result.status!=='SAVED'){
       const code=result.code;
       const stale=code==='STALE_CLARIFICATION'||code==='RULE_ALREADY_POSTED';
       if(stale)setEditor(null);
       setClarificationMessage({ruleId,error:true,retry:stale,text:t('bankRules.audit.'+(code==='CLARIFICATION_INCOMPLETE'?'correction_incomplete':code==='STALE_CLARIFICATION'?'correction_stale':code==='RULE_ALREADY_POSTED'?'already_posted_explanation':code==='CLARIFICATION_UNCHANGED'?'correction_unchanged':'correction_error'))});return;
     }
     setEditor(null);
     if(result.row?.id===ruleId){setRows(previous=>previous?.map(r=>r.id===ruleId?result.row:r)??null);setClarificationMessage({ruleId,text:t('bankRules.audit.workflow_saved_'+reviewWorkflow(result.row).stage)+(result.reuseGranted!==undefined?' '+t('bankRules.audit.'+(result.reuseGranted?'correction_scope_reusable':'correction_scope_selection_only')):'')});}
     else{setClarificationMessage({ruleId,text:t('bankRules.audit.correction_saved_pending'),retry:true,saved:true});}
   }catch{setEditor(null);setClarificationMessage({ruleId,error:true,retry:true,text:t('bankRules.audit.correction_error')});}
   finally{setClarificationBusy(false)}
 }
 const receiptFactsFields=editor?.basisQuestion&&editor.receiptBasis==='earned_service'?<div className="space-y-2 rounded-md border p-2">
   <p className="text-xs text-muted-foreground">{t('bankRules.audit.receipt_facts_hint')}</p>
   <label className="block text-xs">{t('bankRules.audit.receipt_service_description')}<input className="block w-full rounded-md border bg-background p-2" maxLength={500} value={editor.serviceDescription??''} disabled={clarificationBusy} onChange={e=>setEditor({...editor,serviceDescription:e.target.value})}/></label>
   <label className="block text-xs">{t('bankRules.audit.receipt_service_date')}<input type="date" className="block w-full rounded-md border bg-background p-2" value={editor.providedOn??''} disabled={clarificationBusy} onChange={e=>setEditor({...editor,providedOn:e.target.value})}/></label>
   <label className="flex gap-2 items-start text-xs"><input type="checkbox" checked={!!editor.correctsPriorPurpose} disabled={clarificationBusy||!editor.providedOn||!editor.serviceDescription?.trim()} onChange={e=>setEditor({...editor,correctsPriorPurpose:e.target.checked})}/>{t('bankRules.audit.receipt_facts_confirm')}</label>
 </div>:null;
 async function retryClarificationAnalysis(ruleId:string){
   if(clarificationBusy)return;
   setClarificationBusy(true);
   try{const row=await reanalyzeOne(ruleId);setClarificationMessage({ruleId,text:t('bankRules.audit.'+(clarificationMessage?.saved?'workflow_saved_':'workflow_refreshed_')+reviewWorkflow(row).stage)});}
   catch{setClarificationMessage({ruleId,text:t('bankRules.audit.'+(clarificationMessage?.saved?'correction_saved_pending':'correction_error')),retry:true,saved:clarificationMessage?.saved,error:!clarificationMessage?.saved});}
   finally{setClarificationBusy(false)}
 }

 const recoverable=(rows??[]).filter(row=>!row.historicalLocked&&!row.intent&&row.intentCandidate&&!row.findings.some(f=>formalRisk.has(f)||f==='assigned_mismatch'||f==='overlap'||f==='economic_conflict'));
 async function recoverIntents(confirmed=false){
   if(intentBusy||clarificationBusy||editor)return;
   const ids=confirmed?intentReview?.rows.map(r=>r.ruleId):recoverable.map(r=>r.id);
   if(!ids?.length)return;
   setIntentBusy(true);setIntentError(false);setIntentMessage(null);
   try{
     const response=await fetch('/api/bank-rules/intent-recovery?companyId='+encodeURIComponent(companyId),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ruleIds:ids,...(confirmed&&intentReview?{confirmed:true,snapshot:intentReview.snapshot}:{})})});
     if(!response.ok)throw Error('intent recovery');
     const result=await response.json();
     if(result.status==='SAVED'){
       setIntentReview(null);setIntentMessage(t('bankRules.audit.intent_recovery_saved',{count:result.saved}));setAttempt(n=>n+1);
     }else if(result.status==='CONFIRMATION_REQUIRED'||result.status==='BLOCKED'){
       setIntentReview(result.review);if(confirmed&&result.status==='CONFIRMATION_REQUIRED')setIntentMessage(t('bankRules.audit.intent_recovery_stale'));
     }else throw Error('intent recovery');
   }catch{setIntentError(true)}finally{setIntentBusy(false)}
 }

 useEffect(()=>{
  if(!open)return;
  const controller=new AbortController();
  setRows(null);setError(false);
  fetch('/api/bank-rules/audit?companyId='+encodeURIComponent(companyId),{signal:controller.signal,cache:'no-store',...(scope.length?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ruleIds:scope})}:{})})
   .then(async res=>{if(!res.ok)throw Error('audit');const data=await res.json();if(!Array.isArray(data.data))throw Error('audit');if(!controller.signal.aborted)setRows(data.data)})
   .catch(()=>{if(!controller.signal.aborted)setError(true)});
  return ()=>controller.abort();
 },[open,companyId,attempt,scope]);
 useEffect(()=>{if(resumeReview){setEditor(null);setIntentReview(null);setClarificationMessage(null);setOpen(true);setAttempt(n=>n+1)}},[resumeReview]);
 const economicStatus=(row:BankRuleAuditRow)=>row.economic?.some(item=>item.status==='conflict')?'conflict':
   row.economic?.length&&row.economic.every(item=>item.status==='supported')?'supported':'review';
 const label=(key:string)=>t('bankRules.audit.'+key);
 const conceptLabel=(intent:string,direction?:string)=>intent==='RENT_PAYMENT'&&direction==='credit'?label('recovered_rent_receipt'):intent==='CUSTOMER_PAYMENT'&&direction==='credit'?label('recovered_customer_receipt'):t('transactionIntent.'+intent);
 return <>
 <Button data-context-help="rules.audit" type="button" variant="outline" size="sm" onClick={()=>{setRows(null);setError(false);setIntentReview(null);setIntentMessage(null);setIntentError(false);setEditor(null);setClarificationMessage(null);setScope([...new Set(selectedIds)]);setOpen(true)}} className="gap-2 border-violet-600 bg-violet-600 text-white hover:bg-violet-700 hover:text-white dark:border-violet-400 dark:bg-violet-600 dark:text-white dark:hover:bg-violet-500"><ShieldCheck className="size-4" aria-hidden="true"/>{selectedIds.length?t('bankRules.audit.selected',{count:selectedIds.length}):label('all')}</Button>
 <Dialog open={open} onOpenChange={setOpen}>
 <DialogContent data-context-help="rules.auditResult" className="max-h-[90vh] overflow-y-auto sm:max-w-[900px] min-w-0">
  <DialogHeader><DialogTitle data-context-help-default="" data-context-help="rules.auditResult">{scope.length?t('bankRules.audit.selected',{count:scope.length}):label('all')}</DialogTitle><DialogDescription>{label('description')}</DialogDescription></DialogHeader>
  {error?<div role="alert">{label('error')} <Button variant="outline" size="sm" onClick={()=>setAttempt(a=>a+1)}>{label('retry')}</Button></div>:!rows?<p role="status" className="flex gap-2"><Loader2 className="animate-spin size-4"/>{label('loading')}</p>:<>
  <section className="space-y-2" data-context-help="rules.auditResult" data-testid="rule-audit-summary">
    <div className="grid gap-2 sm:grid-cols-4" data-testid="economic-audit-summary">{(['ready','action','manual','protected'] as const).map(stage=>{
      const count=rows.filter(row=>reviewWorkflow(row).stage===stage).length;
      const shade=stage==='protected'?metadataTone:tone[stage==='ready'?'supported':'review'].card;
      return <div key={stage} className={'rounded-lg border p-3 '+shade}><span className="text-sm font-medium">{label('workflow_'+stage)}: <strong className="block text-2xl font-bold">{count}</strong></span></div>
    })}</div>
  </section>
  {recoverable.length>0&&!intentReview&&<div className={'rounded-md border p-3 text-sm '+metadataTone}>
    <p>{t('bankRules.audit.intent_recovery_available',{count:recoverable.length})}</p>
    <Button size="sm" variant="outline" type="button" disabled={intentBusy||clarificationBusy||!!editor} data-context-help="rules.recoverConcepts" onClick={()=>void recoverIntents()}>{label('intent_recovery_prepare')}</Button>
  </div>}
  {intentMessage&&<p role="status" className="text-sm">{intentMessage}</p>}
  {intentError&&<p role="alert" className="text-sm text-destructive">{label('intent_recovery_error')}</p>}
  {intentReview&&<section className={'rounded-md border p-3 space-y-3 text-sm '+metadataTone} data-context-help="rules.recoverConcepts" data-testid="intent-recovery-preview">
    <strong>{label('intent_recovery_title')}</strong><p>{label('intent_recovery_explanation')}</p>
    <ul className="space-y-2">{intentReview.rows.map(row=><li className="border-t pt-2" key={row.ruleId}>
      <strong>{row.name}</strong><p>{row.candidate?conceptLabel(row.candidate,row.direction):label('intent_recovery_unknown')}{row.stillRequiresReview&&' · '+label('intent_recovery_review_remains')}</p>
      {row.remainingReasons?.length>0&&<ul className="list-disc pl-4">{row.remainingReasons.map(reason=><li key={reason}>{label('economic_reason_'+reason)}</li>)}</ul>}
      {!row.eligible&&<p>{label('intent_recovery_reason_'+row.reason)}</p>}
    </li>)}</ul>
    <div className="flex gap-2"><Button type="button" variant="outline" disabled={intentBusy} onClick={()=>setIntentReview(null)}>{t('common.cancel')}</Button>
    <Button type="button" disabled={intentBusy||clarificationBusy||!!editor||intentReview.blocked} data-context-help="rules.saveConcepts" onClick={()=>void recoverIntents(true)}>{t('bankRules.audit.intent_recovery_confirm',{count:intentReview.rows.length})}</Button></div>
  </section>}
  {rows.length===0&&<p>{label('empty')}</p>}
  {rows.toSorted((a,b)=>(['action','manual','ready','protected'] as RuleReviewStage[]).indexOf(reviewWorkflow(a).stage)-(['action','manual','ready','protected'] as RuleReviewStage[]).indexOf(reviewWorkflow(b).stage)).map(row=>{
    const status=economicStatus(row),formal=formalStatus(row),workflow=reviewWorkflow(row);
    const rowTone=tone[formal==='conflict'||status==='conflict'?'conflict':formal==='review'?'review':status];
    const {Icon,card}=rowTone;
    const detailToggle=<summary data-context-help="rules.auditResult" className="cursor-pointer inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline focus-visible:outline-2">
      <span className="group-open:hidden">{label('view_detail')}</span><span className="hidden group-open:inline">{label('hide_detail')}</span>
    </summary>;
    if(row.historicalLocked)return <article key={row.id} className={'rounded-lg border p-3 '+metadataTone}>
      <div className="flex flex-wrap items-center gap-2"><strong>{row.name}</strong><span className="text-sm">{label('workflow_protected')}</span></div>
      <details className="group mt-1">{detailToggle}
        <p className="mt-2 text-sm">{t('bankRules.audit.workflow_protected_detail',{count:row.generated??row.posted??0})}</p>
      </details>
    </article>;
    return <article key={row.id} className={'rounded-lg border p-3 '+rowTone.row}>
    <strong>{row.name}</strong>
    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
      <span data-testid="rule-status-label" className={'inline-flex flex-wrap items-center gap-1 rounded-md border px-2 py-1 font-semibold '+card}>
        <Icon className="size-4" aria-hidden="true"/>{label('workflow_'+workflow.stage)}
        {row.findings.includes('missing_intent')&&<span className="font-normal">({label('intent_pending')})</span>}
      </span>
      <span className="text-muted-foreground">{row.active?label('active'):label('inactive')}</span>
    </div>
    <details className="group mt-1">{detailToggle}
    <div className="mt-2 flex flex-wrap items-center gap-2"><Button size="sm" variant="outline" type="button" disabled={clarificationBusy||intentBusy||!!editor} onClick={()=>void retryClarificationAnalysis(row.id)}>{label('workflow_reanalyze')}</Button>{workflow.action==='edit_rule'&&onReviewRule&&<Button size="sm" type="button" disabled={clarificationBusy||intentBusy||!!editor} onClick={()=>{if(onReviewRule(row.id))setOpen(false)}}>{label('workflow_edit_rule')}</Button>}</div>
    {workflow.action==='edit_answer'&&<p className="mt-2 text-sm font-medium">{label('workflow_edit_answer')}</p>}
    {workflow.action==='manual'&&<p className="mt-2 rounded-md border border-amber-500/50 p-2 text-sm">{label(row.economic?.some(e=>e.reason==='financing_breakdown'||e.reason==='split_required')?'workflow_manual_split':row.economic?.some(e=>e.reason==='receipt_requires_manual_accounting')?'workflow_manual_receipt':'workflow_manual_reason')}</p>}
    <p className="mt-2 text-sm">{label('incoming')}: {row.incoming} · {label('outgoing')}: {row.outgoing} · {label('assigned')}: {row.assigned}</p>
    {workflow.action==='manual'&&row.matchedMovements?.length?<details className="mt-2 rounded-md border p-2 text-sm"><summary className="cursor-pointer font-medium">{label('workflow_matched_movements')} ({row.matchedMovements.length})</summary><ul className="mt-2 max-h-60 overflow-auto divide-y">{row.matchedMovements.map(m=><li key={m.id} className="py-2 flex gap-2 justify-between"><span>{formatAccountingDate(m.date)} · {m.description}</span><strong className="shrink-0">{displayAmount(m.amount,m.currency)}</strong></li>)}</ul>{onOpenJournal&&<Button className="mt-2" type="button" size="sm" variant="outline" disabled={!!editor||clarificationBusy||intentBusy} onClick={()=>{setOpen(false);onOpenJournal()}}>{label('workflow_open_journal')}</Button>}</details>:null}
    {row.accounts.map(a=><p key={a.direction} className="text-sm">{label(a.direction)}: {a.code} · {a.name}</p>)}
    {(row.economic??[]).length>0&&<div className={'mt-3 rounded-md border p-3 text-sm '+card} data-testid="economic-audit-results">
      <strong>{label('workflow_reason')}</strong>
      <ul className="list-disc pl-5">{row.economic.map(item=><li key={item.direction}>
        {label(item.direction)}: <strong>{label('economic_'+item.status)}</strong> — {label('economic_reason_'+item.reason)}
        {item.reference&&<span> ({item.reference.code} · {item.reference.name})</span>}
      </li>)}</ul>
    </div>}
    {row.intent&&<p className="text-sm">{label('intent')}: {t('transactionIntent.'+row.intent)}</p>}
    {!row.intent&&row.intentCandidate&&<p className="text-sm font-medium">{label('intent_recovery_candidate')}: {conceptLabel(row.intentCandidate,row.incoming>0&&row.outgoing===0?'credit':row.direction)}</p>}
    {row.findings.some(f=>f!=='missing_intent'&&f!=='economic_unverified')&&<ul className="my-2 list-disc pl-5 text-sm">{row.findings.filter(f=>f!=='missing_intent'&&f!=='economic_unverified').map(f=><li key={f}>{label(f)}{f==='assigned_mismatch'?' ('+row.mismatches+')':f==='overlap'?' ('+row.overlaps+')':''}</li>)}</ul>}
    {row.relationships.length>0&&<div className="mt-2 rounded-md border border-border bg-card/60 p-2 text-sm"><strong>{label('relationships')}</strong><ul className="list-disc pl-5">{row.relationships.map(r=><li key={r}>{r}</li>)}</ul></div>}

    {row.history.length>0&&<div className="mt-2 rounded-md border border-border bg-card/60 p-3 text-sm"><strong>{label('history')}</strong><ul className="mt-2 space-y-3">{row.history.map((turn,i)=><li key={turn.editRef??i} className="border-t border-border pt-2">
       {turn.question&&<p>{turn.questionDisplay?.[language]??turn.question}</p>}
       <div className="flex items-start justify-between gap-4"><strong className="min-w-0 flex-1 break-words">{turn.answer}</strong>{turn.editRef&&!row.historicalLocked&&editor?.ref!==turn.editRef&&<Button data-context-help="rules.correctClarification" aria-label={label('correction_edit')} type="button" size="sm" variant="outline" className="shrink-0 border-violet-500 bg-violet-50 text-violet-800 hover:bg-violet-100 dark:bg-violet-950 dark:text-violet-100" disabled={intentBusy||clarificationBusy||!!editor} onClick={()=>{setEditor({ruleId:row.id,ref:turn.editRef!,answer:turn.answer,original:turn.answer,basisQuestion:turn.answerKind==='receipt_basis',receiptBasis:turn.receiptBasis,originalBasis:turn.receiptBasis,providedOn:turn.receiptProof?.providedOn,serviceDescription:turn.receiptProof?.serviceDescription,correctsPriorPurpose:!!turn.receiptProof});setClarificationMessage(null);setIntentReview(null);}}><Pencil className='size-4' aria-hidden='true'/>{t('common.edit')}</Button>}</div>
       {turn.receiptProof&&<p className="text-xs text-muted-foreground">{label('receipt_facts_recorded')}: {turn.receiptProof.serviceDescription} · {formatAccountingDate(turn.receiptProof.providedOn)}</p>}
       {turn.reusableScope&&<p className="text-xs text-muted-foreground">{label('correction_scope_reusable')}</p>}
       {!!turn.previousAnswers?.length&&<details data-context-help="rules.correctClarification" className="mt-1"><summary className="cursor-pointer text-xs text-muted-foreground">{label('correction_previous')}</summary><ul className="list-disc pl-4 text-xs">{turn.previousAnswers.map((answer,j)=><li key={j}>{answer}</li>)}</ul></details>}
       {editor?.ruleId===row.id&&editor.ref===turn.editRef&&<form className="mt-2 space-y-2" onSubmit={e=>{e.preventDefault();void saveClarification()}}>
         <label className="block text-xs font-medium">{label('correction_answer')}{editor.basisQuestion?<select aria-label={label('correction_answer')} data-context-help="rules.correctClarification" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" autoFocus disabled={clarificationBusy} value={editor.receiptBasis??''} onChange={e=>{const choice=receiptBases.find(b=>b===e.target.value);setEditor({...editor,receiptBasis:choice,answer:choice?receiptBasisLabels[choice][language]:''})}}><option value="" disabled>{label('correction_answer')}</option>{receiptBases.map(b=><option key={b} value={b}>{receiptBasisLabels[b][language]}</option>)}</select>:<input data-context-help="rules.correctClarification" className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" autoFocus maxLength={500} disabled={clarificationBusy} value={editor.answer} onChange={e=>setEditor({...editor,answer:e.target.value})}/>}</label>
         {receiptFactsFields}<p className="text-xs text-muted-foreground">{label('correction_explanation')}</p>{!turn.kind&&turn.answerKind!=='evidence_availability'&&<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={!!editor.reuseForRule} disabled={clarificationBusy} onChange={e=>setEditor({...editor,reuseForRule:e.target.checked})}/>{label('correction_scope_checkbox')}</label>}
         <div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={clarificationBusy} onClick={()=>{setEditor(null);setClarificationMessage(null)}}>{t('common.cancel')}</Button><Button data-context-help="rules.correctClarification" type="submit" size="sm" disabled={clarificationBusy||!editor.answer.trim()||(editor.basisQuestion&&!editor.receiptBasis)||receiptFactsIncomplete}>{label(editor.answer.trim()===turn.answer.trim()&&!editor.reuseForRule&&editor.receiptBasis===editor.originalBasis&&!editor.correctsPriorPurpose?'workflow_reanalyze':'correction_save')}</Button></div>
       </form>}
    </li>)}</ul></div>}
    {workflow.action==='answer'&&!!row.followups?.length&&<div className="mt-2 rounded-md border border-border p-3 space-y-2 text-sm" data-context-help="rules.correctClarification"><strong>{label('correction_followup_title')}</strong>{row.followups.map(f=><div className="border-t pt-2" key={f.ref}><p>{f.question?.[language]??label('followup_'+f.key)} ({f.count} {label('movements_label')})</p>{f.answerKind==='evidence_availability'&&<p className='text-sm text-muted-foreground'>{label('correction_evidence_hint')}</p>}
      {editor?.ref===f.ref?<form className="mt-2 space-y-2" onSubmit={e=>{e.preventDefault();void saveClarification()}}>{editor.basisQuestion?<select aria-label={label('correction_answer')} data-context-help="rules.correctClarification" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" autoFocus disabled={clarificationBusy} value={editor.receiptBasis??''} onChange={e=>{const choice=receiptBases.find(b=>b===e.target.value);setEditor({...editor,receiptBasis:choice,answer:choice?receiptBasisLabels[choice][language]:''})}}><option value="" disabled>{label('correction_answer')}</option>{receiptBases.map(b=><option key={b} value={b}>{receiptBasisLabels[b][language]}</option>)}</select>:<input aria-label={label('correction_answer')} data-context-help="rules.correctClarification" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" autoFocus maxLength={500} disabled={clarificationBusy} value={editor.answer} onChange={e=>setEditor({...editor,answer:e.target.value})}/>} {receiptFactsFields}{f.answerKind!=='evidence_availability'&&f.key!=='split_required'&&<label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={!!editor.reuseForRule} disabled={clarificationBusy} onChange={e=>setEditor({...editor,reuseForRule:e.target.checked})}/>{label('correction_scope_checkbox')}</label>}<div className="flex gap-2"><Button type="button" size="sm" variant="outline" disabled={clarificationBusy} onClick={()=>setEditor(null)}>{t('common.cancel')}</Button><Button data-context-help="rules.correctClarification" type="submit" size="sm" disabled={clarificationBusy||!editor.answer.trim()||(editor.basisQuestion&&!editor.receiptBasis)||receiptFactsIncomplete}>{label('correction_save')}</Button></div></form>:
      <Button data-context-help="rules.correctClarification" type="button" variant="outline" size="sm" disabled={!!editor||clarificationBusy||intentBusy} onClick={()=>{setEditor({ruleId:row.id,ref:f.ref,answer:'',basisQuestion:f.answerKind==='receipt_basis'});setClarificationMessage(null);setIntentReview(null)}}>{label('correction_followup_answer')}</Button>}</div>)}</div>}
    {clarificationMessage?.ruleId===row.id&&<div className="mt-2 rounded-md border p-2 text-sm"><p role={clarificationMessage.error?'alert':'status'}>{clarificationMessage.text}</p>{clarificationMessage.retry&&<Button type="button" size="sm" variant="outline" disabled={clarificationBusy} onClick={()=>void retryClarificationAnalysis(row.id)}>{label('correction_retry')}</Button>}</div>}

  </details></article>})}
  </>}
 </DialogContent></Dialog></>;
}
