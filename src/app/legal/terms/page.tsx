import React from "react";
import Link from "next/link";
import { KraveLogo } from "@/components/brand/KraveLogo";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-6 text-sm leading-relaxed text-ink">
      <Link href="/home">
        <KraveLogo size="sm" />
      </Link>
      <h1 className="text-3xl font-bold">Terms of Service (Draft for Review)</h1>
      <p className="text-muted font-mono text-xs">
        Status: Draft — Review before public launch
      </p>
      <p>
        KraveMap is a community-driven food discovery platform. Dish prices,
        dietary labels, and spot details are community-reported and may vary
        over time. Restaurants and food businesses do not manage profiles,
        menus, or rankings on KraveMap.
      </p>
    </main>
  );
}
