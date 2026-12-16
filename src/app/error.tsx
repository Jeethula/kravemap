"use client";

import React from "react";
import { ErrorState } from "@/components/ui/ErrorState";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-dvh bg-paper flex items-center justify-center px-4">
      <ErrorState onRetry={reset} />
    </div>
  );
}
