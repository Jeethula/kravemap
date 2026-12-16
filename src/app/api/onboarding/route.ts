import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FoodCategory } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const onboardingSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(24, "Username must be 24 characters or fewer")
    .regex(
      /^[a-z0-9_]+$/,
      "Username can only contain lowercase letters, numbers, and underscores"
    ),
  displayName: z.string().min(1, "Display name is required").max(50),
  bio: z.string().max(280).optional().nullable(),
  avatarUrl: z.string().max(500).optional().nullable().or(z.literal("")),
  preferredFoodCategory: z.nativeEnum(FoodCategory).optional().nullable(),
  preferredLocationName: z.string().max(120).optional().nullable(),
  preferredCity: z.string().max(80).optional().nullable(),
  preferredLat: z.number().min(-90).max(90).optional().nullable(),
  preferredLng: z.number().min(-180).max(180).optional().nullable(),
  preferredRadiusKm: z.number().int().min(1).max(50).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await prisma.userProfile.findUnique({
    where: { userId: session.user.id },
  });
  return NextResponse.json({ profile });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid onboarding data" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const existingUsername = await prisma.userProfile.findUnique({
    where: { username: data.username },
    select: { userId: true },
  });

  if (existingUsername && existingUsername.userId !== session.user.id) {
    return NextResponse.json(
      { error: "That username is already taken. Try another one." },
      { status: 409 }
    );
  }

  const profile = await prisma.userProfile.upsert({
    where: { userId: session.user.id },
    update: {
      username: data.username,
      displayName: data.displayName.trim(),
      bio: data.bio?.trim() || null,
      avatarUrl: data.avatarUrl || undefined,
      preferredFoodCategory: data.preferredFoodCategory ?? null,
      preferredLocationName: data.preferredLocationName ?? null,
      preferredCity: data.preferredCity ?? null,
      preferredLat: data.preferredLat ?? null,
      preferredLng: data.preferredLng ?? null,
      preferredRadiusKm: data.preferredRadiusKm ?? 25,
      onboardingCompletedAt: new Date(),
    },
    create: {
      userId: session.user.id,
      username: data.username,
      displayName: data.displayName.trim(),
      bio: data.bio?.trim() || null,
      avatarUrl: data.avatarUrl || session.user.image || null,
      preferredFoodCategory: data.preferredFoodCategory ?? null,
      preferredLocationName: data.preferredLocationName ?? null,
      preferredCity: data.preferredCity ?? null,
      preferredLat: data.preferredLat ?? null,
      preferredLng: data.preferredLng ?? null,
      preferredRadiusKm: data.preferredRadiusKm ?? 25,
      onboardingCompletedAt: new Date(),
    },
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: data.displayName.trim(),
      ...(data.avatarUrl ? { image: data.avatarUrl } : {}),
    },
  });

  return NextResponse.json({ profile });
}
