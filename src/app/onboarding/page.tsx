"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Camera, MapPin, Navigation, AlertTriangle } from "lucide-react";
import { KraveLogo } from "@/components/brand/KraveLogo";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { stripExifAndCompressImage } from "@/lib/client-media";
import { INDIA_PRESET_LOCATIONS } from "@/lib/geo-constants";
import { useLocationStore } from "@/lib/location-store";

const FOOD_PREFS = [
  { value: "", label: "Everything" },
  { value: "VEG", label: "Veg" },
  { value: "NON_VEG", label: "Non-Veg" },
  { value: "EGG", label: "Egg" },
  { value: "VEGAN", label: "Vegan" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const { setActiveLocation } = useLocationStore();

  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [displayName, setDisplayName] = useState(session?.user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(session?.user?.image || "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bio, setBio] = useState("");
  const [preferredFoodCategory, setPreferredFoodCategory] = useState("");
  const [selectedCity, setSelectedCity] = useState<string>("Coimbatore");
  const [lat, setLat] = useState<number>(11.0168);
  const [lng, setLng] = useState<number>(76.9558);
  const [saving, setSaving] = useState(false);
  const [checkingExisting, setCheckingExisting] = useState(true);

  // Redirect returning users who already completed Krave profile setup
  useEffect(() => {
    if (!session?.user?.id) return;
    fetch("/api/onboarding")
      .then((r) => r.json())
      .then((d) => {
        if (d.profile?.onboardingCompletedAt) {
          router.replace("/home");
          return;
        }
        setDisplayName((prev) => prev || session.user.name || "");
        setAvatarUrl((prev) => prev || session.user.image || "");
      })
      .finally(() => setCheckingExisting(false));
  }, [session?.user?.id, session?.user?.name, session?.user?.image, router]);

  // Debounced username uniqueness check
  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (clean.length < 3 || !/^[a-z0-9_]+$/.test(clean)) {
      setUsernameStatus("idle");
      return;
    }
    setUsernameStatus("checking");
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/onboarding/check-username?username=${encodeURIComponent(clean)}`
        );
        if (res.ok) {
          const data = await res.json();
          setUsernameStatus(data.available ? "available" : "taken");
        }
      } catch {
        setUsernameStatus("idle");
      }
    }, 300);
    return () => clearTimeout(t);
  }, [username]);

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const processed = await stripExifAndCompressImage(file, 512, 0.85);
      const ext = processed.file.name.split(".").pop() || "webp";
      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "IMAGE",
          mimeType: processed.file.type,
          sizeBytes: processed.file.size,
          ext,
        }),
      });
      const presign = await presignRes.json();
      if (!presignRes.ok) throw new Error(presign.error || "Upload failed");

      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": processed.file.type },
        body: processed.file,
      });
      if (!putRes.ok) throw new Error("Upload failed");

      await fetch("/api/uploads/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uploadId: presign.uploadId }),
      });

      setAvatarUrl(presign.publicUrl);
      toast("Profile photo uploaded!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not upload photo", "error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleCitySelect(cityName: string) {
    setSelectedCity(cityName);
    const preset = INDIA_PRESET_LOCATIONS.find((c) => c.name === cityName);
    if (preset) {
      setLat(preset.lat);
      setLng(preset.lng);
    }
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      toast("Geolocation unavailable. Select a city below.", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setLat(nextLat);
        setLng(nextLng);
        let city = "Current Location";
        try {
          const res = await fetch("/api/locations/resolve-map-link", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ input: `${nextLat}, ${nextLng}` }),
          });
          if (res.ok) {
            const d = await res.json();
            city = d.locality ? `${d.locality}, ${d.city}` : d.city || city;
          }
        } catch {
          // ignore
        }
        setSelectedCity(city);
        toast(`Location set to ${city}`, "success");
      },
      () => {
        toast("Location permission denied. Pick a city manually.", "info");
      }
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (usernameStatus === "taken") {
      toast("That username is already taken. Sign in or pick another.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          displayName: displayName.trim(),
          avatarUrl: avatarUrl || null,
          bio: bio.trim() || null,
          preferredFoodCategory: preferredFoodCategory || null,
          preferredLocationName: `${selectedCity}, India`,
          preferredCity: selectedCity,
          preferredLat: lat,
          preferredLng: lng,
          preferredRadiusKm: 25,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) setUsernameStatus("taken");
        toast(data.error || "Could not complete onboarding", "error");
        return;
      }

      setActiveLocation({
        name: `${selectedCity}, India`,
        city: selectedCity,
        lat,
        lng,
        source: "preset",
      });
      await update({
        username: data.profile.username,
        name: data.profile.displayName,
      });
      toast("Welcome to KraveMap!", "success");
      router.push("/home");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-dvh bg-paper km-map-grid flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-card p-7 shadow-[var(--shadow)] space-y-6">
        <div className="flex items-center justify-between">
          <KraveLogo size="sm" />
          <span className="font-mono text-xs text-muted">Step 1 of 1</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-ink">Set up your Krave profile</h1>
          <p className="mt-1 text-sm text-muted">
            {checkingExisting
              ? "Checking your Krave profile..."
              : "Upload a profile photo, pick a unique handle, and choose where to start exploring."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Photo Upload */}
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-pin-soft text-grape flex items-center justify-center text-xl font-bold overflow-hidden border border-line shrink-0">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                (displayName?.[0] || "K").toUpperCase()
              )}
            </div>
            <label className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-ink hover:border-pin cursor-pointer">
              <Camera className="h-4 w-4 text-pin" />
              {uploadingAvatar ? "Uploading…" : "Upload profile photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-1">
              Username *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={24}
              pattern="^[a-z0-9_]+$"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              placeholder="e.g. kovai_foodie"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-pin focus:outline-none"
            />
            {usernameStatus === "taken" && (
              <div className="mt-2 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-2.5 text-xs text-danger">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  This username is already taken. If this is your account,{" "}
                  <Link href="/login" className="underline font-semibold">
                    sign in with that Google account
                  </Link>{" "}
                  or choose a different username.
                </div>
              </div>
            )}
            {usernameStatus === "available" && (
              <p className="mt-1 font-mono text-[11px] text-[var(--veg)]">
                @{username} is available
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-1">
              Display Name *
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-pin focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-1">
              Bio (optional)
            </label>
            <textarea
              rows={2}
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Filter coffee hunter & street food explorer..."
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-pin focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-muted mb-1.5">
              Preferred Food Category (optional)
            </label>
            <div className="flex flex-wrap gap-2">
              {FOOD_PREFS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setPreferredFoodCategory(p.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer ${
                    preferredFoodCategory === p.value
                      ? "bg-grape text-paper"
                      : "border border-line bg-paper text-ink"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-mono uppercase tracking-wider text-muted">
                Preferred Exploration City
              </label>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                className="inline-flex items-center gap-1 text-xs font-medium text-pin hover:underline cursor-pointer"
              >
                <Navigation className="h-3.5 w-3.5" />
                Use device location
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INDIA_PRESET_LOCATIONS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleCitySelect(c.name)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    selectedCity === c.name
                      ? "bg-pin text-paper"
                      : "border border-line bg-paper text-ink"
                  }`}
                >
                  <MapPin className="h-3 w-3" />
                  {c.name}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">
              Your private location is never shown publicly.
            </p>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={saving || uploadingAvatar || usernameStatus === "taken"}
          >
            {saving ? "Saving..." : "Start Exploring Dishes"}
          </Button>
        </form>
      </div>
    </div>
  );
}
