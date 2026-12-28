import type { Database } from "@/integrations/supabase/types";
import type { AudioTrack } from "@/context/AudioPlayerContext";
import { supabase } from "@/integrations/supabase/client";
import { lienTelechargement, nomDeFichier } from "@/lib/telechargement";

export type DiscographyTrack = Database["public"]["Tables"]["discography_tracks"]["Row"];
export type DiscographyTrackInsert = Database["public"]["Tables"]["discography_tracks"]["Insert"];

export type ReleaseType = "single" | "ep" | "album" | "cantique" | "hymne";

export const RELEASE_TYPE_OPTIONS: { value: ReleaseType; label: string }[] = [
  { value: "single", label: "Single" },
  { value: "cantique", label: "Cantique" },
  { value: "hymne", label: "Hymne" },
  { value: "ep", label: "EP" },
  { value: "album", label: "Album" },
];

export const RELEASE_TYPE_LABELS: Record<string, string> = {
  single: "Single",
  ep: "EP",
  album: "Album",
  cantique: "Cantique",
  hymne: "Hymne",
};

export function getReleaseTypeLabel(releaseType: string): string {
  return RELEASE_TYPE_LABELS[releaseType] || releaseType;
}

export function formatTrackDuration(seconds?: number | null): string {
  if (seconds == null || Number.isNaN(seconds) || seconds <= 0) return "—";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function parseDurationToSeconds(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const secs = Number.parseInt(trimmed, 10);
    return Number.isFinite(secs) && secs >= 0 ? secs : null;
  }

  const parts = trimmed.split(":").map((p) => Number.parseInt(p.trim(), 10));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return null;
}

export function slugifyTrackTitle(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getTrackPath(track: Pick<DiscographyTrack, "id" | "slug">): string {
  return `/discographie?track=${encodeURIComponent(track.slug || track.id)}`;
}

export function getTrackDownloadUrl(track: Pick<DiscographyTrack, "title" | "artist_name" | "audio_url">): string | null {
  return lienTelechargement(track.audio_url, nomDeFichier(track.artist_name || "ZOVIZO", track.title));
}

export function recordTrackPlay(trackId: string): void {
  supabase
    .rpc("increment_track_play_count", { track_id: trackId })
    .then(({ error }) => {
      if (error) {
        console.debug("Play count update skipped:", error.message);
      }
    });
}

export function toAudioTrack(track: DiscographyTrack): AudioTrack {
  const typeLabel = getReleaseTypeLabel(track.release_type);
  const metaParts = [track.artist_name || "ZOVIZO", typeLabel];
  if (track.release_year) metaParts.push(String(track.release_year));

  return {
    id: track.id,
    slug: track.slug,
    title: track.title,
    authorName: track.artist_name || "ZOVIZO",
    subtitle: metaParts.join(", "),
    audioUrl: track.audio_url || "",
    downloadUrl: getTrackDownloadUrl(track),
    coverUrl: track.cover_image_url,
    href: getTrackPath(track),
    onStartPlay: () => recordTrackPlay(track.id),
  };
}
