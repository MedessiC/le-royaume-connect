const FALLBACK_VIDEO_POSTER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 675'%3E%3Cdefs%3E%3ClinearGradient id='c' x2='0' y2='1'%3E%3Cstop stop-color='%230b1036'/%3E%3Cstop offset='1' stop-color='%235b2f6e'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1200' height='675' fill='url(%23c)'/%3E%3Ccircle cx='600' cy='520' r='280' fill='%23ffb13d'/%3E%3Cpath d='M0 560c200-50 360 0 600-14s380-40 600 10v119H0z' fill='%2305060f'/%3E%3C/svg%3E";

// Hostname de la pull zone CDN Bunny Stream (PAS video.bunnycdn.com, qui est l'API de gestion
// et nécessite une AccessKey — inaccessible en <img src> public, d'où les 404).
// À récupérer dans : Bunny Dashboard → Stream → ta bibliothèque → onglet "API" → "CDN Hostname"
// ex: "vz-a1b2c3d4-e5f.b-cdn.net"
const BUNNY_CDN_HOSTNAME = import.meta.env.VITE_PUBLIC_BUNNY_CDN_HOSTNAME ?? "";

const YOUTUBE_ID_PATTERNS = [
  /(?:https?:\/\/)?(?:www\.)?(?:youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/live\/|youtube\.com\/embed\/|youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/i,
  /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?[^#\s]*v=([A-Za-z0-9_-]{11})/i,
];

export const getYouTubeVideoId = (url: string | null | undefined): string | null => {
  if (!url) return null;

  for (const pattern of YOUTUBE_ID_PATTERNS) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
  }

  return null;
};

export const getVideoEmbedUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;

  const youtubeId = getYouTubeVideoId(url);
  if (youtubeId) {
    return `https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1`;
  }

  const bunnyMatch = url.match(/(?:iframe\.mediadelivery\.net|player\.mediadelivery\.net)\/(?:embed|play)\/(\d+)\/([a-f0-9-]+)/i);
  if (bunnyMatch) {
    return `https://iframe.mediadelivery.net/embed/${bunnyMatch[1]}/${bunnyMatch[2]}`;
  }

  return null;
};

export const getBunnyVideoIds = (url: string | null | undefined): { libraryId: string; videoId: string } | null => {
  if (!url) return null;
  const match = url.match(/(?:iframe\.mediadelivery\.net|player\.mediadelivery\.net)\/(?:embed|play)\/(\d+)\/([a-f0-9-]+)/i);
  if (!match) return null;
  return { libraryId: match[1], videoId: match[2] };
};

// Thumbnail public servi par la pull zone CDN — nécessite BUNNY_CDN_HOSTNAME configuré.
// libraryId n'est pas utilisé dans l'URL car la pull zone est déjà spécifique à une bibliothèque,
// mais on le garde en paramètre pour la lisibilité de l'appelant et une éventuelle évolution multi-lib.
export const getBunnyThumbnailUrl = (libraryId: string, videoId: string): string | null => {
  if (!BUNNY_CDN_HOSTNAME) return null;
  return `https://${BUNNY_CDN_HOSTNAME}/${videoId}/thumbnail.jpg`;
};

// Endpoint de l'API de gestion Bunny — utile uniquement pour des appels serveur authentifiés
// (jamais pour un <img src> côté client, contrairement à getBunnyThumbnailUrl).
export const getBunnyDownloadUrl = (url: string | null | undefined): string | null => {
  const bunny = getBunnyVideoIds(url);
  if (bunny) {
    return `https://video.bunnycdn.com/library/${bunny.libraryId}/${bunny.videoId}`;
  }
  return null;
};

export const isBunnyVideoUrl = (url: string | null | undefined): boolean =>
  Boolean(getBunnyVideoIds(url));

export const isPlayableVideoUrl = (url: string | null | undefined): boolean => {
  const trimmed = url?.trim();
  if (!trimmed) return false;
  if (isEmbedVideoUrl(trimmed)) return true;
  return /\.(mp4|webm|ogg|ogv|mov)(\?|#|$)/i.test(trimmed.split("?")[0]);
};

export type VideoSource = "youtube" | "bunny" | "native" | null;

export const getVideoSource = (url: string | null | undefined): VideoSource => {
  if (!url?.trim()) return null;
  if (getYouTubeVideoId(url)) return "youtube";
  if (getBunnyVideoIds(url)) return "bunny";
  if (isPlayableVideoUrl(url)) return "native";
  return null;
};

export const isEmbedVideoUrl = (url: string | null | undefined): boolean =>
  Boolean(url && getVideoEmbedUrl(url));

export const isNativeVideoUrl = (url: string | null | undefined): boolean =>
  Boolean(url && !getVideoEmbedUrl(url));

export const getVideoDownloadUrl = (url: string | null | undefined): string | null => {
  const bunnyUrl = getBunnyDownloadUrl(url);
  if (bunnyUrl) return bunnyUrl;
  return isNativeVideoUrl(url) ? url : null;
};

export const getVideoPosterCandidates = (
  url: string | null | undefined,
  poster?: string | null,
): string[] => {
  if (poster) return [poster];

  const youtubeId = getYouTubeVideoId(url);
  if (youtubeId) {
    return [`https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`];
  }

  const bunny = getBunnyVideoIds(url);
  if (bunny) {
    const thumbnailUrl = getBunnyThumbnailUrl(bunny.libraryId, bunny.videoId);
    // Si BUNNY_CDN_HOSTNAME n'est pas configuré, thumbnailUrl est null :
    // on évite de générer une requête vouée au 404 et on part direct sur le fallback.
    return thumbnailUrl ? [thumbnailUrl, FALLBACK_VIDEO_POSTER] : [FALLBACK_VIDEO_POSTER];
  }

  return [];
};

export const getVideoPosterUrl = (
  url: string | null | undefined,
  poster?: string | null,
): string | null => {
  const candidates = getVideoPosterCandidates(url, poster);
  return candidates[0] ?? null;
};

const getVideoMimeType = (url: string) => {
  const extension = url.split("?")[0].split(".").pop()?.toLowerCase();
  switch (extension) {
    case "mp4":
      return "video/mp4";
    case "webm":
      return "video/webm";
    case "ogg":
    case "ogv":
      return "video/ogg";
    case "mov":
      return "video/quicktime";
    default:
      return "video/mp4";
  }
};

export const getOgVideoUrl = (url: string) => getVideoEmbedUrl(url) || url;

export const getOgVideoType = (url: string) =>
  getVideoEmbedUrl(url) ? "text/html" : getVideoMimeType(url);

export const formatVideoTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
};