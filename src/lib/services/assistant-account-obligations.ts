import { db } from '@/lib/db';
import { fromCents, sumCents, toCents } from '@/lib/money';

export type ObligationDirection = 'payable' | 'receivable';
type ChartRow={id:string;code:string;name:string;accountType:string;normalBalance:string;parentId:string|null};
const norm=(x:string)=>x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const receivable=/\b(?:accounts? receivables?|trade debtors|other receivables?|loans? receivable|notes? receivable|cuentas? por cobrar|deudores comerciales|prestamos? por cobrar|documentos? por cobrar|adelantos? por cobrar|creditos? por cobrar)\b/u;

/** Account balances from posted journal lines, not inferred from bank movement direction. */
export async function readAccountObligations(companyId:string,direction:ObligationDirection,asOf:Date){
 if(direction!=='payable'&&direction!=='receivable')throw new Error('Invalid obligation direction');
 const catalog:ChartRow[]=await db.glAccount.findMany({where:{companyId,isActive:true},select:{id:true,code:true,name:true,accountType:true,normalBalance:true,parentId:true},orderBy:{code:'asc'}});
 const byId=new Map(catalog.map(a=>[a.id,a]));
 const inReceivableBranch=(account:ChartRow)=>{
  const seen=new Set<string>();let node:ChartRow|undefined=account;
  while(node&&!seen.has(node.id)){seen.add(node.id);if(receivable.test(norm(node.name)))return true;node=node.parentId?byId.get(node.parentId):undefined;}
  return false;
 };
 const eligible=catalog.filter(a=>direction==='payable'?a.accountType==='liability'&&a.normalBalance==='credit':a.accountType==='asset'&&a.normalBalance==='debit'&&inReceivableBranch(a));
 if(!eligible.length)return {direction,asOf:asOf.toISOString().slice(0,10),accountCoverage:0,total:0,accounts:[]};
 const ids=eligible.map(a=>a.id);
 const sums=await db.journalLine.groupBy({by:['glAccountId'],where:{glAccountId:{in:ids},glAccount:{companyId},entry:{companyId,status:'posted',date:{lte:asOf}}},_sum:{debit:true,credit:true}});
 const amounts=new Map(sums.map(row=>[row.glAccountId,direction==='payable'?sumCents(toCents(row._sum.credit??0),-toCents(row._sum.debit??0)):sumCents(toCents(row._sum.debit??0),-toCents(row._sum.credit??0))]));
 const accounts=eligible.flatMap(a=>{
  const cents=amounts.get(a.id)??0;
  return cents>0?[{code:a.code,name:a.name,balance:fromCents(cents)}]:[];
 });
 const total=fromCents(accounts.reduce((sum,account)=>sumCents(sum,toCents(account.balance)),0));
 return {direction,asOf:asOf.toISOString().slice(0,10),accountCoverage:eligible.length,total,accounts};
}