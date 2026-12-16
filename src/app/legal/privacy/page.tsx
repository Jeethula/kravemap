import React from "react";
import Link from "next/link";
import { KraveLogo } from "@/components/brand/KraveLogo";

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-6 text-sm leading-relaxed text-ink">
      <Link href="/home">
        <KraveLogo size="sm" />
      </Link>
      <h1 className="text-3xl font-bold">Privacy Policy (Draft for Review)</h1>
      <p className="text-muted font-mono text-xs">
        Status: Draft — Review before public launch
      </p>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">1. Information We Collect</h2>
        <p>
          When you sign in with Google, we store your email, display name,
          optional profile photo, and the username and food preferences you
          choose during onboarding.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">2. Location &amp; Media Privacy</h2>
        <p>
          Device location is requested only after explanation and is used to
          calculate distances to nearby dishes. Your live or home location is
          never shared publicly. Uploaded photos are processed client-side to
          strip EXIF GPS metadata before storage.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-lg font-bold">3. Account Deletion</h2>
        <p>
          You can permanently delete your account from Settings at any time.
          Personal profile data, posts, and saved lists are removed, while
          canonical community food spots remain available without personal
          attribution.
        </p>
      </section>
    </main>
  );
}
