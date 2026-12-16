"use client";

import React, { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { safeStorage } from "@/lib/safe-fetch";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "kravemap-install-dismissed-v1";

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator &&
        Boolean((navigator as { standalone?: boolean }).standalone));
    setIsStandalone(standalone);
    if (standalone) return;

    const wasDismissed = safeStorage.get(DISMISS_KEY) === "1";
    setDismissed(wasDismissed);

    const ua = navigator.userAgent;
    const ios =
      /iPad|iPhone|iPod/.test(ua) && !("MSStream" in window);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (ios && safari) {
      setIsIosSafari(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIosSafari) return null;

  function handleDismiss() {
    setDismissed(true);
    safeStorage.set(DISMISS_KEY, "1");
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      handleDismiss();
    }
  }

  return (
    <div
      role="region"
      aria-label="Install KraveMap App"
      className="fixed bottom-20 left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-pin/30 bg-card/95 p-3.5 shadow-[var(--shadow)] backdrop-blur md:bottom-5 md:left-auto md:right-5"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icons/icon-192.png"
          alt="KraveMap"
          className="h-11 w-11 shrink-0 rounded-xl border border-line"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink">Get the KraveMap App</p>
          {deferredPrompt ? (
            <p className="text-xs text-muted">
              Install for faster mobile dish discovery, offline fallback, and
              home-screen access.
            </p>
          ) : (
            <p className="text-xs text-muted">
              Tap <Share className="inline h-3.5 w-3.5 text-pin" />{" "}
              <strong>Share</strong> then <strong>Add to Home Screen</strong>{" "}
              to install.
            </p>
          )}
          {deferredPrompt && (
            <div className="mt-2.5 flex gap-2">
              <Button size="sm" onClick={handleInstall}>
                <Download className="h-3.5 w-3.5" />
                Install App
              </Button>
              <Button size="sm" variant="ghost" onClick={handleDismiss}>
                Not now
              </Button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
          className="rounded-full p-1 text-muted hover:bg-block hover:text-ink cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
