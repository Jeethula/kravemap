"use client";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { Sun, Moon, Monitor, LogOut, Trash2, Camera } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { toast } from "@/components/ui/Toast";
import { stripExifAndCompressImage } from "@/lib/client-media";
import { safeFetchJson, safeStorage } from "@/lib/safe-fetch";

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [displayName, setDisplayName] = useState(session?.user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(session?.user?.image || "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bio, setBio] = useState("");
  const [notifyFollowers, setNotifyFollowers] = useState(true);
  const [notifyKraves, setNotifyKraves] = useState(true);
  const [notifyComments, setNotifyComments] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    const saved = safeStorage.get("kravemap-theme");
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);

  const profileQuery = useQuery<{
    profile?: {
      displayName?: string | null;
      avatarUrl?: string | null;
      bio?: string | null;
      notifyFollowers?: boolean;
      notifyKraves?: boolean;
      notifyComments?: boolean;
    };
  }>({
    queryKey: ["my-profile", session?.user?.id],
    enabled: Boolean(session?.user),
    queryFn: () => safeFetchJson("/api/onboarding"),
  });

  useEffect(() => {
    const p = profileQuery.data?.profile;
    if (!p) return;
    setDisplayName(p.displayName || "");
    setAvatarUrl(p.avatarUrl || "");
    setBio(p.bio || "");
    if (typeof p.notifyFollowers === "boolean") setNotifyFollowers(p.notifyFollowers);
    if (typeof p.notifyKraves === "boolean") setNotifyKraves(p.notifyKraves);
    if (typeof p.notifyComments === "boolean") setNotifyComments(p.notifyComments);
  }, [profileQuery.data]);

  function applyTheme(next: "system" | "light" | "dark") {
    setTheme(next);
    if (next === "system") {
      safeStorage.remove("kravemap-theme");
      document.documentElement.removeAttribute("data-theme");
    } else {
      safeStorage.set("kravemap-theme", next);
      document.documentElement.setAttribute("data-theme", next);
    }
  }

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const processed = await stripExifAndCompressImage(file, 512, 0.85);
      const ext = processed.file.name.split(".").pop() || "webp";
      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "IMAGE",
          mimeType: processed.file.type,
          sizeBytes: processed.file.size,
          ext,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) throw new Error(presign.error || "Upload failed");

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": processed.file.type },
        body: processed.file,
      });
      if (!putRes.ok) throw new Error("Upload failed");

      await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uploadId: presign.uploadId }),
      });

      setAvatarUrl(presign.publicUrl);
      toast("Photo uploaded! Click Save Changes to apply.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName,
        avatarUrl: avatarUrl || null,
        bio,
        notifyFollowers,
        notifyKraves,
        notifyComments,
      }),
    });
    if (res.ok) {
      await update({ name: displayName, image: avatarUrl });
      toast("Settings saved!", "success");
    } else {
      toast("Could not save settings", "error");
    }
  }

  async function handleDeleteAccount() {
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.ok) {
      await signOut({ callbackUrl: "/" });
    } else {
      toast("Could not delete account", "error");
    }
  }

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        <h1 className="text-2xl font-bold text-ink">Settings</h1>

        {/* Theme */}
        <section className="rounded-2xl border border-line bg-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-ink">Appearance</h2>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "system", label: "System", icon: Monitor },
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <Button
                  key={opt.id}
                  size="sm"
                  variant={theme === opt.id ? "primary" : "outline"}
                  onClick={() => applyTheme(opt.id)}
                >
                  <Icon className="h-4 w-4" />
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </section>

        {session?.user ? (
          <>
            <form
              onSubmit={saveProfile}
              className="rounded-2xl border border-line bg-card p-5 space-y-4"
            >
              <h2 className="text-sm font-bold text-ink">Profile &amp; Notifications</h2>
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-pin-soft text-grape flex items-center justify-center text-lg font-bold overflow-hidden border border-line shrink-0">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarUrl}
                      alt="Profile avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (displayName?.[0] || "K").toUpperCase()
                  )}
                </div>
                <label className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink hover:border-pin cursor-pointer">
                  <Camera className="h-4 w-4 text-pin" />
                  {uploadingAvatar ? "Uploading…" : "Change profile photo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-muted mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-muted mb-1">
                  Bio
                </label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={notifyFollowers}
                    onChange={(e) => setNotifyFollowers(e.target.checked)}
                  />
                  Notify on new followers
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={notifyKraves}
                    onChange={(e) => setNotifyKraves(e.target.checked)}
                  />
                  Notify on Kraves
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={notifyComments}
                    onChange={(e) => setNotifyComments(e.target.checked)}
                  />
                  Notify on comments &amp; replies
                </label>
              </div>
              <Button type="submit">Save Changes</Button>
            </form>

            <section className="rounded-2xl border border-line bg-card p-5 flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Delete Account
              </Button>
            </section>
          </>
        ) : (
          <section className="rounded-2xl border border-line bg-card p-5 space-y-3">
            <p className="text-sm text-muted">
              Sign in with Google to manage your profile and notifications.
            </p>
            <Link href="/login">
              <Button>Continue with Google</Button>
            </Link>
          </section>
        )}

        <Dialog
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          title="Delete your KraveMap account?"
          description="This permanently deletes your profile, posts, and saved lists. Community food spots remain available."
        >
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteAccount}>
              Permanently Delete
            </Button>
          </div>
        </Dialog>
      </div>
    </AppShell>
  );
}
