import es from '@/i18n/locales/es';
import en from '@/i18n/locales/en';
import {hasCapability,type CompanyCapabilityContext} from './company-capabilities';

/** Read-only workflow guidance derives from the same bilingual help the user
 * sees on the screen. It cannot execute a write or create a draft. */
export function renderAssistantCapabilityGuidance(route:string,context:CompanyCapabilityContext,locale?:string):string|null {
 if(route!=='guide_bank_rules')return null;
 const language=locale?.toLowerCase().startsWith('en')?en:es;
 const help=language.contextHelp.assistant;
 if(!hasCapability(context,'bank_rules.draft'))return help.ruleWorkflow.unavailable;
 const steps=[help.rule,help.saveRule,help.activate,help.apply];
 return [help.ruleWorkflow.title,help.ruleWorkflow.body,...steps.map((step,index)=>String(index+1)+'. '+step.title+': '+step.body)].join('\n');
}

/** Intent type is part of the arnés, not the model. Clear instructional
 * requests can use local help even while an optional model is warming up.
 * Count/list requests, direct mutations and quoted transaction data are not
 * converted into guidance. Unknown subjects remain for semantic routing. */
export function resolveExplicitGuidanceIntent(message:string):string|null {
 const normalized=message.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/["“”][^"“”]*["“”]/g,'');
 const count=/\b(?:cuant[oa]s?|cantidad|numero de|how many|how much|number of|count)\b/u.test(normalized);
 const instructional=/\b(?:como (?!much[oa]s?\b)|how (?!many\b|much\b)|pasos?|procedimiento|proceso|tutorial|aprender|orient(?:a|e|es|ame)|explic(?:a|ame|ar)|guia|teach|learn|walk me through|explain|steps?|workflow|guide)\b/u.test(normalized);
 const bankRuleTopic=/\b(?:reglas?|rules?)\b/u.test(normalized)&&/\b(?:bancari\w*|banco|bank\w*|extractos?|transacci\w*|transactions?|movimientos?|categoriza\w*|clasifica\w*)\b/u.test(normalized);
 return instructional&&!count&&bankRuleTopic?'guide_bank_rules':null;
}
