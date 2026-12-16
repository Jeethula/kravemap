"use client";

import React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatRelativeTime } from "@/lib/utils";

export default function NotificationsPage() {
  const { data: session, status } = useSession();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications"],
    enabled: Boolean(session?.user),
    queryFn: async () => {
      const res = await fetch("/api/notifications");
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }

  if (status === "unauthenticated") {
    return (
      <AppShell currentUser={null}>
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-ink">Notifications</h1>
          <Link href="/login">
            <Button>Sign in with Google</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const notifications: Array<{
    id: string;
    type: string;
    entityType: string;
    entityId: string;
    message: string;
    readAt: string | null;
    createdAt: string;
  }> = query.data?.notifications ?? [];

  return (
    <AppShell
      currentUser={session?.user ?? null}
      unreadNotifications={query.data?.unreadCount ?? 0}
    >
      <div className="mx-auto max-w-2xl px-4 py-6 space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-ink">Notifications</h1>
          {notifications.some((n) => !n.readAt) && (
            <Button size="sm" variant="outline" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title="You're all caught up"
            description="Kraves, comments, replies, and new followers will appear here."
          />
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => {
              const href =
                n.entityType === "POST" ? `/post/${n.entityId}` : "/home";
              return (
                <Link
                  key={n.id}
                  href={href}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-2xl border p-4 transition-colors",
                    n.readAt
                      ? "border-line bg-card"
                      : "border-pin/40 bg-pin-soft/35"
                  )}
                >
                  <p className="text-sm text-ink">{n.message}</p>
                  <span className="shrink-0 font-mono text-[11px] text-muted">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
