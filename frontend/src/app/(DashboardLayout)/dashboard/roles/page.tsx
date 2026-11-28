"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { KeyRound, Loader2, Plus, RefreshCw, Search, ShieldCheck, Trash2, Users, X } from "lucide-react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import Axios from "@/hooks/useAxios";
import { useAuth } from "@/hooks/useAuth";
import { SUPER_ADMIN_EMAIL } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Permission = { id: string; name: string; module: string };
type Role = { id: string; name: string; permissions: Permission[]; userCount: number; createdAt: string };
type ApiResponse<T> = { data: T };
const RESERVED = ["SUPER_ADMIN"];
const errorMessage = (error: unknown) => (error as AxiosError<{ message?: string }>)?.response?.data?.message || "Request failed";

export default function RolesPage() {
  const { user } = useAuth();
  const isRoot = user?.email?.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
  const permissionsGranted = user?.permissions || [];
  const can = (permission: string) => isRoot || permissionsGranted.includes("*") || permissionsGranted.includes(permission) || permissionsGranted.includes(`${permission.split(".")[0]}.manage`) || permissionsGranted.includes("manage");
  const canCreate = can("roles.create");
  const canEdit = can("roles.update");
  const canDelete = can("roles.delete");
  const canAddPermission = can("permissions.create");
  const canDeletePermission = can("permissions.delete");
  const [view, setView] = useState<"roles" | "permissions">("roles");
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [permissionForm, setPermissionForm] = useState({ module: "", action: "read" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [roleResult, permissionResult] = await Promise.allSettled([
        Axios.get<ApiResponse<Role[]>>("/rbac/roles", { withCredentials: true }),
        Axios.get<ApiResponse<Permission[]>>("/rbac/permissions", { withCredentials: true }),
      ]);
      if (roleResult.status === "fulfilled") setRoles(roleResult.value.data.data || []);
      else { setRoles([]); toast.error(errorMessage(roleResult.reason)); }
      if (permissionResult.status === "fulfilled") setPermissions(permissionResult.value.data.data || []);
      else setPermissions([]);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load, refresh]);

  const groupedPermissions = useMemo(() => {
    const filtered = permissions.filter((item) => `${item.module} ${item.name}`.toLowerCase().includes(search.toLowerCase()));
    return filtered.reduce<Record<string, Permission[]>>((groups, permission) => {
      (groups[permission.module] ||= []).push(permission);
      return groups;
    }, {});
  }, [permissions, search]);
  const visibleRoles = roles.filter((role) => role.name.toLowerCase().includes(search.toLowerCase()));

  const openCreate = () => { setEditingRole(null); setRoleName(""); setSelectedPermissions([]); setDialogOpen(true); };
  const openEdit = (role: Role) => { setEditingRole(role); setRoleName(role.name); setSelectedPermissions(role.permissions.map((permission) => permission.id)); setDialogOpen(true); };
  const saveRole = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const payload = { name: roleName.trim(), permissionIds: selectedPermissions };
      if (editingRole) await Axios.patch(`/rbac/roles/${editingRole.id}`, payload, { withCredentials: true });
      else await Axios.post("/rbac/roles", payload, { withCredentials: true });
      toast.success(editingRole ? "Role updated" : "Role created"); setDialogOpen(false); setRefresh((value) => value + 1);
    } catch (error) { toast.error(errorMessage(error)); } finally { setSaving(false); }
  };
  const deleteRole = async (role: Role) => {
    if (RESERVED.includes(role.name.toUpperCase())) return;
    if (!window.confirm(`Delete the ${role.name} role? Users assigned to it will lose its access.`)) return;
    try { await Axios.delete(`/rbac/roles/${role.id}`, { withCredentials: true }); toast.success("Role deleted"); setRefresh((value) => value + 1); }
    catch (error) { toast.error(errorMessage(error)); }
  };
  const addPermission = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      await Axios.post("/rbac/permissions", { module: permissionForm.module.trim().toLowerCase(), name: permissionForm.action }, { withCredentials: true });
      toast.success("Permission added"); setPermissionForm({ module: "", action: "read" }); setRefresh((value) => value + 1);
    } catch (error) { toast.error(errorMessage(error)); } finally { setSaving(false); }
  };
  const deletePermission = async (permission: Permission) => {
    if (!window.confirm(`Delete ${permission.name}? This removes it from roles too.`)) return;
    try { await Axios.delete(`/rbac/permissions/${permission.id}`, { withCredentials: true }); toast.success("Permission deleted"); setRefresh((value) => value + 1); }
    catch (error) { toast.error(errorMessage(error)); }
  };
  const togglePermission = (id: string, checked: boolean) => setSelectedPermissions((current) => checked ? [...current, id] : current.filter((permissionId) => permissionId !== id));
  const toggleModule = (items: Permission[], checked: boolean) => setSelectedPermissions((current) => {
    const ids = new Set(current);
    items.forEach(({ id }) => checked ? ids.add(id) : ids.delete(id));
    return [...ids];
  });

  return <section className="mx-auto max-w-[1600px] space-y-5 p-4 lg:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-primary">Access control</p><h1 className="mt-1 text-2xl font-bold text-secondary">Role management</h1><p className="mt-1 text-sm text-muted-foreground">Create roles and choose which dashboard modules and actions each role can use.</p></div><Button variant="outline" onClick={() => setRefresh((value) => value + 1)} className="gap-2"><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button></header>
    <div className="grid gap-3 sm:grid-cols-3"><Stat icon={ShieldCheck} label="Roles" value={roles.length} /><Stat icon={Users} label="Assigned accounts" value={roles.reduce((sum, role) => sum + (role.userCount || 0), 0)} /><Stat icon={KeyRound} label="Available permissions" value={permissions.length} /></div>
    <Card className="border-0 shadow-sm"><CardContent className="flex flex-wrap items-center gap-3 p-4"><div className="flex min-w-64 flex-1 items-center gap-2 rounded-lg border px-3"><Search className="size-4 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={view === "roles" ? "Search roles..." : "Search permission modules..."} className="border-0 shadow-none focus-visible:ring-0" /></div><div className="flex gap-2"><Button variant={view === "roles" ? "default" : "outline"} onClick={() => setView("roles")}>Role list</Button><Button variant={view === "permissions" ? "default" : "outline"} onClick={() => setView("permissions")}>Permission catalog</Button></div>{view === "roles" && canCreate && <Button className="gap-2" onClick={openCreate}><Plus className="size-4" />Create role</Button>}</CardContent></Card>

    {view === "roles" && <Card className="overflow-hidden border-0 shadow-md"><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-primary text-xs uppercase text-primary-foreground"><tr>{["#", "Role name", "System role", "Users", "Permissions", "Created", "Actions"].map((title) => <th key={title} className="px-4 py-3">{title}</th>)}</tr></thead><tbody className="divide-y">{loading ? <tr><td colSpan={7} className="p-12 text-center"><Loader2 className="mx-auto animate-spin" /></td></tr> : visibleRoles.map((role, index) => { const reserved = RESERVED.includes(role.name.toUpperCase()); return <tr key={role.id} className="hover:bg-primary/[.03]"><td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3 font-semibold text-slate-800">{role.name}</td><td className="px-4 py-3">{reserved ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">System</span> : <span className="text-slate-400">Custom</span>}</td><td className="px-4 py-3">{role.userCount || 0}</td><td className="px-4 py-3">{role.permissions?.length || 0}</td><td className="px-4 py-3 text-slate-500">{new Date(role.createdAt).toLocaleDateString()}</td><td className="px-4 py-3"><div className="flex justify-end gap-2">{canEdit && !reserved && <Button size="sm" variant="outline" onClick={() => openEdit(role)}>Edit</Button>}{canDelete && !reserved && <Button size="icon" variant="outline" aria-label={`Delete ${role.name}`} className="text-rose-600" onClick={() => void deleteRole(role)}><Trash2 className="size-4" /></Button>}{reserved && <span className="px-2 py-1 text-xs text-slate-400">Protected</span>}</div></td></tr>; })}{!loading && !visibleRoles.length && <tr><td colSpan={7} className="p-12 text-center text-muted-foreground">No roles found. Create a role to get started.</td></tr>}</tbody></table></div></CardContent></Card>}

    {view === "permissions" && <div className="space-y-4">{canAddPermission && <Card className="border-0 shadow-sm"><CardContent className="p-4"><form onSubmit={addPermission} className="flex flex-wrap items-end gap-3"><label className="min-w-48 flex-1 text-xs font-semibold text-slate-600">Module name<Input required value={permissionForm.module} onChange={(event) => setPermissionForm((current) => ({ ...current, module: event.target.value }))} placeholder="e.g. products" className="mt-1 h-10" /></label><label className="w-40 text-xs font-semibold text-slate-600">Action<select value={permissionForm.action} onChange={(event) => setPermissionForm((current) => ({ ...current, action: event.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"><option value="read">Read</option><option value="create">Create</option><option value="update">Update</option><option value="delete">Delete</option><option value="assign">Assign</option></select></label><Button disabled={saving} className="gap-2"><Plus className="size-4" />Add permission</Button></form><p className="mt-2 text-xs text-slate-500">Saved as module.action, for example products.read.</p></CardContent></Card>}<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Object.entries(groupedPermissions).map(([module, items]) => <Card key={module} className="border-0 shadow-sm"><CardContent className="p-4"><h2 className="mb-3 font-semibold capitalize">{module}</h2><div className="space-y-2">{items.map((permission) => <div key={permission.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"><span className="text-sm text-slate-600">{permission.name}</span>{canDeletePermission && <button type="button" aria-label={`Delete ${permission.name}`} onClick={() => void deletePermission(permission)} className="text-slate-400 hover:text-rose-600"><Trash2 className="size-4" /></button>}</div>)}</div></CardContent></Card>)}</div></div>}

    {dialogOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}><div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"><div className="mb-4 flex items-center justify-between border-b pb-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Role configuration</p><h2 className="text-xl font-bold">{editingRole ? `Edit ${editingRole.name}` : "Create role"}</h2></div><button type="button" onClick={() => setDialogOpen(false)} aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100"><X className="size-5" /></button></div><form onSubmit={saveRole} className="space-y-4"><label className="block text-sm font-semibold">Role name<Input required minLength={2} maxLength={80} value={roleName} onChange={(event) => setRoleName(event.target.value)} placeholder="e.g. PRODUCT_MANAGER" className="mt-1 h-10" /></label><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">Select permissions</h3><p className="text-xs text-slate-500">Choose actions for each module. These access rules apply to every user assigned this role.</p></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{selectedPermissions.length} selected</span></div><div className="max-h-[58vh] space-y-4 overflow-y-auto rounded-xl border p-3">{Object.entries(groupedPermissions).map(([module, items]) => <section key={module} className="overflow-hidden rounded-lg border"><header className="flex items-center justify-between bg-slate-50 px-3 py-2"><h4 className="font-semibold capitalize">{module}</h4><label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={items.every(({ id }) => selectedPermissions.includes(id))} onChange={(event) => toggleModule(items, event.target.checked)} className="accent-indigo-600" />Select module</label></header><div className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((permission) => <label key={permission.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50"><input type="checkbox" checked={selectedPermissions.includes(permission.id)} onChange={(event) => togglePermission(permission.id, event.target.checked)} className="accent-indigo-600" />{permission.name.split(".").at(-1)}</label>)}</div></section>)}</div><div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button disabled={saving || !roleName.trim()}>{saving && <Loader2 className="mr-2 size-4 animate-spin" />}{editingRole ? "Save role" : "Create role"}</Button></div></form></div></div>}
  </section>;
}

function Stat({ icon: Icon, label, value }: { icon: typeof ShieldCheck; label: string; value: number }) { return <Card className="border-0 shadow-sm"><CardContent className="flex items-center gap-3 p-4"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Icon className="size-5" /></span><div><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold text-slate-800">{value}</p></div></CardContent></Card>; }
