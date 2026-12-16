import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { haversineDistanceKm } from "@/lib/geo";
import { slugify } from "@/lib/utils";

const createTrailSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(600).optional().nullable(),
  city: z.string().min(2).max(80),
  isPublic: z.boolean().default(true),
  stops: z
    .array(
      z.object({
        foodSpotId: z.string().min(1),
        dishId: z.string().optional().nullable(),
        note: z.string().max(280).optional().nullable(),
      })
    )
    .min(2, "A food trail needs at least 2 stops")
    .max(15),
});

export async function GET(req: NextRequest) {
  const city = req.nextUrl.searchParams.get("city")?.trim();
  const session = await auth();

  const trails = await prisma.foodTrail.findMany({
    where: {
      OR: [
        { isPublic: true },
        ...(session?.user?.id ? [{ authorId: session.user.id }] : []),
      ],
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
    },
    include: {
      author: {
        select: {
          name: true,
          profile: { select: { username: true, displayName: true, avatarUrl: true } },
        },
      },
      stops: {
        orderBy: { sortOrder: "asc" },
        include: {
          foodSpot: {
            select: {
              id: true,
              name: true,
              slug: true,
              locality: true,
              city: true,
              latitude: true,
              longitude: true,
            },
          },
          dish: { select: { id: true, name: true, foodCategory: true } },
        },
      },
    },
    orderBy: [{ saveCount: "desc" }, { createdAt: "desc" }],
    take: 25,
  });

  return NextResponse.json({ trails });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createTrailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid trail data" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const spotIds = data.stops.map((s) => s.foodSpotId);
  const spots = await prisma.foodSpot.findMany({
    where: { id: { in: spotIds } },
    select: { id: true, latitude: true, longitude: true },
  });
  const spotMap = new Map(spots.map((s) => [s.id, s]));

  const baseSlug = slugify(`${data.title}-${data.city}`);
  const slug = `${baseSlug || "trail"}-${Math.random().toString(36).slice(2, 6)}`;

  const trail = await prisma.foodTrail.create({
    data: {
      authorId: session.user.id,
      title: data.title.trim(),
      slug,
      description: data.description?.trim() || null,
      city: data.city.trim(),
      isPublic: data.isPublic,
      stops: {
        create: data.stops.map((stop, idx) => {
          let approxDist: number | null = null;
          if (idx > 0) {
            const prev = spotMap.get(data.stops[idx - 1]!.foodSpotId);
            const curr = spotMap.get(stop.foodSpotId);
            if (prev && curr) {
              approxDist = Number(
                haversineDistanceKm(
                  { lat: prev.latitude, lng: prev.longitude },
                  { lat: curr.latitude, lng: curr.longitude }
                ).toFixed(2)
              );
            }
          }
          return {
            foodSpotId: stop.foodSpotId,
            dishId: stop.dishId || null,
            sortOrder: idx,
            note: stop.note?.trim() || null,
            approxDistanceFromPrevKm: approxDist,
          };
        }),
      },
    },
    include: {
      stops: true,
    },
  });

  return NextResponse.json({ trail }, { status: 201 });
}
