import React from "react";
import Link from "next/link";
import { MapPin, Sparkles, Route, Mic, ArrowRight, Compass } from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { WaitlistForm } from "@/components/landing/WaitlistForm";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink km-map-grid">
      {/* Top Bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" aria-label="KraveMap">
          <KraveLogo size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/explore"
            className="hidden sm:inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted hover:text-grape"
          >
            <Compass className="h-3.5 w-3.5" />
            Explore
          </Link>
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-grape px-4 py-2 font-mono text-xs font-medium text-grape transition-colors hover:bg-grape hover:text-paper"
          >
            Open App
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 pt-4 pb-16 sm:px-6 lg:grid-cols-12 lg:py-16">
        <div className="lg:col-span-7 space-y-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
            Coimbatore · Chennai · Madurai · Across India
          </p>

          <h1 className="km-display text-6xl sm:text-7xl lg:text-8xl text-grape -skew-x-6 origin-left">
            KRAVEMAP
            <span className="mt-2 block text-[0.5em] text-ink skew-x-6">
              Discover <em className="not-italic text-turmeric">dishes</em>, not
              just restaurants.
            </span>
          </h1>

          <p className="max-w-xl text-lg text-muted">
            Find what&apos;s worth craving in any town, from people who&apos;ve
            eaten there. Uncover roadside bun parotta carts, brass-davara
            filter coffee corners, and neighborhood messes — zero paid
            placements, zero restaurant dashboards.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/home"
              className="inline-flex items-center gap-2 rounded-xl bg-grape px-6 py-3.5 text-base font-bold text-paper shadow-sm transition-all hover:brightness-110"
            >
              Browse Nearby Dishes
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/card"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-5 py-3.5 text-base font-semibold text-ink transition-colors hover:border-pin"
            >
              <MapPin className="h-4 w-4 text-pin" />
              Create KraveCard (No Login)
            </Link>
          </div>

          {/* Waitlist */}
          <div className="pt-4">
            <p className="mb-2 font-mono text-xs uppercase tracking-wider text-muted">
              Join the city rollout waitlist
            </p>
            <WaitlistForm />
          </div>
        </div>

        {/* Tilted Photo Stickers & Pins Stage */}
        <div className="lg:col-span-5">
          <div className="relative mx-auto aspect-square max-w-[440px] rounded-full bg-block p-6 shadow-[var(--shadow)] border border-line overflow-hidden">
            <div className="absolute inset-0 km-map-grid opacity-70" />

            {/* Sticker 1 */}
            <div className="relative z-10 mt-4 ml-2 w-44 -rotate-6 rounded-lg bg-card p-2 pb-7 shadow-[var(--shadow)] border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=600&q=80"
                alt="Ghee Roast Dosa"
                className="aspect-square w-full rounded object-cover"
              />
              <span className="absolute bottom-1.5 left-2.5 right-2.5 truncate font-mono text-[11px] text-ink">
                Ghee Roast · RS Puram
              </span>
            </div>

            {/* Sticker 2 */}
            <div className="relative z-20 -mt-10 ml-auto mr-2 w-44 rotate-6 rounded-lg bg-card p-2 pb-7 shadow-[var(--shadow)] border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80"
                alt="Filter Coffee"
                className="aspect-square w-full rounded object-cover"
              />
              <span className="absolute bottom-1.5 left-2.5 right-2.5 truncate font-mono text-[11px] text-ink">
                Filter Coffee · Mylapore
              </span>
            </div>

            {/* Voice bubble */}
            <div className="absolute right-6 top-8 z-30 flex items-center gap-2 rounded-full bg-[#141016] px-3.5 py-2 text-xs font-mono text-white shadow-lg">
              <Mic className="h-3.5 w-3.5 text-turmeric" />
              <span>&ldquo;I Insist!&rdquo; · 0:14</span>
            </div>

            {/* Pin badge */}
            <div className="absolute bottom-8 left-8 z-30 rounded-full bg-pin-soft px-3 py-1.5 font-mono text-xs font-semibold text-grape border border-pin/30 shadow-sm">
              128 community pins
            </div>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="border-t border-line bg-card/70 py-14">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:grid-cols-3 sm:px-6">
          <div className="rounded-2xl border border-line bg-card p-6 space-y-2">
            <Sparkles className="h-6 w-6 text-turmeric" />
            <h2 className="text-lg font-bold text-ink">Hidden Gems & Carts</h2>
            <p className="text-sm text-muted">
              Pin the street cart or tea shop no delivery app lists. Community
              tags like Hidden Gem, Yummy, and I Insist surface real favorites.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6 space-y-2">
            <Route className="h-6 w-6 text-pin" />
            <h2 className="text-lg font-bold text-ink">Curated Food Trails</h2>
            <p className="text-sm text-muted">
              Follow multi-stop neighborhood eating walks mapped dish by dish —
              from morning filter coffee to midnight kothu parotta.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-6 space-y-2">
            <Mic className="h-6 w-6 text-grape" />
            <h2 className="text-lg font-bold text-ink">Multilingual Voice Notes</h2>
            <p className="text-sm text-muted">
              Hear authentic 30-second shout-outs in Tamil, Malayalam, Hindi, or
              English right from the person who ate there.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line py-8 text-center font-mono text-xs text-muted">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>KraveMap — Community-driven dish discovery</span>
          <div className="flex gap-4">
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
