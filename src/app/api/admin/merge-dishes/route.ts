import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const mergeDishSchema = z.object({
  sourceDishId: z.string().min(1),
  targetDishId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = mergeDishSchema.safeParse(body);
  if (!parsed.success || parsed.data.sourceDishId === parsed.data.targetDishId) {
    return NextResponse.json(
      { error: "Provide distinct source and target dish IDs" },
      { status: 400 }
    );
  }

  const { sourceDishId, targetDishId } = parsed.data;

  await prisma.$transaction(async (tx) => {
    const source = await tx.dish.findUnique({ where: { id: sourceDishId } });
    const target = await tx.dish.findUnique({ where: { id: targetDishId } });
    if (!source || !target) {
      throw new Error("Dish not found");
    }

    await tx.post.updateMany({
      where: { dishId: sourceDishId },
      data: { dishId: targetDishId },
    });
    await tx.foodTrailStop.updateMany({
      where: { dishId: sourceDishId },
      data: { dishId: targetDishId },
    });
    await tx.dish.update({
      where: { id: sourceDishId },
      data: { mergedIntoId: targetDishId, moderationStatus: "HIDDEN" },
    });
    await tx.dish.update({
      where: { id: targetDishId },
      data: {
        postCount: { increment: source.postCount },
        kraveCount: { increment: source.kraveCount },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "MERGE_DISHES",
        entityType: "DISH",
        entityId: targetDishId,
        details: { sourceDishId, targetDishId },
      },
    });
  });

  return NextResponse.json({ ok: true });
}
