import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/lib/prisma";
import { isR2Configured, serverEnv } from "@/lib/env";
import { formatINR } from "@/lib/utils";

const FORMATS = {
  og: { width: 1200, height: 630 },
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const;

type CardFormat = keyof typeof FORMATS;

let cachedFont: ArrayBuffer | null = null;

async function getCardFont(): Promise<ArrayBuffer> {
  if (cachedFont) return cachedFont;
  // Fetch DM Sans Regular from Google Fonts CDN (or fallback cleanly)
  const res = await fetch(
    "https://fonts.gstatic.com/s/dmsans/v15/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwAopxRSW3z.ttf",
    { cache: "force-cache" }
  );
  cachedFont = await res.arrayBuffer();
  return cachedFont;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const formatParam = (req.nextUrl.searchParams.get("format") || "og") as CardFormat;
  const format: CardFormat = formatParam in FORMATS ? formatParam : "og";
  const dims = FORMATS[format];

  const post = await prisma.post.findFirst({
    where: { id, deletedAt: null, moderationStatus: "APPROVED" },
    include: {
      dish: true,
      foodSpot: true,
      author: {
        select: {
          name: true,
          profile: { select: { username: true, displayName: true } },
        },
      },
      media: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const locationQrUrl = `https://www.google.com/maps/search/?api=1&query=${post.foodSpot.latitude},${post.foodSpot.longitude}`;
  const qrDataUrl = await QRCode.toDataURL(locationQrUrl, {
    margin: 1,
    width: 140,
    color: { dark: "#1E1724", light: "#FFFFFF" },
  });

  const rawCoverUrl = post.media[0]?.thumbnailUrl || post.media[0]?.url || "";
  let coverUrl = "";
  if (rawCoverUrl) {
    try {
      let bytes: Uint8Array | null = null;
      let mime = "";
      if (rawCoverUrl.startsWith("/api/media/") && isR2Configured) {
        const objectKey = rawCoverUrl.replace(/^\/api\/media\//, "");
        const r2 = new S3Client({
          region: "auto",
          endpoint: `https://${serverEnv.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          credentials: {
            accessKeyId: serverEnv.R2_ACCESS_KEY_ID!,
            secretAccessKey: serverEnv.R2_SECRET_ACCESS_KEY!,
          },
        });
        const obj = await r2.send(
          new GetObjectCommand({ Bucket: serverEnv.R2_BUCKET_NAME, Key: objectKey })
        );
        if (obj.Body) {
          bytes = await obj.Body.transformToByteArray();
          mime = obj.ContentType || "";
        }
      } else if (/^https?:\/\//i.test(rawCoverUrl)) {
        const res = await fetch(rawCoverUrl, { signal: AbortSignal.timeout(4000) });
        if (res.ok) {
          mime = res.headers.get("content-type") || "";
          bytes = new Uint8Array(await res.arrayBuffer());
        }
      }
      // Satori supports PNG, JPEG, GIF (not WebP)
      if (
        bytes &&
        (mime.includes("jpeg") ||
          mime.includes("jpg") ||
          mime.includes("png") ||
          mime.includes("gif") ||
          (bytes[0] === 0xff && bytes[1] === 0xd8) ||
          (bytes[0] === 0x89 && bytes[1] === 0x50))
      ) {
        const safeMime = mime.includes("png") ? "image/png" : "image/jpeg";
        coverUrl = `data:${safeMime};base64,${Buffer.from(bytes).toString("base64")}`;
      }
    } catch {
      coverUrl = "";
    }
  }
  const contributor =
    post.author.profile?.username
      ? `@${post.author.profile.username}`
      : post.author.name || "Community Explorer";
  const priceText = formatINR(post.priceInr);
  const dietLabel =
    post.foodCategory === "VEG"
      ? "VEG"
      : post.foodCategory === "NON_VEG"
        ? "NON-VEG"
        : post.foodCategory === "EGG"
          ? "EGG"
          : post.foodCategory === "VEGAN"
            ? "VEGAN"
            : "UNVERIFIED";
  const dietColor =
    post.foodCategory === "VEG"
      ? "#15803D"
      : post.foodCategory === "NON_VEG"
        ? "#B91C1C"
        : post.foodCategory === "EGG"
          ? "#D97706"
          : post.foodCategory === "VEGAN"
            ? "#047857"
            : "#686170";

  try {
    const fontData = await getCardFont();
    const isLandscape = format === "og";

    const svg = await satori(
      <div
        style={{
          width: dims.width,
          height: dims.height,
          display: "flex",
          flexDirection: isLandscape ? "row" : "column",
          backgroundColor: "#EDF0EA",
          color: "#18181B",
          padding: isLandscape ? 36 : 48,
          gap: isLandscape ? 36 : 32,
          fontFamily: "DM Sans",
        }}
      >
        {/* Photo side */}
        <div
          style={{
            display: "flex",
            width: isLandscape ? 540 : "100%",
            height: isLandscape ? "100%" : format === "story" ? 960 : 680,
            borderRadius: 24,
            overflow: "hidden",
            backgroundColor: "#E1E5DC",
            border: "6px solid #FFFFFF",
            boxShadow: "0 12px 32px rgba(40,20,60,0.16)",
          }}
        >
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt={post.dish.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : null}
        </div>

        {/* Details side */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <svg width="26" height="32" viewBox="0 0 28 34">
                  <path
                    d="M14 0C6.27 0 0 6.27 0 14c0 9.6 14 20 14 20s14-10.4 14-20C28 6.27 21.73 0 14 0z"
                    fill="#5E2280"
                  />
                  <circle cx="14" cy="13" r="5.5" fill="#E3A01A" />
                </svg>
                <span
                  style={{
                    fontSize: 34,
                    fontWeight: 800,
                    color: "#4A1A5E",
                    letterSpacing: 1,
                  }}
                >
                  KRAVEMAP
                </span>
              </div>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#FFFFFF",
                  backgroundColor: dietColor,
                  padding: "6px 14px",
                  borderRadius: 999,
                }}
              >
                {dietLabel}
              </span>
            </div>

            <div
              style={{
                fontSize: isLandscape ? 46 : 56,
                fontWeight: 800,
                lineHeight: 1.08,
                color: "#1E1724",
              }}
            >
              {post.dish.name}
            </div>

            {post.specialty && (
              <div
                style={{
                  fontSize: 22,
                  color: "#686170",
                  lineHeight: 1.35,
                }}
              >
                {post.specialty.slice(0, 120)}
              </div>
            )}

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                marginTop: 8,
                padding: 18,
                backgroundColor: "#FFFFFF",
                borderRadius: 16,
                border: "2px solid #D3D8CE",
              }}
            >
              <span style={{ fontSize: 24, fontWeight: 700, color: "#4A1A5E" }}>
                {post.foodSpot.name}
              </span>
              <span style={{ fontSize: 18, color: "#686170" }}>
                {[post.foodSpot.locality, post.foodSpot.city]
                  .filter(Boolean)
                  .join(", ")}
              </span>
              {priceText && (
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#E3A01A",
                    marginTop: 4,
                  }}
                >
                  Reported price: {priceText}
                </span>
              )}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 18, color: "#686170" }}>
                Recommended by {contributor}
              </span>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#5E2280" }}>
                {serverEnv.NEXT_PUBLIC_APP_DOMAIN}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrDataUrl}
                alt="Location QR"
                width={108}
                height={108}
                style={{ borderRadius: 12, border: "2px solid #D3D8CE" }}
              />
              <span style={{ fontSize: 12, color: "#686170" }}>
                Scan for location
              </span>
            </div>
          </div>
        </div>
      </div>,
      {
        width: dims.width,
        height: dims.height,
        fonts: [
          {
            name: "DM Sans",
            data: fontData,
            weight: 400,
            style: "normal",
          },
        ],
      }
    );

    const resvg = new Resvg(svg, {
      fitTo: { mode: "width", value: dims.width },
    });
    const pngBuffer = resvg.render().asPng();

    return new NextResponse(new Uint8Array(pngBuffer), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600",
        "Content-Disposition": `inline; filename="kravecard-${post.id}-${format}.png"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not render KraveCard PNG" },
      { status: 500 }
    );
  }
}
