import { describe, expect, it } from "vitest";
import { getVideoPosterCandidates } from "./video";

describe("getVideoPosterCandidates", () => {
  it("returns the explicit poster first", () => {
    expect(getVideoPosterCandidates("https://example.com/video.mp4", "https://cdn.example.com/poster.jpg")).toEqual([
      "https://cdn.example.com/poster.jpg",
    ]);
  });

  it("builds bunny poster candidates from the video URL", () => {
    const candidates = getVideoPosterCandidates("https://iframe.mediadelivery.net/play/123/abcd-1234");
    expect(candidates.length).toBeGreaterThanOrEqual(1);
    expect(candidates[candidates.length - 1]).toMatch(/^data:image\/svg\+xml/);
    if (import.meta.env.VITE_PUBLIC_BUNNY_CDN_HOSTNAME) {
      expect(candidates[0]).toBe(
        `https://${import.meta.env.VITE_PUBLIC_BUNNY_CDN_HOSTNAME}/abcd-1234/thumbnail.jpg`,
      );
    }
  });
});
