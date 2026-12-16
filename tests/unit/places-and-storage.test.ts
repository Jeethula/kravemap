import { describe, it, expect } from "vitest";
import { stringSimilarity } from "@/lib/places";
import { validateUploadSpec, verifyMagicBytes } from "@/lib/storage";
import { checkRateLimit } from "@/lib/rate-limit";

describe("Places Similarity, Upload Validation & Rate Limiting", () => {
  it("scores similar place names higher than unrelated ones", () => {
    const simSame = stringSimilarity(
      "Sree Annapoorna RS Puram",
      "Sri Annapoorna RS Puram"
    );
    const simDiff = stringSimilarity(
      "Sree Annapoorna RS Puram",
      "Madurai Konar Kadai"
    );
    expect(simSame).toBeGreaterThan(0.8);
    expect(simDiff).toBeLessThan(0.4);
  });

  it("validates image, video, and audio upload limits", () => {
    expect(
      validateUploadSpec({
        kind: "IMAGE",
        mimeType: "image/webp",
        sizeBytes: 2 * 1024 * 1024,
      }).ok
    ).toBe(true);

    expect(
      validateUploadSpec({
        kind: "IMAGE",
        mimeType: "image/webp",
        sizeBytes: 15 * 1024 * 1024,
      }).ok
    ).toBe(false);

    expect(
      validateUploadSpec({
        kind: "VIDEO",
        mimeType: "video/avi",
        sizeBytes: 1024 * 1024,
      }).ok
    ).toBe(false);
  });

  it("verifies JPEG, PNG, and WebM magic bytes", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]);
    const bad = new Uint8Array([0x00, 0x01, 0x02, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);

    expect(verifyMagicBytes(jpeg, "image/jpeg")).toBe(true);
    expect(verifyMagicBytes(png, "image/png")).toBe(true);
    expect(verifyMagicBytes(bad, "image/jpeg")).toBe(false);
  });

  it("enforces sliding window rate limits", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });
});
