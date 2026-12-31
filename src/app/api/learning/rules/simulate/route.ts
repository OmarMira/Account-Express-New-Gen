import { NextRequest, NextResponse } from 'next/server';
import { apiHandler, type RouteContext } from '@/lib/api-handler';
import { requireModuleEntitlement } from '@/lib/module-entitlement-guard';
import { requireCompanyContext } from '@/lib/context-storage';
import { z } from 'zod';
import { previewRuleDraft, RuleDraftPreviewError } from '@/lib/services/rule-draft-preview';

const simulateRequestSchema=z.object({
  conditions:z.array(z.unknown()).min(1).max(6),
  transactionDirection:z.enum(['debit','credit','any']),
});

/** Compatibility transport only. The same draft predicate, direction, bank
 * scope and eligible movement window used by the manual preview own matching. */
export const POST=apiHandler(async(request:NextRequest,_context:RouteContext)=>{
  const {companyId}=requireCompanyContext();
  await requireModuleEntitlement('banking');
  let payload:unknown;
  try{payload=await request.json();}catch{return NextResponse.json({error:'Solicitud JSON inválida.'},{status:400});}
  const validation=simulateRequestSchema.safeParse(payload);
  if(!validation.success)return NextResponse.json({error:'Indicá condiciones y dirección explícitas.',details:validation.error.format()},{status:400});
  try{
    const preview=await previewRuleDraft(companyId,validation.data);
    return NextResponse.json({success:true,matchCount:preview.matchCount,samples:preview.sample,window:preview.window});
  }catch(error){
    if(error instanceof RuleDraftPreviewError)return NextResponse.json({error:error.message},{status:400});
    throw error;
  }
});
