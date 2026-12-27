'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';

export type SortValue = string | number | boolean | null | undefined;
export type SortOrder = 'asc' | 'desc';
export type ListSort<K extends string> = { column: K; order: SortOrder };

// Return a new display order; never mutate source rows or their identifiers.
export function sortListRows<T, K extends string>(rows: readonly T[], sort: ListSort<K> | null, values: Record<K, (row: T) => SortValue>): readonly T[] {
  if (!sort) return rows;
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  const direction = sort.order === 'asc' ? 1 : -1;
  const value = values[sort.column];
  return [...rows].sort((a, b) => {
    const left = value(a), right = value(b);
    if (left == null) return right == null ? 0 : 1;
    if (right == null) return -1;
    const result = typeof left === 'number' && typeof right === 'number' ? left - right
      : typeof left === 'boolean' && typeof right === 'boolean' ? Number(left) - Number(right)
      : collator.compare(String(left), String(right));
    return result * direction;
  });
}

export function useListSort<K extends string>(initial: ListSort<K> | null = null) {
  const [sort, setSort] = useState<ListSort<K> | null>(initial);
  function toggle(column: K, first: SortOrder = 'asc') {
    setSort(current => ({ column, order: current?.column === column ? (current.order === 'asc' ? 'desc' : 'asc') : first }));
  }
  return { sort, toggle };
}

export function SortableTableHead<K extends string>({ column, sort, toggle, first = 'asc', label, className, disabled, helpKey }: {
  column: K; sort: ListSort<K> | null; toggle: (column: K, first: SortOrder) => void;
  label: string; first?: SortOrder; className?: string; disabled?: boolean; helpKey?: string;
}) {
  const active = sort?.column === column;
  const Icon = active ? (sort.order === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
  return <TableHead data-context-help={helpKey} className={className} aria-sort={active ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
    <button type="button" className="inline-flex items-center gap-1 whitespace-nowrap cursor-pointer hover:text-primary focus-visible:outline-2 focus-visible:outline-primary" disabled={disabled} onClick={() => toggle(column, first)}>
      {label}<Icon className="size-3.5" aria-hidden="true" />
    </button>
  </TableHead>;
}
