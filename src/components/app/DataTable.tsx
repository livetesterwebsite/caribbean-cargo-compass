import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
  type ColumnDef, type ColumnFiltersState, type RowSelectionState, type SortingState, type VisibilityState,
} from "@tanstack/react-table";
import { ArrowUpDown, Bookmark, ChevronLeft, ChevronRight, Columns3, FileDown, FileSpreadsheet, Search, X, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { t } from "@/i18n/en";

interface SavedFilter { name: string; global: string; filters: ColumnFiltersState }

export interface DataTableProps<T> {
  id: string;
  data: T[] | undefined;
  columns: ColumnDef<T, any>[];
  loading?: boolean;
  /** Column ids that get a select filter built from distinct values. */
  filterColumns?: string[];
  bulkActions?: (rows: T[]) => ReactNode;
  toolbar?: ReactNode;
  emptyText?: string;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
}

const cellText = (v: unknown) => (v == null || v === "" ? t.common.notAssigned : String(v));

export function DataTable<T>({ id, data, columns, loading, filterColumns = [], bulkActions, toolbar, emptyText, onRowClick, selectable = true }: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [global, setGlobal] = useState("");
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [saved, setSaved] = useState<SavedFilter[]>([]);
  useEffect(() => { try { setSaved(JSON.parse(localStorage.getItem(`sm-filters-${id}`) ?? "[]")); } catch { /* ignore */ } }, [id]);

  const cols = useMemo<ColumnDef<T, any>[]>(() => selectable ? [{
    id: "_select", enableHiding: false, enableSorting: false,
    header: ({ table }) => <Checkbox aria-label="Select all rows" checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />,
    cell: ({ row }) => <Checkbox aria-label="Select row" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
  }, ...columns] : columns, [columns, selectable]);

  const table = useReactTable({
    data: data ?? [], columns: cols, state: { sorting, globalFilter: global, columnFilters: filters, columnVisibility: visibility, rowSelection: selection },
    onSortingChange: setSorting, onGlobalFilterChange: setGlobal, onColumnFiltersChange: setFilters, onColumnVisibilityChange: setVisibility, onRowSelectionChange: setSelection,
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const exportCols = table.getVisibleLeafColumns().filter((c) => c.id !== "_select" && c.id !== "actions");
  const headerOf = (c: (typeof exportCols)[number]) => (typeof c.columnDef.header === "string" ? c.columnDef.header : c.id);
  const exportRows = () => {
    const sel = table.getSelectedRowModel().rows;
    return (sel.length ? sel : table.getFilteredRowModel().rows).map((r) => exportCols.map((c) => cellText(r.getValue(c.id))));
  };
  const toExcel = async () => {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([exportCols.map(headerOf), ...exportRows()]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Export");
    XLSX.writeFile(wb, `shipmajor-${id}.xlsx`); toast.success("Excel file downloaded");
  };
  const toPdf = async () => {
    const { jsPDF } = await import("jspdf"); const autoTable = (await import("jspdf-autotable")).default;
    const doc = new jsPDF({ orientation: "landscape" });
    doc.text(`ShipMajor – ${id}`, 14, 14);
    autoTable(doc, { head: [exportCols.map(headerOf)], body: exportRows(), startY: 20, styles: { fontSize: 8 }, headStyles: { fillColor: [23, 162, 184] } });
    doc.save(`shipmajor-${id}.pdf`); toast.success("PDF downloaded");
  };
  const saveFilter = () => {
    const name = window.prompt("Name this filter");
    if (!name) return;
    const next = [...saved.filter((s) => s.name !== name), { name, global, filters }];
    setSaved(next); localStorage.setItem(`sm-filters-${id}`, JSON.stringify(next)); toast.success(`Filter "${name}" saved`);
  };

  const selected = table.getSelectedRowModel().rows.map((r) => r.original);
  const rows = table.getRowModel().rows;

  return (
    <div className="card-soft">
      <div className="flex flex-col gap-3 border-b p-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input aria-label={t.common.search} placeholder={`${t.common.search}…`} value={global} onChange={(e) => setGlobal(e.target.value)} className="pl-8" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {filterColumns.map((cid) => {
            const col = table.getColumn(cid); if (!col) return null;
            const opts = [...new Set((data ?? []).map((r) => (r as any)[cid]).filter(Boolean))].sort();
            return (
              <Select key={cid} value={(col.getFilterValue() as string) ?? "__all"} onValueChange={(v) => col.setFilterValue(v === "__all" ? undefined : v)}>
                <SelectTrigger className="h-9 w-auto min-w-32" aria-label={`Filter ${headerOf(col)}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all">All {headerOf(col).toLowerCase()}</SelectItem>
                  {opts.map((o) => <SelectItem key={String(o)} value={String(o)}>{String(o)}</SelectItem>)}
                </SelectContent>
              </Select>
            );
          })}
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" size="sm"><Bookmark />{t.common.savedFilters}</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={saveFilter}>{t.common.saveFilter}</DropdownMenuItem>
              {saved.length > 0 && <DropdownMenuSeparator />}
              {saved.map((s) => <DropdownMenuItem key={s.name} onSelect={() => { setGlobal(s.global); setFilters(s.filters); }}>{s.name}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" size="sm"><Columns3 />{t.common.columns}</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Show columns</DropdownMenuLabel>
              {table.getAllLeafColumns().filter((c) => c.getCanHide()).map((c) => (
                <DropdownMenuCheckboxItem key={c.id} checked={c.getIsVisible()} onCheckedChange={(v) => c.toggleVisibility(!!v)} onSelect={(e) => e.preventDefault()}>{headerOf(c)}</DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" onClick={toExcel}><FileSpreadsheet className="text-brand-success" />{t.common.exportExcel}</Button>
          <Button variant="outline" size="sm" onClick={toPdf}><FileDown className="text-brand-danger" />{t.common.exportPdf}</Button>
          {toolbar}
        </div>
      </div>
      {(filters.length > 0 || global) && (
        <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2 text-xs">
          {global && <span className="rounded-full bg-accent px-2 py-0.5">"{global}"</span>}
          {filters.map((f) => <span key={f.id} className="rounded-full bg-accent px-2 py-0.5">{f.id}: {String(f.value)}</span>)}
          <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={() => { setGlobal(""); setFilters([]); }}><X className="h-3 w-3" />Clear</Button>
        </div>
      )}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b bg-brand-primary-tint px-3 py-2 text-sm">
          <span className="font-medium">{selected.length} {t.common.selected}</span>
          {bulkActions?.(selected)}
        </div>
      )}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>{hg.headers.map((h) => (
                <th key={h.id} className="whitespace-nowrap px-3 py-2.5 font-medium">
                  {h.column.getCanSort() ? (
                    <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={h.column.getToggleSortingHandler()}>
                      {flexRender(h.column.columnDef.header, h.getContext())}<ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : flexRender(h.column.columnDef.header, h.getContext())}
                </th>
              ))}</tr>
            ))}
          </thead>
          <tbody>
            {loading ? Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-t">{cols.map((_, j) => <td key={j} className="px-3 py-3"><Skeleton className="h-4 w-full" /></td>)}</tr>
            )) : rows.map((r) => (
              <tr key={r.id} onClick={() => onRowClick?.(r.original)} className={`border-t hover:bg-accent/50 ${onRowClick ? "cursor-pointer" : ""} ${r.getIsSelected() ? "bg-brand-primary-tint" : ""}`}>
                {r.getVisibleCells().map((c) => (
                  <td key={c.id} className="whitespace-nowrap px-3 py-2.5">
                    {c.column.columnDef.cell ? flexRender(c.column.columnDef.cell, c.getContext()) : <span className={c.getValue() == null ? "italic text-muted-foreground" : ""}>{cellText(c.getValue())}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards */}
      <div className="divide-y md:hidden">
        {loading ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="space-y-2 p-4"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-3/4" /></div>)
          : rows.map((r) => (
            <div key={r.id} className="flex gap-3 p-4" onClick={() => onRowClick?.(r.original)}>
              <dl className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
                {r.getVisibleCells().filter((c) => c.column.id !== "_select").map((c) => (
                  <div key={c.id} className="contents">
                    <dt className="text-xs text-muted-foreground">{typeof c.column.columnDef.header === "string" ? c.column.columnDef.header : ""}</dt>
                    <dd className="min-w-0 truncate">{c.column.columnDef.cell ? flexRender(c.column.columnDef.cell, c.getContext()) : cellText(c.getValue())}</dd>
                  </div>
                ))}
              </dl>
              {selectable && <Checkbox aria-label="Select row" checked={r.getIsSelected()} onCheckedChange={(v) => r.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />}
            </div>
          ))}
      </div>

      {!loading && rows.length === 0 && (
        <div className="flex flex-col items-center gap-2 p-10 text-center text-muted-foreground">
          <div className="grid h-14 w-14 place-items-center rounded-full bg-brand-info-tint text-brand-info"><Inbox /></div>
          <p className="font-medium text-foreground">{emptyText ?? t.common.noResults}</p>
          <p className="text-xs">Try clearing filters or adjusting your search.</p>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t p-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>{table.getFilteredRowModel().rows.length} records</span>
        <div className="flex items-center gap-2">
          <span>{t.common.rowsPerPage}</span>
          <Select value={String(table.getState().pagination.pageSize)} onValueChange={(v) => table.setPageSize(Number(v))}>
            <SelectTrigger className="h-8 w-20" aria-label={t.common.rowsPerPage}><SelectValue /></SelectTrigger>
            <SelectContent>{[10, 25, 50].map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
          </Select>
          <span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
          <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" className="h-8 w-8" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><ChevronRight /></Button>
        </div>
      </div>
    </div>
  );
}
