'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguageStore } from '@/store/language-store';
import { useAuthStore } from '@/store/auth-store';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ROLE_LABELS, type EntityRole } from '@/lib/constants/entity-roles';
import {
  Loader2,
  Users,
  Building2,
  CreditCard,
  Globe,
  LayoutDashboard,
  RefreshCw,
  ChevronRight,
  CheckCircle2,
  Landmark,
} from 'lucide-react';

interface EntityContextItem {
  id: string;
  pattern: string;
  role: string;
}

interface CategoryColor {
  border: string;
  bg: string;
  iconBg: string;
  iconText: string;
  badge: string;
  check: string;
}

interface CategoryConfig {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  items: EntityContextItem[];
  color: CategoryColor;
}

const CATEGORY_COLORS: Record<string, CategoryColor> = {
  people: {
    border: 'border-primary/40',
    bg: 'bg-primary/5',
    iconBg: 'bg-primary/10 border-primary/20',
    iconText: 'text-primary-text',
    badge: 'bg-primary/10 text-primary-text border-primary/20',
    check: 'text-primary-text',
  },
  companies: {
    border: 'border-violet-500/40',
    bg: 'bg-violet-500/5',
    iconBg: 'bg-violet-500/10 border-violet-500/20',
    iconText: 'text-violet-500',
    badge: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
    check: 'text-violet-500',
  },
  financial: {
    border: 'border-warning/40',
    bg: 'bg-warning/5',
    iconBg: 'bg-warning/10 border-warning/20',
    iconText: 'text-warning',
    badge: 'bg-warning/10 text-warning border-warning/20',
    check: 'text-warning',
  },
  platforms: {
    border: 'border-info/40',
    bg: 'bg-info/5',
    iconBg: 'bg-info/10 border-info/20',
    iconText: 'text-info',
    badge: 'bg-info/10 text-info border-info/20',
    check: 'text-info',
  },
  other: {
    border: 'border-border',
    bg: 'bg-muted',
    iconBg: 'bg-muted border-border',
    iconText: 'text-muted-foreground',
    badge: 'bg-muted text-muted-foreground border-border',
    check: 'text-muted-foreground',
  },
};

const VISUAL_STYLES = [
  { icon: Users, color: CATEGORY_COLORS.people },
  { icon: Building2, color: CATEGORY_COLORS.companies },
  { icon: CreditCard, color: CATEGORY_COLORS.financial },
  { icon: Globe, color: CATEGORY_COLORS.platforms },
  { icon: LayoutDashboard, color: CATEGORY_COLORS.other },
];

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
function relationshipLabel(role: string, t: Translate) {
  if (sharedOwnersRelationship(role)) return t('bankRules.statementAnalysis.relationshipSharedOwners');
  const known = explicitRole(role, t);
  return known ? translatedRole(known, 1, t) : role.trim();
}
function categoryLabel(role: string, count: number, t: Translate) {
  const known = explicitRole(role, t);
  return known ? translatedRole(known, count, t) : relationshipLabel(role, t);
}
function capitalizeName(name: string): string {
  return name.replace(/\b\w/g, (c) => c.toUpperCase());
}

const CARD_W = 260;
const CARD_GAP = 20;
const COMPANY_W = 280;
const COMPANY_H = 88;
const COMPANY_Y = 10;
const ARROW_PAD = 6;
const CATEGORY_START_Y = COMPANY_Y + COMPANY_H + 80;
const ROW_H = 225;

export function CompanyStructureView() {
  const t = useLanguageStore((s) => s.t);
  const activeCompany = useAuthStore((s) => s.activeCompany);
  const companyId = activeCompany?.id;
  const [snapshot, setSnapshot] = useState<{ companyId: string; items: EntityContextItem[] } | null>(null);
  const entities = snapshot?.companyId === activeCompany?.id ? snapshot?.items ?? [] : [];
  const requestVersion = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryConfig | null>(null);

  const fetchEntities = useCallback(async () => {
    if (!companyId) return;

    const version = ++requestVersion.current;
    setSelectedCategory(null);
    setLoading(true);
    setError(null);
    try {
      const collected: EntityContextItem[] = [];
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({ companyId, page: String(page), limit: '1000', sortBy: 'role', sortDir: 'asc', includeRemembered: '1', rememberedPage: String(page), rememberedLimit: '1000' });
        const res = await fetch('/api/entity-context?' + query);
        if (!res.ok) throw new Error('Failed to load entities');
        const data = await res.json();
        if (version !== requestVersion.current) return;
        collected.push(...(data.data ?? []));
        for (const memory of data.remembered ?? []) {
          collected.push({ id: 'memory:' + memory.id, pattern: memory.name, role: memory.relationship });
        }
        if (!(page < (data.pagination?.totalPages ?? 1)) && !data.rememberedHasMore) break;
      }
      if (version === requestVersion.current) setSnapshot({ companyId, items: collected });
    } catch {
      if (version === requestVersion.current) setError(t('common.error'));
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [companyId, t]);

  useEffect(() => {
    fetchEntities();
    return () => { requestVersion.current++; };
  }, [fetchEntities]);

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
  const activeCategories: CategoryConfig[] = [...groupMap.entries()]
    .sort((a, b) => a[1].label.localeCompare(b[1].label))
    .map(([id, group], index) => ({ id, ...group, label: categoryLabel(group.items[0].role, group.items.length, t), ...VISUAL_STYLES[index % VISUAL_STYLES.length] }));
  const categoryMap = new Map(activeCategories.map(category => [category.id, category.items]));
  const totalEntities = knownNames.size;
  const hasData = totalEntities > 0;

  const COLS = activeCategories.length || 1;
  const totalRows = 1;
  const cardsW = COLS * (CARD_W + CARD_GAP) - CARD_GAP;
  const containerW = Math.max(COMPANY_W, cardsW);
  const containerH = CATEGORY_START_Y + totalRows * ROW_H;
  const companyX = (containerW - COMPANY_W) / 2;

  const companyCenterX = companyX + COMPANY_W / 2;
  const companyBottom = COMPANY_Y + COMPANY_H;

  function getCategoryX(index: number) {
    return (containerW - cardsW) / 2 + index * (CARD_W + CARD_GAP);
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="pb-4 border-b border-border/30">
        <h1 data-context-help="structure.heading" className="text-2xl font-bold tracking-tight bg-gradient-to-r from-primary to-info bg-clip-text text-transparent">
          {activeCompany?.legalName ?? t('companyStructure.title')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t('companyStructure.subtitle')}</p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="w-[280px] rounded-xl border border-border/40 bg-card/50 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="size-9 rounded-lg" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="flex items-center gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3">
          <Loader2 className="size-4 text-destructive shrink-0" />
          <p className="text-sm text-muted-foreground flex-1">{error}</p>
          <Button variant="ghost" size="sm" data-context-help="structure.refresh" onClick={fetchEntities} className="gap-1.5">
            <RefreshCw className="size-3.5" />
            {t('common.retry')}
          </Button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && !hasData && (
        <div className="flex items-center gap-3 rounded-xl border border-border/40 bg-card/50 p-3">
          <Building2 className="size-4 text-muted-foreground shrink-0" />
          <div>
            <p className="text-sm font-medium">{t('companyStructure.emptyTitle')}</p>
            <p className="text-xs text-muted-foreground">{t('companyStructure.emptyDescription')}</p>
          </div>
        </div>
      )}

      {/* Structure View — Flow Chart */}
      {!loading && !error && hasData && (
        <div className="flex w-full flex-wrap items-start gap-6" data-testid="structure-layout">
          <div className="min-w-0 flex overflow-x-auto" style={{ flex: `1 1 ${containerW}px` }} data-testid="structure-diagram">
          <div className="relative shrink-0 mx-auto" style={{ width: `${containerW}px`, height: `${containerH}px` }}>
            {/* SVG Connections — rendered first, behind cards */}
            <svg
              className="absolute pointer-events-none z-0"
              width={containerW}
              height={containerH}
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <marker
                  id="struct-arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--app-success)" />
                </marker>
              </defs>
              {activeCategories.map((cat, index) => {
                const catX = getCategoryX(index) + CARD_W / 2;
                const catTop = CATEGORY_START_Y - ARROW_PAD;
                const midY = companyBottom + (catTop - companyBottom) / 2;
                return (
                  <path
                    key={cat.id}
                    d={`M ${companyCenterX} ${companyBottom} V ${midY} H ${catX} V ${catTop}`}
                    fill="none"
                    className="stroke-[2] stroke-emerald-500/60 drop-shadow-[0_0_3px_rgba(16,185,129,0.4)]"
                    markerEnd="url(#struct-arrow)"
                  />
                );
              })}
            </svg>

            {/* Company Card */}
            <div
              data-context-help="structure.company" data-context-help-detail={`${activeCompany?.legalName ?? ""} · ${totalEntities}`} className="absolute z-10"
              style={{ left: `${companyX}px`, top: `${COMPANY_Y}px`, width: `${COMPANY_W}px` }}
            >
              <div className="flex items-center gap-3 rounded-xl p-3 border border-success/40 bg-success/5 shadow-sm">
                <div className="p-2 rounded-lg flex items-center justify-center border bg-success/10 border-success/20 text-success-text">
                  <Landmark className="size-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-wider">
                    {t('companyStructure.title')}
                  </span>
                  <h4 className="text-[11px] font-bold tracking-tight text-foreground truncate">
                    {activeCompany?.legalName}
                  </h4>
                  <p className="text-xs text-muted-foreground break-words whitespace-normal">
                    {t(totalEntities === 1 ? 'companyStructure.entityCount' : 'companyStructure.entityCountPlural', { count: totalEntities })}
                  </p>
                </div>
                <CheckCircle2 className="size-3 text-success-text shrink-0" />
              </div>
            </div>

            {/* Category Cards — only active */}
            {activeCategories.map((category, index) => {
              const items = categoryMap.get(category.id) ?? [];
              const Icon = category.icon;
              const x = getCategoryX(index);
              const { color } = category;

              return (
                <div
                  key={category.id}
                  data-context-help="structure.category" data-context-help-detail={`${category.label} · ${items.length}`}
                  role="button" tabIndex={0} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedCategory(category); } }} onClick={() => setSelectedCategory(category)}
                  className={cn(
                    'absolute z-10 flex flex-col rounded-xl p-2.5 border shadow-sm cursor-pointer transition-all duration-200 hover:shadow-md hover:scale-[1.02]',
                    color.border,
                    color.bg,
                  )}
                  style={{ left: `${x}px`, top: `${CATEGORY_START_Y}px`, width: `${CARD_W}px` }}
                >
                  {/* Header */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className={cn('p-1.5 rounded-lg flex items-center justify-center border shrink-0', color.iconBg, color.iconText)}>
                      <Icon className="size-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 title={category.label} className="text-xs font-bold tracking-tight text-foreground break-words whitespace-normal">
                        {category.label}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={cn('inline-flex items-center rounded-sm px-1 py-0.2 text-[7px] font-bold border uppercase tracking-wide', color.badge)}>
                        {items.length}
                      </span>
                      <CheckCircle2 className={cn('size-3', color.check)} />
                    </div>
                  </div>

                  {/* Entity List */}
                  <ul className="space-y-0.5 flex-1">
                    {items.slice(0, 3).map((item) => (
                      <li data-context-help="structure.entity" data-context-help-detail={capitalizeName(item.pattern)} key={item.id}>
                        <span className="block rounded px-1.5 py-1 text-xs text-muted-foreground break-words whitespace-normal">
                          {capitalizeName(item.pattern)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* View More */}
                  {items.length > 3 && (
                    <span className={cn('mt-1 flex w-full items-center gap-1 rounded px-1.5 py-1 text-[9px] font-medium', color.iconText)}>
                      {t('companyStructure.andMore', { count: items.length - 3 })}
                      <ChevronRight className="size-2.5" />
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          </div>
          <aside aria-label={t('companyStructure.summaryTitle')} data-testid="structure-summary"
            data-context-help="structure.summary" data-help-region=""
            className="min-w-0 w-full basis-[300px] grow-0 shrink self-start rounded-xl border border-border/60 bg-card p-5 space-y-4"
          >
            <div className="space-y-1">
              <h2 data-context-help="structure.summary" className="text-sm font-semibold tracking-tight text-foreground">{t('companyStructure.summaryTitle')}</h2>
              <p className="text-base font-semibold text-primary-text break-words">{activeCompany?.legalName}</p>
            </div>
            <div data-context-help="structure.summaryCounts" data-context-help-detail={String(totalEntities) + ' · ' + String(activeCategories.length)}
              className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <span className="block text-xl font-bold tabular-nums text-foreground">{totalEntities}</span>
                <span className="text-xs text-muted-foreground">{t('companyStructure.summaryEntities')}</span>
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
                <span className="block text-xl font-bold tabular-nums text-foreground">{activeCategories.length}</span>
                <span className="text-xs text-muted-foreground">{t('companyStructure.summaryCategories')}</span>
              </div>
            </div>
            <ul className="space-y-2">
              {activeCategories.map(category => (
                <li key={category.id} data-context-help="structure.summaryGroup"
                  data-context-help-detail={`${category.label} · ${category.items.length}`}
                  className="border-b border-border/40 pb-2 last:border-0 last:pb-0">
                  <div className="flex items-baseline gap-2">
                    <span className={cn('shrink-0 text-xs font-semibold tabular-nums', category.color.iconText)}>{category.items.length}</span>
                    <span className="text-sm font-medium text-foreground break-words min-w-0">{category.label}</span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground break-words">
                    {category.items.slice(0, 3).map(item => capitalizeName(item.pattern)).join(', ')}
                    {category.items.length > 3 && ` · ${t('companyStructure.andMore', { count: category.items.length - 3 })}`}
                  </p>
                </li>
              ))}
            </ul>
            {activeCategories.reduce((total, category) => total + category.items.length, 0) > totalEntities && (
              <p className="text-xs text-muted-foreground">{t('companyStructure.summaryOverlap')}</p>
            )}
            <div data-context-help="structure.summaryGuide" className="border-t border-border/60 pt-3 space-y-2">
              <p className="text-xs font-semibold text-foreground">{t('companyStructure.summaryReadTitle')}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{t('companyStructure.summaryRead')}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{t('companyStructure.summaryLimits')}</p>
            </div>
          </aside>
        </div>
      )}
      {/* Category Detail Modal */}
      <Dialog open={!!selectedCategory} onOpenChange={(open) => !open && setSelectedCategory(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle data-context-help="structure.category" className="flex items-center gap-2">
              {selectedCategory && (
                <>
                  <span className={cn('p-1.5 rounded-lg border', selectedCategory.color.iconBg, selectedCategory.color.iconText)}>
                    <selectedCategory.icon className="size-4" />
                  </span>
                  {selectedCategory.label}
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          {selectedCategory && (
            <ul className="space-y-1 max-h-[300px] overflow-y-auto">
              {(categoryMap.get(selectedCategory.id) ?? []).map((item) => (
                <li data-context-help="structure.entity" data-context-help-detail={capitalizeName(item.pattern)} key={item.id} className="flex flex-col gap-1 rounded-lg border border-border/40 px-4 py-3">
                  <span className="text-base font-semibold break-words whitespace-normal">{capitalizeName(item.pattern)}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground break-words whitespace-normal">
                    {item.id.startsWith("memory:") ? item.role : relationshipLabel(item.role, t)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
