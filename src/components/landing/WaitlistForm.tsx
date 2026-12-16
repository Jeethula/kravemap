"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Could not join waitlist");
        return;
      }
      setStatus("done");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <div className="flex max-w-md items-center gap-3 rounded-xl bg-pin-soft px-4 py-3 text-sm font-medium text-ink">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-pin" />
        <span>You&apos;re on the KraveMap city rollout list!</span>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-2">
      <div className="flex flex-wrap gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          aria-label="Email address for waitlist"
          className="min-w-[200px] flex-1 rounded-xl border-[1.5px] border-line bg-card px-4 py-3 text-sm text-ink focus:border-pin focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="rounded-xl bg-grape px-5 py-3 text-sm font-bold text-paper transition-all hover:brightness-110 disabled:opacity-60 cursor-pointer"
        >
          {status === "loading" ? "Joining..." : "Notify me"}
        </button>
      </div>
      {status === "error" && (
        <p className="font-mono text-xs text-danger">{message}</p>
      )}
    </form>
  );
}
