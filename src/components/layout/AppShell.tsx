"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Compass,
  Plus,
  Map as MapIcon,
  User,
  Bookmark,
  Shield,
  Settings,
  ArrowLeft,
} from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { ClientErrorBoundary } from "@/components/ui/ClientErrorBoundary";
import { cn } from "@/lib/utils";

const PRIMARY_ROUTES = new Set(["/home", "/explore", "/map", "/profile"]);

interface AppShellProps {
  children: React.ReactNode;
  rightSidebar?: React.ReactNode;
  currentUser?: {
    id: string;
    username?: string | null;
    name?: string | null;
    image?: string | null;
    role?: string;
  } | null;
  unreadNotifications?: number;
  locationSlot?: React.ReactNode;
}

export function AppShell({
  children,
  rightSidebar,
  currentUser,
  locationSlot,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const profileHref = currentUser ? "/profile" : "/login";
  const showTopBack = Boolean(pathname && !PRIMARY_ROUTES.has(pathname));

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/home");
    }
  }

  const desktopNav = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/map", label: "Map", icon: MapIcon },
    { href: "/saved", label: "KraveList", icon: Bookmark },
    { href: profileHref, label: "Profile", icon: User },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  const mobileNav = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/create", label: "Post", icon: Plus, isCenterCreate: true },
    { href: "/map", label: "Map", icon: MapIcon },
    { href: profileHref, label: "Profile", icon: User },
  ];

  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-line bg-card/95 px-3 py-2.5 backdrop-blur md:hidden">
        <div className="flex items-center gap-2 shrink-0">
          {showTopBack && (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-line bg-paper px-2.5 text-xs font-semibold text-ink hover:bg-block active:scale-95 transition-transform cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}
          <Link href="/home" className="shrink-0" aria-label="KraveMap Home">
            <KraveLogo size="sm" />
          </Link>
        </div>
        <div className="flex-1 min-w-0 flex justify-end">{locationSlot}</div>
      </header>

      <div className="mx-auto flex max-w-[1320px]">
        {/* Desktop Left Navigation Sidebar */}
        <aside className="hidden md:flex md:w-64 lg:w-68 shrink-0 flex-col justify-between sticky top-0 h-dvh border-r border-line bg-card/80 px-4 py-5 pb-20 backdrop-blur">
          <div className="space-y-6">
            <Link href="/home" className="block px-2" aria-label="KraveMap Home">
              <KraveLogo size="md" />
            </Link>

            {locationSlot && <div className="px-1">{locationSlot}</div>}

            <nav aria-label="Primary" className="space-y-1">
              {desktopNav.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/home" && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-pin-soft text-grape font-semibold"
                        : "text-ink/85 hover:bg-block"
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                );
              })}

              {(currentUser?.role === "ADMIN" ||
                currentUser?.role === "MODERATOR") && (
                <Link
                  href="/admin"
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    pathname?.startsWith("/admin")
                      ? "bg-pin-soft text-grape font-semibold"
                      : "text-ink/85 hover:bg-block"
                  )}
                >
                  <Shield className="h-5 w-5 shrink-0" />
                  <span>Moderation</span>
                </Link>
              )}
            </nav>
          </div>

          <div className="border-t border-line pt-4">
            {currentUser ? (
              <Link
                href={profileHref}
                className="flex items-center gap-3 rounded-xl p-2 hover:bg-block transition-colors"
              >
                <div className="h-9 w-9 rounded-full bg-pin-soft text-grape flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                  {currentUser.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={currentUser.image}
                      alt={currentUser.name || "Avatar"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (currentUser.name?.[0] || "K").toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {currentUser.name || "Food Explorer"}
                  </p>
                  <p className="truncate font-mono text-xs text-muted">
                    @{currentUser.username || "profile"}
                  </p>
                </div>
              </Link>
            ) : (
              <Link
                href="/login"
                className="flex w-full items-center justify-center rounded-xl bg-grape px-4 py-2.5 text-sm font-semibold text-paper hover:brightness-110"
              >
                Sign in with Google
              </Link>
            )}
          </div>
        </aside>

        {/* Central Content */}
        <main className="flex-1 min-w-0 pb-28 md:pb-10">
          {showTopBack && (
            <div className="hidden md:flex sticky top-0 z-20 items-center justify-between border-b border-line bg-paper/90 px-6 py-2.5 backdrop-blur">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3 py-1.5 text-xs font-mono font-medium text-ink hover:bg-block transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            </div>
          )}
          <ClientErrorBoundary key={pathname}>{children}</ClientErrorBoundary>
        </main>

        {/* Desktop Contextual Discovery Sidebar */}
        {rightSidebar && (
          <aside className="hidden xl:block w-80 shrink-0 border-l border-line bg-card/40 p-5">
            <div className="sticky top-5 space-y-5">{rightSidebar}</div>
          </aside>
        )}
      </div>

      {/* Desktop-only Bottom-Right Floating "Post a Dish" Button */}
      {pathname !== "/create" && (
        <Link
          href="/create"
          aria-label="Post a Dish"
          className="hidden md:inline-flex fixed bottom-6 right-6 z-40 items-center justify-center gap-2 rounded-full bg-grape px-4 py-3 text-sm font-bold text-paper shadow-[var(--shadow)] transition-transform hover:scale-105 active:scale-95"
        >
          <Plus className="h-5 w-5" />
          <span>Post a Dish</span>
        </Link>
      )}

      {/* Mobile Bottom Navigation: Home | Explore | (+) | Map | Profile */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-line bg-card/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden"
      >
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/home" && pathname?.startsWith(item.href));
          if (item.isCenterCreate) {
            return (
              <Link
                key={item.label}
                href={item.href}
                aria-label="Post a Dish"
                className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-grape text-paper shadow-[var(--shadow)] ring-4 ring-paper transition-transform active:scale-95"
              >
                <Icon className="h-7 w-7" />
              </Link>
            );
          }
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
                active ? "text-pin font-semibold" : "text-muted hover:text-ink"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-xl",
                  active && "bg-pin-soft text-grape"
                )}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
