import { describe, expect, it } from "vitest";
import { resolveCloudinaryResourceType } from "./cloudinary";

describe("resolveCloudinaryResourceType", () => {
  it("routes audio MIME types to video (Cloudinary has no /audio/upload endpoint)", () => {
    expect(resolveCloudinaryResourceType({ type: "audio/mpeg", name: "chant.mp3" })).toBe("video");
    expect(resolveCloudinaryResourceType({ type: "audio/mp4", name: "memo.m4a" })).toBe("video");
    expect(resolveCloudinaryResourceType({ type: "audio/wav", name: "audio.wav" })).toBe("video");
    expect(resolveCloudinaryResourceType({ type: "audio/webm", name: "audio-recording.webm" })).toBe("video");
  });

  it("detects audio/video by extension even when browser leaves file.type empty", () => {
    expect(resolveCloudinaryResourceType({ type: "", name: "sermon.mp3" })).toBe("video");
    expect(resolveCloudinaryResourceType({ type: "", name: "voix.m4a" })).toBe("video");
    expect(resolveCloudinaryResourceType({ type: "", name: "clip.mov" })).toBe("video");
  });

  it("routes images to image and unknown binaries to auto", () => {
    expect(resolveCloudinaryResourceType({ type: "image/jpeg", name: "cover.jpg" })).toBe("image");
    expect(resolveCloudinaryResourceType({ type: "", name: "cover.webp" })).toBe("image");
    expect(resolveCloudinaryResourceType({ type: "", name: "archive.bin" })).toBe("auto");
  });
});
