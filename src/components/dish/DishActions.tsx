"use client";

import React, { useState } from "react";
import { Bookmark, CheckCircle2, Navigation } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

export function DishActions({
  dishId,
  firstPostId,
  initialSaved,
  initialTried,
  directionsUrl,
  isAuthenticated,
}: {
  dishId: string;
  firstPostId?: string;
  initialSaved: boolean;
  initialTried: boolean;
  directionsUrl: string;
  isAuthenticated: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [tried, setTried] = useState(initialTried);

  async function handleSave() {
    if (!isAuthenticated) {
      toast("Sign in with Google to save dishes.", "info");
      return;
    }
    if (!firstPostId) return;
    const prev = saved;
    setSaved(!prev);
    const res = await fetch(`/api/posts/${firstPostId}/save`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      setSaved(data.saved);
      toast(data.saved ? "Saved to KraveList" : "Removed from KraveList", "success");
    } else {
      setSaved(prev);
    }
  }

  async function handleTried() {
    if (!isAuthenticated) {
      toast("Sign in with Google to mark dishes as tried.", "info");
      return;
    }
    const prev = tried;
    setTried(!prev);
    const res = await fetch(`/api/dishes/${dishId}/tried`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setTried(data.tried);
      toast(data.tried ? "Marked as tried!" : "Unmarked tried", "success");
    } else {
      setTried(prev);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={saved ? "primary" : "secondary"}
        size="sm"
        onClick={handleSave}
      >
        <Bookmark className="h-4 w-4" />
        {saved ? "Saved" : "Save"}
      </Button>
      <Button
        variant={tried ? "turmeric" : "outline"}
        size="sm"
        onClick={handleTried}
      >
        <CheckCircle2 className="h-4 w-4" />
        {tried ? "Tried" : "Mark as Tried"}
      </Button>
      <a href={directionsUrl} target="_blank" rel="noopener noreferrer">
        <Button variant="outline" size="sm">
          <Navigation className="h-4 w-4" />
          Directions
        </Button>
      </a>
    </div>
  );
}
