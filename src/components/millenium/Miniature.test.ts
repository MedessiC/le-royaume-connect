import { expect, it } from "vitest";
import { imagesDe } from "./Miniature";

it("préfère l'image choisie, puis celle de la vidéo", () => {
  expect(imagesDe({ cover_image_url: "https://a/x.jpg", video_url: "https://youtu.be/dQw4w9WgXcQ" })).toEqual([
    "https://a/x.jpg", "https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  ]);
});
it("allège Cloudinary et garde l'original en secours", () => {
  const u = "https://res.cloudinary.com/n/image/upload/v1/a.jpg";
  expect(imagesDe({ cover_image_url: u })).toEqual(["https://res.cloudinary.com/n/image/upload/f_auto,q_auto,c_limit,w_640/v1/a.jpg", u]);
});
it("n'invente rien sans image", () => expect(imagesDe({})).toEqual([]));
