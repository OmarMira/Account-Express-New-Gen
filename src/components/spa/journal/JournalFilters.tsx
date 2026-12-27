'use client';
import { CompanyDateInput } from '@/components/ui/company-date-input';

import { Search, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguageStore } from '@/store/language-store';

interface JournalFiltersProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
  startDate: string;
  onStartDateChange: (val: string) => void;
  endDate: string;
  onEndDateChange: (val: string) => void;
  onClearFilters: () => void;
}

export function JournalFilters({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  onClearFilters,
}: JournalFiltersProps) {
  const t = useLanguageStore((s) => s.t);
  const hasActiveFilters = statusFilter !== 'all' || !!startDate || !!endDate;

  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <div className="relative flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          data-context-help="journal.search" placeholder={`${t('common.search')}...`}
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 h-9"
        />
      </div>

      <Select value={statusFilter} onValueChange={onStatusChange}>
        <SelectTrigger data-context-help="journal.filter" className="w-[140px] h-9">
          <Filter className="size-3.5 mr-1 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('common.all')}</SelectItem>
          <SelectItem value="draft">{t('journal.draft')}</SelectItem>
          <SelectItem value="posted">{t('journal.posted')}</SelectItem>
          <SelectItem value="void">{t('journal.void')}</SelectItem>
        </SelectContent>
      </Select>

      <div data-context-help="journal.from"><CompanyDateInput retainOnInvalid
        value={startDate}
        onValueChange={dateValue => onStartDateChange(dateValue)}
        className="w-[150px] h-9"
      />
      </div><div data-context-help="journal.to"><CompanyDateInput retainOnInvalid
        value={endDate}
        onValueChange={dateValue => onEndDateChange(dateValue)}
        className="w-[150px] h-9"
      />
      </div>{hasActiveFilters && (
        <Button variant="ghost" size="sm" data-context-help="journal.clear" onClick={onClearFilters} className="h-9">
          <X className="size-3.5 mr-1" />
          Clear
        </Button>
      )}
    </div>
  );
}
