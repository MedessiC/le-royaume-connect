import { describe, expect, it } from "vitest";
import { aDuTexte, couvertureDe, jourHabituel, lieuEtDate, titreLisible, composerResume, decomposerResume } from "./couverture";

describe("couvertureDe", () => {
  it.each([
    ["ENSEIGNEMENT: DEUTERONOME 25 VERSET 1 A 19", "Deutéronome", "25"],
    ["ENSEIGNEMENT: ESAÏE 52 VERSET 1 A 15", "Ésaïe", "52"],
    ["ENSEIGNEMENT : LES SEPT TONNERRES DU TRÔNE DE DIEU", "Tonnerres", "7"],
    ["ENSEIGNEMENT: L’ŒUVRE DU SAINT-ESPRIT, LA SOUMISSION À DIEU part 3", "Esprit", "3"],
    ["ENSEIGNEMENT SUR LA CROYANCE ET LA FOI EN DIEU CHAPITRE 1 ( PARTIE 2)", "Foi", "2"],
    ["MESSAGE DU ROI DES ROIS AU PEUPLE IVOIRIEN", "Message", null],
    ["SION : QU'EST-CE QUE C'EST EN RÉALITÉ ?", "Sion", null],
  ])("%s", (titre, mot, nombre) => expect(couvertureDe(titre)).toEqual({ mot, nombre }));
  it("un nom de livre sans chapitre ne donne pas de chiffre", () => expect(couvertureDe("LE ROI DES ROIS").nombre).toBeNull());
});

describe("titreLisible", () => {
  it.each([
    ["ENSEIGNEMENT: DEUTERONOME 25 VERSET 1 A 19", "Deutéronome 25, versets 1 à 19"],
    ["ENSEIGNEMENT SUR LA CROYANCE  ET LA FOI EN DIEU CHAPITRE 1 ( PARTIE 1)", "La croyance et la foi en Dieu chapitre 1, partie 1"],
    ["LE RÈGNE MILLÉNAIRE : QU'EST-CE QUE C'EST ?", "Le Règne millénaire\u202f: qu’est-ce que c’est\u202f?"],
    ["Un titre déjà propre", "Un titre déjà propre"],
  ])("%s", (titre, attendu) => expect(titreLisible(titre)).toBe(attendu));
});

describe("lieuEtDate et jourHabituel", () => {
  it("lit le lieu et la date", () => {
    const r = lieuEtDate("SONGON LE 14 AOÛT 2026")!;
    expect(r.lieu).toBe("Songon"); expect(r.date.getMonth()).toBe(7);
    expect(lieuEtDate("SONGON le 2…Octobre 2026")!.date.getDate()).toBe(2);
    expect(lieuEtDate("Soutien au Roi Zovizo")).toBeNull();
  });
  it("ne donne un jour que s'il se répète", () => {
    expect(jourHabituel(["Songon le 13 novembre 2026", "Songon le 06 novembre 2026", "Songon le 30 octobre 2026"])).toBe("vendredi");
    expect(jourHabituel(["Songon le 13 novembre 2026"])).toBeNull();
  });
});

it("aDuTexte ignore les fiches qui n'ont qu'une phrase", () => {
  expect(aDuTexte("<p>Très important </p>")).toBe(false);
  expect(aDuTexte(`<p>${"mot ".repeat(90)}</p>`)).toBe(true);
});

describe("le résumé en trois champs", () => {
  it("retrouve lieu, date et texte", () =>
    expect(decomposerResume("SONGON le 13 Novembre 2026. La justice.")).toEqual({ lieu: "Songon", date: "2026-11-13", resume: "La justice." }));
  it("fait l'aller-retour", () => {
    const c = { lieu: "Porto-novo", date: "2026-08-01", resume: "Sur la foi" };
    expect(decomposerResume(composerResume(c))).toEqual(c);
  });
  it("laisse un résumé ordinaire tranquille", () => {
    expect(decomposerResume("Un message pour tous")).toEqual({ lieu: "", date: "", resume: "Un message pour tous" });
    expect(composerResume({ lieu: "", date: "", resume: " " })).toBeNull();
  });
});
