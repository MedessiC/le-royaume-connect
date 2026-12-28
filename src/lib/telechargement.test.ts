import { describe, expect, it } from "vitest";
import { lienTelechargement, navigateurIntegre, nomDeFichier } from "./telechargement";

describe("téléchargement d'un chant", () => {
  it("donne un nom de fichier simple", () => {
    expect(nomDeFichier("ZOVIZO", "02 CÔTE D'IVOIRE")).toBe("zovizo-02-cote-d-ivoire");
    expect(nomDeFichier("", null)).toBe("chant");
  });
  it("demande la pièce jointe à Cloudinary, une seule fois", () => {
    const url = "https://res.cloudinary.com/x/video/upload/v1/a/b.mp3";
    const lien = lienTelechargement(url, "zovizo-un");
    expect(lien).toBe("https://res.cloudinary.com/x/video/upload/fl_attachment:zovizo-un/v1/a/b.mp3");
    expect(lienTelechargement(lien, "zovizo-un")).toBe(lien);
  });
  it("garde l'extension chez Supabase", () => {
    expect(lienTelechargement("https://p.supabase.co/storage/v1/object/public/a/b.m4a", "un")).toMatch(/b\.m4a\?download=un\.m4a$/);
    expect(lienTelechargement("  ", "un")).toBeNull();
  });
  it("reconnaît les navigateurs intégrés", () => {
    expect(navigateurIntegre("Mozilla/5.0 [FBAN/FBIOS;FBAV/400]")).toBe(true);
    expect(navigateurIntegre("Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile")).toBe(false);
  });
});
