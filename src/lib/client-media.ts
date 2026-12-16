"use client";

/**
 * Compress an image client-side and strip all EXIF metadata (including GPS coordinates)
 * by drawing onto an offscreen canvas and exporting as WebP/JPEG.
 */
export async function stripExifAndCompressImage(
  file: File,
  maxDimension = 1600,
  quality = 0.84
): Promise<{ file: File; width: number; height: number }> {
  if (!file.type.startsWith("image/")) {
    return { file, width: 0, height: 0 };
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return { file, width: bitmap.width, height: bitmap.height };
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const targetType = file.type === "image/png" ? "image/png" : "image/webp";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, targetType, quality)
  );

  if (!blob) {
    return { file, width, height };
  }

  const ext = targetType === "image/png" ? "png" : "webp";
  const cleanName = file.name.replace(/\.[^.]+$/, "") + `.${ext}`;
  return {
    file: new File([blob], cleanName, { type: targetType }),
    width,
    height,
  };
}

/**
 * Generate a JPEG thumbnail from the first frame of a browser-playable video.
 */
export async function generateVideoThumbnail(
  file: File
): Promise<{ thumbnailFile: File | null; durationSec: number }> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const url = URL.createObjectURL(file);
    video.src = url;

    const cleanup = () => URL.revokeObjectURL(url);

    video.onloadedmetadata = () => {
      const durationSec = Math.round(video.duration || 0);
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
      video.onseeked = () => {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          cleanup();
          resolve({ thumbnailFile: null, durationSec });
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            cleanup();
            if (!blob) {
              resolve({ thumbnailFile: null, durationSec });
              return;
            }
            resolve({
              thumbnailFile: new File([blob], "thumb.jpg", {
                type: "image/jpeg",
              }),
              durationSec,
            });
          },
          "image/jpeg",
          0.8
        );
      };
    };

    video.onerror = () => {
      cleanup();
      resolve({ thumbnailFile: null, durationSec: 0 });
    };
  });
}
