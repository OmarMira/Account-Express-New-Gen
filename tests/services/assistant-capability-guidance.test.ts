import {describe,it,expect} from 'vitest';
import {resolveExplicitGuidanceIntent,renderAssistantCapabilityGuidance} from '@/lib/services/assistant-capability-guidance';
import type {CompanyCapabilityContext} from '@/lib/services/company-capabilities';
const available:CompanyCapabilityContext={modules:[],capabilities:[{key:'bank_rules.draft',description:'Prepare bank rule',module:'banking',implementation:'AVAILABLE',available:true}]};
const unavailable:CompanyCapabilityContext={modules:[],capabilities:[{...available.capabilities[0],available:false}]};
describe('read-only instructional intent is distinct from accounting actions',()=>{
 it.each(['Enseñame cómo crear una regla bancaria, quiero aprender el proceso.','¿Qué pasos sigo para configurar una regla de categorización?','How should I prepare a bank rule?','Explain the procedure to set up bank transaction rules.'])('routes explicit educational question %s',question=>expect(resolveExplicitGuidanceIntent(question)).toBe('guide_bank_rules'));
 it.each(['Mostrame las reglas bancarias guardadas','Cuántas reglas bancarias tengo','How many bank rules are active?','Creá una regla bancaria','Aplicá todas las reglas bancarias','Cómo registrar una factura','Pago de una cuota bancaria'])('does not turn a different request into guidance: %s',question=>expect(resolveExplicitGuidanceIntent(question)).toBeNull());
 it('renders the same existing localized help, respecting company capabilities',()=>{
  expect(renderAssistantCapabilityGuidance('guide_bank_rules',available,'es')).toMatch(/Reglas Bancarias[\s\S]*borrador[\s\S]*Aplicar al historial/);
  expect(renderAssistantCapabilityGuidance('guide_bank_rules',available,'en')).toMatch(/Bank Rules[\s\S]*draft[\s\S]*Apply/);
  expect(renderAssistantCapabilityGuidance('guide_bank_rules',unavailable,'es')).toMatch(/no está habilitada/);
  expect(renderAssistantCapabilityGuidance('guide_unknown',available,'es')).toBeNull();
 });
});
