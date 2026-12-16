import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const commentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(800),
  parentId: z.string().optional().nullable(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: postId } = await params;

  const comments = await prisma.comment.findMany({
    where: {
      postId,
      parentId: null,
      deletedAt: null,
      moderationStatus: "APPROVED",
    },
    orderBy: { createdAt: "asc" },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: { username: true, displayName: true, avatarUrl: true },
          },
        },
      },
      replies: {
        where: { deletedAt: null, moderationStatus: "APPROVED" },
        orderBy: { createdAt: "asc" },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: { username: true, displayName: true, avatarUrl: true },
              },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ comments });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`comment:${session.user.id}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Commenting too fast. Please wait a moment." },
      { status: 429 }
    );
  }

  const { id: postId } = await params;
  const body = await req.json().catch(() => null);
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid comment" },
      { status: 400 }
    );
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true, deletedAt: true },
  });
  if (!post || post.deletedAt) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  let parentAuthorId: string | null = null;
  if (parsed.data.parentId) {
    const parent = await prisma.comment.findUnique({
      where: { id: parsed.data.parentId },
      select: { authorId: true, postId: true },
    });
    if (!parent || parent.postId !== postId) {
      return NextResponse.json({ error: "Parent comment not found" }, { status: 404 });
    }
    parentAuthorId = parent.authorId;
  }

  const comment = await prisma.$transaction(async (tx) => {
    const created = await tx.comment.create({
      data: {
        postId,
        authorId: session.user.id,
        parentId: parsed.data.parentId || null,
        body: parsed.data.body.trim(),
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            image: true,
            profile: {
              select: { username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    });

    await tx.post.update({
      where: { id: postId },
      data: { commentCount: { increment: 1 } },
    });

    if (parentAuthorId && parentAuthorId !== session.user.id) {
      await tx.notification.create({
        data: {
          recipientId: parentAuthorId,
          actorId: session.user.id,
          type: "COMMENT_REPLY",
          entityType: "POST",
          entityId: postId,
          groupKey: `reply:${parsed.data.parentId}`,
          message: `${session.user.name || "Someone"} replied to your comment`,
        },
      });
    } else if (post.authorId !== session.user.id) {
      await tx.notification.create({
        data: {
          recipientId: post.authorId,
          actorId: session.user.id,
          type: "COMMENT",
          entityType: "POST",
          entityId: postId,
          groupKey: `comment:${postId}`,
          message: `${session.user.name || "Someone"} commented on your post`,
        },
      });
    }

    return created;
  }, { maxWait: 10000, timeout: 20000 });

  return NextResponse.json({ comment }, { status: 201 });
}
