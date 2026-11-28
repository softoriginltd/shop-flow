"use client";

import BrandSelect from '@/components/ui/BrandSelect';

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { AxiosError } from "axios";
import Swal from "sweetalert2";
import {
  ClipboardList,
  Eye,
  Filter,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import Axios from "@/hooks/useAxios";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/common/Pagination";

type Action = "CREATE" | "UPDATE" | "DELETE" | "LOGIN" | "LOGOUT";
type ActivityLog = {
  id: string;
  adminId: string | null;
  adminName: string;
  action: Action;
  module: string;
  description: string;
  ipAddress: string | null;
  createdAt: string;
  admin: { id: string; name: string; email: string } | null;
};
type Meta = { total: number; page: number; limit: number; totalPage: number };
const emptyMeta: Meta = { total: 0, page: 1, limit: 20, totalPage: 1 };
const errorMessage = (error: unknown) =>
  (error as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Unable to load activity logs.";
const unwrap = (value: unknown) => {
  const data = (value as { data?: { items?: ActivityLog[]; meta?: Meta } })
    ?.data;
  return { items: data?.items ?? [], meta: data?.meta ?? emptyMeta };
};

export default function ActivityLogsManagement() {
  const [items, setItems] = useState<ActivityLog[]>([]);
  const [meta, setMeta] = useState<Meta>(emptyMeta);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<"ALL" | Action>("ALL");
  const [module, setModule] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [view, setView] = useState<ActivityLog | null>(null);

  const load = async (requestedPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(requestedPage),
        limit: "20",
      });
      if (search.trim()) params.set("search", search.trim());
      if (action !== "ALL") params.set("action", action);
      if (module.trim()) params.set("module", module.trim());
      if (startDate) params.set("startDate", `${startDate}T00:00:00`);
      if (endDate) params.set("endDate", `${endDate}T23:59:59`);
      const response = await Axios.get(`/activity-logs?${params.toString()}`, {
        withCredentials: true,
      });
      const next = unwrap(response.data);
      setItems(next.items);
      setMeta(next.meta);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, action, module, startDate, endDate]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(query);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const stats = useMemo(
    () => ({
      creates: items.filter((item) => item.action === "CREATE").length,
      updates: items.filter((item) => item.action === "UPDATE").length,
      deletes: items.filter((item) => item.action === "DELETE").length,
    }),
    [items],
  );
  const resetFilters = () => {
    setQuery("");
    setSearch("");
    setAction("ALL");
    setModule("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };
  const remove = async (item: ActivityLog) => {
    const result = await Swal.fire({
      title: "Delete this activity log?",
      text: "This audit record will be permanently removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });
    if (!result.isConfirmed) return;
    setActionId(item.id);
    try {
      await Axios.delete(`/activity-logs/${item.id}`, {
        withCredentials: true,
      });
      toast.success("Activity log deleted.");
      setView(null);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setActionId(null);
    }
  };
  const hasFilters = Boolean(
    search || action !== "ALL" || module || startDate || endDate,
  );
  return (
    <section className="mx-auto max-w-[1600px] space-y-5 p-3 sm:p-5 lg:p-6 [&_button]:cursor-pointer [&_button:disabled]:cursor-not-allowed">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">Audit Trail</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-secondary">
            Activity Logs
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Review administrator actions across catalog, settings, content and
            account changes.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => void load()}
          disabled={loading}
          className="h-9 gap-2"
        >
          <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
          Refresh
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Total records"
          value={meta.total}
          icon={<ClipboardList className="size-4" />}
          accent
        />
        <Stat
          label="Creates on page"
          value={stats.creates}
          icon={<ShieldCheck className="size-4" />}
        />
        <Stat
          label="Updates on page"
          value={stats.updates}
          icon={<RefreshCw className="size-4" />}
        />
        <Stat
          label="Deletes on page"
          value={stats.deletes}
          icon={<Trash2 className="size-4" />}
        />
      </div>
      <Card className="border-0 shadow-lg">
        <CardContent className="p-0">
          <div className="border-b p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-h-9 w-full max-w-lg items-center gap-2 rounded-lg border bg-muted/20 px-3">
                <Search className="size-4 shrink-0 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Type to search logs..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <BrandSelect
                  value={action}
                  onChange={(event) => {
                    setAction(event.target.value as "ALL" | Action);
                    setPage(1);
                  }}
                  className="h-9 rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="ALL">All actions</option>
                  <option value="CREATE">Create</option>
                  <option value="UPDATE">Update</option>
                  <option value="DELETE">Delete</option>
                  <option value="LOGIN">Login</option>
                  <option value="LOGOUT">Logout</option>
                </BrandSelect>
                <Input
                  value={module}
                  onChange={(event) => {
                    setModule(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Module"
                  className="h-9 w-28"
                />
                <Input
                  type="date"
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-36"
                />
                <Input
                  type="date"
                  value={endDate}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-36"
                />
                {hasFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetFilters}
                    className="gap-1 text-muted-foreground"
                  >
                    <X className="size-3.5" />
                    Clear
                  </Button>
                )}
                <span className="hidden items-center gap-1 text-xs text-muted-foreground 2xl:flex">
                  <Filter className="size-3.5" />
                  Filters are server-side
                </span>
              </div>
            </div>
          </div>
          {loading ? (
            <Loading />
          ) : items.length === 0 ? (
            <EmptyState filtered={hasFilters} onClear={resetFilters} />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                    <tr>
                      {[
                        "Administrator",
                        "Action",
                        "Module",
                        "Description",
                        "Date & time",
                        "",
                      ].map((heading) => (
                        <th key={heading} className="px-4 py-3 font-medium">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {items.map((item) => (
                      <LogRow
                        key={item.id}
                        item={item}
                        actionId={actionId}
                        onView={() => setView(item)}
                        onDelete={() => void remove(item)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="divide-y md:hidden">
                {items.map((item) => (
                  <MobileLog
                    key={item.id}
                    item={item}
                    actionId={actionId}
                    onView={() => setView(item)}
                    onDelete={() => void remove(item)}
                  />
                ))}
              </div>
            </>
          )}
          <Pagination
            page={meta.page}
            totalPages={meta.totalPage}
            total={meta.total}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>
      {view && (
        <LogModal
          item={view}
          actionId={actionId}
          onClose={() => setView(null)}
          onDelete={() => void remove(view)}
        />
      )}
    </section>
  );
}

function LogRow({
  item,
  actionId,
  onView,
  onDelete,
}: {
  item: ActivityLog;
  actionId: string | null;
  onView: () => void;
  onDelete: () => void;
}) {
  return (
    <tr className="transition hover:bg-primary/[.03]">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="max-w-44 truncate font-semibold text-secondary">
              {item.adminName}
            </p>
            <p className="max-w-44 truncate text-xs text-muted-foreground">
              {item.admin?.email || "Admin account"}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3">
        <ActionBadge action={item.action} />
      </td>
      <td className="px-4 py-3">
        <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-secondary">
          {item.module}
        </span>
      </td>
      <td className="max-w-sm px-4 py-3 text-muted-foreground">
        <p className="truncate" title={item.description}>
          {item.description}
        </p>
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
        {formatDate(item.createdAt)}
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onView}
            aria-label="View log"
          >
            <Eye />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
            disabled={actionId === item.id}
            aria-label="Delete log"
          >
            {actionId === item.id ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Trash2 />
            )}
          </Button>
        </div>
      </td>
    </tr>
  );
}
function MobileLog({
  item,
  actionId,
  onView,
  onDelete,
}: {
  item: ActivityLog;
  actionId: string | null;
  onView: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-secondary">
              {item.adminName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {item.module} · {formatDate(item.createdAt)}
            </p>
          </div>
        </div>
        <ActionBadge action={item.action} />
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        {item.description}
      </p>
      <div className="flex justify-end gap-1">
        <Button variant="outline" size="sm" onClick={onView} className="gap-1">
          <Eye className="size-3.5" />
          Details
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={onDelete}
          disabled={actionId === item.id}
          className="gap-1"
        >
          {actionId === item.id ? (
            <Loader2 className="animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
          Delete
        </Button>
      </div>
    </article>
  );
}
function ActionBadge({ action }: { action: Action }) {
  const styles: Record<Action, string> = {
    CREATE: "bg-emerald-100 text-emerald-700",
    UPDATE: "bg-blue-100 text-blue-700",
    DELETE: "bg-rose-100 text-rose-700",
    LOGIN: "bg-violet-100 text-violet-700",
    LOGOUT: "bg-slate-100 text-slate-700",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[action]}`}
    >
      {action === "LOGIN" ? (
        <LogIn className="size-3" />
      ) : action === "LOGOUT" ? (
        <LogOut className="size-3" />
      ) : null}
      {action}
    </span>
  );
}
function Stat({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  accent?: boolean;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="flex items-center justify-between p-4">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p
            className={`mt-2 text-2xl font-semibold ${accent ? "text-primary" : "text-secondary"}`}
          >
            {value}
          </p>
        </div>
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
      </CardContent>
    </Card>
  );
}
function Loading() {
  return (
    <div className="flex min-h-80 items-center justify-center text-muted-foreground">
      <Loader2 className="mr-2 animate-spin" />
      Loading activity logs...
    </div>
  );
}
function EmptyState({
  filtered,
  onClear,
}: {
  filtered: boolean;
  onClear: () => void;
}) {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center p-8 text-center">
      <ClipboardList className="size-12 text-primary/40" />
      <h2 className="mt-4 text-lg font-semibold text-secondary">
        {filtered ? "No matching activity" : "No activity logs yet"}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {filtered
          ? "Try changing your search or filters."
          : "Admin actions will appear here as your team works."}
      </p>
      {filtered && (
        <Button variant="outline" onClick={onClear} className="mt-4">
          Clear filters
        </Button>
      )}
    </div>
  );
}
function LogModal({
  item,
  actionId,
  onClose,
  onDelete,
}: {
  item: ActivityLog;
  actionId: string | null;
  onClose: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-secondary/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-primary">Audit record</p>
            <h2 className="mt-1 text-2xl font-semibold text-secondary">
              Activity details
            </h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close"
          >
            <X />
          </Button>
        </div>
        <div className="mt-5 space-y-5">
          <div className="flex items-center gap-3 rounded-xl bg-muted/40 p-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserRound className="size-5" />
            </span>
            <div>
              <p className="font-semibold text-secondary">{item.adminName}</p>
              <p className="text-xs text-muted-foreground">
                {item.admin?.email || "Admin account"}
              </p>
            </div>
            <div className="ml-auto">
              <ActionBadge action={item.action} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Detail label="Module" value={item.module} />
            <Detail label="Date & time" value={formatDate(item.createdAt)} />
            <Detail
              label="IP address"
              value={item.ipAddress || "Not recorded"}
            />
            <Detail label="Admin ID" value={item.adminId || "Not linked"} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Description</p>
            <p className="mt-1 rounded-xl border bg-white p-3 text-sm leading-6 text-secondary">
              {item.description}
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2 border-t pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="destructive"
            onClick={onDelete}
            disabled={actionId === item.id}
          >
            {actionId === item.id ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Trash2 />
            )}
            Delete record
          </Button>
        </div>
      </div>
    </div>
  );
}
function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 break-all text-sm font-medium text-secondary">
        {value}
      </p>
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : date.toLocaleString("en-BD", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}
