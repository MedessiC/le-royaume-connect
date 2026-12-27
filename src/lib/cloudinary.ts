type CloudinaryUploadResult = {
  secure_url: string;
  public_id: string;
  resource_type: string;
};

const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined) || "ngayzyyz";
const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined) || "lrm-zovizo";

export const isCloudinaryConfigured = Boolean(cloudName && uploadPreset);

const AUDIO_EXTENSIONS = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba|amr)$/i;
const VIDEO_EXTENSIONS = /\.(mp4|mov|webm|mkv|m4v|ogv|avi)$/i;
const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif|avif|svg|bmp|heic|heif)$/i;
const MAX_CLOUDINARY_IMAGE_BYTES = 9.5 * 1024 * 1024; // Cloudinary unsigned image limit is 10 MB

/**
 * Cloudinary does NOT expose an `/audio/upload` endpoint (it returns HTTP 404 without CORS
 * headers, which Safari/iOS surfaces as `TypeError: Load failed`).
 * Audio files MUST be uploaded to `/video/upload` (or `/auto/upload`).
 */
export function resolveCloudinaryResourceType(file: Pick<File, "type" | "name">): "image" | "video" | "auto" {
  const mime = (file.type || "").toLowerCase();
  const name = (file.name || "").toLowerCase();

  if (mime.startsWith("video/") || mime.startsWith("audio/")) {
    return "video";
  }
  if (VIDEO_EXTENSIONS.test(name) || AUDIO_EXTENSIONS.test(name)) {
    return "video";
  }
  if (mime.startsWith("image/") || IMAGE_EXTENSIONS.test(name)) {
    return "image";
  }
  return "auto";
}

async function compressOversizedImageIfNeeded(file: File): Promise<File> {
  if (file.size <= MAX_CLOUDINARY_IMAGE_BYTES) return file;
  if (typeof document === "undefined" || typeof createImageBitmap === "undefined") return file;

  const resourceType = resolveCloudinaryResourceType(file);
  if (resourceType !== "image") return file;

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 2400;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close?.();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.86)
    );
    if (!blob || blob.size >= file.size) return file;

    const cleanBase = (file.name || "image").replace(/\.[^.]+$/, "");
    return new File([blob], `${cleanBase}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export async function uploadToCloudinary(file: File, folder: string, chunked = false) {
  if (!isCloudinaryConfigured || !cloudName || !uploadPreset) {
    throw new Error(
      "Cloudinary n'est pas configuré. Ajoutez VITE_CLOUDINARY_CLOUD_NAME et VITE_CLOUDINARY_UPLOAD_PRESET."
    );
  }

  const preparedFile = await compressOversizedImageIfNeeded(file);
  const resourceType = resolveCloudinaryResourceType(preparedFile);

  if (resourceType === "image" && preparedFile.size > 10 * 1024 * 1024) {
    throw new Error("Image trop lourde (max 10 Mo). Veuillez choisir une image plus légère.");
  }

  const formData = new FormData();
  formData.append("file", preparedFile);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", folder);
  if (chunked) {
    formData.append("chunk_size", "20000000");
  }

  let response: Response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: "POST",
        body: formData,
      }
    );
  } catch (err: any) {
    const rawMsg = err?.message || "";
    if (/load failed|failed to fetch|networkerror/i.test(rawMsg)) {
      throw new Error(
        "Connexion interrompue pendant le téléversement. Vérifiez votre connexion internet ou la taille du fichier puis réessayez."
      );
    }
    throw err;
  }

  if (!response.ok) {
    let message = "";
    try {
      const errJson = await response.json();
      message = errJson?.error?.message || "";
    } catch {
      message = await response.text().catch(() => "");
    }
    throw new Error(`Échec d'upload Cloudinary (${response.status}): ${message || response.statusText}`);
  }

  const data = (await response.json()) as CloudinaryUploadResult;
  return data.secure_url;
}
