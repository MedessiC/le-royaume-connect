import { describe, expect, it } from "vitest";
import { nettoyerHtml } from "./html";
import { normalizeExternalUrl } from "./url";

describe("contenu sûr", () => {
  it("retire ce qui exécute du code", () => {
    const h = nettoyerHtml(`<p onclick=alert(1)>a</p><img src=x onerror='alert(1)'><a href="javascript:alert(1)">b</a><script>alert(1)</script><svg onload=alert(1)></svg><iframe src="javascript:alert(1)"></iframe>`);
    expect(h).not.toMatch(/onclick|onerror|onload|javascript:|<script|<iframe/i);
    expect(h).toContain("<p>a</p>");
  });
  it("garde la mise en forme et les vidéos", () => {
    const h = nettoyerHtml(`<h2 style="text-align:center">T</h2><p><strong>g</strong> <mark data-color="#fff">m</mark></p><div data-youtube-video><iframe src="https://www.youtube.com/embed/abc" allowfullscreen></iframe></div><img src="https://res.cloudinary.com/x.jpg"><table><tbody><tr><td colspan="2">c</td></tr></tbody></table>`);
    expect(h).toMatch(/<h2 style="text-align: ?center;?">/);
    for (const m of ["<strong>g</strong>", "<mark", "data-youtube-video", "https://www.youtube.com/embed/abc", "allowfullscreen", "<img", 'colspan="2"']) expect(h).toContain(m);
  });
  it("refuse les liens dangereux", () => {
    expect(normalizeExternalUrl("JavaScript:alert(1)")).toBeNull();
    expect(normalizeExternalUrl("data:text/html,x")).toBeNull();
    expect(normalizeExternalUrl("https://youtube.com/@x")).toBe("https://youtube.com/@x");
  });
});
