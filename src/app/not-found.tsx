import React from "react";
import Link from "next/link";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { Button } from "@/components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh bg-paper flex flex-col items-center justify-center px-4 text-center space-y-4">
      <KraveLogo size="md" />
      <h1 className="text-2xl font-bold text-ink">Page not found</h1>
      <p className="text-sm text-muted max-w-sm">
        That dish or food spot may have been moved or removed.
      </p>
      <Link href="/home">
        <Button>Back to Nearby Feed</Button>
      </Link>
    </div>
  );
}
