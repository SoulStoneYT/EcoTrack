"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, X } from "lucide-react";
import {
  AppShell,
  Button,
  DataTable,
  FormField,
  StatusBadge,
} from "@/frontend/components";
import { AdminNav } from "@/frontend/components/layout/AdminNav";
import type { WaterBody } from "@/frontend/data/mock-ecotrack";

export default function AdminWaterBodiesClient() {
  const [waterBodies, setWaterBodies] = React.useState<WaterBody[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showAdd, setShowAdd] = React.useState(false);
  const [pendingDelete, setPendingDelete] = React.useState<WaterBody | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const [name, setName] = React.useState("");
  const [location, setLocation] = React.useState("Mumbai, Maharashtra");
  const [type, setType] = React.useState<WaterBody["type"]>("Lake");
  const [sourceType, setSourceType] =
    React.useState<WaterBody["sourceType"]>("Satellite only");
  const [lat, setLat] = React.useState("19.1650");
  const [lng, setLng] = React.useState("72.9300");
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const loadWaterBodies = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/water-bodies");
      const data = (await res.json()) as { items?: WaterBody[] };
      setWaterBodies(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadWaterBodies();
  }, [loadWaterBodies]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/water-bodies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          location,
          type,
          sourceType,
          lat: Number(lat),
          lng: Number(lng),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to add water body.");
        return;
      }
      setStatusMsg(`Added "${name}" to registry & logged audit event.`);
      setName("");
      setShowAdd(false);
      await loadWaterBodies();
    } catch {
      setError("Network error adding water body.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `/api/admin/water-bodies?id=${encodeURIComponent(pendingDelete.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Could not delete water body.");
        return;
      }
      setStatusMsg(`Deleted "${pendingDelete.name}".`);
      setPendingDelete(null);
      await loadWaterBodies();
    } catch {
      setError("Network error deleting water body.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <AdminNav />
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 md:px-6 xl:px-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold text-text-primary">
            Water Bodies Registry
          </h1>
          <Button
            variant="primary"
            onClick={() => {
              setShowAdd((prev) => !prev);
              setError(null);
            }}
          >
            {showAdd ? "Cancel" : "+ Add water body"}
          </Button>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-status-critical-bg px-4 py-2.5 text-sm text-status-critical-fg"
          >
            {error}
          </p>
        )}
        {statusMsg && (
          <p
            role="status"
            className="rounded-lg bg-status-good-bg px-4 py-2.5 text-sm text-status-good-fg"
          >
            {statusMsg}
          </p>
        )}

        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="grid gap-4 rounded-lg border border-border-default bg-bg-surface p-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <FormField
              id="wb-name"
              label="Water body name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sagar Lake"
              required
            />
            <FormField
              id="wb-location"
              label="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
            />
            <div className="space-y-1.5">
              <label
                htmlFor="wb-type"
                className="block text-sm font-medium text-text-primary"
              >
                Type
              </label>
              <select
                id="wb-type"
                value={type}
                onChange={(e) => setType(e.target.value as WaterBody["type"])}
                className="h-[42px] w-full rounded-lg border border-border-default bg-bg-surface px-3 text-sm text-text-primary"
              >
                <option value="Lake">Lake</option>
                <option value="Reservoir">Reservoir</option>
                <option value="River">River</option>
                <option value="Pond">Pond</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="wb-source"
                className="block text-sm font-medium text-text-primary"
              >
                Source type
              </label>
              <select
                id="wb-source"
                value={sourceType}
                onChange={(e) =>
                  setSourceType(e.target.value as WaterBody["sourceType"])
                }
                className="h-[42px] w-full rounded-lg border border-border-default bg-bg-surface px-3 text-sm text-text-primary"
              >
                <option value="Satellite only">Satellite only</option>
                <option value="IoT + Satellite">IoT + Satellite</option>
                <option value="IoT sensor">IoT sensor</option>
              </select>
            </div>
            <FormField
              id="wb-lat"
              label="Latitude"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className="font-mono"
              required
            />
            <FormField
              id="wb-lng"
              label="Longitude"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              className="font-mono"
              required
            />
            <div className="flex justify-end sm:col-span-2 lg:col-span-3">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "Saving..." : "Save water body"}
              </Button>
            </div>
          </form>
        )}

        {loading ? (
          <div
            role="status"
            aria-label="Loading water bodies registry"
            className="min-h-[420px] space-y-4 rounded-lg border border-border-default bg-bg-surface p-6"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2 animate-pulse">
                <div className="h-4 w-1/3 rounded bg-bg-subtle" />
                <div className="h-3 w-2/3 rounded bg-bg-subtle" />
              </div>
            ))}
            <span className="sr-only">Loading registry...</span>
          </div>
        ) : (
          <DataTable<WaterBody>
            caption="Admin water bodies registry"
            rows={waterBodies}
            rowKey={(wb) => wb.id}
            columns={[
              {
                key: "name",
                header: "Water Body",
                render: (wb) => (
                  <span className="font-medium">
                    {wb.name} · {wb.location}
                  </span>
                ),
              },
              {
                key: "node",
                header: "Assigned Node",
                render: (wb) => (
                  <span className="font-mono text-xs text-text-secondary">
                    {wb.nodeId ?? "Satellite only"}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (wb) => <StatusBadge status={wb.status} />,
              },
              {
                key: "actions",
                header: "Actions",
                render: (wb) => (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setPendingDelete(wb)}
                  >
                    Delete
                  </Button>
                ),
              },
            ]}
          />
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog.Root
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0F172A]/45 backdrop-blur-[1px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[440px] -translate-x-1/2 -translate-y-1/2 space-y-5 rounded-xl border border-border-default bg-bg-surface p-6 shadow-lg">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-status-critical-bg text-status-critical-fg">
                  <AlertTriangle className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <Dialog.Title className="font-display text-lg font-semibold text-text-primary">
                    Delete water body?
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 text-sm text-text-secondary">
                    This will permanently remove{" "}
                    <strong className="text-text-primary">
                      {pendingDelete?.name}
                    </strong>{" "}
                    from the EcoTrack registry. This action cannot be undone.
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close confirmation dialog"
                  disabled={deleting}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-bg-subtle hover:text-text-primary cursor-pointer disabled:opacity-40"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </Dialog.Close>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Dialog.Close asChild>
                <Button variant="secondary" disabled={deleting}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                variant="destructive"
                disabled={deleting}
                onClick={() => void confirmDelete()}
              >
                {deleting ? "Deleting..." : "Delete water body"}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AppShell>
  );
}
