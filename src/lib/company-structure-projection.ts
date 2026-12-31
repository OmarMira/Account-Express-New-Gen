import { ROLE_LABELS, type EntityRole } from '@/lib/constants/entity-roles';

export interface EntityContextItem { id: string; pattern: string; role: string; }
const normalized = (value: string) => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

type Translate = (key: string, values?: Record<string, string | number>) => string;
function translatedRole(role: EntityRole, count: number, t: Translate) {
  const key = 'companyStructure.' + (count === 1 ? 'roleSingular.' : 'rolePlural.') + role;
  const translated = t(key);
  if (translated !== key) return translated;
  // Fallback for a missing translation: never fabricate a plural.
  return ROLE_LABELS[role];
}
function explicitRole(value: string, t: Translate): EntityRole | undefined {
  // Recognize only an exact existing role or a simple sentence that explicitly
  // names that role; no inference from bank descriptions, amounts or keywords.
  const text = normalized(value).replace(/[.!]$/, '');
  const simple = text.replace(/^(?:tu empresa tiene (?:un|una) |your (?:company|business) has (?:a|an) )/, '');
  return (Object.keys(ROLE_LABELS) as EntityRole[]).find(role =>
    [role, ROLE_LABELS[role], translatedRole(role, 1, t)].some(label => normalized(label) === simple));
}
function sharedOwnersRelationship(value: string) {
  return /^(?:tu empresa comparte los mismos socios con la entidad|your company shares the same owners with the entity|your company shares the same partners with the entity)$/.test(normalized(value).replace(/[.!]$/, ''));
}
export function relationshipLabel(role: string, t: Translate) {
  if (sharedOwnersRelationship(role)) return t('bankRules.statementAnalysis.relationshipSharedOwners');
  const known = explicitRole(role, t);
  return known ? translatedRole(known, 1, t) : role.trim();
}
function categoryLabel(role: string, count: number, t: Translate) {
  const known = explicitRole(role, t);
  return known ? translatedRole(known, count, t) : relationshipLabel(role, t);
}
/** The only projection used by the company structure screen and the assistant. */
export function projectCompanyStructure(entities: readonly EntityContextItem[], t: Translate) {
  // Categories are the actually persisted roles/relationships, not a fixed list.
  const groupMap = new Map<string, { label: string; items: EntityContextItem[] }>();
  const knownNames = new Set<string>();
  const pairs = new Set<string>();
  for (const entity of entities) {
    const label = relationshipLabel(entity.role, t);
    const group = explicitRole(entity.role, t) ?? normalized(label), name = normalized(entity.pattern);
    if (!group || !name || entity.role === 'IGNORADA') continue;
    const pair = JSON.stringify([name, group]);
    if (pairs.has(pair)) continue;
    pairs.add(pair); knownNames.add(name);
    const current = groupMap.get(group) ?? { label, items: [] };
    current.items.push(entity); groupMap.set(group, current);
  }
  const activeCategories = [...groupMap.entries()]
    .sort((a, b) => a[1].label.localeCompare(b[1].label))
    .map(([id, group]) => ({ id, ...group, label: categoryLabel(group.items[0].role, group.items.length, t) }));
  const totalEntities = knownNames.size;
  return { categories: activeCategories, totalEntities };
}
export type StructureCategorySummary={id:string;label:string;count:number;entities:Array<{name:string;relationship:string}>};
const searchNorm=(value:string)=>normalized(value).normalize('NFD').replace(/\p{M}/gu,'').replace(/[.!?]+$/,'');
/** Compare inflection of live labels, not a list of predefined custom categories. */
function wordForms(word:string):Set<string>{
 const x=searchNorm(word);
 const forms=new Set([x]);
 if(x.endsWith('s'))forms.add(x.slice(0,-1));
 if(x.endsWith('es'))forms.add(x.slice(0,-2));
 for(const value of [...forms])if(value.length>3&&/[ao]$/u.test(value))forms.add(value.slice(0,-1));
 return forms;
}
function overlaps(a:Set<string>,b:Set<string>){return [...a].some(x=>b.has(x));}
export function matchStructureCategory(categories:readonly StructureCategorySummary[],target:string,canonicalRole?:string){
 if(canonicalRole){
  const group=categories.find(category=>category.id===canonicalRole);
  return group?{kind:'matched' as const,group}:{kind:'no_registered_role' as const};
 }
 const q=searchNorm(target);
 const exact=categories.filter(c=>searchNorm(c.id)===q||searchNorm(c.label)===q);
 if(exact.length===1)return {kind:'matched' as const,group:exact[0]};
 if(exact.length>1)return {kind:'ambiguous' as const,groups:exact};
 // One-word nominal category query can match its inflected first label word.
 // Multiple words, periods, extra qualifiers and unmatched categories are not guessed.
 if(!/^[\p{L}]+$/u.test(q))return {kind:'unmatched' as const};
 const forms=wordForms(q);
 const candidates=categories.filter(c=>overlaps(forms,wordForms(searchNorm(c.label).split(/\s+/)[0])));
 if(candidates.length===1)return {kind:'matched' as const,group:candidates[0]};
 return candidates.length?{kind:'ambiguous' as const,groups:candidates}:{kind:'unmatched' as const};
}