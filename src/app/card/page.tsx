"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { Camera, Download, Share2, ArrowLeft, MapPin } from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { VegBadge } from "@/components/brand/VegBadge";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { cn, formatINR } from "@/lib/utils";

const FORMATS = {
  og: { width: 1200, height: 630, label: "Landscape (1200×630)" },
  portrait: { width: 1080, height: 1350, label: "Portrait (4:5)" },
  story: { width: 1080, height: 1920, label: "Story (9:16)" },
} as const;

type FormatKey = keyof typeof FORMATS;

export default function PublicCardMakerPage() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [dishName, setDishName] = useState("");
  const [placeName, setPlaceName] = useState("");
  const [mapsLink, setMapsLink] = useState("");
  const [city, setCity] = useState("");
  const [resolvedCity, setResolvedCity] = useState("");
  const [foodCategory, setFoodCategory] = useState("VEG");
  const [priceInr, setPriceInr] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [handle, setHandle] = useState("");
  const [format, setFormat] = useState<FormatKey>("og");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const DISH_MAX = 40;
  const PLACE_MAX = 44;
  const CAPTION_MAX = 110;
  const isMapsLinkValid = /^https?:\/\/.+/i.test(mapsLink.trim());

  // Auto-resolve city/locality from Maps link when user hasn't typed a city
  useEffect(() => {
    const link = mapsLink.trim();
    if (!/^https?:\/\/.+/i.test(link)) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/locations/resolve-map-link", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: link }),
        });
        if (res.ok) {
          const d = await res.json();
          const label = [d.locality, d.city].filter(Boolean).join(", ");
          if (label) setResolvedCity(label);
        }
      } catch {
        // ignore
      }
    }, 500);
    return () => clearTimeout(t);
  }, [mapsLink]);

  function handleFileChange(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageSrc(String(reader.result));
    reader.readAsDataURL(file);
  }

  // Render high-res PNG onto offscreen/preview canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dims = FORMATS[format];
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;

    async function draw() {
      if (!ctx || cancelled) return;
      const W = dims.width;
      const H = dims.height;
      const isLandscape = format === "og";

      // Background
      ctx.fillStyle = "#EDF0EA";
      ctx.fillRect(0, 0, W, H);

      // Subtle grid lines
      ctx.strokeStyle = "rgba(229, 225, 216, 0.55)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      const pad = isLandscape ? 36 : 48;
      const imgX = pad;
      const imgY = pad;
      const imgW = isLandscape ? 540 : W - pad * 2;
      const imgH = isLandscape ? H - pad * 2 : format === "story" ? 1080 : 690;

      // Photo frame
      ctx.fillStyle = "#F2EFE9";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, 24);
      ctx.fill();
      ctx.stroke();

      if (imageSrc) {
        const img = new Image();
        img.src = imageSrc;
        await new Promise<void>((resolve) => {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        });
        if (!cancelled && img.width > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(imgX, imgY, imgW, imgH, 24);
          ctx.clip();
          const scale = Math.max(imgW / img.width, imgH / img.height);
          const dw = img.width * scale;
          const dh = img.height * scale;
          ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
          ctx.restore();
        }
      } else {
        ctx.fillStyle = "#6B6B76";
        ctx.font = "500 24px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Upload a dish photo", imgX + imgW / 2, imgY + imgH / 2);
        ctx.textAlign = "left";
      }

      // Details panel
      const dx = isLandscape ? imgX + imgW + 36 : pad;
      const dy = isLandscape ? pad + 16 : imgY + imgH + 40;
      const dw = isLandscape ? W - dx - pad : W - pad * 2;

      // KraveMap Pin Logo + Brand Wordmark (larger on Story/Portrait)
      const isStory = format === "story";
      const logoScale = isStory ? 1.4 : isLandscape ? 1 : 1.2;
      ctx.save();
      ctx.fillStyle = "#5E2280";
      ctx.beginPath();
      ctx.arc(dx + 14 * logoScale, dy + 14 * logoScale, 13 * logoScale, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(dx + 14 * logoScale, dy + 35 * logoScale);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#E3A01A";
      ctx.beginPath();
      ctx.arc(dx + 14 * logoScale, dy + 14 * logoScale, 5.5 * logoScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4A1A5E";
      ctx.font = `italic 800 ${Math.round(32 * logoScale)}px sans-serif`;
      ctx.fillText("KRAVEMAP", dx + 36 * logoScale, dy + 28 * logoScale);
      ctx.restore();

      const dietColors: Record<string, string> = {
        VEG: "#15803D",
        NON_VEG: "#B91C1C",
        EGG: "#D97706",
        VEGAN: "#047857",
        UNKNOWN: "#6B6B76",
      };
      const dietColor = dietColors[foodCategory] || "#6B6B76";
      const dietText =
        foodCategory === "NON_VEG" ? "NON-VEG" : foodCategory;

      // Clean FSSAI Veg/Non-Veg square symbol + label (no outer pill)
      ctx.font = "700 14px monospace";
      const textW = ctx.measureText(dietText).width;
      const symSize = 20;
      const symX = dx + dw - textW - symSize - 8;
      const symY = dy + 6;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(symX, symY, symSize, symSize);
      ctx.strokeStyle = dietColor;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(symX, symY, symSize, symSize);
      ctx.fillStyle = dietColor;
      if (foodCategory === "NON_VEG") {
        ctx.beginPath();
        ctx.moveTo(symX + 10, symY + 4.5);
        ctx.lineTo(symX + 15.5, symY + 15.5);
        ctx.lineTo(symX + 4.5, symY + 15.5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(symX + 10, symY + 10, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = dietColor;
      ctx.textAlign = "right";
      ctx.fillText(dietText, dx + dw, dy + 21);
      ctx.textAlign = "left";

      // Helper to wrap any text cleanly by word or character
      const wrapText = (text: string, maxWidth: number, maxLines: number) => {
        const words = text.split(/\s+/);
        const result: string[] = [];
        let cur = "";
        for (const w of words) {
          if (ctx.measureText(w).width > maxWidth) {
            if (cur) {
              result.push(cur);
              cur = "";
            }
            let chunk = "";
            for (const ch of w) {
              if (ctx.measureText(chunk + ch).width > maxWidth) {
                result.push(chunk);
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            cur = chunk;
          } else {
            const test = cur ? `${cur} ${w}` : w;
            if (ctx.measureText(test).width > maxWidth && cur) {
              result.push(cur);
              cur = w;
            } else {
              cur = test;
            }
          }
        }
        if (cur) result.push(cur);
        return result.slice(0, maxLines);
      };

      // Dish Name (clean gap below scaled KRAVEMAP logo)
      const logoBottomY = dy + 35 * logoScale;
      const titleFontSize = isLandscape ? 38 : isStory ? 50 : 44;
      const titleStartY = logoBottomY + (isStory ? 56 : 44);
      ctx.fillStyle = "#18181B";
      ctx.font = `800 ${titleFontSize}px sans-serif`;
      const rawTitle = (dishName || "Your Dish Name").slice(0, DISH_MAX);
      const visibleLines = wrapText(rawTitle, dw, 2);
      visibleLines.forEach((line, idx) => {
        ctx.fillText(line, dx, titleStartY + idx * (titleFontSize + 8), dw);
      });

      const afterTitleY =
        titleStartY + (visibleLines.length - 1) * (titleFontSize + 8);

      // Caption / Specialty (consistent spacing below title)
      const captionRaw = (
        specialty.trim() ||
        (city.trim() || resolvedCity
          ? `Must-try dish in ${city.trim() || resolvedCity}`
          : "Community-recommended dish")
      ).slice(0, CAPTION_MAX);
      const captionFontSize = isStory ? 24 : 20;
      const captionLineH = isStory ? 32 : 27;
      ctx.fillStyle = "#686170";
      ctx.font = `400 ${captionFontSize}px sans-serif`;
      const captionLines = wrapText(captionRaw, dw, 3);
      const captionStartY = afterTitleY + (isStory ? 44 : 34);
      captionLines.forEach((line, idx) => {
        ctx.fillText(line, dx, captionStartY + idx * captionLineH, dw);
      });

      const afterCaptionY =
        captionStartY + (captionLines.length - 1) * captionLineH;

      const qrSize = isLandscape ? 96 : isStory ? 128 : 112;
      const qrY = H - pad - qrSize - 18;
      const footerY = qrY;

      const priceLabel = priceInr ? formatINR(Number(priceInr)) : null;
      const cardH = priceLabel ? (isStory ? 156 : 142) : isStory ? 120 : 108;
      const cardY = Math.min(qrY - cardH - 24, afterCaptionY + (isStory ? 34 : 24));

      // Place card (cleanly proportioned to its content)
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#D3D8CE";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(dx, cardY, dw, cardH, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#4A1A5E";
      ctx.font = `700 ${isStory ? 28 : 25}px sans-serif`;
      ctx.fillText(
        (placeName || "Place / Restaurant Name").slice(0, PLACE_MAX),
        dx + 24,
        cardY + (isStory ? 46 : 42),
        dw - 48
      );

      const cityLabel = city.trim() || resolvedCity || "Location via QR";
      ctx.fillStyle = "#686170";
      ctx.font = `400 ${isStory ? 22 : 19}px sans-serif`;
      ctx.fillText(
        cityLabel.slice(0, 48),
        dx + 24,
        cardY + (isStory ? 84 : 76),
        dw - 48
      );

      if (priceLabel) {
        ctx.fillStyle = "#5E2280";
        ctx.font = `700 ${isStory ? 23 : 21}px monospace`;
        ctx.fillText(
          `Reported: ${priceLabel}`,
          dx + 24,
          cardY + (isStory ? 124 : 112),
          dw - 48
        );
      }

      // Footer + QR (aligned cleanly with breathing space below Place card)
      ctx.fillStyle = "#6B6B76";
      ctx.font = "500 18px sans-serif";
      ctx.fillText(
        handle ? `Shared by @${handle.replace(/^@/, "")}` : "Shared via KraveMap",
        dx,
        footerY + 46
      );
      ctx.fillStyle = "#5E2280";
      ctx.font = "700 17px monospace";
      ctx.fillText("kravemap.com", dx, footerY + 76);

      if (isMapsLinkValid) {
        const qrUrl = await QRCode.toDataURL(mapsLink.trim(), {
          margin: 1,
          width: qrSize,
          color: { dark: "#18181B", light: "#FFFFFF" },
        });
        const qrImg = new Image();
        qrImg.src = qrUrl;
        await new Promise<void>((resolve) => {
          qrImg.onload = () => resolve();
        });
        if (!cancelled) {
          const qrX = dx + dw - qrSize;
          ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
          ctx.fillStyle = "#686170";
          ctx.font = "600 12px monospace";
          ctx.textAlign = "center";
          ctx.fillText("Scan for location", qrX + qrSize / 2, qrY + qrSize + 15);
          ctx.textAlign = "left";
        }
      }
    }

    draw();
    return () => {
      cancelled = true;
    };
  }, [imageSrc, dishName, placeName, mapsLink, isMapsLinkValid, city, resolvedCity, foodCategory, priceInr, specialty, handle, format]);

  function handleDownload() {
    if (!isMapsLinkValid) {
      toast("Please enter a valid Google/Apple Maps link for the restaurant.", "error");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `kravecard-${(dishName || "dish").toLowerCase().replace(/\s+/g, "-")}-${format}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast("KraveCard downloaded!", "success");
  }

  async function handleShare() {
    if (!isMapsLinkValid) {
      toast("Please enter a valid Google/Apple Maps link for the restaurant.", "error");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (blob && navigator.share) {
      const file = new File([blob], "kravecard.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: dishName || "KraveCard",
          text: `${dishName} at ${placeName}`,
          files: [file],
        }).catch(() => {});
        return;
      }
    }
    handleDownload();
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="border-b border-line bg-card/90 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-mono text-muted hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
            <KraveLogo size="sm" />
          </div>
          <Link
            href="/login"
            className="rounded-full bg-grape px-4 py-1.5 text-xs font-semibold text-paper hover:brightness-110"
          >
            Sign in for full app
          </Link>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-12">
        {/* Form */}
        <section className="lg:col-span-6 rounded-3xl border border-line bg-card p-6 space-y-4 shadow-[var(--shadow-sm)]">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-grape">
              No Login Required
            </span>
            <h1 className="text-2xl font-bold text-ink mt-0.5">
              Create a KraveCard
            </h1>
            <p className="text-xs text-muted">
              Upload a dish photo, enter the place name, and download a
              share-ready card.
            </p>
          </div>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-paper p-5 text-center hover:border-grape cursor-pointer">
            <Camera className="h-6 w-6 text-grape mb-1.5" />
            <span className="text-sm font-semibold text-ink">
              {imageSrc ? "Change Dish Photo" : "Upload Dish Photo"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>

          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[10px] text-muted">
              <span>DISH TITLE</span>
              <span>{dishName.length}/{DISH_MAX}</span>
            </div>
            <input
              type="text"
              maxLength={DISH_MAX}
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="Dish name (e.g. Madurai Bun Parotta)"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[10px] text-muted">
              <span>PLACE / RESTAURANT</span>
              <span>{placeName.length}/{PLACE_MAX}</span>
            </div>
            <input
              type="text"
              maxLength={PLACE_MAX}
              value={placeName}
              onChange={(e) => setPlaceName(e.target.value)}
              placeholder="Place / Restaurant name"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">
              <MapPin className="h-3.5 w-3.5 text-pin" />
              Restaurant Maps Link *
            </label>
            <input
              type="url"
              required
              value={mapsLink}
              onChange={(e) => setMapsLink(e.target.value)}
              placeholder="https://maps.app.goo.gl/... or Google/Apple Maps URL"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
            {!isMapsLinkValid && (
              <p className="font-mono text-[11px] text-muted">
                Required — encoded into the card&apos;s QR code for directions.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Locality / City"
              className="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
            <input
              type="number"
              value={priceInr}
              onChange={(e) => setPriceInr(e.target.value)}
              placeholder="Price ₹ (optional)"
              className="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["VEG", "NON_VEG", "EGG", "VEGAN"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFoodCategory(cat)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer",
                  foodCategory === cat
                    ? "bg-pin-soft text-grape border border-grape/40 font-semibold"
                    : "border border-line bg-paper text-ink"
                )}
              >
                <VegBadge category={cat} showLabel />
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[10px] text-muted">
              <span>CAPTION / SPECIALTY (OPTIONAL)</span>
              <span>{specialty.length}/{CAPTION_MAX}</span>
            </div>
            <textarea
              rows={3}
              maxLength={CAPTION_MAX}
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="What makes it special? (optional)"
              className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm leading-relaxed resize-none"
            />
          </div>

          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="Your @handle (optional)"
            className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
          />
        </section>

        {/* Live Canvas Preview */}
        <section className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FORMATS) as FormatKey[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFormat(key)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 font-mono text-xs font-medium cursor-pointer",
                  format === key
                    ? "bg-grape text-paper"
                    : "border border-line bg-card text-ink"
                )}
              >
                {FORMATS[key].label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-line bg-card p-3 shadow-[var(--shadow-sm)]">
            <canvas
              ref={canvasRef}
              className="w-full h-auto max-h-[540px] object-contain mx-auto rounded-xl"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button size="lg" onClick={handleDownload} disabled={!isMapsLinkValid}>
              <Download className="h-4 w-4" />
              Download PNG
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={handleShare}
              disabled={!isMapsLinkValid}
            >
              <Share2 className="h-4 w-4" />
              Share Card
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
