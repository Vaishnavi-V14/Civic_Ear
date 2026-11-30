import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LANGUAGE_SHORT, LEVEL_STYLES, STATUS_STYLES, useDebounced, useMeta, useReports } from "@/lib/civic";
import type { Status } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: Record<string, string> = { all: "All statuses", open: "Open", in_progress: "In progress", resolved: "Resolved" };
const SORT_OPTIONS: Record<string, string> = { recent: "Most recent", priority: "Highest priority" };
const PAGE = 15;

export default function ReportsTable({ onSelect }: { onSelect: (id: string) => void }) {
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<"recent" | "priority">("recent");
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const q = useDebounced(search, 300);
  const { data: meta } = useMeta();
  const { data, isError, isLoading } = useReports({
    category: category === "all" ? undefined : category,
    status: status === "all" ? undefined : status,
    q: q || undefined,
    sort,
  });
  const rows = isError ? [] : (data ?? []);
  const categoryLabels: Record<string, string> = { all: "All categories", ...Object.fromEntries((meta?.categories ?? []).map((c) => [c, c])) };

  return (
    <section className="glass rounded-2xl p-4 sm:p-5" data-testid="reports-table">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label-mono">Report history</div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-50">
            Citizen reports <span className="ml-1 font-mono text-sm font-normal text-slate-500" data-testid="reports-count">{rows.length}</span>
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setVisible(PAGE); }}
              placeholder="Search reports…"
              className="h-9 w-48 bg-slate-900/60 pl-8"
              data-testid="reports-search-input"
            />
          </div>
          <Select value={category} onValueChange={(v: string) => { setCategory(v); setVisible(PAGE); }}>
            <SelectTrigger className="h-9 w-48 bg-slate-900/60" data-testid="reports-category-filter">
              <SelectValue>{(v) => categoryLabels[v as string] ?? (v as string)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <SelectItem key={value} value={value} data-testid={`category-option-${value}`}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(v: string) => { setStatus(v); setVisible(PAGE); }}>
            <SelectTrigger className="h-9 w-36 bg-slate-900/60" data-testid="reports-status-filter">
              <SelectValue>{(v) => STATUS_OPTIONS[v as string]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_OPTIONS).map(([value, label]) => (
                <SelectItem key={value} value={value} data-testid={`status-option-${value}`}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v: string) => setSort(v === "priority" ? "priority" : "recent")}>
            <SelectTrigger className="h-9 w-40 bg-slate-900/60" data-testid="reports-sort">
              <SelectValue>{(v) => SORT_OPTIONS[v as string]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_OPTIONS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="border-slate-800 hover:bg-transparent">
            <TableHead className="w-20 text-slate-400">Priority</TableHead>
            <TableHead className="text-slate-400">Report</TableHead>
            <TableHead className="text-slate-400">Category</TableHead>
            <TableHead className="text-slate-400">Ward</TableHead>
            <TableHead className="text-slate-400">Lang</TableHead>
            <TableHead className="text-slate-400">Status</TableHead>
            <TableHead className="text-right text-slate-400">Reported</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && (
            <TableRow><TableCell colSpan={7} className="py-10 text-center text-slate-500">Loading reports…</TableCell></TableRow>
          )}
          {!isLoading && rows.length === 0 && (
            <TableRow><TableCell colSpan={7} className="py-10 text-center text-slate-500" data-testid="reports-empty">No reports match these filters.</TableCell></TableRow>
          )}
          {rows.slice(0, visible).map((r) => {
            const lvl = LEVEL_STYLES[r.priority_level];
            const st = STATUS_STYLES[r.status as Status];
            return (
              <TableRow
                key={r.id}
                onClick={() => onSelect(r.id)}
                className="cursor-pointer border-slate-800/70 transition-colors duration-150 hover:bg-violet-500/5"
                data-testid={`report-row-${r.id}`}
              >
                <TableCell>
                  <span className={cn("inline-flex min-w-11 justify-center rounded-md border px-1.5 py-0.5 font-mono text-xs font-bold", lvl.badge)}>
                    {r.priority_score}
                  </span>
                </TableCell>
                <TableCell className="max-w-[340px]">
                  <div className="truncate font-medium text-slate-100">{r.title}</div>
                  <div className="truncate text-xs text-slate-500">{r.description}</div>
                </TableCell>
                <TableCell className="text-slate-300">{r.category}</TableCell>
                <TableCell className="text-slate-300">{r.ward}</TableCell>
                <TableCell className="font-mono text-xs text-teal-300">{LANGUAGE_SHORT[r.language] ?? r.language}</TableCell>
                <TableCell>
                  <span className={cn("rounded-md border px-1.5 py-0.5 text-[11px]", st.badge)}>{st.label}</span>
                </TableCell>
                <TableCell className="text-right text-xs text-slate-500">
                  {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {rows.length > visible && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" size="sm" onClick={() => setVisible((v) => v + PAGE)} data-testid="reports-load-more-button">
            Show more ({rows.length - visible} remaining)
          </Button>
        </div>
      )}
    </section>
  );
}
