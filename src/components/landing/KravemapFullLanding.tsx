"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Mic, Share2, MapPin, Play, Pause, Search } from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { WaitlistForm } from "@/components/landing/WaitlistForm";
import { cn } from "@/lib/utils";

const GREY_PINS = [
  { x: 18, y: 24 },
  { x: 32, y: 18 },
  { x: 48, y: 26 },
  { x: 64, y: 20 },
  { x: 78, y: 28 },
  { x: 22, y: 46 },
  { x: 38, y: 54 },
  { x: 68, y: 48 },
  { x: 82, y: 60 },
  { x: 26, y: 74 },
  { x: 46, y: 76 },
  { x: 62, y: 72 },
  { x: 76, y: 80 },
];

const TRAIL_STOPS = [
  { num: 1, time: "6:30 AM", dish: "Filter coffee", spot: "Tank Corner Stall", x: 18, y: 72 },
  { num: 2, time: "8:00 AM", dish: "Sambar vada", spot: "Mada Street Mess", x: 40, y: 46 },
  { num: 3, time: "12:30 PM", dish: "Masala dosa", spot: "Heritage Tiffin", x: 66, y: 58 },
  { num: 4, time: "7:30 PM", dish: "Jigarthanda", spot: "East Masi Cart", x: 84, y: 28 },
];

const VOICE_SAMPLES = [
  {
    lang: "தமிழ்",
    quote: "பன் பரோட்டா வெளிய மொறுமொறுன்னு, உள்ள பஞ்சு மாதிரி இருக்கு!",
    user: "@madurai_foodie",
  },
  {
    lang: "English",
    quote: "Crispy edge ghee roast and 4 chutneys — I insist you try this.",
    user: "@kovai_explorer",
  },
  {
    lang: "हिन्दी",
    quote: "शाम 7 बजे के बाद यह ठेला खुलता है, ज़रूर ट्राई करें!",
    user: "@chennai_bites",
  },
  {
    lang: "Français",
    quote: "Trop bon, à goûter !",
    user: "@pondicherry_table",
  },
  {
    lang: "ລາວ",
    quote: "ແຊບຫຼາຍ ຕ້ອງມາລອງ!",
    user: "@street_explorer",
  },
];

const SEARCH_SAMPLES = ["Bun parotta", "Kari dosa", "Filter coffee", "Jigarthanda"];

const VIBE_TAGS = [
  { id: "gem", label: "Hidden gem", desc: "The cart or mess no app lists." },
  { id: "yum", label: "Yummy", desc: "Comfort classics worth crossing town for." },
  { id: "insist", label: "I insist", desc: "Non-negotiable must-order at this spot." },
  { id: "hyped", label: "Hyped", desc: "Trending dish everyone is talking about." },
];

export function KravemapFullLanding() {
  const [pinMode, setPinMode] = useState<"restaurants" | "dishes">("dishes");
  const [activeStop, setActiveStop] = useState(0);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [voicePlaying, setVoicePlaying] = useState(true);
  const [searchIdx, setSearchIdx] = useState(0);
  const [activeTag, setActiveTag] = useState("insist");

  useEffect(() => {
    const t = setInterval(() => {
      setSearchIdx((i) => (i + 1) % SEARCH_SAMPLES.length);
    }, 2600);
    return () => clearInterval(t);
  }, []);

  const currentVoice = VOICE_SAMPLES[voiceIdx] ?? VOICE_SAMPLES[0]!;

  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* 1. HERO */}
      <section className="relative overflow-hidden km-map-grid">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <header className="flex items-center justify-between gap-3 py-5">
            <Link href="/" aria-label="Kravemap">
              <KraveLogo size="md" />
            </Link>
            <div className="flex items-center gap-2.5">
              <Link
                href="/card"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3.5 py-2 font-mono text-xs font-medium text-ink transition-colors hover:border-pin"
              >
                <Share2 className="h-3.5 w-3.5 text-pin" />
                <span>Share Card</span>
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-grape bg-grape px-4 py-2 font-mono text-xs font-semibold text-paper transition-all hover:brightness-110"
              >
                Join Beta
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </header>

          <div className="grid grid-cols-1 items-center gap-10 pt-2 pb-16 lg:grid-cols-12 lg:py-12">
            <div className="lg:col-span-6 space-y-6">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                Beta · Coimbatore · Chennai · Madurai
              </p>

              <h1 className="km-display text-7xl sm:text-8xl text-grape -skew-x-6 origin-left">
                Kravemap
                <span className="mt-2 block text-[0.52em] text-ink skew-x-6">
                  is <em className="not-italic text-turmeric">cooking.</em>
                </span>
              </h1>

              {/* Animated Davara Filter Coffee Brewing Meter */}
              <div
                className="flex items-end gap-5 py-1"
                aria-label="Beta progress: 70 percent brewed"
              >
                <svg
                  viewBox="0 0 120 150"
                  className="w-24 h-auto shrink-0"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="steel" x1="0" x2="1">
                      <stop offset="0" stopColor="#9AA0A6" />
                      <stop offset=".45" stopColor="#E8EBEE" />
                      <stop offset="1" stopColor="#8A9096" />
                    </linearGradient>
                    <clipPath id="davaraClip">
                      <path d="M14 100 h92 l-8 34 q-2 8 -10 8 h-56 q-8 0 -10-8z" />
                    </clipPath>
                  </defs>
                  <g transform="rotate(-28 58 34)">
                    <path
                      d="M38 6 h40 l-5 52 q-1 6 -7 6 h-16 q-6 0 -7-6z"
                      fill="url(#steel)"
                      stroke="#6F757B"
                      strokeWidth="1.5"
                    />
                    <ellipse
                      cx="58"
                      cy="6"
                      rx="20"
                      ry="4"
                      fill="#C9CDD1"
                      stroke="#6F757B"
                      strokeWidth="1.5"
                    />
                  </g>
                  <path
                    className="km-pour"
                    d="M40 28 C 46 52, 54 70, 58 100"
                    stroke="#8A5A2B"
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray="6 6"
                  />
                  <g className="km-steam" transform="translate(70 70)">
                    <path d="M0 18c-4-5 4-8 0-14" fill="none" stroke="var(--muted)" strokeWidth="2.2" strokeLinecap="round" />
                    <path d="M10 18c-4-5 4-8 0-14" fill="none" stroke="var(--muted)" strokeWidth="2.2" strokeLinecap="round" />
                    <path d="M20 18c-4-5 4-8 0-14" fill="none" stroke="var(--muted)" strokeWidth="2.2" strokeLinecap="round" />
                  </g>
                  <path
                    d="M8 96 h104 l-2 6 h-100z"
                    fill="#B9BEC3"
                    stroke="#6F757B"
                    strokeWidth="1.5"
                  />
                  <g clipPath="url(#davaraClip)">
                    <rect x="10" y="100" width="100" height="44" fill="#D3D7DB" />
                    <rect x="10" y="112" width="100" height="40" fill="#9A6A38" />
                    <ellipse cx="60" cy="112" rx="50" ry="3" fill="#C8955A" />
                  </g>
                  <path
                    d="M14 100 h92 l-8 34 q-2 8 -10 8 h-56 q-8 0 -10-8z"
                    fill="none"
                    stroke="#6F757B"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="font-mono text-xs text-muted">
                  <b className="block km-display text-4xl text-ink leading-none">
                    70%
                  </b>
                  <span>brewed · Join Beta now</span>
                  <div className="mt-2 h-2 w-44 max-w-full overflow-hidden rounded-full bg-line">
                    <div className="km-fill h-full rounded-full bg-gradient-to-r from-[#7A4A1E] to-[var(--turmeric)]" />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-grape px-6 py-3.5 text-base font-bold text-paper shadow-sm transition-all hover:brightness-110"
                >
                  Join Beta with Google
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/card"
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-5 py-3.5 text-base font-semibold text-ink transition-colors hover:border-pin"
                >
                  <Share2 className="h-4 w-4 text-pin" />
                  Share a KraveCard (/card)
                </Link>
              </div>

              <div className="pt-1">
                <WaitlistForm />
              </div>
            </div>

            {/* Hero Stage with Floating Animations */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto aspect-square w-full max-w-[480px]">
                <div className="absolute inset-[6%_4%_0_4%] overflow-hidden rounded-full bg-block border border-line shadow-[var(--shadow)]">
                  <div className="absolute inset-0 km-map-grid opacity-80" />
                  <svg
                    className="absolute inset-0 h-full w-full"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      className="km-route-dash"
                      d="M10 72 C 25 60, 30 30, 50 34 S 80 20, 92 30"
                      fill="none"
                      stroke="var(--pin)"
                      strokeWidth="1.4"
                      strokeDasharray="2 3"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-woman.webp"
                  alt="Explorer enjoying local food on KraveMap"
                  className="absolute right-[-2%] bottom-0 w-[72%] max-w-full drop-shadow-[0_18px_24px_rgba(30,10,40,0.25)]"
                />

                <div className="km-bob absolute left-0 top-[10%] -rotate-8 w-[clamp(104px,26%,138px)] rounded-md bg-card p-1.5 pb-6 shadow-[var(--shadow)] border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/sticker-parotta.webp"
                    alt="Bun parotta"
                    className="aspect-square w-full rounded-[3px] object-cover"
                  />
                  <span className="absolute bottom-1 left-2 right-2 truncate font-mono text-[10.5px] text-ink">
                    Bun parotta
                  </span>
                </div>

                <div className="km-bob-delay absolute left-[12%] bottom-[12%] rotate-6 w-[clamp(104px,26%,138px)] rounded-md bg-card p-1.5 pb-6 shadow-[var(--shadow)] border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/sticker-coffee.webp"
                    alt="Filter coffee"
                    className="aspect-square w-full rounded-[3px] object-cover"
                  />
                  <span className="absolute bottom-1 left-2 right-2 truncate font-mono text-[10.5px] text-ink">
                    Filter coffee
                  </span>
                </div>

                <div
                  className="km-bob absolute left-[40%] top-[2%] grid h-10 w-8 place-items-center drop-shadow"
                  aria-hidden="true"
                >
                  <svg viewBox="0 0 34 42" className="h-full w-full fill-pin">
                    <path d="M17 41C17 41 2 25.6 2 16A15 15 0 0 1 32 16C32 25.6 17 41 17 41Z" />
                    <circle cx="17" cy="16" r="6" fill="#fff" />
                  </svg>
                </div>

                <div className="km-bob-delay absolute right-[4%] top-[6%] flex items-center gap-2 rounded-full bg-[#141016] px-3 py-2 text-white shadow-[var(--shadow)]">
                  <Mic className="h-3.5 w-3.5 text-turmeric" />
                  <div className="flex h-4 items-center gap-0.5">
                    {["-.1s", "-.5s", "-.3s", "-.7s", "-.2s", "-.6s"].map((d, idx) => (
                      <span
                        key={idx}
                        style={{ animationDelay: d }}
                        className="km-wave-bar w-0.5 rounded bg-white"
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px]">I Insist</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE PROBLEM */}
      <section className="border-t border-line py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="space-y-5">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
              The problem
            </p>
            <h2 className="km-display text-5xl sm:text-7xl text-grape">
              Fifty pins.
              <br />
              One worth it.
            </h2>
            <p className="max-w-md text-base text-muted">
              Traditional maps drown you in restaurant listings. KraveMap
              filters out the noise to spotlight the exact dish locals crave.
            </p>
            <div
              className="inline-flex rounded-full border border-line bg-card p-1"
              role="group"
              aria-label="Map view"
            >
              <button
                type="button"
                onClick={() => setPinMode("restaurants")}
                className={cn(
                  "rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer",
                  pinMode === "restaurants"
                    ? "bg-grape text-paper"
                    : "text-muted hover:text-ink"
                )}
              >
                Restaurants
              </button>
              <button
                type="button"
                onClick={() => setPinMode("dishes")}
                className={cn(
                  "rounded-full px-4 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer",
                  pinMode === "dishes"
                    ? "bg-grape text-paper"
                    : "text-muted hover:text-ink"
                )}
              >
                Dishes
              </button>
            </div>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line bg-block km-map-grid shadow-[var(--shadow-sm)]">
            {GREY_PINS.map((pt, i) => (
              <span
                key={i}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-full transition-all duration-500",
                  pinMode === "dishes" ? "opacity-20 scale-90" : "opacity-90 scale-100"
                )}
              >
                <MapPin className="h-6 w-6 text-ghost fill-ghost/30" />
              </span>
            ))}

            <div
              className={cn(
                "absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 transition-all duration-500",
                pinMode === "dishes" ? "scale-110 opacity-100" : "scale-75 opacity-30"
              )}
            >
              <div className="flex flex-col items-center km-bob">
                <span className="mb-1 rounded-full bg-grape px-3 py-1 font-mono text-xs font-bold text-paper shadow-md whitespace-nowrap">
                  Mutton Kari Dosa · I Insist
                </span>
                <svg viewBox="0 0 34 42" className="h-10 w-8 fill-pin drop-shadow-md">
                  <path d="M17 41C17 41 2 25.6 2 16A15 15 0 0 1 32 16C32 25.6 17 41 17 41Z" />
                  <circle cx="17" cy="16" r="6" fill="#fff" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="border-t border-line bg-card/60 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                How it works
              </p>
              <h2 className="km-display text-5xl sm:text-7xl text-grape">
                Search. Discover. Shout out.
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5 shadow-xs">
              <Search className="h-4 w-4 text-pin" />
              <span className="font-mono text-sm text-ink min-w-[140px]">
                {SEARCH_SAMPLES[searchIdx]}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VIBE_TAGS.map((tag) => {
              const selected = activeTag === tag.id;
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => setActiveTag(tag.id)}
                  className={cn(
                    "text-left rounded-2xl border p-5 space-y-2 transition-all cursor-pointer",
                    selected
                      ? "border-pin bg-pin-soft/50 shadow-[var(--shadow-sm)] -translate-y-0.5"
                      : "border-line bg-card hover:border-pin/50"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block rounded-full px-3 py-1 font-mono text-xs font-semibold",
                      selected
                        ? "bg-grape text-paper"
                        : "bg-pin-soft text-grape"
                    )}
                  >
                    {tag.label}
                  </span>
                  <p className="text-sm text-muted">{tag.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. FOOD TRAILS */}
      <section className="border-t border-line py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
                Food trails
              </p>
              <h2 className="km-display text-5xl sm:text-7xl text-grape">
                One street. Four must-tries.
              </h2>
            </div>

            <div className="space-y-2.5">
              {TRAIL_STOPS.map((stop, idx) => (
                <button
                  key={stop.num}
                  type="button"
                  onClick={() => setActiveStop(idx)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                    activeStop === idx
                      ? "border-pin bg-pin-soft/50"
                      : "border-line bg-card hover:border-pin/40"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-grape font-mono text-xs font-bold text-paper">
                      {stop.num}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink">{stop.dish}</p>
                      <p className="text-xs text-muted">{stop.spot}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-muted">{stop.time}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Animated Trail Map Card */}
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line bg-block km-map-grid shadow-[var(--shadow-sm)]">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <path
                className="km-route-dash"
                d="M18 72 L 40 46 L 66 58 L 84 28"
                fill="none"
                stroke="var(--pin)"
                strokeWidth="1.8"
                strokeDasharray="3 3"
                strokeLinecap="round"
              />
            </svg>
            {TRAIL_STOPS.map((stop, idx) => (
              <button
                key={stop.num}
                type="button"
                onClick={() => setActiveStop(idx)}
                style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs font-bold shadow-md transition-transform cursor-pointer",
                  activeStop === idx
                    ? "scale-125 bg-turmeric text-[#18181B] ring-4 ring-pin/30"
                    : "bg-grape text-paper"
                )}
              >
                {stop.num}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. VOICE-NOTE REVIEWS */}
      <section className="border-t border-line bg-card/60 py-16 sm:py-24 km-map-grid">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
              Voice-note reviews
            </p>
            <h2 className="km-display text-5xl sm:text-7xl text-grape">
              Say it in your language.
            </h2>
            <p className="text-base text-muted">Hear it in theirs.</p>
          </div>

          <div className="rounded-3xl border border-line bg-[#141016] p-6 text-white shadow-[var(--shadow)] space-y-6">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setVoicePlaying((p) => !p)}
                aria-label={voicePlaying ? "Pause voice note" : "Play voice note"}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-[#141016] hover:scale-105 transition-transform cursor-pointer"
              >
                {voicePlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="h-6 w-6 fill-current ml-0.5" />
                )}
              </button>

              <div className="flex h-12 flex-1 items-center justify-between gap-1">
                {Array.from({ length: 24 }).map((_, idx) => (
                  <span
                    key={idx}
                    style={{
                      animationDelay: `${((idx * 7) % 10) * -0.12}s`,
                      height: voicePlaying ? undefined : `${25 + ((idx * 19) % 60)}%`,
                    }}
                    className={cn(
                      "w-1 rounded-full bg-white/90",
                      voicePlaying && "km-wave-bar"
                    )}
                  />
                ))}
              </div>
            </div>

            <p className="text-lg sm:text-xl font-bold leading-snug text-white">
              {currentVoice.quote}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {VOICE_SAMPLES.map((sample, idx) => (
                <button
                  key={sample.lang}
                  type="button"
                  onClick={() => {
                    setVoiceIdx(idx);
                    setVoicePlaying(true);
                  }}
                  className={cn(
                    "rounded-full border px-3 py-1 font-mono text-xs transition-colors cursor-pointer",
                    voiceIdx === idx
                      ? "border-white bg-white text-[#141016] font-bold"
                      : "border-white/25 text-white/80 hover:border-white/60"
                  )}
                >
                  {sample.lang}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. HIDDEN GEMS */}
      <section className="border-t border-line py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-line bg-block km-map-grid shadow-[var(--shadow-sm)]">
            <div className="flex flex-col items-center km-bob">
              <svg viewBox="0 0 34 42" className="h-12 w-10 fill-pin drop-shadow-md">
                <path d="M17 41C17 41 2 25.6 2 16A15 15 0 0 1 32 16C32 25.6 17 41 17 41Z" />
                <circle cx="17" cy="16" r="6" fill="#fff" />
              </svg>
              <div className="mt-2 rounded-2xl border border-line bg-card px-4 py-3 text-center shadow-[var(--shadow)]">
                <span className="inline-block rounded-full bg-turmeric px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B]">
                  Hidden Gem
                </span>
                <p className="mt-1 text-sm font-bold text-ink">
                  Race Course Night Parotta Cart
                </p>
                <p className="font-mono text-[11px] text-muted">
                  Pinned via Google Maps link
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
              Hidden gems
            </p>
            <h2 className="km-display text-5xl sm:text-7xl text-grape">
              The cart no app lists.
            </h2>
            <p className="max-w-md text-base text-muted">
              Zero restaurant dashboards, zero paid placements. Every spot is
              pinned by real people who ate there.
            </p>
          </div>
        </div>
      </section>

      {/* 7. COME HUNGRY */}
      <section className="border-t border-line bg-card/70 py-16 sm:py-24 text-center">
        <div className="mx-auto max-w-2xl px-4 space-y-6">
          <h2 className="km-display text-6xl sm:text-8xl text-grape">
            Come hungry.
          </h2>
          <p className="text-base text-muted">
            Join the KraveMap Beta with Google or create a shareable dish card
            right away — no login required.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-grape px-6 py-3.5 text-base font-bold text-paper shadow-sm hover:brightness-110"
            >
              Join Beta
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/card"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-5 py-3.5 text-base font-semibold text-ink hover:border-pin"
            >
              <Share2 className="h-4 w-4 text-pin" />
              Share Card (/card)
            </Link>
          </div>
          <div className="flex justify-center pt-2">
            <WaitlistForm />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-8 text-center font-mono text-xs text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>KraveMap — Discover dishes, not just restaurants</span>
          <div className="flex gap-4">
            <Link href="/card" className="hover:text-ink">
              Share Card
            </Link>
            <Link href="/legal/privacy" className="hover:text-ink">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-ink">
              Terms
            </Link>
            <Link href="/legal/guidelines" className="hover:text-ink">
              Community Guidelines
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
