import os,json,sys,re,unicodedata
from pathlib import Path
os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1'
import torch
import torch.nn.functional as F
from transformers import AutoTokenizer,AutoModel
root=Path(__file__).resolve().parent;folder=root/'data/tool-router-point7';basepath=root/'AccountExpress-Classifier/base';torch.set_num_threads(4)
tok=AutoTokenizer.from_pretrained(basepath,local_files_only=True,trust_remote_code=False);model=AutoModel.from_pretrained(basepath,local_files_only=True,trust_remote_code=False).eval()
examples=[]
for row in (folder/'examples.txt').read_text(encoding='utf-8-sig').splitlines():
 name,*texts=row.split('|');examples.extend((name,t) for t in texts)
def encode(texts,prefix):
 rows=[]
 for i in range(0,len(texts),16):
  b=tok([prefix+': '+t for t in texts[i:i+16]],padding=True,truncation=True,max_length=256,return_tensors='pt')
  with torch.inference_mode():
   z=model(**b).last_hidden_state;m=b['attention_mask'].unsqueeze(-1);rows.append(F.normalize((z*m).sum(1)/m.sum(1),dim=1))
 return torch.cat(rows)
# Index only public synthetic routing examples; never cache private queries.
import hashlib
fingerprint=hashlib.sha256()
fingerprint.update((folder/'examples.txt').read_bytes())
for path in sorted(basepath.iterdir()):
 if path.is_file():
  stat=path.stat()
  fingerprint.update((path.name+':'+str(stat.st_size)+':'+str(stat.st_mtime_ns)).encode())
fingerprint.update(b'e5-tool-router-passage-v1-max256')
cache=folder/('matrix-'+fingerprint.hexdigest()+'.pt')
if sys.argv[1]=='build-index':
 matrix=encode([t for n,t in examples],'passage')
 torch.save(matrix,cache)
 print(json.dumps({'indexed':len(examples),'shape':list(matrix.shape)}),flush=True)
 sys.exit(0)
if cache.is_file():
 try:
  matrix=torch.load(cache,map_location='cpu',weights_only=True)
  if not isinstance(matrix,torch.Tensor) or matrix.shape!=(len(examples),model.config.hidden_size) or not torch.isfinite(matrix).all():raise ValueError('bad index')
 except Exception:matrix=encode([t for n,t in examples],'passage')
else:matrix=encode([t for n,t in examples],'passage')
names=sorted(set(n for n,t in examples))
def classify(text,allow_literal_retry=True):
 p=matrix@encode([text],'query')[0]
 normalized=''.join(c for c in unicodedata.normalize('NFKD',text.lower()) if not unicodedata.combining(c))
 # Request type and target are separate. Generic instructional grammar gates
 # read-only help; the model chooses the topic. Counts and commands do not become
 # help merely because the query mentions a supported capability.
 educational=bool(re.search(r'\b(?:como (?!much[oa]s?\b)|how (?!many\b|much\b)|pasos?|tutorial|procedimiento|proceso|aprender|aprend[ae]r|orient(?:a|e|es|ame)|explic(?:a|ame|ar)|guia|teach|learn|walk me through|explain|steps?|workflow|tutorial|guide)\b',normalized))
 count_request=bool(re.search(r'\b(?:cuant[oa]s?|cantidad|numero|how many|number of|count)\b',normalized))
 guide_topic=bool(re.search(r'\b(?:regla[s]?|rule[s]?)\b',normalized)) and bool(re.search(r'\b(?:bancari\w*|banco|bank\w*|extractos?|transacci\w*|transactions?|movimientos?|categoriza\w*|clasifica\w*)\b',normalized))
 unrestricted=sorted([(max(float(p[i]) for i,(n,_) in enumerate(examples) if n==name),name) for name in names],reverse=True)
 guide=next((entry for entry in unrestricted if entry[1]=='guide_bank_rules'),None)
 if educational and not count_request and guide_topic and guide and guide[0]>=.82 and unrestricted[0][0]-guide[0]<=.04:
  return {'route':guide[1],'score':guide[0],'margin':guide[0]-max(x[0] for x in unrestricted if x[1]!=guide[1]),'alternatives':[n for v,n in unrestricted[:3]],'write':False,'reason':'instructional_request'}
 # Query form restricts the action family, not the entity or desired answer.
 is_count=bool(re.search(r'\b(?:cuant[oa]s?|cantidad|numero|conteo|how many|count|number of)\b',normalized))
 is_list=bool(re.search(r'\b(?:lista(?:r|do|me)?|mostrar|mostrame|mostra|ver|enumera(?:me)?|consulta(?:r|me)?|ensena(?:me)?|show|list|which|que|quienes)\b',normalized))
 is_stats=bool(re.search(r'\b(?:suma|sumatoria|sum|promedio|average|neto|net amount|estadisticas|statistics|total acumulado|importe total|monto total|calculate total|maximo|minimo|mayor importe|mayor monto|importe mas alto|monto mas alto|menor importe|menor monto|importe mas bajo|monto mas bajo|maximum|minimum|highest amount|lowest amount|largest amount|smallest amount)\b',normalized)) and bool(re.search(r'\b(?:movimientos|transacciones|transactions|operaciones bancarias|operaciones del banco)\b',normalized))
 selected=[name for name in names if name!='guide_bank_rules' and not(is_count and name.startswith('get_') and name not in ('get_company_summary','get_transaction_stats')) and not(is_list and not is_count and name.endswith('_count'))]
 if is_stats:selected=[n for n in selected if n=='get_transaction_stats' or n=='unsupported']
 # The existing arnes has different operations for counts, status and balance comparisons.
 # Constrain only explicit action qualifiers, never a name, amount, account or entity.
 rule_noun=bool(re.search(r'\b(?:reglas?|rules?|normas de categorizacion)\b',normalized))
 include_all=bool(re.search(r'\b(?:total|todas?|incluid[ao]s?|incluso|aunque|including|all)\b',normalized))
 active_status=bool(re.search(r'\b(?:activ[ao]s?|activad[ao]s?|habilitad[ao]s?|vigentes?|en uso|active|enabled)\b',normalized))
 inactive_status=bool(re.search(r'\b(?:inactiv[ao]s?|deshabilitad[ao]s?|no (?:estan |se encuentran )?(?:activ[ao]s?|activad[ao]s?|habilitad[ao]s?|vigentes?)|inactive|disabled)\b',normalized))
 if (is_count or bool(re.search(r'\btotal\b',normalized))) and rule_noun:
  if inactive_status and not include_all:
   selected=[n for n in names if n in ('rules_count','rules_active_count','unsupported')]
  elif include_all:
   selected=[n for n in names if n in ('rules_count','unsupported')]
  elif active_status:selected=[n for n in names if n in ('rules_active_count','unsupported')]
 elif is_count and re.search(r'\b(?:cuentas? bancarias?|bank accounts?|cuentas? (?:de|del) banco)\b',normalized) and not re.search(r'\b(?:movimientos|transacciones|transactions)\b',normalized):
  selected=[n for n in names if n in ('bank_accounts_count','unsupported')]
 elif (is_list or re.search(r'\b(?:mostra|enumera|enumerame|ensena)\b',normalized)) and re.search(r'\b(?:periodos?|ejercicios?) (?:contables? )?fiscales?\b|\bfiscal periods?\b',normalized):
  selected=[n for n in names if n in ('get_fiscal_periods','unsupported')]
 elif not is_stats and re.search(r'\b(?:diferencia|comparar|difference|compare)\b',normalized) and re.search(r'\b(?:saldo de libros|book balance)\b',normalized) and re.search(r'\b(?:extracto|estado de cuenta|statement balance)\b',normalized):
  selected=[n for n in names if n in ('get_reconciliation_periods','unsupported')]
 # Explicit contract nouns are separate from quoted parameters. Do not let
 # a merchant, memo or date decide which existing system operation executes.
 intent=re.sub(r'["“”][^"“”]+["“”]','',normalized)
 def has(rx):return bool(re.search(rx,intent))
 read_request=is_count or is_list or is_stats or has(r'\b(?:necesito|quiero|dame|decime|dime|consulta|consultar|resumen|detalles|quien|quienes|cuales|cual|give|show|what|who|tell me|how many)\b')
 family=[]
 if read_request:
  audit=has(r'\b(?:auditoria|audit|registro de (?:(?:los|las) )?(?:cambios|acciones)|historial de (?:(?:los|las) )?(?:cambios|acciones))\b')
  reconciliation=has(r'\b(?:conciliaciones?|reconciliation|periodos? conciliados?)\b') or (has(r'\b(?:saldo de libros|book balance)\b') and has(r'\b(?:extracto|statement balance|estado de cuenta)\b') and has(r'\b(?:diferencia|difference|comparar|compare)\b'))
  statements=has(r'\b(?:extractos?|estados? de cuenta|bank statements?|resumenes? del banco)\b')
  movement=has(r'\b(?:movimientos|transacciones|transactions|operaciones bancarias|operaciones del banco)\b')
  if audit:family=['get_audit_logs']
  elif reconciliation and not movement:family=['get_reconciliation_periods']
  elif has(r'\b(?:periodos?|ejercicios?) (?:contables? )?fiscales?\b|\bfiscal periods?\b'):family=['get_fiscal_periods']
  elif has(r'\b(?:asientos?|libro diario|journal entries|journal entry)\b'):family=['get_journal_entries']
  elif has(r'\b(?:entidades clasificadas|entidades identificadas|relaciones comerciales|relaciones que tiene|business relationships|business entities)\b') or (has(r'\bentidades\b') and has(r'\b(?:relacion|relaciones|roles?|identificadas)\b')):family=['get_entity_contexts']
  elif statements and not movement:family=['get_bank_statements']
  elif rule_noun and not movement:
   if is_count or has(r'\btotal\b'):family=[n for n in ('rules_count','rules_active_count') if n in selected] or ['rules_count','rules_active_count']
   elif is_list:family=['get_bank_rules']
  elif movement:
   if is_stats:family=['get_transaction_stats']
   elif is_count:family=['transaction_count']
   elif is_list:family=['get_bank_transactions']
  elif has(r'\b(?:cuentas? bancarias?|cuentas? (?:de|del) banco|bank accounts?|bancos? asociados|bancos? tiene)\b') or (has(r'\bbancos?\b') and has(r'\bcuentas?\b')):
   family=['bank_accounts_count'] if is_count else ['get_bank_accounts'] if read_request else []
  elif has(r'\b(?:plan de cuentas|catalogo (?:de cuentas|contable|del mayor)|cuentas? contables?|cuentas? (?:de|del) mayor|chart of accounts|ledger accounts)\b'):
   family=['gl_accounts_count'] if is_count else ['get_gl_accounts'] if read_request else []
  elif has(r'\b(?:usuarios?|users?|permisos de la empresa|quienes tienen acceso)\b'):family=['get_users']
  elif (has(r'\b(?:resumen general|vista general|company overview|informacion general|descripcion general)\b') or (has(r'\bresumen\b') and has(r'\b(?:empresa|compania)\b'))):family=['get_company_summary']
 if family:selected=[n for n in names if n in family or n=='unsupported']
 ranks=sorted([(max(float(p[i]) for i,(n,_) in enumerate(examples) if n==name),name) for name in selected],reverse=True)
 result={'route':ranks[0][1],'score':ranks[0][0],'margin':ranks[0][0]-ranks[1][0],'alternatives':[n for v,n in ranks[:3]],'write':False}
 # Never execute an accounting read on a guessed target. Explicit target
 # names must resolve to an operation of the existing contract.
 if not family and (result['route'].startswith('get_') or result['route'].endswith('_count')):
  return {'route':'unsupported','score':0,'margin':0,'alternatives':result['alternatives'],'write':False,'reason':'unrecognized_tool_contract'}
 # A quoted transaction description is data, not part of the action request.
 # Retry only an abstaining list-vs-statistics ambiguity; never alter accepted routes.
 if allow_literal_retry and is_list and not is_count and not is_stats and result['margin']<.006 and set(result['alternatives'][:2])=={'get_transaction_stats','get_bank_transactions'} and re.search(r'\b(?:movimientos|transacciones|transactions|operaciones bancarias|operaciones del banco)\b',normalized):
  masked=re.sub(r'["“”][^"“”]+["“”]','',text)
  if masked!=text:
   retry=classify(masked,False)
   if retry['route']=='get_bank_transactions' and retry['score']>=.82 and retry['margin']>=.006:return retry
 return result
if sys.argv[1] in ('test','test-new','test-third'):
 rows=[]
 for line in (folder/('holdout-03.txt' if sys.argv[1]=='test-third' else 'holdout-02.txt' if sys.argv[1]=='test-new' else 'holdout.txt')).read_text(encoding='utf-8-sig').splitlines():
  expected,t=line.split('|',1);r=classify(t);r|={'expected':expected,'text':t,'correct':r['route']==expected};rows.append(r)
 report={'n':len(rows),'correct':sum(r['correct'] for r in rows),'rows':rows};(folder/('test-third-results.json' if sys.argv[1]=='test-third' else 'test-new-results.json' if sys.argv[1]=='test-new' else 'test-results.json')).write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8');print(json.dumps(report,ensure_ascii=True))
else:
 for line in sys.stdin.buffer:
  try:r=classify(json.loads(line.decode('utf8'))['text']);print(json.dumps(r),flush=True)
  except Exception:print(json.dumps({'route':'unsupported','score':0,'margin':0,'write':False}),flush=True)
