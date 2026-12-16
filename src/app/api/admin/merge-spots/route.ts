import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const mergeSchema = z.object({
  sourceSpotId: z.string().min(1),
  targetSpotId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = mergeSchema.safeParse(body);
  if (!parsed.success || parsed.data.sourceSpotId === parsed.data.targetSpotId) {
    return NextResponse.json(
      { error: "Provide distinct source and target food spot IDs" },
      { status: 400 }
    );
  }

  const { sourceSpotId, targetSpotId } = parsed.data;

  await prisma.$transaction(async (tx) => {
    const source = await tx.foodSpot.findUnique({ where: { id: sourceSpotId } });
    const target = await tx.foodSpot.findUnique({ where: { id: targetSpotId } });
    if (!source || !target) {
      throw new Error("Spot not found");
    }

    // 1. Preserve old slug & alias for redirects
    await tx.foodSpotAlias.create({
      data: {
        foodSpotId: targetSpotId,
        aliasName: source.name,
        normalizedAlias: source.normalizedName,
        oldSlug: source.slug,
        externalProvider: source.externalProvider,
        externalPlaceId: source.externalPlaceId,
      },
    });

    // 2. Move or merge dishes
    const sourceDishes = await tx.dish.findMany({
      where: { foodSpotId: sourceSpotId },
    });
    for (const d of sourceDishes) {
      const existingTargetDish = await tx.dish.findUnique({
        where: {
          foodSpotId_normalizedName: {
            foodSpotId: targetSpotId,
            normalizedName: d.normalizedName,
          },
        },
      });
      if (existingTargetDish) {
        await tx.post.updateMany({
          where: { dishId: d.id },
          data: { dishId: existingTargetDish.id, foodSpotId: targetSpotId },
        });
        await tx.dish.update({
          where: { id: d.id },
          data: { mergedIntoId: existingTargetDish.id },
        });
      } else {
        await tx.dish.update({
          where: { id: d.id },
          data: { foodSpotId: targetSpotId },
        });
      }
    }

    // 3. Reassign remaining posts & trail stops
    await tx.post.updateMany({
      where: { foodSpotId: sourceSpotId },
      data: { foodSpotId: targetSpotId },
    });
    await tx.foodTrailStop.updateMany({
      where: { foodSpotId: sourceSpotId },
      data: { foodSpotId: targetSpotId },
    });

    // 4. Mark source spot merged
    await tx.foodSpot.update({
      where: { id: sourceSpotId },
      data: { mergedIntoId: targetSpotId, moderationStatus: "HIDDEN" },
    });

    await tx.auditLog.create({
      data: {
        actorId: session.user.id,
        action: "MERGE_FOOD_SPOTS",
        entityType: "FOOD_SPOT",
        entityId: targetSpotId,
        details: { sourceSpotId, targetSpotId, sourceSlug: source.slug },
      },
    });
  });

  return NextResponse.json({ ok: true });
}
