'use client';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';
import { CompanyDate } from '@/components/ui/company-date';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLanguageStore } from '@/store/language-store';
import { useAuthStore } from '@/store/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { conciseBusinessActivity, publicBusinessExcerpt, publicBusinessLabel, publicBusinessNameMatch, observedPublicBusinessDomain } from '@/lib/services/public-business-domain';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Trash2, Loader2, Plus, Pencil } from 'lucide-react';
import { UI_ROLES } from '@/lib/constants/entity-roles';
import { AccountSelector, type GlAccountOption } from '@/components/spa/journal/AccountSelector';

interface EntityItem {
  id: string;
  pattern: string;
  role: string;
  source: string;
  createdAt: string;
  isCandidate?: boolean;
  occurrences?: number;
  userDescription?: string | null;
}

interface PaginatedResponse {
  data: EntityItem[];
  remembered?: { id: string; name: string; relationship: string }[];
  rememberedHasMore?: boolean;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const ROLES = UI_ROLES.map((role) => ({
  value: role,
  key: `entityManagement.role.${role}`,
}));

type TabView = 'all' | 'otros';
type RelationshipEvidence = { relationship: string | null; roles: string[]; ruleCount: number; accounts: { code: string; name: string }[] };
type PendingRow = { description?: string; state: string; draftRule?: unknown; entity?: { id?: string; name: string; confirmedRole?: string | null; confirmedIdentity?: string; rememberedRelationship?: string | null; evidence?: RelationshipEvidence } | null };
type PublicMatch = { name: string; summary: string; url: string; identityOnly?: boolean };
type MemoryEditor = { companyId: string; id?: string; name: string; relationship: string };
const entityKey = (name: string) => name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();

export function EntityManagementPage() {
  const t = useLanguageStore((s) => s.t);
  const language = useLanguageStore((s) => s.language);
  const activeCompany = useAuthStore((s) => s.activeCompany);
  const setCurrentView = useAuthStore((s) => s.setCurrentView);

  const [tab, setTab] = useState<TabView>('all');
  const [pendingNames, setPendingNames] = useState<{ companyId: string; items: { name: string; count: number }[]; groups: number; registered: number; ungrouped: number } | null>(null);
  const pendingSnapshot = pendingNames?.companyId === activeCompany?.id ? pendingNames : null;
  const pending = pendingSnapshot?.items ?? [];
  const [editMemory, setEditMemory] = useState<MemoryEditor | null>(null);
  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [localEvidence, setLocalEvidence] = useState<RelationshipEvidence | null>(null);
  const [publicMatches, setPublicMatches] = useState<PublicMatch[]>([]);
  const [analysisMessage, setAnalysisMessage] = useState('');
  const [searchName, setSearchName] = useState('');

  const analysisRequest = useRef<AbortController | null>(null);
  const companyRef = useRef(activeCompany?.id);

  const editor = editMemory?.companyId === activeCompany?.id ? editMemory : null;
  const closeMemory = () => {
    analysisRequest.current?.abort();
    setAnalysisBusy(false); setEditMemory(null);
  };
  const openMemory = (item: { id?: string; name: string; relationship?: string }) => {
    if (!activeCompany?.id || memoryBusy) return;
    analysisRequest.current?.abort();
    setAnalysisBusy(false); setLocalEvidence(null); setPublicMatches([]); setAnalysisMessage('');
    setEditMemory({ ...item, companyId: activeCompany.id, relationship: item.relationship ?? '' });
    setMemoryText(item.relationship ?? '');
    setSearchName(publicBusinessLabel(item.name));

  };
  useLayoutEffect(() => { companyRef.current = activeCompany?.id; return () => { analysisRequest.current?.abort(); }; }, [activeCompany?.id]);
  const [memoryText, setMemoryText] = useState('');
  const [memoryBusy, setMemoryBusy] = useState(false);

  const [entities, setEntities] = useState<EntityItem[]>([]);
  const { sort, toggle } = useListSort<'pattern' | 'role' | 'userDescription' | 'source' | 'createdAt'>({ column: 'createdAt', order: 'desc' });
  const loadVersion = useRef(0);
  const displayEntities = tab === 'otros' ? sortListRows(entities, sort, { pattern: e => e.pattern, role: e => e.role, userDescription: e => e.userDescription, source: e => e.source, createdAt: e => e.createdAt }) : entities;
  const [rememberedRecord, setRememberedRecord] = useState<{ companyId: string; items: NonNullable<PaginatedResponse["remembered"]> } | null>(null);
  const remembered = rememberedRecord?.companyId === activeCompany?.id ? rememberedRecord?.items ?? [] : [];
  const [rememberedHasMore, setRememberedHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editEntity, setEditEntity] = useState<EntityItem | null>(null);
  const [editRole, setEditRole] = useState('');
  const [saving, setSaving] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [entityLookup, setEntityLookup] = useState<Record<string, EntityItem>>({});

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createPattern, setCreatePattern] = useState('');
  const [createRole, setCreateRole] = useState('');
  const [createGlAccountId, setCreateGlAccountId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [accounts, setAccounts] = useState<GlAccountOption[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  // ─── Batch reclassify state ─────────────────────────────────────────
  const [reclassifyDialogOpen, setReclassifyDialogOpen] = useState(false);
  const [reclassifyRole, setReclassifyRole] = useState('');
  const [reclassifying, setReclassifying] = useState(false);

  const loadEntities = useCallback(async (p: number) => {
    if (!activeCompany?.id) return;
    const version = ++loadVersion.current;
    setLoading(true);
    try {
      if (tab === 'otros') {
        setRememberedRecord(null); setRememberedHasMore(false);
        const [res, preview] = await Promise.all([
          fetch(`/api/learning/classify-entity?includeOtro=true&companyId=${activeCompany.id}`),
          fetch(`/api/bank-rules/analyze-statement?all=1&companyId=${encodeURIComponent(activeCompany.id)}`, { cache: 'no-store' }),
        ]);
        if (!res.ok || !preview.ok) throw new Error('loadFailed');
        const [json, analysis] = await Promise.all([res.json(), preview.json()]); if (version !== loadVersion.current) return;

        const rows: PendingRow[] = Array.isArray(analysis.results) ? analysis.results : [];
        const key = entityKey;
        // The canonical group in the existing statement analysis is the only
        // source of names here. Individual description fields are evidence in
        // the review, not additional entity groups for this list.
        const known = new Set(rows.filter(row => row.entity && (row.entity.confirmedRole || row.entity.confirmedIdentity || row.entity.rememberedRelationship || row.state === 'categorized' || row.state === 'suggested')).map(row => key(row.entity!.name)));
        const other = new Set<string>((json.data || []).map((item: { pattern: string }) => key(item.pattern)));
        const counts = new Map<string, { name: string; count: number }>();
        const registeredGroups = new Set<string>();
        let ungrouped = 0;
        for (const row of rows) {
          if (row.state !== 'conflict' && (row.state !== 'pending' || row.draftRule)) continue;
          if (!row.entity || !row.entity.name.trim()) { ungrouped = 1; continue; }
          const name = row.entity.name.trim();
          const id = row.entity.id ?? key(name);
          if (known.has(key(name)) || other.has(key(name))) { registeredGroups.add(id); continue; }
          const old = counts.get(id);
          counts.set(id, { name: old?.name ?? name, count: (old?.count ?? 0) + 1 });
        }
        const groups = Number.isSafeInteger(analysis.summary?.pendingGroups) ? analysis.summary.pendingGroups : counts.size + registeredGroups.size + ungrouped;
        setPendingNames({ companyId: activeCompany.id, items: [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)), groups, registered: registeredGroups.size, ungrouped });
        const data: EntityItem[] = (json.data || []).map((item: Record<string, unknown>) => ({
          id: item.id as string,
          pattern: item.pattern as string,
          role: item.role as string,
          source: item.source as string,
          createdAt: (item.createdAt as string) ?? (item.updatedAt as string),
          userDescription: item.userDescription as string | null | undefined,
        }));
        setEntities(data);
        setPage(1);
        setTotalPages(1);
        setEntityLookup((prev) => {
          const next = { ...prev };
          data.forEach((item) => {
            next[item.id] = item;
          });
          return next;
        });
      } else {
        setPendingNames(null);
        const roleQuery = roleFilter !== 'all' ? `&role=${roleFilter}` : '';
        const searchQuery = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
        const res = await fetch(`/api/entity-context?page=${p}&limit=20&sortBy=${sort?.column ?? 'createdAt'}&sortDir=${sort?.order ?? 'desc'}&includeRemembered=1${searchQuery}${roleQuery}&companyId=${activeCompany.id}`);
        if (!res.ok) throw new Error('loadFailed');
        const json: PaginatedResponse = await res.json(); if (version !== loadVersion.current) return;
        const data = json.data || [];
        setEntities(data);
        setPage(json.pagination.page);
        setTotalPages(json.pagination.totalPages);
        setRememberedRecord({ companyId: activeCompany.id, items: json.remembered ?? [] }); setRememberedHasMore(json.rememberedHasMore === true);
        setEntityLookup((prev) => {
          const next = { ...prev };
          data.forEach((item) => {
            next[item.id] = item;
          });
          return next;
        });
      }
    } catch {
      if (version === loadVersion.current) { setEntities([]); setPendingNames(null); setRememberedRecord(null); toast.error(t('entityManagement.errors.loadFailed')); }
    } finally {
      if (version === loadVersion.current) setLoading(false);
    }
  }, [t, search, roleFilter, activeCompany?.id, tab, sort]);

  useEffect(() => {
    loadEntities(1);
  }, [loadEntities]);

  useEffect(() => {
    if (!editEntity) return;
    setEditRole(editEntity.role || '');
  }, [editEntity]);

  const handleSaveEdit = async () => {
    if (!editEntity) return;
    setSaving(true);
    try {
      if (editRole === editEntity.role) {
        setEditEntity(null);
        setSaving(false);
        return;
      }
      const res = await fetch(`/api/entity-context/${editEntity.id}?companyId=${activeCompany?.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: editRole }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'updateFailed');
      }
      toast.success(t('common.success'));
      setEditEntity(null);
      loadEntities(page);
    } catch {
      toast.error(t('entityManagement.errors.updateFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/entity-context/${id}?companyId=${activeCompany?.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('deleteFailed');
      toast.success(t('common.success'));
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      loadEntities(page);
    } catch {
      toast.error(t('entityManagement.errors.deleteFailed'));
    }
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    setBulkDeleting(true);
    try {
      const selectedIds = Array.from(selected);
      const res = await fetch('/api/entity-context', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, companyId: activeCompany?.id }),
      });
      if (!res.ok) throw new Error('bulkDeleteFailed');

      toast.success(t('common.success'));
      setSelected(new Set());
      loadEntities(page);
    } catch {
      toast.error(t('entityManagement.errors.bulkDeleteFailed'));
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleBatchReclassify = async () => {
    if (!reclassifyRole || selected.size === 0) return;
    setReclassifying(true);
    try {
      const selectedIds = Array.from(selected);
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/entity-context/${id}?companyId=${activeCompany?.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ role: reclassifyRole }),
          }),
        ),
      );
      toast.success(t('entityManagement.reclassify.success').replace('{count}', String(selected.size)));
      setReclassifyDialogOpen(false);
      setReclassifyRole('');
      setSelected(new Set());
      loadEntities(1);
    } catch {
      toast.error(t('entityManagement.errors.updateFailed'));
    } finally {
      setReclassifying(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    const allSelected = entities.every((e) => selected.has(e.id));
    if (allSelected && entities.length > 0) {
      setSelected((prev) => {
        const next = new Set(prev);
        entities.forEach((e) => next.delete(e.id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        entities.forEach((e) => next.add(e.id));
        return next;
      });
    }
  };


  const fetchAccounts = useCallback(async () => {
    if (!activeCompany?.id) return;
    setLoadingAccounts(true);
    try {
      const res = await fetch(`/api/accounts?companyId=${activeCompany.id}`);
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.data ?? data);
      }
    } catch {
      // silent
    } finally {
      setLoadingAccounts(false);
    }
  }, [activeCompany]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleCreateEntity = async () => {
    if (!createPattern.trim() || !createRole) {
      toast.error(t('entityManagement.create.validationError'));
      return;
    }
    setCreating(true);
    try {
      const res = await fetch('/api/learning/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pattern: createPattern.trim(),
          role: createRole,
          glAccountId: createGlAccountId ?? undefined,
        }),
      });

      if (res.status === 409) {
        toast.error(t('entityManagement.create.duplicateError'));
        return;
      }

      if (!res.ok) throw new Error('createFailed');

      toast.success(t('entityManagement.create.success'));
      setCreateDialogOpen(false);
      setCreatePattern('');
      setCreateRole('');
      setCreateGlAccountId(null);
      loadEntities(page);
    } catch {
      toast.error(t('entityManagement.create.duplicateError'));
    } finally {
      setCreating(false);
    }
  };

  const changeRemembered = async (item: { id: string; name: string; relationship: string }, remove = false) => {
    if (!activeCompany?.id || memoryBusy || (!remove && !memoryText.trim())) return;
    setMemoryBusy(true);
    try {
      const res = await fetch(`/api/ai-assistant/memory?companyId=${encodeURIComponent(activeCompany.id)}`, {
        method: remove ? 'DELETE' : 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(remove ? { id: item.id } : { id: item.id, relationship: memoryText.trim().replace(/\s+/g, ' ') }),
      });
      if (!res.ok) throw new Error('memory change failed');
      setEditMemory(null);
      toast.success(t('entityManagement.memoryChanged'));
      await loadEntities(page);
    } catch { toast.error(t('entityManagement.errors.updateFailed')); }
    finally { setMemoryBusy(false); }
  };

  const analyzePending = async (item: MemoryEditor) => {
    if (item.id || analysisBusy || item.companyId !== companyRef.current) return;
    const request = new AbortController();
    analysisRequest.current?.abort(); analysisRequest.current = request;
    setAnalysisBusy(true); setLocalEvidence(null); setPublicMatches([]); setAnalysisMessage('');
    const current = () => !request.signal.aborted && companyRef.current === item.companyId;
    try {
      const preview = await fetch('/api/bank-rules/analyze-statement?all=1&companyId=' + encodeURIComponent(item.companyId), { cache: 'no-store', signal: request.signal });
      if (!preview.ok) throw new Error('internal analysis unavailable');
      const data = await preview.json();
      if (!current()) return;
      const rows: PendingRow[] = Array.isArray(data.results) ? data.results : [];
      const entities = rows.flatMap(row => row.entity && entityKey(row.entity.name) === entityKey(item.name) ? [row.entity] : []);
      if (!entities.length) { setAnalysisMessage('entityManagement.pendingChanged'); return; }
      const evidence = entities.flatMap(entity => entity.evidence ? [entity.evidence] : []);
      const relationship = entities.find(entity => entity.rememberedRelationship)?.rememberedRelationship ?? evidence.find(fact => fact.relationship)?.relationship ?? null;
      const roles = [...new Set([...entities.flatMap(entity => entity.confirmedRole ? [entity.confirmedRole] : []), ...evidence.flatMap(fact => fact.roles)])];
      const ruleCount = Math.max(0, ...evidence.map(fact => fact.ruleCount));
      const accounts = [...new Map(evidence.flatMap(fact => fact.accounts).map(account => [account.code, account])).values()];
      if (relationship || roles.length || ruleCount || accounts.length || entities.some(entity => entity.confirmedIdentity)) {
        setLocalEvidence({ relationship, roles, ruleCount, accounts });
        setAnalysisMessage('entityManagement.pendingInternalFound');
        return;
      }
      const response = await fetch('/api/company-knowledge/public-business?source=entity&companyId=' + encodeURIComponent(item.companyId), {
        method: 'POST', signal: request.signal, headers: { 'Content-Type': 'application/json', 'x-locale': language },
        body: JSON.stringify({ publicName: (searchName === publicBusinessLabel(item.name) ? observedPublicBusinessDomain(item.name, rows.filter(row => row.state !== 'ignored' && row.entity && entityKey(row.entity.name) === entityKey(item.name)).map(row => ({ description: row.description ?? '' }))) : '') || publicBusinessLabel(searchName), manual: true }),
      });
      if (!current()) return;
      if (!response.ok) { setAnalysisMessage('entityManagement.pendingPublicUnavailable'); return; }
      const result = await response.json();
      if (!current()) return;
      setPublicMatches(Array.isArray(result.candidates) ? result.candidates : []);
      setAnalysisMessage(result.candidates?.length ? 'entityManagement.pendingPublicFound' : result.openSourcesAvailable === false ? 'entityManagement.pendingPublicUnavailable' : 'entityManagement.pendingPublicNotFound');
    } catch {
      if (current()) setAnalysisMessage('entityManagement.pendingAnalysisFailed');
    } finally {
      if (current()) setAnalysisBusy(false);
      if (analysisRequest.current === request) analysisRequest.current = null;
    }
  };

  const saveMemory = async (item: MemoryEditor) => {
    if (item.companyId !== companyRef.current || memoryBusy || !memoryText.trim()) return;
    const relationship = memoryText.trim().replace(/\s+/g, ' ');
    if (item.id) {
      await changeRemembered({ id: item.id, name: item.name, relationship: item.relationship });
      return;
    }
    setMemoryBusy(true);
    try {
      const keywords = [...new Set(item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]{2,}/g) ?? [])].slice(0, 30).map(word => word.slice(0, 100));
      const response = await fetch('/api/ai-assistant/memory?companyId=' + encodeURIComponent(item.companyId), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyId: item.companyId, decision: 'approve', scope: 'bank_relationship', createOnly: true,
          proposal: { type: 'fact', title: item.name, content: item.name + ': ' + relationship, keywords },
        }),
      });
      if (response.status === 409) { toast.error(t('entityManagement.pendingChanged')); return; }
      if (!response.ok) throw new Error('relationship save failed');
      if (companyRef.current === item.companyId) {
        closeMemory(); toast.success(t('entityManagement.memoryChanged')); await loadEntities(page);
      }
    } catch { toast.error(t('entityManagement.errors.updateFailed')); }
    finally { setMemoryBusy(false); }
  };

  const handleTabChange = (value: string) => {
    const newTab = value as TabView;
    setTab(newTab);
    setSelected(new Set());
  };

  if (loading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      <div>
        <h1 data-context-help="settings.entity" className="text-2xl font-bold tracking-tight">{t('entityManagement.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('entityManagement.description')}</p>
      </div>

      <Tabs value={tab} onValueChange={handleTabChange}>
        <TabsList className="h-auto flex-wrap gap-2 bg-transparent p-0">
          <TabsTrigger className="h-10 rounded-md border border-border bg-background px-4 text-foreground data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground" value="all">{t('entityManagement.allEntities')}</TabsTrigger>
          <TabsTrigger className="h-10 rounded-md border border-border bg-background px-4 text-foreground data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground" data-context-help="settings.pendingEntities" value="otros">{t('entityManagement.otrosReview')}</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1.5 flex-1 max-w-sm">
                <label className="text-xs font-medium text-muted-foreground">
                  {t('entityManagement.search.label')}
                </label>
                <Input
                  placeholder={t('entityManagement.search.placeholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5 w-full sm:w-48">
                <label className="text-xs font-medium text-muted-foreground">
                  {t('entityManagement.filter.roleLabel')}
                </label>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('entityManagement.filter.allRoles')}</SelectItem>
                    {ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {t(r.key as string)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button data-context-help="settings.newEntity" onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 size-4" />
              {t('entityManagement.create.title')}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="otros" className="space-y-4">
          <div className="space-y-1">
            {pendingSnapshot && <h3 className="font-semibold">{t(pending.length === 1 ? 'entityManagement.pendingTitleOne' : 'entityManagement.pendingTitleCount', { count: pending.length })}</h3>}
            <p className="text-sm text-muted-foreground">{t('entityManagement.pendingDescription')}</p>
            {pendingSnapshot && <p className="text-sm text-muted-foreground">{t('entityManagement.pendingGroupsBreakdown', { groups: pendingSnapshot.groups, count: pending.length, registered: pendingSnapshot.registered, ungrouped: pendingSnapshot.ungrouped })}</p>}
          </div>
          {pending.length > 0 && <div className="rounded-md border overflow-hidden">
            <Table><TableHeader className="bg-muted/80 border-b border-border"><TableRow><TableHead className="font-semibold text-foreground">{t('entityManagement.columns.pattern')}</TableHead><TableHead className="font-semibold text-foreground text-right pr-4">{t('entityManagement.pendingMovements')}</TableHead><TableHead className="w-24 font-semibold text-foreground text-right">{t('entityManagement.columns.actions')}</TableHead></TableRow></TableHeader>
              <TableBody>{pending.map(item => <TableRow key={item.name} className="cursor-pointer" onDoubleClick={() => openMemory(item)}><TableCell className="font-medium">{item.name}</TableCell><TableCell className="text-right pr-4 tabular-nums">{item.count}</TableCell><TableCell className="text-right" onDoubleClick={event => event.stopPropagation()}><Button variant="ghost" size="icon" className="size-8" aria-label={t('entityManagement.edit.title') + ': ' + item.name} data-context-help="settings.entity" disabled={memoryBusy} onClick={() => openMemory(item)}><Pencil className="size-3.5" /></Button></TableCell></TableRow>)}</TableBody>
            </Table>
            <div className="border-t p-3"><Button variant="outline" onClick={() => setCurrentView('bank-rules')}>{t('entityManagement.reviewInRules')}</Button></div>
          </div>}
          {entities.length > 0 && <h3 className="font-semibold">{t('entityManagement.otrosRegistered')}</h3>}
        </TabsContent>
      </Tabs>

      {tab === 'all' && remembered.length > 0 && <section className="rounded-md border p-4 space-y-2">
        <h3 className="font-semibold">{t(rememberedHasMore ? 'entityManagement.rememberedTitleShown' : remembered.length === 1 ? 'entityManagement.rememberedTitleOne' : 'entityManagement.rememberedTitleCount', { count: remembered.length })}</h3>
        <p className="text-sm text-muted-foreground">{t('entityManagement.rememberedDescription')}</p>
        <dl className="space-y-2">{remembered.map(item => <div key={item.id} className="grid sm:grid-cols-2 gap-2 rounded border p-2 cursor-pointer" onDoubleClick={() => openMemory(item)}>
          <dt className="font-medium">{item.name}</dt><dd className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span>{item.relationship}</span><span className="flex items-center justify-end gap-1" onDoubleClick={event => event.stopPropagation()}>
            <Button variant="ghost" size="icon" className="size-8" aria-label={t('entityManagement.edit.title')} data-context-help="settings.entity" disabled={memoryBusy} onClick={() => openMemory(item)}><Pencil className="size-3.5" /></Button>
            <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" aria-label={t('common.delete')} data-context-help="settings.deleteEntity" disabled={memoryBusy}><Trash2 className="size-3.5" /></Button></AlertDialogTrigger>
              <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{t('entityManagement.delete.title')}</AlertDialogTitle><AlertDialogDescription>{t('entityManagement.memoryDeleteWarning')}</AlertDialogDescription></AlertDialogHeader>
                <AlertDialogFooter><AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel><AlertDialogAction onClick={() => void changeRemembered(item, true)}>{t('common.delete')}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
          </span></dd>
        </div>)}</dl>
        {rememberedHasMore && <p className="text-sm text-muted-foreground">{t('entityManagement.rememberedMore')}</p>}
      </section>}
      {entities.length === 0 ? (tab === 'otros' && pending.length > 0 ? null :
        <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
          <p className="text-muted-foreground">{t(tab === 'otros' ? 'entityManagement.pendingEmpty' : remembered.length > 0 ? 'entityManagement.noRegisteredEntities' : 'entityManagement.emptyState')}</p>
        </div>
      ) : (
        <>
          {selected.size > 0 && (
            <div className="flex items-center gap-2">
              {tab === 'otros' && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (selected.size === 0) {
                      toast.error(t('entityManagement.reclassify.noSelection'));
                      return;
                    }
                    setReclassifyDialogOpen(true);
                  }}
                >
                  {t('entityManagement.actions.bulkReclassify')} ({selected.size})
                </Button>
              )}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={bulkDeleting}>
                    {bulkDeleting && <Loader2 className="mr-2 size-4 animate-spin" />}
                    {t('entityManagement.actions.bulkDelete')} ({selected.size})
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('entityManagement.bulkDelete.title')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('entityManagement.bulkDelete.confirm').replace('{count}', String(selected.size))}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                    <AlertDialogAction data-context-help="settings.deleteEntity" onClick={handleBulkDelete}>
                      {t('common.delete')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox data-context-help="settings.selected"
                      checked={
                        entities.length > 0 &&
                        entities.every((e) => selected.has(e.id))
                      }
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <SortableTableHead column="pattern" first="asc" sort={sort} toggle={toggle} label={t('entityManagement.columns.pattern')} />
                  <SortableTableHead column="role" first="asc" sort={sort} toggle={toggle} label={t('entityManagement.columns.role')} />
                  <SortableTableHead column="userDescription" first="asc" sort={sort} toggle={toggle} label={t('entityManagement.columns.description')} />
                  <SortableTableHead column="source" first="asc" sort={sort} toggle={toggle} label={t('entityManagement.columns.source')} />
                  <SortableTableHead column="createdAt" first="desc" sort={sort} toggle={toggle} label={t('entityManagement.columns.createdAt')} />
                  <TableHead className="w-24">{t('entityManagement.columns.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayEntities.map((entity) => (
                  <TableRow
                    key={entity.id}
                    className="cursor-pointer select-none"
                    onDoubleClick={() => setEditEntity(entity)}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox data-context-help="settings.selected"
                        checked={selected.has(entity.id)}
                        onCheckedChange={() => toggleSelect(entity.id)}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{entity.pattern}</TableCell>
                    <TableCell>
                      {entity.role
                        ? (ROLES.some((r) => r.value === entity.role) ? t(`entityManagement.role.${entity.role}` as string) : entity.role)
                        : '-'}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">
                      {entity.userDescription || '-'}
                    </TableCell>
                    <TableCell>{entity.source}</TableCell>
                    <TableCell><CompanyDate value={entity.createdAt} kind="event" /></TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()} className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="size-8" aria-label={t('entityManagement.edit.title')} data-context-help="settings.entity" onClick={() => setEditEntity(entity)}><Pencil className="size-3.5" /></Button>
                        {tab === 'otros' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelected(new Set([entity.id]));
                              setReclassifyDialogOpen(true);
                            }}
                          >
                            {t('entityManagement.actions.reclassify')}
                          </Button>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" aria-label={t('common.delete')} data-context-help="settings.deleteEntity">
                              <Trash2 className="size-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{t('entityManagement.delete.title')}</AlertDialogTitle>
                              <AlertDialogDescription>
                                {t('entityManagement.delete.confirm')}
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                              <AlertDialogAction data-context-help="settings.deleteEntity" onClick={() => handleDelete(entity.id)}>
                                {t('common.delete')}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && tab === 'all' && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                data-context-help="reports.prev" onClick={() => loadEntities(page - 1)}
              >
                {t('common.previous')}
              </Button>
              <span className="text-sm text-muted-foreground">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                data-context-help="reports.next" onClick={() => loadEntities(page + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          )}
        </>
      )}

      <Dialog open={!!editor} onOpenChange={open => { if (!open && !memoryBusy) closeMemory(); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>{t('entityManagement.edit.title')}</DialogTitle><DialogDescription>{editor?.name}</DialogDescription></DialogHeader>
          <label className="space-y-1 text-sm">{t('entityManagement.edit.roleLabel')}
            <Textarea aria-label={t('entityManagement.edit.roleLabel')} rows={3} value={memoryText} maxLength={400} disabled={memoryBusy} onChange={event => setMemoryText(event.target.value)} />
          </label>
          {editor && !editor.id && <div className="space-y-2">
            <Button type="button" size="sm" className="bg-orange-700 text-white hover:bg-orange-800 font-semibold" disabled={analysisBusy || memoryBusy || !searchName.trim()} data-context-help="settings.entityLookup" onClick={() => void analyzePending(editor)}>{analysisBusy && <Loader2 className="mr-2 size-4 animate-spin" />}{t('entityManagement.pendingAnalyze')}</Button>
            <p className="text-xs text-muted-foreground">{t('entityManagement.pendingAnalyzePrivacy')}</p>
            {analysisMessage && <p role="status" className="text-sm">{t(analysisMessage)}</p>}
            {analysisMessage && !localEvidence && !analysisBusy && publicMatches.length === 0 && <div className="space-y-2">
              <p className="font-medium text-sm">{t('entityManagement.pendingIdentifyEntity')}</p>
              <p className="text-xs text-muted-foreground">{t('entityManagement.pendingManualRelation')}</p>
              <label className="block space-y-1 text-xs text-muted-foreground">
                {t('entityManagement.pendingRefineName')}
                <Input value={searchName} maxLength={80} disabled={memoryBusy} onChange={event => setSearchName(event.target.value)} />
              </label>
            </div>}
            {localEvidence && <div className="rounded-md border p-3 space-y-1 text-sm">
              {localEvidence.relationship && <p>{localEvidence.relationship}</p>}
              {localEvidence.roles.map(role => <p key={role}>{ROLES.some(item => item.value === role) ? t('entityManagement.role.' + role) : role}</p>)}
              <p>{t('entityManagement.pendingRuleCount', { count: localEvidence.ruleCount })}</p>
              {localEvidence.accounts.map(account => <p key={account.code}>{account.code} · {account.name}</p>)}
              {localEvidence.relationship && <Button type="button" variant="outline" size="sm" onClick={() => setMemoryText(localEvidence.relationship!)}>{t('entityManagement.pendingUseDescription')}</Button>}
            </div>}
            {publicMatches.map(match => {
              const activity = match.identityOnly ? '' : conciseBusinessActivity(match.summary);
              return <div key={match.url} className="rounded-md border p-3 space-y-1 text-sm">
                <a href={match.url} target="_blank" rel="noreferrer" className="font-medium text-primary underline">{match.name}</a>
                {publicBusinessNameMatch(publicBusinessLabel(editor!.name), match.name) !== 'exact' && <p className="text-xs text-muted-foreground">{t('entityManagement.pendingProbableMatch')}</p>}
                <p>{publicBusinessExcerpt(match.summary)}</p>
                {activity && <p className="font-medium">{t('entityManagement.pendingEssentialActivity')}: {activity}</p>}
                {match.identityOnly ? <p className="text-xs text-muted-foreground">{t('entityManagement.pendingIdentityOnly')}</p> : <Button type="button" variant="outline" size="sm" disabled={!activity} onClick={() => setMemoryText(activity)}>{t('entityManagement.pendingUseDescription')}</Button>}
              </div>;
            })}
          </div>}
          <p className="text-sm text-muted-foreground">{t('entityManagement.memoryDeleteWarning')}</p>
          <DialogFooter><Button variant="outline" disabled={memoryBusy} onClick={closeMemory}>{t('common.cancel')}</Button><Button disabled={memoryBusy || analysisBusy || !memoryText.trim()} data-context-help="settings.entityMemory" onClick={() => editor && void saveMemory(editor)}>{t('entityManagement.edit.save')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editEntity} onOpenChange={(open) => { if (!open) setEditEntity(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('entityManagement.edit.title')}</DialogTitle>
            <DialogDescription>{editEntity?.pattern}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('entityManagement.edit.roleLabel')}
              </label>
              <Select value={editRole} onValueChange={setEditRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {t(r.key as string)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
              {t('entityManagement.warning.combinedRules')}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditEntity(null)}>
              {t('common.cancel')}
            </Button>
            <Button data-context-help="settings.save" onClick={handleSaveEdit} disabled={saving}>
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              {t('entityManagement.edit.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Batch Reclassify Dialog ──────────────────────────────────── */}
      <Dialog open={reclassifyDialogOpen} onOpenChange={setReclassifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('entityManagement.reclassify.title')}</DialogTitle>
            <DialogDescription>
              {t('entityManagement.reclassify.description').replace('{count}', String(selected.size))}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('entityManagement.reclassify.roleLabel')}
              </label>
              <Select value={reclassifyRole} onValueChange={setReclassifyRole}>
                <SelectTrigger>
                  <SelectValue placeholder={t('entityManagement.edit.roleLabel')} />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.filter((r) => r.value !== 'OTRO').map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {t(r.key as string)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
              {t('entityManagement.warning.combinedRules')}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReclassifyDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button data-context-help="settings.reclassifyEntity" onClick={handleBatchReclassify} disabled={reclassifying || !reclassifyRole}>
              {reclassifying && <Loader2 className="mr-2 size-4 animate-spin" />}
              {t('entityManagement.reclassify.submit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Create Entity Dialog ─────────────────────────────────────── */}
      <Dialog
        open={createDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateDialogOpen(false);
            setCreatePattern('');
            setCreateRole('');
            setCreateGlAccountId(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('entityManagement.create.title')}</DialogTitle>
            <DialogDescription>
              {t('entityManagement.description')}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('entityManagement.create.patternLabel')}
              </label>
              <Input
                value={createPattern}
                onChange={(e) => setCreatePattern(e.target.value)}
                placeholder={t('entityManagement.search.placeholder')}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('entityManagement.create.roleLabel')}
              </label>
              <Select value={createRole} onValueChange={setCreateRole}>
                <SelectTrigger>
                  <SelectValue placeholder={t('learning.rolePlaceholder')} />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {t(r.key as string)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t('entityManagement.create.glAccountLabel')}
              </label>
              {loadingAccounts ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  <span>{t('learning.loadingAccounts')}</span>
                </div>
              ) : (
                <AccountSelector
                  accounts={accounts}
                  value={createGlAccountId}
                  onChange={setCreateGlAccountId}
                  placeholder={t('learning.accountPlaceholder')}
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateDialogOpen(false);
                setCreatePattern('');
                setCreateRole('');
                setCreateGlAccountId(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button data-context-help="settings.newEntity" onClick={handleCreateEntity} disabled={creating}>
              {creating && <Loader2 className="mr-2 size-4 animate-spin" />}
              {t('entityManagement.create.submit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
