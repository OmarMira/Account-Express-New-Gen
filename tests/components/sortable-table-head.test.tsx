// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SortableTableHead, sortListRows, useListSort } from '@/components/ui/sortable-table-head';
afterEach(cleanup);
const rows = [{id:'b',date:'2026-12-01',amount:2.05,name:'Beta'}, {id:'a',date:'2026-01-12',amount:100.25,name:'Alpha'}, {id:'c',date:'2026-04-03',amount:30.1,name:null}];
const values = {date:(r:typeof rows[number])=>r.date,amount:(r:typeof rows[number])=>r.amount,name:(r:typeof rows[number])=>r.name};
function Fixture(){const {sort,toggle}=useListSort<keyof typeof values>();return <table><thead><tr><SortableTableHead column="date" first="desc" sort={sort} toggle={toggle} label="Fecha"/><SortableTableHead column="amount" first="desc" sort={sort} toggle={toggle} label="Importe"/><SortableTableHead column="name" sort={sort} toggle={toggle} label="Descripción"/></tr></thead><tbody>{sortListRows(rows,sort,values).map(row=><tr key={row.id}><td>{row.id}</td></tr>)}</tbody></table>}
function ids(){return within(screen.getAllByRole('rowgroup')[1]).getAllByRole('row').map(row=>row.textContent)}
describe('read-only sort controls',()=>{
  it('sorts dates canonically and amounts numerically with reversible headers and no mutation',()=>{render(<Fixture/>);expect(ids()).toEqual(['b','a','c']);fireEvent.click(screen.getByRole('button',{name:'Fecha'}));expect(ids()).toEqual(['b','c','a']);fireEvent.click(screen.getByRole('button',{name:'Fecha'}));expect(ids()).toEqual(['a','c','b']);fireEvent.click(screen.getByRole('button',{name:'Importe'}));expect(ids()).toEqual(['a','c','b']);fireEvent.click(screen.getByRole('button',{name:'Importe'}));expect(ids()).toEqual(['b','c','a']);fireEvent.click(screen.getByRole('button',{name:'Descripción'}));expect(ids()).toEqual(['a','b','c']);fireEvent.click(screen.getByRole('button',{name:'Descripción'}));expect(ids()).toEqual(['b','a','c']);expect(rows.map(r=>r.id)).toEqual(['b','a','c']);expect(screen.getByRole('columnheader',{name:'Descripción'})).toHaveAttribute('aria-sort','descending')});
});
