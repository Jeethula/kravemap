"use client";

import React, { useState } from "react";
import { Bookmark, Share2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

export function TrailActions({
  trailId,
  initialSaved,
  isAuthenticated,
}: {
  trailId: string;
  initialSaved: boolean;
  isAuthenticated: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);

  async function toggleSave() {
    if (!isAuthenticated) {
      toast("Sign in with Google to save food trails.", "info");
      return;
    }
    const prev = saved;
    setSaved(!prev);
    const res = await fetch(`/api/trails/${trailId}/save`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setSaved(data.saved);
      toast(data.saved ? "Trail saved!" : "Removed from saved trails", "success");
    } else {
      setSaved(prev);
    }
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: "KraveMap Food Trail", url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url);
    toast("Trail link copied!", "success");
  }

  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant={saved ? "primary" : "secondary"}
        onClick={toggleSave}
      >
        <Bookmark className="h-4 w-4" />
        {saved ? "Saved" : "Save Trail"}
      </Button>
      <Button size="sm" variant="outline" onClick={handleShare}>
        <Share2 className="h-4 w-4" />
        Share
      </Button>
    </div>
  );
}
