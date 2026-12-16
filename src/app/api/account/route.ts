import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FoodCategory } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const settingsSchema = z.object({
  displayName: z.string().min(1).max(50).optional(),
  bio: z.string().max(280).optional().nullable(),
  avatarUrl: z.string().max(500).optional().nullable(),
  preferredFoodCategory: z.nativeEnum(FoodCategory).optional().nullable(),
  preferredLocationName: z.string().max(120).optional().nullable(),
  preferredCity: z.string().max(80).optional().nullable(),
  preferredLat: z.number().min(-90).max(90).optional().nullable(),
  preferredLng: z.number().min(-180).max(180).optional().nullable(),
  preferredRadiusKm: z.number().int().min(1).max(50).optional(),
  notifyFollowers: z.boolean().optional(),
  notifyKraves: z.boolean().optional(),
  notifyComments: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const profile = await prisma.userProfile.update({
    where: { userId: session.user.id },
    data: {
      ...(data.displayName !== undefined
        ? { displayName: data.displayName.trim() }
        : {}),
      ...(data.bio !== undefined ? { bio: data.bio?.trim() || null } : {}),
      ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl || null } : {}),
      ...(data.preferredFoodCategory !== undefined
        ? { preferredFoodCategory: data.preferredFoodCategory }
        : {}),
      ...(data.preferredLocationName !== undefined
        ? { preferredLocationName: data.preferredLocationName }
        : {}),
      ...(data.preferredCity !== undefined
        ? { preferredCity: data.preferredCity }
        : {}),
      ...(data.preferredLat !== undefined
        ? { preferredLat: data.preferredLat }
        : {}),
      ...(data.preferredLng !== undefined
        ? { preferredLng: data.preferredLng }
        : {}),
      ...(data.preferredRadiusKm !== undefined
        ? { preferredRadiusKm: data.preferredRadiusKm }
        : {}),
      ...(data.notifyFollowers !== undefined
        ? { notifyFollowers: data.notifyFollowers }
        : {}),
      ...(data.notifyKraves !== undefined
        ? { notifyKraves: data.notifyKraves }
        : {}),
      ...(data.notifyComments !== undefined
        ? { notifyComments: data.notifyComments }
        : {}),
    },
  });

  if (data.displayName || data.avatarUrl !== undefined) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(data.displayName ? { name: data.displayName.trim() } : {}),
        ...(data.avatarUrl !== undefined ? { image: data.avatarUrl || null } : {}),
      },
    });
  }

  return NextResponse.json({ profile });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Delete user and cascade personal relations; FoodSpots remain with createdById set to null
  await prisma.user.delete({
    where: { id: session.user.id },
  });

  return NextResponse.json({ ok: true });
}
