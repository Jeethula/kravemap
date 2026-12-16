"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.id) {
      router.replace(session.user.onboardingCompleted ? "/home" : "/onboarding");
    }
  }, [status, session, router]);

  async function handleGoogle() {
    setLoading(true);
    await signIn("google", { callbackUrl: "/home" });
  }

  return (
    <div className="min-h-dvh bg-paper km-map-grid flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-7 shadow-[var(--shadow)] space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/card"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-grape hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Create KraveCard (No Login)
          </Link>
          <KraveLogo size="sm" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-ink">Sign in to KraveMap</h1>
          <p className="text-sm text-muted">
            Post dishes, pin hidden street carts, save your KraveList, and
            build food trails with the community.
          </p>
        </div>

        <Button
          size="lg"
          className="w-full"
          onClick={handleGoogle}
          disabled={loading}
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          Continue with Google
        </Button>

        <div className="flex items-start gap-2.5 rounded-xl bg-block/70 p-3 text-xs text-muted">
          <ShieldCheck className="h-4 w-4 shrink-0 text-pin mt-0.5" />
          <span>
            Community-only platform. Restaurants cannot claim profiles or buy
            rankings.
          </span>
        </div>
      </div>
    </div>
  );
}
