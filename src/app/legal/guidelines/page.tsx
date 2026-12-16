import React from "react";
import Link from "next/link";
import { KraveLogo } from "@/components/brand/KraveLogo";

export default function CommunityGuidelinesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-6 text-sm leading-relaxed text-ink">
      <Link href="/home">
        <KraveLogo size="sm" />
      </Link>
      <h1 className="text-3xl font-bold">Community Guidelines (Draft)</h1>
      <ul className="list-disc pl-5 space-y-2">
        <li>Post genuine dish experiences you have personally eaten.</li>
        <li>Keep different branches of a restaurant separate.</li>
        <li>No paid promotions, spam, or astroturfing.</li>
        <li>Respect local street vendors and fellow food explorers.</li>
      </ul>
    </main>
  );
}
