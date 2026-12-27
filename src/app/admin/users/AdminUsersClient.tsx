"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import {
  AppShell,
  Button,
  DataTable,
  DataTableSkeleton,
  EmptyState,
  ErrorBanner,
  FilterChip,
  FormField,
  InspectorDrawerSkeleton,
  RefetchOverlay,
  SearchField,
  StatCardSkeleton,
  StatusBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import type { UserRole } from "@/frontend/context/RoleContext";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  language: string;
  created_at: string;
}

interface UsersCounts {
  total: number;
  admin: number;
  technician: number;
  citizen: number;
}

function roleToStatus(role: UserRole) {
  if (role === "Admin") return "info" as const;
  if (role === "Technician") return "warning" as const;
  return "good" as const;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsersPage() {
  const [users, setUsers] = React.useState<AdminUserRow[]>([]);
  const [counts, setCounts] = React.useState<UsersCounts>({
    total: 0,
    admin: 0,
    technician: 0,
    citizen: 0,
  });
  const [currentUserId, setCurrentUserId] = React.useState<string>("");
  const [query, setQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<"All" | UserRole>("All");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [draftRole, setDraftRole] = React.useState<UserRole>("Citizen");
  const [reason, setReason] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [saveMsg, setSaveMsg] = React.useState<string | null>(null);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (roleFilter !== "All") params.set("role", roleFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Failed to load users.");
        setUsers([]);
        return;
      }
      const list: AdminUserRow[] = json.users ?? [];
      setUsers(list);
      if (json.counts) setCounts(json.counts);
      if (json.currentUserId) setCurrentUserId(json.currentUserId);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
        setDraftRole(list[0].role);
      }
    } catch {
      setErrorMsg("Network error while loading user accounts.");
    } finally {
      setLoading(false);
    }
  }, [query, roleFilter, selectedId]);

  React.useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (roleFilter !== "All") params.set("role", roleFilter);

    fetch(`/api/admin/users?${params.toString()}`)
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok) {
          setErrorMsg(json.error ?? "Failed to load users.");
          setUsers([]);
          return;
        }
        const list: AdminUserRow[] = json.users ?? [];
        setErrorMsg(null);
        setUsers(list);
        if (json.counts) setCounts(json.counts);
        if (json.currentUserId) setCurrentUserId(json.currentUserId);
        if (list.length > 0 && !selectedId) {
          setSelectedId(list[0].id);
          setDraftRole(list[0].role);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading user accounts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, roleFilter, selectedId]);

  const selected = users.find((u) => u.id === selectedId) ?? users[0] ?? null;
  const isSelf = Boolean(selected && selected.id === currentUserId);

  const handleSelectRow = (row: AdminUserRow) => {
    setSelectedId(row.id);
    setDraftRole(row.role);
    setReason("");
    setSaveMsg(null);
    setErrorMsg(null);
  };

  const handleSaveRole = async () => {
    if (!selected) return;
    setSaving(true);
    setErrorMsg(null);
    setSaveMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${selected.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: draftRole, reason }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Could not update role.");
        return;
      }
      setSaveMsg(`Updated role to ${draftRole} · logged to audit trail.`);
      setReason("");
      await loadUsers();
    } catch {
      setErrorMsg("Network error while saving role change.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div>
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Users &amp; Roles
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage Citizen, Technician, and Admin access across EcoTrack.
          </p>
        </div>

        {/* KPI Strip */}
        {loading && users.length === 0 ? (
          <section
            aria-label="Loading account role counts"
            className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"
          >
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </section>
        ) : (
        <section
          aria-label="Account role counts"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6"
        >
          {[
            { label: "Total accounts", value: counts.total },
            { label: "Admins", value: counts.admin },
            { label: "Technicians", value: counts.technician },
            { label: "Citizens", value: counts.citizen },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border border-border-default bg-bg-surface p-6"
            >
              <div className="font-mono text-3xl font-bold text-text-primary">
                {kpi.value}
              </div>
              <div className="mt-1 text-xs text-text-secondary">
                {kpi.label}
              </div>
            </div>
          ))}
        </section>
        )}

        {errorMsg && <ErrorBanner title="Request error" message={errorMsg} onRetry={loadUsers} />}

        <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
          {/* Left Column: User Directory */}
          <div className="min-w-0 space-y-4">
            <SearchField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              placeholder="Search by email or full name"
              aria-label="Search users by email or name"
            />

            <div className="flex flex-wrap gap-2">
              {(["All", "Admin", "Technician", "Citizen"] as const).map(
                (r) => (
                  <FilterChip
                    key={r}
                    active={roleFilter === r}
                    onClick={() => setRoleFilter(r)}
                  >
                    {r}
                  </FilterChip>
                )
              )}
            </div>

            {loading && users.length === 0 ? (
              <DataTableSkeleton
                columns={4}
                rows={6}
                label="Loading user accounts"
              />
            ) : users.length === 0 ? (
              <EmptyState
                title="No matching user accounts"
                description="Try clearing your search query or switching the role filter to All."
                actionLabel="Clear filters"
                onAction={() => {
                  setQuery("");
                  setRoleFilter("All");
                }}
              />
            ) : (
              <RefetchOverlay active={loading} label="Filtering...">
              <DataTable<AdminUserRow>
                caption="User accounts and roles"
                rows={users}
                rowKey={(u) => u.id}
                onRowClick={handleSelectRow}
                columns={[
                  {
                    key: "user",
                    header: "User",
                    render: (u) => (
                      <div>
                        <div className="font-medium text-text-primary">
                          {u.full_name || "Unnamed User"}
                        </div>
                        <div className="text-xs text-text-secondary">
                          {u.email}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "role",
                    header: "Role",
                    render: (u) => (
                      <StatusBadge status={roleToStatus(u.role)} label={u.role} />
                    ),
                  },
                  {
                    key: "language",
                    header: "Language",
                    render: (u) => (
                      <span className="text-xs text-text-secondary">
                        {u.language || "English"}
                      </span>
                    ),
                  },
                  {
                    key: "joined",
                    header: "Joined",
                    render: (u) => (
                      <span className="font-mono text-xs text-text-secondary">
                        {formatDate(u.created_at)}
                      </span>
                    ),
                  },
                ]}
              />
              </RefetchOverlay>
            )}
          </div>

          {/* Right Column: User Detail & Role Drawer */}
          {loading && !selected ? (
            <InspectorDrawerSkeleton actions={3} />
          ) : (
          <aside className="min-w-0 h-fit rounded-lg border border-border-default bg-bg-surface p-6 space-y-5">
            {selected ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-xl font-semibold text-text-primary">
                      {selected.full_name || "Unnamed User"}
                    </h2>
                    <StatusBadge
                      status={roleToStatus(selected.role)}
                      label={selected.role}
                    />
                  </div>
                  <p className="font-mono text-xs text-text-secondary break-all">
                    {selected.email} · {selected.id.slice(0, 8)} · Joined{" "}
                    {formatDate(selected.created_at)}
                  </p>
                </div>

                <div className="space-y-2 border-t border-border-default pt-4">
                  <span className="block text-sm font-medium text-text-primary">
                    Change Role
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {(["Citizen", "Technician", "Admin"] as UserRole[]).map(
                      (r) => (
                        <FilterChip
                          key={r}
                          active={draftRole === r}
                          disabled={isSelf && r !== "Admin"}
                          onClick={() => setDraftRole(r)}
                        >
                          {r}
                        </FilterChip>
                      )
                    )}
                  </div>
                  {isSelf && (
                    <p className="text-xs text-text-secondary">
                      You cannot remove your own Admin access while signed in.
                    </p>
                  )}
                </div>

                {draftRole === "Admin" && selected.role !== "Admin" && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-status-warning-fg bg-status-warning-bg p-3 text-xs text-status-warning-fg">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <span>
                      Promoting to <strong>Admin</strong> grants full access to
                      ESP32 fleet, review queues, and user roles.
                    </span>
                  </div>
                )}

                <FormField
                  id="role-reason"
                  label="Reason / Note (logged to audit trail)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Assigned as Powai Lake field tech"
                />

                <Button
                  variant="primary"
                  fullWidth
                  loading={saving}
                  disabled={
                    draftRole === selected.role ||
                    (isSelf && draftRole !== "Admin")
                  }
                  onClick={handleSaveRole}
                >
                  {saving ? "Saving..." : "Save role change"}
                </Button>

                {saveMsg && (
                  <p role="status" className="text-xs font-medium text-text-link">
                    {saveMsg}
                  </p>
                )}

                <div className="border-t border-border-default pt-3">
                  <Link
                    href="/admin/audit-log"
                    className="text-xs font-medium text-text-link hover:underline"
                  >
                    View role changes in Audit Log →
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-sm text-text-secondary">
                Select a user row to inspect and update their role.
              </p>
            )}
          </aside>
          )}
        </div>
      </div>
    </AppShell>
  );
}
