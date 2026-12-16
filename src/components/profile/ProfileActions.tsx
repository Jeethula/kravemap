"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserPlus, UserCheck, Ban, Settings } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

export function ProfileActions({
  username,
  isSelf,
  initialFollowing,
  initialBlocked,
  isAuthenticated,
}: {
  username: string;
  isSelf: boolean;
  initialFollowing: boolean;
  initialBlocked: boolean;
  isAuthenticated: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [blocked, setBlocked] = useState(initialBlocked);

  if (isSelf) {
    return (
      <Link href="/settings">
        <Button variant="outline" size="sm">
          <Settings className="h-4 w-4" />
          Edit Profile
        </Button>
      </Link>
    );
  }

  async function toggleFollow() {
    if (!isAuthenticated) {
      toast("Sign in with Google to follow explorers.", "info");
      return;
    }
    const prev = following;
    setFollowing(!prev);
    const res = await fetch(`/api/users/${username}/follow`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      setFollowing(data.following);
    } else {
      setFollowing(prev);
      toast("Could not update follow status.", "error");
    }
  }

  async function toggleBlock() {
    if (!isAuthenticated) return;
    const res = await fetch(`/api/users/${username}/block`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      setBlocked(data.blocked);
      if (data.blocked) setFollowing(false);
      toast(data.blocked ? `Blocked @${username}` : `Unblocked @${username}`, "info");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        variant={following ? "secondary" : "primary"}
        onClick={toggleFollow}
        disabled={blocked}
      >
        {following ? (
          <>
            <UserCheck className="h-4 w-4" /> Following
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" /> Follow
          </>
        )}
      </Button>
      {isAuthenticated && (
        <Button
          size="sm"
          variant="ghost"
          onClick={toggleBlock}
          title={blocked ? "Unblock user" : "Block user"}
        >
          <Ban className="h-4 w-4 text-muted" />
        </Button>
      )}
    </div>
  );
}
