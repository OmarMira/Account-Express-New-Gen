'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  ClipboardList,
  Landmark,
  Upload,
  Sliders,
  CheckCheck,
  Receipt,
  BarChart3,
  CheckCircle2,
  Lock,
  PlayCircle,
  Loader2,
} from 'lucide-react';
import { useAuthStore, type ViewName } from '@/store/auth-store';
import { useLanguageStore } from '@/store/language-store';
import { cn } from '@/lib/utils';
import { logger } from '@/lib/logger';

interface WorkflowPanelProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface RuleSummary { rulesCreated: number; pendingGroups: number; totalGroups: number }

interface WorkflowStatus { completed: boolean; count: number; total?: number; pendingEntries?: number; postedEntries?: number }

interface NodeDefinition {
  key: string;
  view: ViewName;
  step: number;
  icon: React.ComponentType<{ className?: string }>;
  x: number;
  y: number;
  width: number;
  height: number;
}

// 4-Column Layout coordinates
// Col 1: Configuración (x=10)
// Col 2: Registro (x=280)
// Col 3: Conciliación (x=550)
// Col 4: Reportes (x=820)
const nodes: NodeDefinition[] = [
  {
    key: 'accounts',
    view: 'accounts',
    step: 1,
    icon: ClipboardList,
    x: 10,
    y: 20,
    width: 240,
    height: 110,
  },
  {
    key: 'banks',
    view: 'banks',
    step: 2,
    icon: Landmark,
    x: 10,
    y: 170,
    width: 240,
    height: 110,
  },
  {
    key: 'import',
    view: 'import',
    step: 3,
    icon: Upload,
    x: 280,
    y: 20,
    width: 240,
    height: 110,
  },
  {
    key: 'rules',
    view: 'bank-rules',
    step: 4,
    icon: Sliders,
    x: 280,
    y: 170,
    width: 240,
    height: 110,
  },
  {
    key: 'reconciliation',
    view: 'reconciliation',
    step: 5,
    icon: CheckCheck,
    x: 550,
    y: 20,
    width: 240,
    height: 110,
  },
  {
    key: 'journal',
    view: 'journal',
    step: 6,
    icon: Receipt,
    x: 550,
    y: 170,
    width: 240,
    height: 110,
  },
  {
    key: 'reports',
    view: 'reports',
    step: 7,
    icon: BarChart3,
    x: 820,
    y: 95,
    width: 240,
    height: 110,
  },
];

export function WorkflowPanel({ open, onOpenChange }: WorkflowPanelProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const activeCompany = useAuthStore((s) => s.activeCompany);
  const setCurrentView = useAuthStore((s) => s.setCurrentView);
  const companyId = activeCompany?.id;
  const t = useLanguageStore((s) => s.t);

  const [status, setStatus] = useState<Record<string, WorkflowStatus>>({});
  const [loading, setLoading] = useState(false);
  const [ruleSummary, setRuleSummary] = useState<RuleSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus({});
    setRuleSummary(null);
    if (companyId) {
      const fetchStatus = async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/dashboard/workflow-status?companyId=${companyId}`, { cache: 'no-store' });
          if (!res.ok) throw new Error('Workflow status unavailable');
          const data = await res.json();
          if (!cancelled) setStatus(data);
        } catch (err) {
          logger.error('Error fetching workflow status:', { error: String(err) });
        } finally {
          if (!cancelled) setLoading(false);
        }
      };
      void fetchStatus();
      // Request counts only, never the statement's transaction descriptions.
      const fetchRules = async () => {
        try {
          const params = new URLSearchParams({ companyId, all: '1', summary: '1' });
          const response = await fetch('/api/bank-rules/analyze-statement?' + params, { cache: 'no-store' });
          if (!response.ok) throw new Error('Rule summary unavailable');
          const summary = await response.json();
          if (!cancelled && Number.isInteger(summary.rulesCreated)
            && Number.isInteger(summary.pendingGroups) && Number.isInteger(summary.totalGroups)) {
            setRuleSummary(summary);
          }
        } catch (err) {
          logger.error('Error fetching rule summary:', { error: String(err) });
        }
      };
      void fetchRules();
    } else {
      setLoading(false);
    }
    return () => { cancelled = true; };
  }, [companyId]);

  // Availability is independent of completion: rules are optional, manual
  // journal work is possible, and partial reports remain accessible.
  const isAvailable = (key: string) => {
    if (!status.accounts) return false;
    switch (key) {
      case 'accounts': return true;
      case 'banks': return status.accounts.completed || !!status.banks?.count;
      case 'import': return !!status.banks?.count || !!status.import?.count;
      case 'rules': return status.accounts.completed || !!status.import?.count;
      case 'reconciliation': return !!status.import?.count;
      case 'journal':
      case 'reports': return status.accounts.completed || !!status.journal?.postedEntries;
      default: return false;
    }
  };
  const getState = (key: string) => {
    if (key === 'rules') {
      if (ruleSummary && !!status.import?.count && ruleSummary.pendingGroups === 0) return 'completed';
    } else if (status[key]?.completed) return 'completed';
    if (isAvailable(key)) return 'active';
    return 'locked';
  };

  const handleNodeClick = (nodeKey: string, view: ViewName) => {
    if (getState(nodeKey) === 'locked') return;
    if (view === 'accounts') {
      router.push('/accounts');
    } else {
      if (pathname !== '/') router.push('/');
      setCurrentView(view);
    }
    onOpenChange?.(false);
  };

  const getPathState = (sourceKey: string, targetKey: string) => {
    const source = getState(sourceKey);
    const target = getState(targetKey);
    if (source === 'completed' && target === 'completed') return 'completed';
    if (source !== 'locked' && target !== 'locked') return 'active';
    return 'locked';
  };
  const getPathColor = (sourceKey: string, targetKey: string) => {
    const state = getPathState(sourceKey, targetKey);
    if (state === 'completed') return 'stroke-emerald-500 stroke-[2] drop-shadow-[0_0_2px_rgba(16,185,129,0.5)]';
    if (state === 'active') return 'stroke-amber-500 stroke-[2] animate-flow drop-shadow-[0_0_3px_rgba(245,158,11,0.5)]';
    return 'stroke-muted-foreground/20 stroke-[1.5] dark:stroke-zinc-700/60';
  };
  const getPathMarker = (sourceKey: string, targetKey: string) =>
    `url(#arrow-${getPathState(sourceKey, targetKey)})`;
  // Orthogonal step-lines centered in the gaps
  // Gap widths: 30px (e.g. 250 to 280, middle at 265)
  // Arrow heads offset ends by 6px to avoid overlaying card borders.
  // Optional branches use distinct ports so they never merge with the direct paths.
  const connections = [
    { source: 'accounts', target: 'import', d: 'M 250 75 H 274' },
    { source: 'banks', target: 'import', d: 'M 250 225 H 265 V 100 H 274' },
    { source: 'import', target: 'rules', d: 'M 400 130 V 164' },
    { source: 'import', target: 'reconciliation', d: 'M 520 75 H 544' },
    { source: 'rules', target: 'reconciliation', d: 'M 520 190 H 535 V 100 H 544' },
    { source: 'rules', target: 'journal', d: 'M 520 225 H 544' },
    { source: 'reconciliation', target: 'journal', d: 'M 670 130 V 164' },
    { source: 'journal', target: 'reports', d: 'M 790 225 H 805 V 150 H 814' },
  ];

  return (
    <div className="w-full flex flex-col gap-5 max-h-[calc(100vh-100px)] overflow-auto bg-background">
      <div className="pb-4 border-b border-border/30">
        <h1 data-context-help="workflow.heading" className="text-2xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary-text bg-clip-text text-transparent">
          {t('workflow.title')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t('workflow.subtitle')}</p>
      </div>

      {!companyId ? (
        <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground flex-1">
          <Landmark className="size-12 mb-4 text-muted-foreground/50" />
          <p>{t('workflow.selectCompany')}</p>
        </div>
      ) : loading && Object.keys(status).length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 flex-1">
          <Loader2 className="size-8 animate-spin text-primary mb-2" />
          <p className="text-sm text-muted-foreground">{t('workflow.loading')}</p>
        </div>
      ) : (
        <div className="py-2 w-full flex-1 overflow-x-auto">
          <div className='mx-auto w-[1080px]'>
          {/* Header row for the columns */}
          <div className="w-[1080px] grid grid-cols-4 gap-5 mb-2">
            <div className="text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 bg-background/90 px-3 py-1 rounded-full border border-border/50 shadow-xs">
                {t('workflow.initialSetup')}
              </span>
            </div>
            <div className="text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 bg-background/90 px-3 py-1 rounded-full border border-border/50 shadow-xs">
                {t('workflow.recordTransactions')}
              </span>
            </div>
            <div className="text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 bg-background/90 px-3 py-1 rounded-full border border-border/50 shadow-xs">
                {t('workflow.reconciliationJournal')}
              </span>
            </div>
            <div className="text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 bg-background/90 px-3 py-1 rounded-full border border-border/50 shadow-xs">
                {t('workflow.reportsClose')}
              </span>
            </div>
          </div>

          {/* SVG & Cards Canvas */}
          <div className="relative w-[1080px] h-[300px] shrink-0">
            {/* Connection paths */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <style>
                {`
                  @keyframes flow {
                    to {
                      stroke-dashoffset: -20;
                    }
                  }
                  .animate-flow {
                    stroke-dasharray: 6, 4;
                    animation: flow 1.2s linear infinite;
                  }
                `}
              </style>
              <defs>
                <marker
                  id="arrow-completed"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--app-success)" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--app-warning)" />
                </marker>
                <marker
                  id="arrow-locked"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 0 1.5 L 8 5 L 0 8.5 z"
                    fill="var(--app-muted-foreground)"
                    className="dark:fill-zinc-700 fill-zinc-300"
                  />
                </marker>
              </defs>
              {connections.map((conn, idx) => (
                <g key={idx}>
                  {/* Outer track groove for visual structure */}
                  <path
                    d={conn.d}
                    fill="none"
                    className="stroke-zinc-100/10 dark:stroke-zinc-800/30 stroke-[4.5]"
                  />
                  {/* Glowing/Flowing connection line */}
                  <path
                    d={conn.d}
                    fill="none"
                    className={getPathColor(conn.source, conn.target)}
                    markerEnd={getPathMarker(conn.source, conn.target)}
                    data-context-help="workflow.edge" data-context-help-detail={`${t(`workflow.${conn.source}Title`)} → ${t(`workflow.${conn.target}Title`)}`} data-workflow-edge={conn.source + '-' + conn.target}
                  />
                </g>
              ))}
            </svg>

            {/* Node Cards */}
            {nodes.map((node) => {
              const stepStatus = status[node.key];
              const state = getState(node.key);
              const isCompleted = state === 'completed';
              const isActive = state === 'active';
              const isLocked = state === 'locked';
              const count = stepStatus?.count ?? 0;

              const nodeTitle = t(`workflow.${node.key}Title`);
              let nodeDescription = t(`workflow.${node.key}Desc`);

              const extraLines: string[] = [];
              let badgeText = t('workflow.pending');
              if (isLocked) badgeText = t('workflow.locked');
              else if (node.key === 'rules') {
                badgeText = ruleSummary ? t('workflow.rulesCount').replace('{count}', String(ruleSummary.rulesCreated)) : t('workflow.summaryUnknown');
                nodeDescription = ruleSummary
                  ? t('workflow.groupsPending').replace('{count}', String(ruleSummary.pendingGroups))
                  : t('workflow.summaryUnknown');
                if (ruleSummary) {
                  extraLines.push(t('workflow.groupsProgress').replace('{count}', String(ruleSummary.totalGroups - ruleSummary.pendingGroups)).replace('{total}', String(ruleSummary.totalGroups)));
                  extraLines.push(t('workflow.rulesProgress').replace('{count}', String(count)).replace('{total}', String(stepStatus?.total ?? 0)));
                }
              } else if (node.key === 'journal') {
                const total = stepStatus?.total ?? 0;
                const pendingEntries = stepStatus?.pendingEntries ?? 0;
                badgeText = t('workflow.entriesCount').replace('{count}', String(stepStatus?.postedEntries ?? 0));
                nodeDescription = t('workflow.journalProgress').replace('{count}', String(count)).replace('{total}', String(total));
                extraLines.push(t('workflow.unpostedMovements').replace('{count}', String(Math.max(0, total - count))));
                extraLines.push(t('workflow.pendingEntries').replace('{count}', String(pendingEntries)));
              } else if (node.key === 'reconciliation') {
                const total = stepStatus?.total ?? 0;
                const pending = Math.max(0, total - count);
                const pendingEntries = stepStatus?.pendingEntries ?? 0;
                badgeText = isCompleted ? t('workflow.ready')
                  : pending > 0 ? t('workflow.unreconciledCount').replace('{count}', String(pending))
                  : pendingEntries > 0 ? t('workflow.pendingEntries').replace('{count}', String(pendingEntries))
                  : t('workflow.pending');
                nodeDescription = t(`workflow.${node.key}Progress`)
                  .replace('{count}', String(count)).replace('{total}', String(total));
              } else if (node.key === 'reports') {
                badgeText = isCompleted ? t('workflow.ready') : t('workflow.partial');
              } else if (isCompleted) {
                const countKey = node.key === 'accounts' ? 'accountsCount'
                  : node.key === 'banks' ? 'banksCount' : 'txsCount';
                badgeText = t(`workflow.${countKey}`).replace('{count}', String(count));
              }
              return (
                <button
                  key={node.key}
                  data-workflow-state={state}
                  data-context-help={`workflow.${node.key}`} data-context-help-detail={[badgeText, nodeDescription, ...extraLines].join("\n")} data-workflow-node={node.key}
                  title={node.key === 'rules' && ruleSummary ? t('workflow.rulesProgress').replace('{count}', String(count)).replace('{total}', String(stepStatus?.total ?? 0)) : node.key === 'journal' ? t('workflow.journalProgress').replace('{count}', String(count)).replace('{total}', String(stepStatus?.total ?? 0)) : undefined}
                  onClick={() => handleNodeClick(node.key, node.view)}
                  disabled={isLocked}
                  className={cn(
                    'absolute flex items-center gap-3 rounded-xl p-2.5 text-left border transition-all duration-300 shadow-sm',
                    isCompleted &&
                      'border-success/40 bg-success/15 hover:bg-success/25 hover:scale-[1.02] active:scale-[0.98] cursor-pointer',
                    isActive &&
                      'border-warning/40 bg-warning/15 ring-2 ring-warning/40 shadow-[0_0_8px_rgba(245,158,11,0.2)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer',
                    isLocked && 'border-border/40 bg-muted/20 opacity-60 cursor-not-allowed',
                  )}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                >
                  <div className="flex items-center gap-2.5 h-full w-full">
                    {/* Left icon wrapper */}
                    <div
                      className={cn(
                        'p-2 rounded-lg flex items-center justify-center border shrink-0',
                        isCompleted && 'bg-success/15 border-success/20 text-success-text',
                        isActive &&
                          'bg-warning/15 border-warning/20 text-warning shadow-inner',
                        isLocked && 'bg-muted/40 border-border/30 text-muted-foreground',
                      )}
                    >
                      <node.icon className="size-5" />
                    </div>

                    {/* Right content */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          {t('workflow.step').replace('{num}', node.step.toString())}
                        </span>
                        <div className="flex items-center gap-1">
                          <span
                            className={cn(
                              'inline-flex items-center rounded-sm px-1 py-0.2 text-[10px] font-bold border uppercase tracking-wide',
                              isCompleted &&
                                'bg-success/15 text-success-text border-success/20',
                              isActive &&
                                'bg-warning/15 text-warning border-warning/20',
                              isLocked && 'bg-muted text-muted-foreground border-border/50',
                            )}
                          >
                            {badgeText}
                          </span>
                          {isCompleted ? (
                            <CheckCircle2 className="size-3 text-success-text" />
                          ) : isActive ? (
                            <PlayCircle className="size-3 text-warning animate-pulse" />
                          ) : (
                            <Lock className="size-2.5 text-muted-foreground/60" />
                          )}
                        </div>
                      </div>

                      <div className="mt-0.5">
                        <h4 className="text-[13px] font-bold tracking-tight text-foreground">
                          {nodeTitle}
                        </h4>
                        <p className="text-[11px] text-muted-foreground font-normal leading-tight mt-0.5 break-words">
                          {nodeDescription}
                        </p>
                        {extraLines.map(line => <p key={line} className='text-[11px] text-muted-foreground leading-tight break-words'>{line}</p>)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
