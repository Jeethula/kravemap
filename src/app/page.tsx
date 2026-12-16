import React from "react";
import Link from "next/link";
import { Sparkles, Route, Mic, ArrowRight, Share2 } from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { WaitlistForm } from "@/components/landing/WaitlistForm";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink km-map-grid">
      {/* Top Bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link href="/" aria-label="KraveMap">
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

      {/* Hero Section (inspired by kravemap.com) */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-2 pb-16 sm:px-6 lg:grid-cols-12 lg:py-12">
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

          {/* Davara Filter Coffee Brewing Meter */}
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
                d="M40 28 C 46 52, 54 70, 58 100"
                stroke="#8A5A2B"
                strokeWidth="5"
                fill="none"
                strokeLinecap="round"
                strokeDasharray="6 6"
              />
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
                <div className="h-full w-[70%] rounded-full bg-gradient-to-r from-[#7A4A1E] to-[var(--turmeric)]" />
              </div>
            </div>
          </div>

          <p className="max-w-lg text-base text-muted">
            Find what&apos;s worth craving in any town, from people who&apos;ve
            eaten there. Discover dishes, not just restaurants.
          </p>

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

          <div className="pt-2">
            <p className="mb-2 font-mono text-xs uppercase tracking-wider text-muted">
              Or get notified for your city
            </p>
            <WaitlistForm />
          </div>
        </div>

        {/* Hero Visual Stage with exact kravemap.com images */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto aspect-square w-full max-w-[480px]">
            {/* Map Disc */}
            <div className="absolute inset-[6%_4%_0_4%] overflow-hidden rounded-full bg-block border border-line shadow-[var(--shadow)]">
              <div className="absolute inset-0 km-map-grid opacity-80" />
              <svg
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M10 72 C 25 60, 30 30, 50 34 S 80 20, 92 30"
                  fill="none"
                  stroke="var(--pin)"
                  strokeWidth="1.4"
                  strokeDasharray="1 2.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Hero Woman */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-woman.webp"
              alt="Explorer enjoying local food on KraveMap"
              className="absolute right-[-2%] bottom-0 w-[72%] max-w-full drop-shadow-[0_18px_24px_rgba(30,10,40,0.25)]"
            />

            {/* Tilted Sticker 1: Bun parotta */}
            <div className="absolute left-0 top-[10%] -rotate-8 w-[clamp(104px,26%,138px)] rounded-md bg-card p-1.5 pb-6 shadow-[var(--shadow)] border border-line">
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

            {/* Tilted Sticker 2: Filter coffee */}
            <div className="absolute left-[12%] bottom-[12%] rotate-6 w-[clamp(104px,26%,138px)] rounded-md bg-card p-1.5 pb-6 shadow-[var(--shadow)] border border-line">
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

            {/* Purple Pin Badge */}
            <div
              className="absolute left-[40%] top-[2%] grid h-10 w-8 place-items-center drop-shadow"
              aria-hidden="true"
            >
              <svg viewBox="0 0 34 42" className="h-full w-full fill-pin">
                <path d="M17 41C17 41 2 25.6 2 16A15 15 0 0 1 32 16C32 25.6 17 41 17 41Z" />
                <circle cx="17" cy="16" r="6" fill="#fff" />
              </svg>
            </div>

            {/* Voice-note Waveform Bubble */}
            <div className="absolute right-[4%] top-[6%] flex items-center gap-2 rounded-full bg-[#141016] px-3 py-2 text-white shadow-[var(--shadow)]">
              <Mic className="h-3.5 w-3.5 text-turmeric" />
              <div className="flex h-4 items-center gap-0.5">
                <span className="w-0.5 h-2 rounded bg-white" />
                <span className="w-0.5 h-4 rounded bg-white" />
                <span className="w-0.5 h-2.5 rounded bg-white" />
                <span className="w-0.5 h-3.5 rounded bg-white" />
                <span className="w-0.5 h-1.5 rounded bg-white" />
              </div>
              <span className="font-mono text-[11px]">I Insist</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="border-t border-line bg-card/70 py-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:grid-cols-3 sm:px-6">
          <div className="rounded-2xl border border-line bg-card p-6 space-y-2">
            <Sparkles className="h-6 w-6 text-turmeric" />
            <h2 className="text-lg font-bold text-ink">Fifty pins. One worth it.</h2>
            <p className="text-sm text-muted">
              Pin the street cart or tea shop no delivery app lists. Community
              tags like Hidden Gem, Yummy, and I Insist surface real favorites.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6 space-y-2">
            <Route className="h-6 w-6 text-pin" />
            <h2 className="text-lg font-bold text-ink">Shareable KraveCards</h2>
            <p className="text-sm text-muted">
              Create a dish card with a scannable location QR code right away on{" "}
              <Link href="/card" className="text-grape underline font-medium">
                /card
              </Link>{" "}
              — no login needed.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6 space-y-2">
            <Mic className="h-6 w-6 text-grape" />
            <h2 className="text-lg font-bold text-ink">Multilingual Voice Notes</h2>
            <p className="text-sm text-muted">
              Hear authentic shout-outs in Tamil, Malayalam, Hindi, or English
              right from the person who ate there.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-8 text-center font-mono text-xs text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>KraveMap — Community-driven dish discovery</span>
          <div className="flex gap-4">
            <Link href="/card" className="hover:text-ink">
              Create Card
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
