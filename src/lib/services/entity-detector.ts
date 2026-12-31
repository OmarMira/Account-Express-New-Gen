import {loadDetectionConfig} from '@/lib/config/detection-config';
if (typeof process === 'undefined' || !process.versions?.node) {
  throw new Error('Requires Node.js runtime (not Edge)');
}

import crypto from 'crypto';
import { logger } from '../logger';
import { normalizePattern } from '@/lib/services/pattern-normalizer';

// ========== RE-EXPORT FROM string-similarity ==========
import { jaroWinkler } from '@/lib/utils/string-similarity';
export { jaroWinkler, jaro } from '@/lib/utils/string-similarity';

// ========== INTERFACES TIPIFICADAS (V3.0 Zero-Any) ==========
export interface EntityDetectionConfig {
  clusterMode?:'fuzzy'|'exact'|'hybrid';
  sanitization: {
    stripPatterns: Array<{
      name: string;
      regex: string;
      replacement: string;
      flags?: string;
    }>;
  };
  extraction: {
    strategies: Array<{
      priority: number;
      pattern: string;
      description: string;
    }>;
  };
  clustering: {
    algorithm: string;
    threshold: number;
    canonicalSelection: string;
    minLength: number;
    stopWords: string[];
  };
  validation: {
    minOccurrences: number;
    ignorePatterns: string[];
    /** Bank-channel and movement vocabulary, never merchant or company names. */
    technicalTokens?: string[];
  };
}

export interface BankTransactionRaw {
  description: string;
  amount: number;
  date: string;
  id?: string;
}

export interface EntityCandidate {
  id: string;
  canonicalName: string;
  occurrences: number;
  directionProfile: {
    creditPct: number;
    debitPct: number;
  };
  sampleDescriptions: string[];
  /** Exact transaction IDs belonging to this cluster (populated only on demand). */
  matchedTransactionIds?: string[];
  sourceBankAccountId?:string;
  sourceBankAccountName?:string;
  totalAmount?: number;
  hasContext?: boolean;
  contextRole?: string;
  suggestedAccountCode?: string;
  suggestedAccountId?: string;
  confidence?: number;
  confidenceLabel?: 'high' | 'medium' | 'low';
  explanation?: string;
  /** Inferred direction from transaction history: 'credit' | 'debit' */
  direction?: 'credit' | 'debit';
  /** Cluster label for amount ranges (e.g. 'fijo', 'variable') */
  amountCluster?: string;
  /** Human-readable frequency label (e.g. 'mensual', 'único') */
  frequency?: string;
  /** Average transaction amount */
  avgAmount?: number;
  /** Whether this entity has an active FK-linked BankRule */
  isCovered?: boolean;
}

/** Partition an already clustered entity using its real member IDs, bank and
 * signed amounts. Even a single opposite-direction member is retained. */
export function partitionEntityCandidate(candidate:EntityCandidate,rows:Map<string,BankTransactionRaw&{bankAccountId:string;bankAccountName?:string}>):EntityCandidate[]{
  const groups=new Map<string,{direction:'debit'|'credit';bankAccountId:string;bankAccountName?:string;rows:Array<BankTransactionRaw&{bankAccountId:string}>}>();
  for(const id of candidate.matchedTransactionIds??[]){
    const movement=rows.get(id);if(!movement||!Number.isFinite(Number(movement.amount))||Number(movement.amount)===0)continue;
    const direction=Number(movement.amount)<0?'debit':'credit';
    const key=JSON.stringify([movement.bankAccountId,direction]);
    if(!groups.has(key))groups.set(key,{direction,bankAccountId:movement.bankAccountId,bankAccountName:movement.bankAccountName,rows:[]});
    groups.get(key)!.rows.push(movement);
  }
  return [...groups.values()].map(g=>({...candidate,
    id:crypto.createHash('sha256').update(JSON.stringify([candidate.id,g.bankAccountId,g.direction])).digest('hex').slice(0,24),
    occurrences:g.rows.length,directionProfile:{creditPct:Number(g.direction==='credit'),debitPct:Number(g.direction==='debit')},
    direction:g.direction,sourceBankAccountId:g.bankAccountId,sourceBankAccountName:g.bankAccountName,
    matchedTransactionIds:g.rows.map(r=>r.id!),sampleDescriptions:[...new Set(g.rows.map(r=>r.description))].slice(0,5),
    totalAmount:g.rows.reduce((sum,r)=>sum+Math.abs(Number(r.amount)),0)
  }));
}

// ========== CACHE DE CONFIGURACIÓN ==========
// Generic structural grammar; clustering settings come from each company.
// The JSON file is deprecated — use DetectionConfig DB table for overrides.
let cachedConfig: EntityDetectionConfig | null = null;

const DEFAULT_ENTITY_DETECTION_CONFIG: EntityDetectionConfig = {
  sanitization: {
    stripPatterns: [
      { name: 'remove_zelle_memos', regex: '\\bfor\\b.*', replacement: '', flags: 'gi' },
      // S7: solo marcadores de referencia reales, corridas de 10+ dígitos y montos; los
      // tokens alfanuméricos mixtos (TIENDA99, FARMACIA24) se conservan porque pueden
      // ser la identidad de la entidad, no un id de referencia.
      { name: 'remove_conf_ref_ids', regex: '(Conf#|Ref#|ID:|ID: Indn:|TRX)\\s*\\S*|\\b\\d{10,}\\b|\\$[\\d,]+\\.\\d{2}', replacement: '', flags: 'gi' },
      { name: 'remove_dates', regex: '\\b\\d{1,2}[\\/\\-\\.]\\d{1,2}[\\/\\-\\.]\\d{2,4}\\b', replacement: '' },
      { name: 'remove_banks_prefixes', regex: '\\b(DEPOSIT|MOBILE|PAYMENT|TRANSFER|Zelle payment)\\b', replacement: '', flags: 'gi' },
      { name: 'remove_descriptors', regex: '(DES:|WEB|CCD|PMT INFO:[^\\s]+)', replacement: '', flags: 'gi' },
    ],
  },
  extraction: {
    strategies: [
      // Structure of a statement, never a list of known companies. The ACH
      // merchant field, transfer participant and INDN are distinct roles.
      { priority: 1, pattern: String.raw`^([\p{L}\p{N}][\p{L}\p{N}\s.,&*'’/\-]{1,79}?)(?=\s+(?:DES\s*:|CO\s+ID\s*:|ID\s*:|INDN\s*:|CCD\b|WEB\b|PPD\b|POS\b|PURCHASE\b|\d{1,2}[/-]\d{1,2}\b)|$)`, description: 'Observed merchant text before a structural bank field.' },
      { priority: 2, pattern: String.raw`\b(?:from|to|payee)\s+([\p{L}\p{N}][\p{L}\p{N}\s.,&'’/\-]{1,79}?)(?=\s+(?:for|memo|conf(?:irmation)?|ref(?:erence)?|id|des)\b|$)`, description: 'Observed transfer participant.' },
      { priority: 3, pattern: String.raw`\bINDN\s*:\s*([\p{L}\p{N}][\p{L}\p{N}\s.,&'’/\-]{1,79}?)(?=\s+(?:CO\s+ID\s*:|ID\s*:|CCD\b|WEB\b)|$)`, description: 'Observed ACH individual, not inferred payee.' },
    ],
  },
  clustering: {
    algorithm: 'jaro-winkler',
    threshold: 0.85,
    canonicalSelection: 'most_frequent',
    minLength: 3,
    stopWords: ['LLC', 'INC', 'CORP', 'CO', 'PA', 'THE', 'AND', 'DES', 'PMNT'],
  },
  validation: {
    minOccurrences: 2,
    ignorePatterns: ['CASH', 'CHECK', 'FEE', 'INTEREST', 'BALANCE', 'MOBILE'],
    technicalTokens: ['ACH','CCD','WEB','PPD','POS','WIRE','EDI','EFT','ATM','CHECK','CHEQUE','CASH','MOBILE','COUNTER','ELECTRONIC','ONLINE','BANK','CREDIT','DEBIT','TRANSFER','DEPOSIT','WITHDRAWAL','PAYMENT','PURCHASE','REVERSAL','ADJUSTMENT','FEE','INTEREST','BALANCE','DIRECT','CARD','AUTO','AUTOMATIC','TRANSACTION','ENTRY','RETURN','DES'],
  },
};

export function loadConfig(): EntityDetectionConfig {
  if (cachedConfig) return cachedConfig;
  cachedConfig = { ...DEFAULT_ENTITY_DETECTION_CONFIG };
  return cachedConfig;
}

/** Tenant overrides affect detection, not a hidden process-wide setting. */
export async function loadCompanyEntityDetectionConfig(companyId:string):Promise<EntityDetectionConfig>{
 const settings=await loadDetectionConfig(companyId);const base=loadConfig();
 return {...base,clusterMode:settings.clusterMode,clustering:{...base.clustering,threshold:settings.threshold},validation:{...base.validation,minOccurrences:settings.minOccurrences}};
}

// ========== PRE-PROCESSING + SANITIZACIÓN ==========

/**
 * Applies configured strip patterns for entity detection.
 * This runs BEFORE name extraction — preserves case and most punctuation
 * so that extraction regexes can match against the original text format.
 * normalizePattern() is applied later for cluster key generation.
 */
export function preprocessForEntityDetection(desc: string, config: EntityDetectionConfig): string {
  let cleaned = desc;
  for (const pattern of config.sanitization.stripPatterns) {
    try {
      const flags = pattern.flags || 'gi';
      const rx = new RegExp(pattern.regex, flags);
      cleaned = cleaned.replace(rx, pattern.replacement ?? '');
    } catch (err) {
      logger.warn('ENTITY_DETECTOR_INVALID_REGEX', { pattern: pattern.name, error: String(err) });
    }
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

/**
 * Sanitizes a bank description for entity detection.
 * Step 1: Pre-process with configured strip patterns (preserves case/punctuation).
 * normalizePattern() is applied separately at the key-generation stage
 * (see clusterExact) to avoid breaking regex-based extraction.
 */
export function sanitizeDescription(desc: string, config: EntityDetectionConfig): string {
  return preprocessForEntityDetection(desc, config);
}

// ========== COMPONENTES DE EXTRACCIÓN (TODAS LAS ESTRATEGIAS) ==========
export interface ExtractedComponents {
  merchant: string | null; // P1: merchant at line start
  transferName: string | null; // P2: from/to transfer name
  indnName: string | null; // P3: INDN: ACH individual
}

/** A label made entirely of bank-protocol / movement tokens is structural
 * evidence of a transaction, not of a counterparty. An otherwise unknown
 * business remains eligible when it contains genuine non-channel words. */
function isStructuralParticipantLabel(value:string,config:EntityDetectionConfig):boolean{
  const words=value.normalize('NFKC').toUpperCase().match(/[\p{L}\p{N}]+/gu)??[];
  const vocabulary=new Set((config.validation.technicalTokens??DEFAULT_ENTITY_DETECTION_CONFIG.validation.technicalTokens??[]).map(v=>v.toUpperCase()));
  return words.length>0&&words.every(word=>vocabulary.has(word));
}

export function extractComponents(
  desc: string,
  config: EntityDetectionConfig,
): ExtractedComponents {
  const result: ExtractedComponents = { merchant: null, transferName: null, indnName: null };
  const strategies = [...config.extraction.strategies].sort((a, b) => a.priority - b.priority);

  for (const strategy of strategies) {
    try {
      const rx = new RegExp(strategy.pattern, 'iu');
      const match = desc.match(rx);
      if (match) {
        const extracted = (match[1] || match[0]).trim();
        if (extracted.length >= config.clustering.minLength && !isStructuralParticipantLabel(extracted,config)) {
          if (strategy.priority === 1 && !result.merchant) result.merchant = extracted;
          else if (strategy.priority === 2 && !result.transferName) result.transferName = extracted;
          else if (strategy.priority === 3 && !result.indnName) result.indnName = extracted;
        }
      }
    } catch (err) {
      logger.warn('EXTRACT_COMPONENTS_INVALID_STRATEGY', { error: String(err) });
    }
  }

  if(result.transferName&&!/\bDES\s*:/i.test(desc))result.merchant=null;
  return result;
}

// ========== EXTRACCIÓN CON ESTRATEGIAS PRIORIZADAS ==========
/** Preserve all observed names and keep their roles separate. */
export function extractStatementParticipants(description: string, config: EntityDetectionConfig = loadConfig()) {
  const fields = extractComponents(description, config);
  return ([['merchant', fields.merchant], ['transfer', fields.transferName], ['indn', fields.indnName]] as const).flatMap(([kind, name]) => {
    if(kind==='merchant'&&fields.transferName&&!/\bDES\s*:/i.test(description))return [];
    let value = kind === 'transfer' ? name?.replace(/(?:^|\s+)(?:conf(?:irmation)?|ref(?:erence)?|for|memo|id)\b.*$/i, '').trim() : name?.trim();
    // INDN fields in truncated bank descriptions may end with the next
    // technical marker rather than its value. Retain the name, not the marker.
    if (kind === 'indn') value = value?.replace(/\s+(?:CO(?:\s+ID)?|ID)$/i, '').trim();
    if(value&&isStructuralParticipantLabel(value,config))return [];
    return value && value.length >= 3 && !/^(?:conf|for|ref|memo|id|ach|edi|co)$/i.test(value) ? [{ kind, name: value }] : [];
  });
}
export function statementParticipantKey(name: string) {
  return name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function extractName(desc:string,config:EntityDetectionConfig):string|null{
 const participants=extractStatementParticipants(desc,config);
 // A transfer's from/to field is the observed counterparty. For ACH, the
 // structural merchant name outranks the individual identifier.
 return participants.find(p=>p.kind==='transfer')?.name??participants.find(p=>p.kind==='merchant')?.name??participants.find(p=>p.kind==='indn')?.name??null;
}
// ========== CLUSTER OPTIONS ==========
export interface ClusterOptions {
  mode?: 'fuzzy' | 'exact' | 'hybrid';
  threshold?: number;
  minOccurrences?: number;
  minLength?: number;
  smartFrequency?: boolean;
  extraNumberStrip?: boolean;
  /** Identity review must preserve the extracted name, including significant digits. */
  preserveIdentityName?: boolean;
  requireRole?: boolean;
  includeMatchedTransactionIds?: boolean;
}

// ========== CLUSTERING PRINCIPAL: DISPATCH BY MODE ==========
// ========== CLUSTER BY BEHAVIOR (WIZARD FLOW) ==========
export function clusterByBehavior(
  transactions: BankTransactionRaw[],
  config: EntityDetectionConfig,
): EntityCandidate[] {
  return clusterCandidates(transactions, config, {
    mode: 'exact',
    extraNumberStrip: true,
    smartFrequency: true,
  });
}

export function clusterCandidates(
  transactions: BankTransactionRaw[],
  config: EntityDetectionConfig,
  options?: ClusterOptions,
): EntityCandidate[] {
  const mode = options?.mode ?? config.clusterMode ?? 'fuzzy';

  if (mode === 'exact') {
    return clusterExact(transactions, config, options);
  }

  if(mode==='hybrid')return clusterHybrid(transactions,config,options);
  return clusterFuzzy(transactions, config, options);
}

// ========== MODO EXACTO: AGRUPACIÓN POR LLAVE NORMALIZADA ==========
function clusterExact(
  transactions: BankTransactionRaw[],
  config: EntityDetectionConfig,
  options?: ClusterOptions,
): EntityCandidate[] {
  const effectiveMinOccurrences = options?.minOccurrences ?? config.validation.minOccurrences;
  const effectiveMinLength = options?.minLength ?? config.clustering.minLength;
  const { stopWords } = config.clustering;
  const { ignorePatterns } = config.validation;

  const candidatesMap = new Map<
    string,
    {
      names: string[];
      count: number;
      credits: number;
      debits: number;
      creditSamples: Set<string>;
      debitSamples: Set<string>;
      totalAmount: number;
      matchedTransactionIds?: string[];
    }
  >();

  for (const tx of transactions) {
    // Skip zero-amount transactions (epsilon-safe for Prisma Decimal)
    if (Math.abs(Number(tx.amount)) < 0.00001) continue;
    let cleaned = sanitizeDescription(tx.description, config);

    // Apply extraNumberStrip BEFORE extraction if enabled
    if (options?.extraNumberStrip && !options.preserveIdentityName) {
      cleaned = cleaned.replace(/\b\d[\d.,\/-]*\b/g, '').replace(/\s{2,}/g, ' ').trim();
    }

    const name = extractName(tx.description,config)??extractName(cleaned,config);
    if (!name) continue;

    const nameUpper = name.toUpperCase();
    if (name.length < effectiveMinLength) continue;

    if (ignorePatterns.some((p) => new RegExp(`\\b${p}\\b`, 'i').test(nameUpper))) continue;
    if (stopWords.some((sw) => nameUpper === sw.toUpperCase())) continue;

    // Identity review keeps names distinct unless only case or whitespace differs.
    // Legacy behavioral grouping retains its existing normalized key.
    const key = options?.preserveIdentityName
      ? name.trim().replace(/\s+/g, ' ').toUpperCase()
      : normalizePattern(name.replace(/\b\d[\d.,\/-]*\b/g, ''));

    if (!key) continue; // skip if key is empty after stripping

    const absAmount = Math.abs(tx.amount);
    const isCredit = tx.amount > 0;
    if (candidatesMap.has(key)) {
      const cluster = candidatesMap.get(key)!;
      cluster.names.push(name);
      cluster.count++;
      cluster.totalAmount += absAmount;
      if (options?.includeMatchedTransactionIds && tx.id) {
        cluster.matchedTransactionIds ??= [];
        cluster.matchedTransactionIds.push(tx.id);
      }
      if (isCredit) {
        cluster.credits++;
        if (cluster.creditSamples.size < MAX_SAMPLES_PER_DIRECTION) cluster.creditSamples.add(tx.description);
      } else {
        cluster.debits++;
        if (cluster.debitSamples.size < MAX_SAMPLES_PER_DIRECTION) cluster.debitSamples.add(tx.description);
      }
    } else {
      candidatesMap.set(key, {
        names: [name],
        count: 1,
        credits: isCredit ? 1 : 0,
        debits: isCredit ? 0 : 1,
        creditSamples: isCredit ? new Set([tx.description]) : new Set(),
        debitSamples: isCredit ? new Set() : new Set([tx.description]),
        totalAmount: absAmount,
        ...(options?.includeMatchedTransactionIds && tx.id ? { matchedTransactionIds: [tx.id] } : {}),
      });
    }
  }

  return buildCandidatesFromMap(candidatesMap, effectiveMinOccurrences);
}

// ========== MODO FUZZY: JARO-WINKLER ORIGINAL (BACKWARD COMPATIBLE) ==========
function clusterFuzzy(
  transactions: BankTransactionRaw[],
  config: EntityDetectionConfig,
  options?: ClusterOptions,
): EntityCandidate[] {
  const candidatesMap = new Map<
    string,
    {
      names: string[];
      count: number;
      credits: number;
      debits: number;
      creditSamples: Set<string>;
      debitSamples: Set<string>;
      matchedTransactionIds?:string[];totalAmount:number;
    }
  >();

  const {stopWords}=config.clustering;const minLength=options?.minLength??config.clustering.minLength;const threshold=options?.threshold??config.clustering.threshold;
  const {ignorePatterns}=config.validation;const minOccurrences=options?.minOccurrences??config.validation.minOccurrences;

  for (const tx of transactions) {
    // Skip zero-amount transactions (epsilon-safe for Prisma Decimal)
    if (Math.abs(Number(tx.amount)) < 0.00001) continue;
    const cleaned = sanitizeDescription(tx.description, config);
    const name = extractName(tx.description,config)??extractName(cleaned,config);
    if (!name) continue;

    const nameUpper = name.toUpperCase();
    if (name.length < minLength) continue;

    if (ignorePatterns.some((p) => new RegExp(`\\b${p}\\b`, 'i').test(nameUpper))) continue;
    if (stopWords.some((sw) => nameUpper === sw.toUpperCase())) continue;

    let foundClusterKey: string | null = null;
    for (const key of candidatesMap.keys()) {
      if (jaroWinkler(nameUpper, key) >= threshold) {
        foundClusterKey = key;
        break;
      }
    }

    const isCredit = tx.amount > 0;
    if (foundClusterKey) {
      const cluster = candidatesMap.get(foundClusterKey)!;
      cluster.names.push(name);
      cluster.count++;cluster.totalAmount+=Math.abs(tx.amount);
      if(options?.includeMatchedTransactionIds&&tx.id){cluster.matchedTransactionIds??=[];cluster.matchedTransactionIds.push(tx.id);}
      if (isCredit) {
        cluster.credits++;
        if (cluster.creditSamples.size < MAX_SAMPLES_PER_DIRECTION) cluster.creditSamples.add(tx.description);
      } else {
        cluster.debits++;
        if (cluster.debitSamples.size < MAX_SAMPLES_PER_DIRECTION) cluster.debitSamples.add(tx.description);
      }
    } else {
      candidatesMap.set(nameUpper, {
        names: [name],
        count: 1,totalAmount:Math.abs(tx.amount),
        ...(options?.includeMatchedTransactionIds&&tx.id?{matchedTransactionIds:[tx.id]}:{}),
        credits: isCredit ? 1 : 0,
        debits: isCredit ? 0 : 1,
        creditSamples: isCredit ? new Set([tx.description]) : new Set(),
        debitSamples: isCredit ? new Set() : new Set([tx.description]),
      });
    }
  }

  return buildCandidatesFromMap(candidatesMap, minOccurrences);
}

/** Keep exact repeated groups intact; fuzzy matching only considers the
 * remaining rows, preventing duplicate coverage by the two methods. */
function clusterHybrid(transactions:BankTransactionRaw[],config:EntityDetectionConfig,options?:ClusterOptions):EntityCandidate[]{
 const indexed=transactions.map((row,index)=>({...row,id:String(index)}));
 const common={...options,includeMatchedTransactionIds:true};
 const exact=clusterExact(indexed,config,common);
 const covered=new Set(exact.flatMap(c=>c.matchedTransactionIds??[]));
 const fuzzy=clusterFuzzy(indexed.filter(row=>!covered.has(row.id)),config,common);
 return [...exact,...fuzzy].map(candidate=>{
   const ids=(candidate.matchedTransactionIds??[]).map(id=>transactions[Number(id)]?.id).filter((id):id is string=>Boolean(id));
   const {matchedTransactionIds:_,...rest}=candidate;
   return options?.includeMatchedTransactionIds?{...rest,matchedTransactionIds:ids}:rest;
 });
}
// ========== MUESTRAS REPRESENTATIVAS ==========
const MAX_SAMPLES_PER_DIRECTION = 3;
const MAX_TOTAL_SAMPLES = 5;

/**
 * Devuelve hasta `maxTotal` muestras representativas: intercala las muestras
 * de crédito y débito conservadas en el cluster, asegurando que la primera
 * muestra represente cada dirección cuando ambas existen.
 *
 * Backward-compatible: si el cluster tiene una sola dirección, devuelve las
 * primeras muestras de esa dirección sin cambios.
 */
function buildRepresentativeSamples(
  creditSamples: Set<string>,
  debitSamples: Set<string>,
  maxTotal: number = MAX_TOTAL_SAMPLES,
): string[] {
  const credits = Array.from(creditSamples);
  const debits = Array.from(debitSamples);
  const result: string[] = [];
  const limit = Math.min(maxTotal, credits.length + debits.length);
  let ci = 0;
  let di = 0;

  while (ci + di < limit && (ci < credits.length || di < debits.length)) {
    if (ci < credits.length) {
      result.push(credits[ci]!);
      ci += 1;
    }
    if (ci + di >= limit) break;
    if (di < debits.length) {
      result.push(debits[di]!);
      di += 1;
    }
  }

  return result;
}

// ========== CONSTRUIR RESULTADOS DESDE MAPA DE CLUSTERS (COMPARTIDO) ==========
function buildCandidatesFromMap(
  candidatesMap: Map<string, { names: string[]; count: number; credits: number; debits: number; creditSamples: Set<string>; debitSamples: Set<string>; totalAmount?: number; matchedTransactionIds?: string[] }>,
  minOccurrences: number,
): EntityCandidate[] {
  const result: EntityCandidate[] = [];
  for (const [key, cluster] of candidatesMap.entries()) {
    if (cluster.count < minOccurrences) continue;

    const nameCounts: Record<string, number> = {};
    let canonicalName = cluster.names[0]!;
    let maxCount = 0;
    for (const name of cluster.names) {
      nameCounts[name] = (nameCounts[name] || 0) + 1;
      if (nameCounts[name] > maxCount) {
        maxCount = nameCounts[name];
        canonicalName = name;
      }
    }

    const total = cluster.count;
    const creditPct = total > 0 ? cluster.credits / total : 0;
    const debitPct = total > 0 ? cluster.debits / total : 0;

    result.push({
      id: crypto.createHash('sha256').update(canonicalName).digest('hex').slice(0, 12),
      canonicalName,
      occurrences: total,
      directionProfile: { creditPct, debitPct },
      sampleDescriptions: buildRepresentativeSamples(
        cluster.creditSamples,
        cluster.debitSamples,
        MAX_TOTAL_SAMPLES,
      ),
      ...(cluster.matchedTransactionIds ? { matchedTransactionIds: cluster.matchedTransactionIds } : {}),
      totalAmount: cluster.totalAmount,
    });
  }

  return result;
}
