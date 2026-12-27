'use client';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';
import { CompanyDate } from '@/components/ui/company-date';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguageStore } from '@/store/language-store';
import { useAuthStore } from '@/store/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import { Trash2, Loader2, Plus } from 'lucide-react';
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

export function EntityManagementPage() {
  const t = useLanguageStore((s) => s.t);
  const activeCompany = useAuthStore((s) => s.activeCompany);

  const [tab, setTab] = useState<TabView>('all');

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
        const res = await fetch(`/api/learning/classify-entity?includeOtro=true&companyId=${activeCompany.id}`);
        if (!res.ok) throw new Error('loadFailed');
        const json = await res.json(); if (version !== loadVersion.current) return;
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
      if (version === loadVersion.current) toast.error(t('entityManagement.errors.loadFailed'));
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
        <TabsList>
          <TabsTrigger value="all">{t('entityManagement.allEntities')}</TabsTrigger>
          <TabsTrigger value="otros">{t('entityManagement.otrosReview')}</TabsTrigger>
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
          <p className="text-sm text-muted-foreground">
            {t('entityManagement.reclassify.noOtros')}
          </p>
        </TabsContent>
      </Tabs>

      {tab === 'all' && remembered.length > 0 && <section className="rounded-md border p-4 space-y-2">
        <h3 className="font-semibold">{t('entityManagement.rememberedTitle')}</h3>
        <p className="text-sm text-muted-foreground">{t('entityManagement.rememberedDescription')}</p>
        <dl className="space-y-2">{remembered.map(item => <div key={item.id} className="grid sm:grid-cols-2 gap-2 rounded border p-2">
          <dt className="font-medium">{item.name}</dt><dd>{item.relationship}</dd>
        </div>)}</dl>
        {rememberedHasMore && <p className="text-sm text-muted-foreground">{t('entityManagement.rememberedMore')}</p>}
      </section>}
      {entities.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
          <p className="text-muted-foreground">{t(remembered.length > 0 ? 'entityManagement.noRegisteredEntities' : 'entityManagement.emptyState')}</p>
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
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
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
                            <Button variant="ghost" size="icon">
                              <Trash2 className="size-4 text-destructive" />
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
