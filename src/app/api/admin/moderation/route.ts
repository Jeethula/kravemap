import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function isModeratorOrAdmin(role?: string) {
  return role === "MODERATOR" || role === "ADMIN";
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || !isModeratorOrAdmin(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [reports, recentLogs, spots] = await Promise.all([
    prisma.report.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
      include: {
        reporter: {
          select: {
            name: true,
            profile: { select: { username: true } },
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        actor: {
          select: { name: true, profile: { select: { username: true } } },
        },
      },
    }),
    prisma.foodSpot.findMany({
      where: { mergedIntoId: null },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        locality: true,
        _count: { select: { posts: true, dishes: true } },
      },
    }),
  ]);

  return NextResponse.json({ reports, recentLogs, spots });
}

const actionSchema = z.object({
  reportId: z.string().min(1),
  decision: z.enum(["DISMISS", "HIDE_TARGET", "REMOVE_TARGET", "SUSPEND_USER"]),
  reason: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || !isModeratorOrAdmin(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 });
  }

  const { reportId, decision, reason } = parsed.data;
  if (decision === "SUSPEND_USER" && session.user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only admins can suspend users" },
      { status: 403 }
    );
  }

  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) {
    return NextResponse.json({ error: "Report not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    if (decision === "DISMISS") {
      await tx.report.update({
        where: { id: reportId },
        data: {
          status: "DISMISSED",
          resolvedById: session.user.id,
          resolvedAt: new Date(),
        },
      });
    } else {
      const nextModStatus = decision === "HIDE_TARGET" ? "HIDDEN" : "REMOVED";
      if (report.targetType === "POST") {
        await tx.post.updateMany({
          where: { id: report.targetId },
          data: { moderationStatus: nextModStatus },
        });
      } else if (report.targetType === "COMMENT") {
        await tx.comment.updateMany({
          where: { id: report.targetId },
          data: { moderationStatus: nextModStatus },
        });
      } else if (report.targetType === "FOOD_SPOT") {
        await tx.foodSpot.updateMany({
          where: { id: report.targetId },
          data: { moderationStatus: nextModStatus },
        });
      } else if (report.targetType === "USER" && decision === "SUSPEND_USER") {
        await tx.user.updateMany({
          where: { id: report.targetId },
          data: { suspendedAt: new Date() },
        });
      }

      await tx.report.update({
        where: { id: reportId },
        data: {
          status: "RESOLVED",
          resolvedById: session.user.id,
          resolvedAt: new Date(),
        },
      });
    }

    await tx.moderationAction.create({
      data: {
        moderatorId: session.user.id,
        targetType: report.targetType,
        targetId: report.targetId,
        action: decision,
        reason: reason || report.reason,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: `MODERATION_${decision}`,
        entityType: report.targetType,
        entityId: report.targetId,
        details: { reportId, reason },
      },
    });
  });

  return NextResponse.json({ ok: true });
}
