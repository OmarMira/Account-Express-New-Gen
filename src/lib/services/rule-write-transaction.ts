import { db } from '@/lib/db';
import { AppError } from '@/lib/api-error';
import type { Prisma } from '@prisma/client';

type RuleWriteClient=Parameters<Parameters<typeof db.$transaction>[0]>[0];
// A bounded transaction budget for multi-row accounting writes, consistent
// with the existing import's 60s budget. The global Prisma setting is untouched.
const RULE_WRITE_TRANSACTION_TIMEOUT_MS=60_000;
export async function runRuleWriteTransaction<T>(work:(tx:RuleWriteClient)=>Promise<T>,options?:{isolationLevel?:Prisma.TransactionIsolationLevel}):Promise<T>{
 try{return await db.$transaction(work,{...options,timeout:RULE_WRITE_TRANSACTION_TIMEOUT_MS});}
 catch(error){
   const info=error as {code?:string;meta?:{code?:string;driverAdapterError?:{cause?:{originalCode?:string}}}}|null;
   const code=info?.code;
   const sqlState=info?.meta?.code??info?.meta?.driverAdapterError?.cause?.originalCode;
   if(code==='P2028')throw new AppError(503,'The accounting operation was interrupted; make a new review before retrying.','RULE_WRITE_INTERRUPTED');
   if(code==='P2034'||sqlState==='40001'||sqlState==='40P01')throw new AppError(409,'The reviewed accounting data changed concurrently; review again.','STALE_POSTING_REVIEW');
   throw error;
 }
}
