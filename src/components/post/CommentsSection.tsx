"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Reply, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { formatRelativeTime } from "@/lib/utils";

interface CommentNode {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    name?: string | null;
    profile?: { username: string; displayName: string } | null;
  };
  replies?: CommentNode[];
}

export function CommentsSection({
  postId,
  isAuthenticated,
}: {
  postId: string;
  isAuthenticated: boolean;
}) {
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const query = useQuery<{ comments: CommentNode[] }>({
    queryKey: ["comments", postId],
    queryFn: async () => {
      const res = await fetch(`/api/posts/${postId}/comments`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      toast("Sign in with Google to comment.", "info");
      return;
    }
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim(), parentId: replyTo }),
      });
      if (!res.ok) {
        const d = await res.json();
        toast(d.error || "Could not post comment", "error");
        return;
      }
      setBody("");
      setReplyTo(null);
      qc.invalidateQueries({ queryKey: ["comments", postId] });
      toast("Comment posted", "success");
    } finally {
      setPosting(false);
    }
  }

  const comments = query.data?.comments ?? [];

  return (
    <section
      id="comments"
      className="rounded-2xl border border-line bg-card p-5 space-y-4"
    >
      <h2 className="text-base font-bold text-ink">
        Community Comments ({comments.length})
      </h2>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          {replyTo && (
            <div className="flex items-center justify-between rounded-lg bg-pin-soft px-3 py-1 text-xs text-grape">
              <span>Replying to comment</span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Ask about spice level, timings, or share your tip..."
              className="flex-1 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-pin focus:outline-none"
            />
            <Button type="submit" disabled={posting}>
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      ) : (
        <p className="text-xs text-muted">
          <Link href="/login" className="font-semibold text-pin hover:underline">
            Sign in with Google
          </Link>{" "}
          to join the conversation.
        </p>
      )}

      <div className="space-y-4">
        {comments.map((c) => {
          const handle = c.author.profile?.username
            ? `@${c.author.profile.username}`
            : c.author.name || "Explorer";
          return (
            <div key={c.id} className="space-y-2">
              <div className="rounded-xl bg-paper p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">{handle}</span>
                  <span className="font-mono text-muted">
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink/90">{c.body}</p>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => setReplyTo(c.id)}
                    className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-pin hover:underline cursor-pointer"
                  >
                    <Reply className="h-3 w-3" />
                    Reply
                  </button>
                )}
              </div>

              {c.replies && c.replies.length > 0 && (
                <div className="ml-6 space-y-2 border-l-2 border-line pl-3">
                  {c.replies.map((r) => (
                    <div key={r.id} className="rounded-xl bg-paper/70 p-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-ink">
                          {r.author.profile?.username
                            ? `@${r.author.profile.username}`
                            : r.author.name || "Explorer"}
                        </span>
                        <span className="font-mono text-muted">
                          {formatRelativeTime(r.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink/90">{r.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
