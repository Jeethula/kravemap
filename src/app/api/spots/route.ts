import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PlaceCategory } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  findDuplicateFoodSpotCandidates,
  searchExternalPlaces,
} from "@/lib/places";
import { normalizeName, slugify } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

const createSpotSchema = z.object({
  name: z.string().min(2, "Spot name is required").max(120),
  placeCategory: z.nativeEnum(PlaceCategory).default(PlaceCategory.RESTAURANT),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().min(4, "Address is required").max(300),
  locality: z.string().max(100).optional().nullable(),
  city: z.string().min(2, "City is required").max(80),
  state: z.string().min(2).max(80).default("Tamil Nadu"),
  country: z.string().min(2).max(80).default("India"),
  externalProvider: z.string().max(40).optional().nullable(),
  externalPlaceId: z.string().max(160).optional().nullable(),
  forceCreate: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const latParam = req.nextUrl.searchParams.get("lat");
  const lngParam = req.nextUrl.searchParams.get("lng");
  const includeExternal = req.nextUrl.searchParams.get("external") === "1";

  const norm = normalizeName(q);

  const spots = await prisma.foodSpot.findMany({
    where: {
      moderationStatus: "APPROVED",
      mergedIntoId: null,
      ...(norm
        ? {
            OR: [
              { normalizedName: { contains: norm } },
              { city: { contains: q, mode: "insensitive" } },
              { locality: { contains: q, mode: "insensitive" } },
              { address: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      _count: {
        select: { posts: true, dishes: true },
      },
    },
    take: 15,
    orderBy: { createdAt: "desc" },
  });

  const near =
    latParam && lngParam
      ? { lat: Number(latParam), lng: Number(lngParam) }
      : undefined;

  const external =
    includeExternal && q.length >= 2
      ? await searchExternalPlaces(q, near)
      : [];

  return NextResponse.json({ spots, external });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`spot-create:${session.user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before adding another spot." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createSpotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid food spot data" },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Check for existing canonical spot by external provider ID
  if (data.externalProvider && data.externalPlaceId) {
    const existing = await prisma.foodSpot.findUnique({
      where: {
        externalProvider_externalPlaceId: {
          externalProvider: data.externalProvider,
          externalPlaceId: data.externalPlaceId,
        },
      },
    });
    if (existing) {
      return NextResponse.json({ spot: existing, reused: true });
    }
  }

  const candidates = await findDuplicateFoodSpotCandidates({
    name: data.name,
    address: data.address,
    latitude: data.latitude,
    longitude: data.longitude,
    externalProvider: data.externalProvider,
    externalPlaceId: data.externalPlaceId,
  });

  if (candidates.length > 0 && !data.forceCreate) {
    return NextResponse.json(
      {
        error: "Possible duplicate food spot found nearby",
        code: "POSSIBLE_DUPLICATE",
        candidates: candidates.map((c) => ({
          id: c.spot.id,
          name: c.spot.name,
          slug: c.spot.slug,
          address: c.spot.address,
          city: c.spot.city,
          distanceMeters: c.distanceMeters,
          reason: c.reason,
        })),
      },
      { status: 409 }
    );
  }

  const baseSlug = slugify(`${data.name}-${data.locality || data.city}`);
  let slug = baseSlug || `spot-${Date.now()}`;
  const slugConflict = await prisma.foodSpot.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (slugConflict) {
    slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  const spot = await prisma.foodSpot.create({
    data: {
      name: data.name.trim(),
      normalizedName: normalizeName(data.name),
      slug,
      placeCategory: data.placeCategory,
      latitude: data.latitude,
      longitude: data.longitude,
      address: data.address.trim(),
      locality: data.locality?.trim() || null,
      city: data.city.trim(),
      state: data.state.trim(),
      country: data.country.trim(),
      externalProvider: data.externalProvider || null,
      externalPlaceId: data.externalPlaceId || null,
      createdById: session.user.id,
    },
  });

  return NextResponse.json({ spot, reused: false }, { status: 201 });
}
