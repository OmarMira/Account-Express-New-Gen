import { Prisma } from '@prisma/client';
import { AppError } from '@/lib/api-error';
/** An accounting edit and a posting using the rule must serialize before
 * movement locks. Ordered, tenant-scoped row locks also prevent activation or
 * deletion racing a confirmed posting. No lock is taken during preview. */
export async function lockPostingRules(tx:Pick<Prisma.TransactionClient,'$queryRaw'>,companyId:string,ids:readonly string[]){
 const unique=[...new Set(ids)].sort();
 if(!unique.length)return;
 const locked=await tx.$queryRaw<{id:string}[]>(Prisma.sql`SELECT id FROM "BankRule" WHERE "companyId"=${companyId} AND id IN (${Prisma.join(unique)}) ORDER BY id FOR UPDATE`);
 if(locked.length!==unique.length)throw new AppError(409,'Rules changed; review again.','RULE_SCOPE_CHANGED');
}
