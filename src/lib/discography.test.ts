import { describe, expect, it } from "vitest";
import {
  formatTrackDuration,
  getReleaseTypeLabel,
  getTrackPath,
  parseDurationToSeconds,
  slugifyTrackTitle,
  toAudioTrack,
  type DiscographyTrack,
} from "./discography";

const sampleTrack: DiscographyTrack = {
  id: "abc-123",
  title: "Hymne du Règne Millénaire",
  slug: "hymne-du-regne-millenaire",
  artist_name: "ZOVIZO",
  release_type: "hymne",
  album_name: "Chants de Sion",
  track_number: 1,
  release_year: 2025,
  duration_seconds: 282,
  theme: "Royauté",
  description: "Chant officiel",
  lyrics: "Couplet 1...",
  cover_image_url: "https://example.com/cover.jpg",
  audio_url: "https://example.com/song.mp3",
  video_url: null,
  youtube_url: null,
  spotify_url: null,
  apple_music_url: null,
  audiomack_url: null,
  is_featured: true,
  is_published: true,
  order_index: 0,
  plays_count: 10,
  created_at: "2026-12-23T00:00:00Z",
  updated_at: "2026-12-23T00:00:00Z",
  created_by: null,
};

describe("discography helpers", () => {
  it("formats durations cleanly", () => {
    expect(formatTrackDuration(282)).toBe("04:42");
    expect(formatTrackDuration(65)).toBe("01:05");
    expect(formatTrackDuration(null)).toBe("—");
    expect(formatTrackDuration(0)).toBe("—");
  });

  it("parses mm:ss, hh:mm:ss, and numeric durations", () => {
    expect(parseDurationToSeconds("04:42")).toBe(282);
    expect(parseDurationToSeconds("1:02:05")).toBe(3725);
    expect(parseDurationToSeconds("180")).toBe(180);
    expect(parseDurationToSeconds("invalid")).toBeNull();
    expect(parseDurationToSeconds("")).toBeNull();
  });

  it("slugifies French accented titles", () => {
    expect(slugifyTrackTitle("Hymne du Règne Millénaire !")).toBe("hymne-du-regne-millenaire");
  });

  it("builds track path and audio player mapping", () => {
    expect(getTrackPath(sampleTrack)).toBe("/discographie?track=hymne-du-regne-millenaire");
    expect(getReleaseTypeLabel("cantique")).toBe("Cantique");

    const audio = toAudioTrack(sampleTrack);
    expect(audio.title).toBe("Hymne du Règne Millénaire");
    expect(audio.audioUrl).toBe("https://example.com/song.mp3");
    expect(audio.subtitle).toBe("ZOVIZO · Hymne · 2025");
    expect(audio.href).toBe("/discographie?track=hymne-du-regne-millenaire");
  });
});
