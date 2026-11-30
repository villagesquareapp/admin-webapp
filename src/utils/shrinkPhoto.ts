// Uploads go through a server action, and Vercel caps request bodies at
// 4.5 MB, so one file is sent per request and big photos are re-encoded.
export const UPLOAD_LIMIT_BYTES = 4 * 1024 * 1024;

const SENT_AS_IS = ["image/jpeg", "image/png", "image/webp"];

// A JPEG small enough to upload, or the photo itself when it already is.
// Formats the API refuses (HEIC on Safari) come out as JPEG too. Null when
// the browser can't read the photo.
export async function shrinkPhoto(file: File, maxEdge = 2560): Promise<File | null> {
  if (SENT_AS_IS.includes(file.type) && file.size <= UPLOAD_LIMIT_BYTES) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.9, 0.8, 0.7, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= UPLOAD_LIMIT_BYTES) {
      return new File([blob], `${file.name.replace(/\.[^.]+$/, "") || "photo"}.jpg`, { type: "image/jpeg" });
    }
  }
  return null;
}
