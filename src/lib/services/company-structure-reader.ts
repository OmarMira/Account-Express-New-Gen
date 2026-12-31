import { db } from '@/lib/db';
import { confirmedBankRelationshipType } from '@/lib/services/assistant-conversation-memory';
import { listEntityContexts } from '@/lib/services/entity-context-crud-service';
import { projectCompanyStructure, type EntityContextItem } from '@/lib/company-structure-projection';
import { translations, getTranslation, type Locale } from '@/lib/i18n';

export async function listRememberedRelationships(companyId:string,rememberedPage:number,rememberedLimit:number,search?:string){
    const memories = await db.systemMemory.findMany({
      where: { companyId, type: confirmedBankRelationshipType,
        ...(search ? { title: { contains: search, mode: 'insensitive' as const } } : {}) },
      select: { id: true, title: true, content: true },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }], skip: (rememberedPage - 1) * rememberedLimit, take: rememberedLimit + 1,
    });
    const remembered = memories.slice(0, rememberedLimit).flatMap(memory => {
      const prefix = memory.title + ': ';
      if (!memory.content.startsWith(prefix)) return [];
      const relationship = memory.content.slice(prefix.length).trim();
      return relationship && relationship.length <= 400 && !relationship.includes('\n')
        ? [{ id: memory.id, name: memory.title, relationship }] : [];
    });
    return { remembered, rememberedHasMore: memories.length > rememberedLimit };
}

/** The same paginated source used by CompanyStructureView. No private chat memory. */
export async function readCompanyStructure(companyId:string,locale:Locale='es'){
 const items:EntityContextItem[]=[];
 const size=1000;
 for(let page=1;;page++){
  const [data,memory]=await Promise.all([
   listEntityContexts(companyId,page,size,'role','asc'),
   listRememberedRelationships(companyId,page,size),
  ]);
  items.push(...data.data);
  items.push(...memory.remembered.map(m=>({id:'memory:'+m.id,pattern:m.name,role:m.relationship})));
  if(page>=data.pagination.totalPages&&!memory.rememberedHasMore)break;
 }
 const t=(key:string)=>getTranslation(translations[locale],key,key);
 const result=projectCompanyStructure(items,t);
 return {totalEntities:result.totalEntities,categories:result.categories.map(g=>({id:g.id,label:g.label,count:g.items.length,entities:g.items.map(i=>({name:i.pattern,relationship:i.role}))}))};
}