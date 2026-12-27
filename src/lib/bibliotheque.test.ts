import { describe, expect, it } from "vitest";
import { correspond, FicheBiblio, nomDePartie, parMois, reunir } from "./bibliotheque";

const f = (id: string, title: string, excerpt: string | null, created_at = "2026-10-01T12:00:00Z"): FicheBiblio => ({
  id, title, excerpt, created_at, slug: null, video_url: null, audio_url: null, cover_image_url: null, country: null, category_id: null,
});

const fiches = [
  f("a", "ENSEIGNEMENT: DEUTERONOME 25 VERSET 1 A 19", "SONGON le 13 Novembre 2026"),
  f("b", "ENSEIGNEMENT: L’ŒUVRE DU SAINT-ESPRIT part 3", "SONGON le 23 Octobre 2026"),
  f("c", "ENSEIGNEMENT: L’ŒUVRE DU SAINT-ESPRIT part 1", "SONGON le 09 Octobre 2026"),
  f("d", "ENSEIGNEMENT: L’ŒUVRE DU SAINT-ESPRIT part 2", "SONGON le 16 Octobre 2026"),
  f("e", "COMMUNIQUÉ", null, "2026-08-11T12:00:00Z"),
  f("g", "COMMUNIQUÉ", null, "2026-08-02T12:00:00Z"),
];

describe("reunir", () => {
  const r = reunir(fiches);
  it("met les parties dans l'ordre, sous un seul titre", () => {
    const serie = r.find((e) => e.fiches.length > 1)!;
    expect(serie.titre).toBe("L’œuvre du Saint-Esprit");
    expect(serie.fiches.map((x) => x.id)).toEqual(["c", "d", "b"]);
    expect(serie.fiches.map((x) => nomDePartie(x.title))).toEqual(["Partie 1", "Partie 2", "Partie 3"]);
  });
  it("ne mélange pas les communiqués", () => expect(r.filter((e) => /^Communiqu/.test(e.titre))).toHaveLength(2));
  it("range par mois, du plus récent au plus ancien", () =>
    expect(parMois(r).map((m) => m.nom)).toEqual(["Novembre 2026", "Octobre 2026", "Août 2026"]));
});

it("nomDePartie reconnaît la fin", () => expect(nomDePartie("ENSEIGNEMENT SUR LA FOI CHAPITRE 1 (FIN)")).toBe("Fin"));

it("la recherche ignore les accents et l'ordre des mots", () => {
  expect(correspond("deuteronome", "Deutéronome 25")).toBe(true);
  expect(correspond("esprit oeuvre", "Le Saint-Esprit", "son oeuvre")).toBe(true);
  expect(correspond("sion", "Deutéronome 25")).toBe(false);
});
