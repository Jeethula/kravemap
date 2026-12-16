"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Camera,
  MapPin,
  Mic,
  Square,
  Trash2,
  Star,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Eye,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { VegBadge } from "@/components/brand/VegBadge";
import { toast } from "@/components/ui/Toast";
import {
  generateVideoThumbnail,
  stripExifAndCompressImage,
} from "@/lib/client-media";
import { useLocationStore } from "@/lib/location-store";
import { cn, formatINR } from "@/lib/utils";

interface UploadedMediaItem {
  localId: string;
  type: "IMAGE" | "VIDEO";
  url: string;
  thumbnailUrl?: string | null;
  width?: number;
  height?: number;
  durationSec?: number;
  mimeType: string;
  sizeBytes: number;
  uploadId?: string;
  isCover: boolean;
  uploading?: boolean;
  error?: string;
}

interface SpotOption {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  locality?: string | null;
  latitude: number;
  longitude: number;
}

const REC_TAGS = [
  { slug: "hidden-gem", label: "Hidden Gem" },
  { slug: "yummy", label: "Yummy" },
  { slug: "i-insist", label: "I Insist" },
  { slug: "hyped", label: "Hyped" },
];

const DRAFT_KEY = "kravemap-create-draft-v1";

export default function CreatePostPage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "authenticated" && session?.user && !session.user.username) {
      router.replace("/onboarding");
    }
  }, [status, session, router]);
  const { activeLocation } = useLocationStore();

  const [media, setMedia] = useState<UploadedMediaItem[]>([]);
  const [spotQuery, setSpotQuery] = useState("");
  const [mapLinkInput, setMapLinkInput] = useState("");
  const [resolvingMap, setResolvingMap] = useState(false);
  const [resolvedGeo, setResolvedGeo] = useState<{
    lat: number;
    lng: number;
    address: string;
    locality: string;
    city: string;
    state: string;
  } | null>(null);
  const [realtimeMatches, setRealtimeMatches] = useState<
    Array<SpotOption & { distanceMeters: number }>
  >([]);
  const [quickSpotName, setQuickSpotName] = useState("");
  const [spotResults, setSpotResults] = useState<SpotOption[]>([]);
  const [selectedSpot, setSelectedSpot] = useState<SpotOption | null>(null);
  const [existingDishes, setExistingDishes] = useState<
    Array<{ id: string; name: string; foodCategory: string }>
  >([]);

  const [dishId, setDishId] = useState<string | null>(null);
  const [dishName, setDishName] = useState("");
  const [foodCategory, setFoodCategory] = useState("VEG");
  const [priceInr, setPriceInr] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [thoughts, setThoughts] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Voice note state
  const [recording, setRecording] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceDuration, setVoiceDuration] = useState<number | null>(null);
  const [voiceLanguage, setVoiceLanguage] = useState("Tamil");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);

  // New spot modal
  const [newSpotOpen, setNewSpotOpen] = useState(false);
  const [newSpotName, setNewSpotName] = useState("");
  const [newSpotAddress, setNewSpotAddress] = useState("");
  const [newSpotCity, setNewSpotCity] = useState(activeLocation.city);
  const [newSpotLocality, setNewSpotLocality] = useState("");
  const [newSpotCategory, setNewSpotCategory] = useState("STREET_FOOD_STALL");
  const [newSpotLat, setNewSpotLat] = useState(String(activeLocation.lat));
  const [newSpotLng, setNewSpotLng] = useState(String(activeLocation.lng));
  const [duplicateCandidates, setDuplicateCandidates] = useState<
    Array<{ id: string; name: string; address: string; distanceMeters: number }>
  >([]);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Restore draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.dishName) setDishName(d.dishName);
      if (d.foodCategory) setFoodCategory(d.foodCategory);
      if (d.priceInr) setPriceInr(d.priceInr);
      if (d.specialty) setSpecialty(d.specialty);
      if (d.thoughts) setThoughts(d.thoughts);
      if (Array.isArray(d.selectedTags)) setSelectedTags(d.selectedTags);
    } catch {
      // ignore
    }
  }, []);

  // Persist draft
  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          dishName,
          foodCategory,
          priceInr,
          specialty,
          thoughts,
          selectedTags,
        })
      );
    } catch {
      // ignore
    }
  }, [dishName, foodCategory, priceInr, specialty, thoughts, selectedTags]);

  // Search spots
  useEffect(() => {
    const t = setTimeout(async () => {
      const res = await fetch(
        `/api/spots?q=${encodeURIComponent(spotQuery)}&lat=${activeLocation.lat}&lng=${activeLocation.lng}`
      );
      if (res.ok) {
        const data = await res.json();
        setSpotResults(data.spots || []);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [spotQuery, activeLocation.lat, activeLocation.lng]);

  // Load existing dishes when spot changes
  useEffect(() => {
    if (!selectedSpot) {
      setExistingDishes([]);
      return;
    }
    fetch(`/api/dishes?foodSpotId=${encodeURIComponent(selectedSpot.id)}`)
      .then((r) => r.json())
      .then((d) => setExistingDishes(d.dishes || []))
      .catch(() => {});
  }, [selectedSpot]);

  async function uploadSingleFile(rawFile: File) {
    if (media.length >= 5) {
      toast("Maximum 5 media items per post.", "error");
      return;
    }

    const isVideo = rawFile.type.startsWith("video/");
    const localId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const placeholder: UploadedMediaItem = {
      localId,
      type: isVideo ? "VIDEO" : "IMAGE",
      url: URL.createObjectURL(rawFile),
      mimeType: rawFile.type,
      sizeBytes: rawFile.size,
      isCover: media.length === 0,
      uploading: true,
    };
    setMedia((prev) => [...prev, placeholder]);

    try {
      let fileToUpload = rawFile;
      let width: number | undefined;
      let height: number | undefined;
      let durationSec: number | undefined;
      let thumbnailUrl: string | undefined;

      if (!isVideo) {
        const processed = await stripExifAndCompressImage(rawFile);
        fileToUpload = processed.file;
        width = processed.width;
        height = processed.height;
      } else {
        const vMeta = await generateVideoThumbnail(rawFile);
        durationSec = vMeta.durationSec;
        if (durationSec > 30) {
          throw new Error("Videos must be 30 seconds or shorter.");
        }
        if (vMeta.thumbnailFile) {
          thumbnailUrl = await uploadFileToPresigned(vMeta.thumbnailFile, "IMAGE").then(
            (r) => r.publicUrl
          );
        }
      }

      const uploaded = await uploadFileToPresigned(
        fileToUpload,
        isVideo ? "VIDEO" : "IMAGE"
      );

      setMedia((prev) =>
        prev.map((m) =>
          m.localId === localId
            ? {
                ...m,
                url: uploaded.publicUrl,
                thumbnailUrl,
                width,
                height,
                durationSec,
                uploadId: uploaded.uploadId,
                mimeType: fileToUpload.type,
                sizeBytes: fileToUpload.size,
                uploading: false,
              }
            : m
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      setMedia((prev) =>
        prev.map((m) =>
          m.localId === localId ? { ...m, uploading: false, error: msg } : m
        )
      );
      toast(msg, "error");
    }
  }

  async function uploadFileToPresigned(
    file: File,
    kind: "IMAGE" | "VIDEO" | "AUDIO"
  ) {
    const ext = file.name.split(".").pop() || "bin";
    const presignRes = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        mimeType: file.type,
        sizeBytes: file.size,
        ext,
      }),
    });
    const presign = await presignRes.json();
    if (!presignRes.ok) {
      throw new Error(presign.error || "Could not start upload");
    }

    const putRes = await fetch(presign.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!putRes.ok) {
      throw new Error("Storage upload failed");
    }

    await fetch("/api/uploads/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uploadId: presign.uploadId }),
    });

    return presign as { uploadId: string; publicUrl: string };
  }

  async function startVoiceRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recordStartRef.current = Date.now();
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const duration = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "voice-review.webm", {
          type: "audio/webm",
        });
        try {
          const res = await uploadFileToPresigned(file, "AUDIO");
          setVoiceUrl(res.publicUrl);
          setVoiceDuration(duration);
          toast("Voice note attached!", "success");
        } catch (err) {
          toast(
            err instanceof Error ? err.message : "Voice upload failed",
            "error"
          );
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      toast("Microphone permission denied or unavailable.", "error");
    }
  }

  function stopVoiceRecording() {
    recorderRef.current?.stop();
    setRecording(false);
  }

  async function resolveMapLocation(input: string) {
    if (!input.trim()) return;
    setResolvingMap(true);
    try {
      const res = await fetch("/api/locations/resolve-map-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not resolve map location", "error");
        return;
      }
      setResolvedGeo({
        lat: data.coords.lat,
        lng: data.coords.lng,
        address: data.address,
        locality: data.locality || "",
        city: data.city || activeLocation.city,
        state: data.state || "Tamil Nadu",
      });
      setRealtimeMatches(data.matchedSpots || []);
      setNewSpotLat(String(data.coords.lat));
      setNewSpotLng(String(data.coords.lng));
      setNewSpotAddress(data.address);
      setNewSpotCity(data.city || activeLocation.city);
      setNewSpotLocality(data.locality || "");
      if (data.matchedSpots?.length > 0) {
        toast(`Matched ${data.matchedSpots.length} spot(s) at this location!`, "success");
      } else {
        toast("Location pinned! Type the restaurant/stall name below.", "info");
      }
    } finally {
      setResolvingMap(false);
    }
  }

  async function handleQuickGroupSpot() {
    if (!resolvedGeo || !quickSpotName.trim()) return;
    const res = await fetch("/api/spots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: quickSpotName.trim(),
        address: resolvedGeo.address,
        city: resolvedGeo.city,
        locality: resolvedGeo.locality || null,
        placeCategory: "RESTAURANT",
        latitude: resolvedGeo.lat,
        longitude: resolvedGeo.lng,
        forceCreate: true,
      }),
    });
    const data = await res.json();
    if (res.ok && data.spot) {
      setSelectedSpot(data.spot);
      toast(`Grouped under ${data.spot.name}`, "success");
    } else {
      toast(data.error || "Could not save spot", "error");
    }
  }

  async function handleCreateSpot(forceCreate = false) {
    const res = await fetch("/api/spots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newSpotName,
        address: newSpotAddress,
        city: newSpotCity,
        locality: newSpotLocality || null,
        placeCategory: newSpotCategory,
        latitude: Number(newSpotLat),
        longitude: Number(newSpotLng),
        forceCreate,
      }),
    });
    const data = await res.json();
    if (res.status === 409 && data.code === "POSSIBLE_DUPLICATE") {
      setDuplicateCandidates(data.candidates || []);
      return;
    }
    if (!res.ok) {
      toast(data.error || "Could not create food spot", "error");
      return;
    }
    setSelectedSpot(data.spot);
    setNewSpotOpen(false);
    setDuplicateCandidates([]);
    toast("Food spot added!", "success");
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSpot) {
      toast("Please select or create a food spot.", "error");
      return;
    }
    const readyMedia = media.filter((m) => !m.uploading && !m.error);
    if (readyMedia.length === 0) {
      toast("Please upload at least one photo or video.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foodSpotId: selectedSpot.id,
          dishId,
          dishName: dishName.trim(),
          foodCategory,
          priceInr: priceInr ? Number(priceInr) : null,
          specialty: specialty.trim() || null,
          thoughts: thoughts.trim() || null,
          tagSlugs: selectedTags,
          voiceNoteUrl: voiceUrl,
          voiceNoteDurationSec: voiceDuration,
          voiceNoteLanguage: voiceUrl ? voiceLanguage : null,
          media: readyMedia.map((m) => ({
            type: m.type,
            url: m.url,
            thumbnailUrl: m.thumbnailUrl,
            width: m.width,
            height: m.height,
            durationSec: m.durationSec,
            isCover: m.isCover,
            mimeType: m.mimeType,
            sizeBytes: m.sizeBytes,
            uploadId: m.uploadId,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not publish post", "error");
        return;
      }
      localStorage.removeItem(DRAFT_KEY);
      toast("Dish recommendation published!", "success");
      router.push(`/post/${data.post.id}`);
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "unauthenticated") {
    return (
      <AppShell currentUser={null}>
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-ink">Sign in to post a dish</h1>
          <p className="text-sm text-muted">
            Public visitors can browse all recommendations, while posting
            requires a Google account.
          </p>
          <Link href="/login">
            <Button size="lg">Continue with Google</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink">Post a Dish</h1>
            <p className="text-xs text-muted">
              EXIF GPS metadata is stripped automatically before upload.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>
        </div>

        <form onSubmit={handlePublish} className="space-y-6">
          {/* 1. Media Upload */}
          <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">
                1. Photos or Short Videos ({media.length}/5)
              </h2>
              <span className="font-mono text-[11px] text-muted">
                Images ≤10MB · MP4/WebM ≤30s
              </span>
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                Array.from(e.dataTransfer.files).forEach(uploadSingleFile);
              }}
              className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper/60 px-4 py-6 text-center hover:border-pin cursor-pointer"
            >
              <Camera className="h-7 w-7 text-pin mb-2" />
              <span className="text-sm font-semibold text-ink">
                Tap to select or drag &amp; drop photos/videos
              </span>
              <span className="text-xs text-muted mt-0.5">
                Browser-compatible MP4/WebM supported (no paid transcoding)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"
                multiple
                className="sr-only"
                onChange={(e) => {
                  Array.from(e.target.files || []).forEach(uploadSingleFile);
                  e.target.value = "";
                }}
              />
            </label>

            {media.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {media.map((m, idx) => (
                  <div
                    key={m.localId}
                    className="relative rounded-xl border border-line bg-paper overflow-hidden"
                  >
                    {m.type === "VIDEO" ? (
                      <video
                        src={m.url}
                        className="aspect-square w-full object-cover"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.url}
                        alt="Upload preview"
                        className="aspect-square w-full object-cover"
                      />
                    )}
                    {m.uploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-mono text-white">
                        Uploading…
                      </div>
                    )}
                    {m.error && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-danger/80 p-2 text-center text-[11px] text-white">
                        <AlertCircle className="h-4 w-4 mb-1" />
                        {m.error}
                      </div>
                    )}
                    <div className="flex items-center justify-between bg-card px-2 py-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setMedia((prev) =>
                            prev.map((x) => ({
                              ...x,
                              isCover: x.localId === m.localId,
                            }))
                          )
                        }
                        className={cn(
                          "inline-flex items-center gap-1 font-mono text-[10px] cursor-pointer",
                          m.isCover ? "text-turmeric font-bold" : "text-muted"
                        )}
                      >
                        <Star className="h-3 w-3" />
                        {m.isCover ? "Cover" : "Set cover"}
                      </button>
                      <div className="flex items-center gap-1">
                        {idx > 0 && (
                          <button
                            type="button"
                            aria-label="Move up"
                            onClick={() => {
                              const next = [...media];
                              [next[idx - 1], next[idx]] = [
                                next[idx]!,
                                next[idx - 1]!,
                              ];
                              setMedia(next);
                            }}
                            className="p-0.5 text-muted hover:text-ink cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {idx < media.length - 1 && (
                          <button
                            type="button"
                            aria-label="Move down"
                            onClick={() => {
                              const next = [...media];
                              [next[idx + 1], next[idx]] = [
                                next[idx]!,
                                next[idx + 1]!,
                              ];
                              setMedia(next);
                            }}
                            className="p-0.5 text-muted hover:text-ink cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Remove media"
                          onClick={() =>
                            setMedia((prev) =>
                              prev.filter((x) => x.localId !== m.localId)
                            )
                          }
                          className="p-0.5 text-danger cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Food Spot Selection */}
          <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">2. Food Spot *</h2>
              <button
                type="button"
                onClick={() => setNewSpotOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-pin hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add missing spot
              </button>
            </div>

            {selectedSpot ? (
              <div className="flex items-center justify-between rounded-xl border border-pin/40 bg-pin-soft/50 p-3">
                <div>
                  <p className="text-sm font-bold text-ink">{selectedSpot.name}</p>
                  <p className="text-xs text-muted">{selectedSpot.address}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedSpot(null)}
                >
                  Change
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Share Maps Location / GPS First */}
                <div className="rounded-xl border border-line bg-paper p-3 space-y-2.5">
                  <p className="text-xs font-semibold text-ink">
                    Share a Google/Apple Maps link or use GPS to match spots in real time:
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={mapLinkInput}
                      onChange={(e) => setMapLinkInput(e.target.value)}
                      placeholder="Paste Maps link or lat, lng..."
                      className="flex-1 rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={resolvingMap}
                      onClick={() => resolveMapLocation(mapLinkInput)}
                    >
                      {resolvingMap ? "Matching…" : "Match"}
                    </Button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!navigator.geolocation) return;
                      navigator.geolocation.getCurrentPosition((pos) => {
                        resolveMapLocation(
                          `${pos.coords.latitude}, ${pos.coords.longitude}`
                        );
                      });
                    }}
                    className="text-xs font-medium text-grape hover:underline cursor-pointer"
                  >
                    Or use current GPS coordinates
                  </button>

                  {resolvedGeo && (
                    <div className="space-y-2 border-t border-line pt-2.5">
                      {realtimeMatches.length > 0 && (
                        <div className="space-y-1">
                          <p className="font-mono text-[10px] uppercase text-grape">
                            Matched Spots at this Location
                          </p>
                          {realtimeMatches.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setSelectedSpot(m)}
                              className="flex w-full items-center justify-between rounded-lg border border-grape/40 bg-pin-soft/50 px-3 py-2 text-left text-xs cursor-pointer"
                            >
                              <span className="font-bold text-ink">{m.name}</span>
                              <span className="font-mono text-muted">
                                {m.distanceMeters}m away · Select
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={quickSpotName}
                          onChange={(e) => setQuickSpotName(e.target.value)}
                          placeholder="Type restaurant / stall name to group..."
                          className="flex-1 rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink"
                        />
                        <Button size="sm" onClick={handleQuickGroupSpot}>
                          Use Name
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <input
                  type="search"
                  value={spotQuery}
                  onChange={(e) => setSpotQuery(e.target.value)}
                  placeholder="Or search existing restaurant, street cart, or tea shop..."
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-pin focus:outline-none"
                />
                <div className="max-h-48 overflow-y-auto space-y-1.5">
                  {spotResults.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSpot(s)}
                      className="flex w-full items-start gap-2.5 rounded-xl border border-line bg-paper px-3 py-2 text-left hover:border-pin cursor-pointer"
                    >
                      <MapPin className="h-4 w-4 shrink-0 text-pin mt-0.5" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {s.name}
                        </p>
                        <p className="truncate text-xs text-muted">{s.address}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 3. Dish Details */}
          <section className="rounded-2xl border border-line bg-card p-4 space-y-4">
            <h2 className="text-sm font-bold text-ink">3. Dish Details</h2>

            {existingDishes.length > 0 && (
              <div>
                <p className="mb-1.5 font-mono text-[11px] uppercase text-muted">
                  Existing dishes at this spot (tap to reuse)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {existingDishes.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setDishId(d.id);
                        setDishName(d.name);
                        setFoodCategory(d.foodCategory);
                      }}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
                        dishId === d.id
                          ? "bg-grape text-paper"
                          : "border border-line bg-paper text-ink"
                      )}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={dishName}
                onChange={(e) => {
                  setDishName(e.target.value);
                  setDishId(null);
                }}
                placeholder="e.g. Madurai Bun Parotta"
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-pin focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1.5">
                Food Category *
              </label>
              <div className="flex flex-wrap gap-2">
                {["VEG", "NON_VEG", "EGG", "VEGAN", "UNKNOWN"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFoodCategory(cat)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer",
                      foodCategory === cat
                        ? "bg-pin-soft text-grape border border-pin/40 font-semibold"
                        : "border border-line bg-paper text-ink"
                    )}
                  >
                    <VegBadge category={cat} showLabel />
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-muted mb-1">
                  Price in INR (optional)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={priceInr}
                  onChange={(e) => setPriceInr(e.target.value)}
                  placeholder="e.g. 90"
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-muted mb-1">
                  What makes it special (optional)
                </label>
                <input
                  type="text"
                  maxLength={280}
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Crispy layers, peppery salna..."
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1">
                Your Thoughts (optional)
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={thoughts}
                onChange={(e) => setThoughts(e.target.value)}
                placeholder="Best time to visit, spice level, what to pair it with..."
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink"
              />
            </div>

            {/* Recommendation Tags */}
            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1.5">
                Community Vibe Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {REC_TAGS.map((t) => {
                  const active = selectedTags.includes(t.slug);
                  return (
                    <button
                      key={t.slug}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) =>
                          active
                            ? prev.filter((x) => x !== t.slug)
                            : [...prev, t.slug]
                        )
                      }
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
                        active
                          ? "bg-turmeric text-[#1E1724]"
                          : "border border-line bg-paper text-ink"
                      )}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Voice Note */}
            <div className="rounded-xl border border-line bg-paper p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Voice-note review (optional)
                </span>
                <select
                  value={voiceLanguage}
                  onChange={(e) => setVoiceLanguage(e.target.value)}
                  className="rounded-lg border border-line bg-card px-2 py-1 text-xs"
                >
                  <option value="Tamil">Tamil</option>
                  <option value="English">English</option>
                  <option value="Malayalam">Malayalam</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Kannada">Kannada</option>
                </select>
              </div>
              {voiceUrl ? (
                <div className="flex items-center gap-2">
                  <audio controls src={voiceUrl} className="h-8 flex-1" />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setVoiceUrl(null);
                      setVoiceDuration(null);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant={recording ? "danger" : "secondary"}
                  onClick={recording ? stopVoiceRecording : startVoiceRecording}
                >
                  {recording ? (
                    <>
                      <Square className="h-3.5 w-3.5" /> Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" /> Record Voice Note
                    </>
                  )}
                </Button>
              )}
            </div>
          </section>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? "Publishing..." : "Publish Dish Recommendation"}
          </Button>
        </form>

        {/* Add Missing Food Spot Modal */}
        <Dialog
          open={newSpotOpen}
          onClose={() => setNewSpotOpen(false)}
          title="Add Missing Food Spot"
          description="Pin a street cart, tea shop, mess, or restaurant."
        >
          <div className="space-y-3">
            {duplicateCandidates.length > 0 && (
              <div className="rounded-xl border border-turmeric bg-turmeric/15 p-3 text-xs space-y-2">
                <p className="font-bold text-ink">
                  Possible duplicate spot found nearby:
                </p>
                {duplicateCandidates.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-card p-2"
                  >
                    <div>
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-muted">
                        {c.address} ({c.distanceMeters}m away)
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedSpot({
                          id: c.id,
                          name: c.name,
                          slug: "",
                          address: c.address,
                          city: newSpotCity,
                          latitude: Number(newSpotLat),
                          longitude: Number(newSpotLng),
                        });
                        setNewSpotOpen(false);
                        setDuplicateCandidates([]);
                      }}
                    >
                      Use this
                    </Button>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCreateSpot(true)}
                >
                  It&apos;s a different branch/place — Create anyway
                </Button>
              </div>
            )}

            <input
              type="text"
              value={newSpotName}
              onChange={(e) => setNewSpotName(e.target.value)}
              placeholder="Spot name (e.g. Race Course Night Cart)"
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />
            <select
              value={newSpotCategory}
              onChange={(e) => setNewSpotCategory(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            >
              <option value="STREET_FOOD_STALL">Street Food Stall</option>
              <option value="FOOD_CART">Food Cart</option>
              <option value="TEA_SHOP">Tea Shop</option>
              <option value="RESTAURANT">Restaurant</option>
              <option value="MESS">Mess</option>
              <option value="BAKERY">Bakery</option>
              <option value="CAFE">Cafe</option>
              <option value="FOOD_TRUCK">Food Truck</option>
              <option value="OTHER">Other</option>
            </select>
            <input
              type="text"
              value={newSpotAddress}
              onChange={(e) => setNewSpotAddress(e.target.value)}
              placeholder="Street / landmark address"
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newSpotLocality}
                onChange={(e) => setNewSpotLocality(e.target.value)}
                placeholder="Locality (e.g. RS Puram)"
                className="rounded-xl border border-line bg-paper px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={newSpotCity}
                onChange={(e) => setNewSpotCity(e.target.value)}
                placeholder="City"
                className="rounded-xl border border-line bg-paper px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                value={newSpotLat}
                onChange={(e) => setNewSpotLat(e.target.value)}
                placeholder="Latitude"
                className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-mono"
              />
              <input
                type="number"
                step="any"
                value={newSpotLng}
                onChange={(e) => setNewSpotLng(e.target.value)}
                placeholder="Longitude"
                className="rounded-xl border border-line bg-paper px-3 py-2 text-xs font-mono"
              />
            </div>
            <Button className="w-full" onClick={() => handleCreateSpot(false)}>
              Save Food Spot
            </Button>
          </div>
        </Dialog>

        {/* Preview Modal */}
        <Dialog
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title="Post Preview"
        >
          <div className="space-y-3">
            {media[0] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={media[0].url}
                alt="Preview"
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
            )}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <VegBadge category={foodCategory} />
                <span className="font-bold text-ink">
                  {dishName || "Dish name"}
                </span>
              </div>
              {priceInr && (
                <span className="font-mono text-xs font-bold">
                  {formatINR(Number(priceInr))}
                </span>
              )}
            </div>
            <p className="text-xs text-grape font-medium">
              {selectedSpot?.name || "No spot selected"}
            </p>
            {specialty && <p className="text-xs text-muted">{specialty}</p>}
            {thoughts && <p className="text-sm text-ink">{thoughts}</p>}
          </div>
        </Dialog>
      </div>
    </AppShell>
  );
}
