import { lieuEtDate, titreLisible } from "./couverture";

export type FicheBiblio = {
  id: string;
  slug: string | null;
  title: string;
  excerpt: string | null;
  video_url: string | null;
  audio_url: string | null;
  cover_image_url: string | null;
  video_thumbnail_url?: string | null;
  country: string | null;
  category_id: string | null;
  created_at: string;
};

export type Entree<T> = { cle: string; titre: string; date: Date; fiches: T[] };
export type Mois<T> = { cle: string; nom: string; entrees: Entree<T>[] };

export const simplifier = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").toLowerCase();

export const dateDeFiche = (f: { excerpt: string | null; created_at: string }) => lieuEtDate(f.excerpt)?.date ?? new Date(f.created_at);

const FIN_DE_TITRE = /,\s*(partie\s*\d+|fin)$/i;

/** « Partie 2 », « Fin », ou rien quand le titre ne le dit pas. */
export const nomDePartie = (titre: string): string | null => {
  const m = titreLisible(titre).match(FIN_DE_TITRE)?.[1];
  return m ? m[0].toUpperCase() + m.slice(1).toLowerCase() : null;
};

/**
 * Réunit les parties d'un même enseignement en une seule entrée,
 * placée à la date de la dernière partie. Les parties restent dans l'ordre où elles ont été données.
 */
export const reunir = <T extends FicheBiblio>(fiches: T[]): Entree<T>[] => {
  const series = new Map<string, Entree<T>>();
  for (const f of fiches) {
    const titre = titreLisible(f.title).replace(FIN_DE_TITRE, "");
    // Deux communiqués portent souvent le même titre sans être une série.
    const cle = /^communiqu/i.test(titre) ? f.id : simplifier(titre);
    const date = dateDeFiche(f);
    const deja = series.get(cle);
    if (!deja) series.set(cle, { cle, titre, date, fiches: [f] });
    else {
      deja.fiches.push(f);
      if (date > deja.date) deja.date = date;
    }
  }
  return [...series.values()]
    .map((e) => ({ ...e, fiches: e.fiches.sort((a, b) => dateDeFiche(a).getTime() - dateDeFiche(b).getTime()) }))
    .sort((a, b) => b.date.getTime() - a.date.getTime());
};

export const parMois = <T>(entrees: Entree<T>[]): Mois<T>[] => {
  const mois: Mois<T>[] = [];
  for (const e of entrees) {
    const cle = `${e.date.getFullYear()}-${e.date.getMonth()}`;
    const nom = e.date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
    if (mois[mois.length - 1]?.cle === cle) mois[mois.length - 1].entrees.push(e);
    else mois.push({ cle, nom: nom[0].toUpperCase() + nom.slice(1), entrees: [e] });
  }
  return mois;
};

/** Cherche tous les mots, sans se soucier des accents ni des majuscules : « deuteronome » trouve « Deutéronome ». */
export const correspond = (recherche: string, ...champs: (string | null | undefined)[]) => {
  const ou = simplifier(champs.filter(Boolean).join(" "));
  return simplifier(recherche).split(/\s+/).filter(Boolean).every((mot) => ou.includes(mot));
};
