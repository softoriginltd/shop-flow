"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Eye, Loader2, Plus, RefreshCw, Search, Trash2, Users, X } from "lucide-react";
import type { AxiosError } from "axios";
import { toast } from "sonner";
import Axios from "@/hooks/useAxios";
import { useAuth } from "@/hooks/useAuth";
import { SUPER_ADMIN_EMAIL } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Permission = { id: string; name: string; module: string };
type Role = { id: string; name: string; permissions: Permission[] };
type ManagedUser = { id: string; name: string; email: string; phone: string | null; type: string; status: string; createdAt: string; lastLogin?: string | null; roles: Role[]; permissions: string[] };
type ApiResponse<T> = { data: T };
const ROOT_EMAIL = SUPER_ADMIN_EMAIL;
const errorMessage = (error: unknown) => (error as AxiosError<{ message?: string }>)?.response?.data?.message || "Request failed";

export default function UsersPage() {
  const { user } = useAuth();
  const isRoot = user?.email?.trim().toLowerCase() === ROOT_EMAIL;
  const isLegacyAdmin = user?.type === "ADMIN" && !user.roles?.length;
  const permissions = user?.permissions || [];
  const can = (permission: string) => isRoot || isLegacyAdmin || permissions.includes("*") || permissions.includes(permission) || permissions.includes(`${permission.split(".")[0]}.manage`) || permissions.includes("manage");
  const canCreate = can("users.create");
  const canAssign = can("users.assign");
  const canDelete = can("users.delete");
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<ManagedUser | null>(null);
  const [viewTarget, setViewTarget] = useState<ManagedUser | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", roleId: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [usersResult, rolesResult] = await Promise.allSettled([
        Axios.get<ApiResponse<{ items: ManagedUser[] }>>(`/users?limit=100&search=${encodeURIComponent(search)}`, { withCredentials: true }),
        Axios.get<ApiResponse<Role[]>>("/rbac/roles", { withCredentials: true }),
      ]);
      if (usersResult.status === "fulfilled") setUsers(usersResult.value.data.data?.items || []);
      else { setUsers([]); toast.error(errorMessage(usersResult.reason)); }
      if (rolesResult.status === "fulfilled") setRoles(rolesResult.value.data.data || []);
      else setRoles([]);
    } finally { setLoading(false); }
  }, [search]);
  useEffect(() => { void load(); }, [load, refresh]);

  const createUser = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      await Axios.post("/users", { name: form.name, email: form.email, password: form.password, phone: form.phone, roleIds: [form.roleId] }, { withCredentials: true });
      toast.success("User created and role assigned"); setCreateOpen(false); setForm({ name: "", email: "", password: "", phone: "", roleId: "" }); setRefresh((value) => value + 1);
    } catch (error) { toast.error(errorMessage(error)); } finally { setSaving(false); }
  };
  const updateRoles = async (event: FormEvent) => {
    event.preventDefault(); if (!assignTarget) return; setSaving(true);
    try {
      await Axios.put(`/rbac/users/${assignTarget.id}/roles`, { roleIds: selectedRoles }, { withCredentials: true });
      toast.success("User roles updated"); setAssignTarget(null); setRefresh((value) => value + 1);
    } catch (error) { toast.error(errorMessage(error)); } finally { setSaving(false); }
  };
  const deleteUser = async (target: ManagedUser) => {
    if (target.email.toLowerCase() === ROOT_EMAIL || (target.type === "ADMIN" && !isRoot)) return;
    if (!window.confirm(`Delete ${target.name}?`)) return;
    try { await Axios.delete(`/users/${target.id}`, { withCredentials: true }); toast.success("User deleted"); setRefresh((value) => value + 1); }
    catch (error) { toast.error(errorMessage(error)); }
  };
  const toggleSelectedRole = (roleId: string, checked: boolean) => setSelectedRoles((current) => checked ? [...current, roleId] : current.filter((id) => id !== roleId));

  return <section className="mx-auto max-w-[1600px] space-y-5 p-4 lg:p-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-primary">Access control</p><h1 className="mt-1 text-2xl font-bold text-secondary">User List</h1><p className="mt-1 text-sm text-muted-foreground">Create accounts and assign roles. Manage role permissions from the Roles module.</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => setRefresh((value) => value + 1)} className="gap-2"><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>{canCreate && <Button onClick={() => setCreateOpen(true)} className="gap-2"><Plus className="size-4" />Create user</Button>}</div></header>
    <Card className="border-0 shadow-sm"><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex min-w-64 flex-1 items-center gap-2 rounded-lg border px-3"><Search className="size-4 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users..." className="border-0 shadow-none focus-visible:ring-0" /></div><span className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"><Users className="size-4" />{users.length} users</span></CardContent></Card>
    <Card className="overflow-hidden border-0 shadow-md"><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-primary text-xs uppercase text-primary-foreground"><tr>{["#", "User", "Email", "Role", "Status", "Permissions", "Actions"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y">{loading ? <tr><td colSpan={7} className="p-12 text-center"><Loader2 className="mx-auto animate-spin" /></td></tr> : users.map((item, index) => <tr key={item.id} className="hover:bg-primary/[.03]"><td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3"><p className="font-semibold text-slate-800">{item.name}</p><p className="text-xs text-slate-500">{item.phone || "No phone"}</p></td><td className="px-4 py-3">{item.email}</td><td className="px-4 py-3"><div className="flex flex-wrap gap-1">{item.email.toLowerCase() === ROOT_EMAIL ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">SUPER ADMIN</span> : item.roles?.length ? item.roles.map((role) => <span key={role.id} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">{role.name}</span>) : <span className="text-slate-400">No role</span>}</div></td><td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${item.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{item.status}</span></td><td className="px-4 py-3 text-xs text-slate-600">{item.permissions?.includes("*") ? "All access" : `${item.permissions?.length || 0} permissions`}</td><td className="px-4 py-3"><div className="flex justify-end gap-2"><Button size="sm" variant="outline" className="gap-1.5" onClick={() => setViewTarget(item)}><Eye className="size-4" />View</Button>{canAssign && item.email.toLowerCase() !== ROOT_EMAIL && <Button size="sm" variant="outline" onClick={() => { setAssignTarget(item); setSelectedRoles(item.roles?.map((role) => role.id).filter((id) => id !== "super-admin") || []); }}>Assign role</Button>}{canDelete && item.email.toLowerCase() !== ROOT_EMAIL && <Button aria-label={`Delete ${item.name}`} size="icon" variant="outline" className="text-rose-600" onClick={() => void deleteUser(item)}><Trash2 className="size-4" /></Button>}</div></td></tr>)}{!loading && users.length === 0 && <tr><td colSpan={7} className="p-12 text-center text-muted-foreground">No users found.</td></tr>}</tbody></table></div></CardContent></Card>

    {viewTarget && <Modal title="User details" close={() => setViewTarget(null)}><div className="space-y-5"><div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4"><span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">{viewTarget.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U"}</span><div className="min-w-0"><h3 className="truncate font-semibold text-slate-900">{viewTarget.name}</h3><p className="truncate text-sm text-slate-500">{viewTarget.email}</p></div><span className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${viewTarget.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{viewTarget.status}</span></div><div className="grid gap-3 sm:grid-cols-2"><Detail label="Phone" value={viewTarget.phone || "Not provided"} /><Detail label="Account type" value={viewTarget.email.toLowerCase() === ROOT_EMAIL ? "SUPER ADMIN" : viewTarget.type} /><Detail label="Created" value={new Date(viewTarget.createdAt).toLocaleString()} /><Detail label="Last login" value={viewTarget.lastLogin ? new Date(viewTarget.lastLogin).toLocaleString() : "No login recorded"} /></div><section><h3 className="mb-2 text-sm font-semibold text-slate-800">Assigned roles</h3><div className="flex flex-wrap gap-2">{viewTarget.email.toLowerCase() === ROOT_EMAIL ? <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">SUPER_ADMIN</span> : viewTarget.roles?.length ? viewTarget.roles.map((role) => <span key={role.id} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">{role.name}</span>) : <span className="text-sm text-slate-500">No role assigned</span>}</div></section><section><h3 className="mb-2 text-sm font-semibold text-slate-800">Effective permissions <span className="font-normal text-slate-500">({viewTarget.permissions?.includes("*") ? "all" : viewTarget.permissions?.length || 0})</span></h3>{viewTarget.permissions?.includes("*") ? <p className="rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800">Full access to all modules and actions.</p> : viewTarget.permissions?.length ? <div className="max-h-52 overflow-y-auto rounded-xl border p-3"><div className="flex flex-wrap gap-1.5">{viewTarget.permissions.map((permission) => <span key={permission} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">{permission}</span>)}</div></div> : <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">No permissions assigned.</p>}</section><div className="flex justify-end border-t pt-4"><Button variant="outline" onClick={() => setViewTarget(null)}>Close</Button></div></div></Modal>}

    {createOpen && <Modal title="Create user" close={() => setCreateOpen(false)}><form onSubmit={createUser} className="space-y-4"><Field label="Full name"><Input required value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} placeholder="e.g. Alex Morgan" /></Field><Field label="Email"><Input required type="email" value={form.email} onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))} placeholder="alex@example.com" /></Field><Field label="Role"><select required value={form.roleId} onChange={(event) => setForm((value) => ({ ...value, roleId: event.target.value }))} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="">Select role</option>{roles.filter((role) => role.name.toUpperCase() !== "SUPER_ADMIN").map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select>{roles.length === 0 ? <span className="text-xs text-amber-700">Create a role first from the Roles module.</span> : !form.roleId && <span className="text-xs text-slate-500">Select a role to enable user creation.</span>}</Field><Field label="Password"><Input required minLength={8} type="password" value={form.password} onChange={(event) => setForm((value) => ({ ...value, password: event.target.value }))} placeholder="At least 8 characters" /></Field><Field label="Phone (optional)"><Input value={form.phone} onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value }))} placeholder="e.g. +8801XXXXXXXXX" /></Field><p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">The user will receive the permissions configured for this role.</p><ModalActions saving={saving} disabled={!form.roleId || roles.length === 0} close={() => setCreateOpen(false)} label="Create user" /></form></Modal>}

    {assignTarget && <Modal title={`Assign role · ${assignTarget.name}`} close={() => setAssignTarget(null)}><form onSubmit={updateRoles} className="space-y-4"><div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border p-3">{roles.filter((role) => role.name.toUpperCase() !== "SUPER_ADMIN").map((role) => <label key={role.id} className="flex cursor-pointer items-start gap-3 rounded-lg bg-slate-50 p-3"><input type="checkbox" checked={selectedRoles.includes(role.id)} onChange={(event) => toggleSelectedRole(role.id, event.target.checked)} className="mt-1 accent-indigo-600" /><span><span className="block text-sm font-semibold">{role.name}</span><span className="text-xs text-slate-500">{role.permissions?.length || 0} permissions</span></span></label>)}</div><ModalActions saving={saving} close={() => setAssignTarget(null)} label="Save role" /></form></Modal>}
  </section>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block space-y-1.5 text-sm font-medium text-slate-700">{label}{children}</label>; }
function Detail({ label, value }: { label: string; value: string }) { return <div className="rounded-lg border p-3"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-800">{value}</p></div>; }
function Modal({ title, close, children }: { title: string; close: () => void; children: React.ReactNode }) { return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}><div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold text-slate-800">{title}</h2><button type="button" aria-label="Close" onClick={close} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="size-4" /></button></div>{children}</div></div>; }
function ModalActions({ saving, disabled = false, close, label }: { saving: boolean; disabled?: boolean; close: () => void; label: string }) { return <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={close}>Cancel</Button><Button disabled={saving || disabled} className="min-w-32">{saving && <Loader2 className="mr-2 size-4 animate-spin" />}{label}</Button></div>; }
