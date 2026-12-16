"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Shield, GitMerge, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { toast } from "@/components/ui/Toast";

export default function AdminModerationPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [sourceSpotId, setSourceSpotId] = useState("");
  const [targetSpotId, setTargetSpotId] = useState("");

  const role = session?.user?.role;
  const isAllowed = role === "ADMIN" || role === "MODERATOR";

  const query = useQuery({
    queryKey: ["admin-moderation"],
    enabled: isAllowed,
    queryFn: async () => {
      const res = await fetch("/api/admin/moderation");
      if (!res.ok) throw new Error("Forbidden");
      return res.json();
    },
  });

  async function handleDecision(
    reportId: string,
    decision: "DISMISS" | "HIDE_TARGET" | "REMOVE_TARGET" | "SUSPEND_USER"
  ) {
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, decision }),
    });
    if (res.ok) {
      toast(`Action ${decision} applied`, "success");
      qc.invalidateQueries({ queryKey: ["admin-moderation"] });
    } else {
      const d = await res.json();
      toast(d.error || "Action failed", "error");
    }
  }

  async function handleMergeSpots(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/merge-spots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceSpotId, targetSpotId }),
    });
    if (res.ok) {
      toast("Food spots merged transactionally!", "success");
      setSourceSpotId("");
      setTargetSpotId("");
      qc.invalidateQueries({ queryKey: ["admin-moderation"] });
    } else {
      const d = await res.json();
      toast(d.error || "Merge failed", "error");
    }
  }

  if (!isAllowed) {
    return (
      <AppShell currentUser={session?.user ?? null}>
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 text-danger mx-auto" />
          <h1 className="text-xl font-bold text-ink">
            Moderator or Admin access required
          </h1>
          <p className="text-sm text-muted">
            This area is restricted to community stewards.
          </p>
        </div>
      </AppShell>
    );
  }

  const reports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    details?: string;
    status: string;
    reporter: { name?: string; profile?: { username: string } };
  }> = query.data?.reports ?? [];

  const spots: Array<{
    id: string;
    name: string;
    city: string;
    _count: { posts: number; dishes: number };
  }> = query.data?.spots ?? [];

  const logs: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }> = query.data?.recentLogs ?? [];

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-8">
        <div className="flex items-center gap-2.5">
          <Shield className="h-6 w-6 text-grape" />
          <h1 className="text-2xl font-bold text-ink">
            Moderation &amp; Stewardship
          </h1>
        </div>

        {/* Reports Queue */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">
            Reports Queue ({reports.length})
          </h2>
          <div className="space-y-3">
            {reports.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-line bg-card p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={r.status === "OPEN" ? "danger" : "default"}>
                      {r.status}
                    </Badge>
                    <span className="font-mono text-xs text-ink font-semibold">
                      {r.targetType} · {r.reason}
                    </span>
                  </div>
                  {r.details && (
                    <p className="text-xs text-muted">{r.details}</p>
                  )}
                  <p className="font-mono text-[11px] text-muted">
                    Target: {r.targetId} · Reported by{" "}
                    {r.reporter.profile?.username || r.reporter.name}
                  </p>
                </div>

                {r.status === "OPEN" && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDecision(r.id, "DISMISS")}
                    >
                      Dismiss
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDecision(r.id, "HIDE_TARGET")}
                    >
                      Hide
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDecision(r.id, "REMOVE_TARGET")}
                    >
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Merge Duplicate FoodSpots (Admin only) */}
        {role === "ADMIN" && (
          <section className="rounded-2xl border border-line bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <GitMerge className="h-5 w-5 text-pin" />
              <h2 className="text-base font-bold text-ink">
                Merge Duplicate Food Spots (Transactional)
              </h2>
            </div>
            <p className="text-xs text-muted">
              Preserves all posts, dishes, aliases, and slug redirects. Never
              merge separate branches of a chain.
            </p>
            <form
              onSubmit={handleMergeSpots}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <select
                value={sourceSpotId}
                onChange={(e) => setSourceSpotId(e.target.value)}
                required
                className="rounded-xl border border-line bg-paper px-3 py-2 text-xs"
              >
                <option value="">Source (duplicate to merge)...</option>
                {spots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
              <select
                value={targetSpotId}
                onChange={(e) => setTargetSpotId(e.target.value)}
                required
                className="rounded-xl border border-line bg-paper px-3 py-2 text-xs"
              >
                <option value="">Target (canonical spot)...</option>
                {spots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
              <Button type="submit" size="sm">
                Merge Spots
              </Button>
            </form>
          </section>
        )}

        {/* Audit Logs */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">Recent Audit Logs</h2>
          <div className="rounded-2xl border border-line bg-card divide-y divide-line">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <span className="font-mono font-semibold text-ink">
                  {log.action} ({log.entityType}: {log.entityId})
                </span>
                <span className="font-mono text-muted">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
