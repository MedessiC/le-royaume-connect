/**
 * Transforme un titre d'enseignement tel qu'il est saisi dans l'administration
 * en couverture (un mot + un chiffre) et en titre lisible.
 */
const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const LIVRES = [
  "Genèse", "Exode", "Lévitique", "Nombres", "Deutéronome", "Josué", "Juges", "Ruth", "Samuel", "Rois", "Chroniques",
  "Esdras", "Néhémie", "Esther", "Job", "Psaumes", "Psaume", "Proverbes", "Ecclésiaste", "Cantique", "Ésaïe", "Jérémie",
  "Lamentations", "Ézéchiel", "Daniel", "Osée", "Joël", "Amos", "Abdias", "Jonas", "Michée", "Nahum", "Habacuc", "Sophonie",
  "Aggée", "Zacharie", "Malachie", "Matthieu", "Marc", "Luc", "Jean", "Actes", "Romains", "Corinthiens", "Galates",
  "Éphésiens", "Philippiens", "Colossiens", "Thessaloniciens", "Timothée", "Tite", "Philémon", "Hébreux", "Jacques",
  "Pierre", "Jude", "Apocalypse",
].map((nom) => ({ nom, cle: sansAccent(nom) }));

/** Le premier qui correspond donne le mot de la couverture. */
const THEMES: [RegExp, string][] = [
  [/communique/, "Communiqué"], [/^message/, "Message"], [/avertissement/, "Avertis"],
  [/tonnerres?/, "Tonnerres"], [/enlevement/, "Enlèvement"], [/\bsion\b/, "Sion"], [/appellation/, "Appellation"],
  [/eglises?/, "Église"], [/esprit/, "Esprit"], [/obeissance/, "Obéissance"], [/\bfoi\b/, "Foi"], [/parole/, "Parole"],
  [/mandat/, "Mandat"], [/commissions?/, "Mission"], [/regne/, "Règne"], [/fin du monde/, "La fin"], [/\bvie\b/, "Vie"],
  [/croyance/, "Croyance"],
];
const VIDES = new Set(["enseignement", "beaucoup", "pourquoi", "lesquelles", "encore", "malgre", "dans", "avec", "pour", "sont", "cette"]);
const CHIFFRES: Record<string, string> = { deux: "2", trois: "3", quatre: "4", cinq: "5", six: "6", sept: "7", huit: "8", neuf: "9", dix: "10", douze: "12" };

const nettoyer = (titre: string) => titre.replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "").replace(/\s+/g, " ").trim();

const trouverLivre = (cle: string) => {
  for (const livre of LIVRES) {
    const m = cle.match(new RegExp(`\\b${livre.cle}\\s+(\\d+)`));
    if (m) return { nom: livre.nom, chapitre: m[1], debut: m.index ?? 0, longueur: m[0].length };
  }
  return null;
};

export type Couverture = { mot: string; nombre: string | null };

/** « Ésaïe 52 » pour un passage de la Bible, sinon seulement le mot : « Tonnerres ». */
export const enTete = (titre: string) => {
  const livre = trouverLivre(sansAccent(nettoyer(titre)));
  return livre ? `${livre.nom} ${livre.chapitre}` : couvertureDe(titre).mot;
};

export const couvertureDe = (titre: string): Couverture => {
  const cle = sansAccent(nettoyer(titre));
  const livre = trouverLivre(cle);
  if (livre) return { mot: livre.nom, nombre: livre.chapitre };

  const partie = cle.match(/\bpart(?:ie)?\s*(\d+)/)?.[1];
  const enLettres = cle.match(/\b(deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze)\b/)?.[1];
  const nombre = partie ?? (enLettres ? CHIFFRES[enLettres] : null);

  const theme = THEMES.find(([motif]) => motif.test(cle));
  if (theme) return { mot: theme[1], nombre };

  const mots = nettoyer(titre).split(/[^\p{L}-]+/u).filter((m) => m.length > 3 && !VIDES.has(sansAccent(m)));
  const mot = mots.sort((a, b) => b.length - a.length)[0] ?? "Millenium";
  return { mot: mot[0].toUpperCase() + mot.slice(1).toLowerCase(), nombre };
};

const PROPRES: [RegExp, string][] = [
  [/\bdieu\b/g, "Dieu"], [/\bchrist\b/g, "Christ"], [/\bjésus\b/g, "Jésus"], [/\bsion\b/g, "Sion"], [/\bzovizo\b/g, "Zovizo"],
  [/\bsaint-esprit\b/g, "Saint-Esprit"], [/\brègne millénaire\b/g, "Règne millénaire"], [/\bbanikoara\b/g, "Banikoara"],
  [/\bégypte\b/g, "Égypte"], [/\broi des rois\b/g, "Roi des rois"],
];

/** « ENSEIGNEMENT: DEUTERONOME 25 VERSET 1 A 19 » devient « Deutéronome 25, versets 1 à 19 ». */
export const titreLisible = (titre: string): string => {
  let t = nettoyer(titre).replace(/^enseignement\s*(?::|sur\b)\s*/i, "");
  const livre = trouverLivre(sansAccent(t));
  if (livre) {
    const suite = t.slice(livre.debut + livre.longueur);
    const v = suite.match(/^\s*,?\s*versets?\s+(\d+)\s*(?:a|à|-)\s*(\d+)/i);
    if (livre.debut === 0 && v) return `${livre.nom} ${livre.chapitre}, versets ${v[1]} à ${v[2]}`;
  }
  const lettres = t.replace(/[^\p{L}]/gu, "");
  const capitales = lettres.replace(/[^\p{Lu}]/gu, "").length;
  if (lettres && capitales / lettres.length > 0.6) {
    t = t.toLowerCase();
    PROPRES.forEach(([motif, mot]) => { t = t.replace(motif, mot); });
  }
  t = t.replace(/\s*\(?\s*\bpart(?:ie)?\s*(\d+)\s*\)?\s*$/i, ", partie $1").replace(/\s*\(fin\)\s*$/i, ", fin").replace(/[.\s]+$/, "");
  t = t.replace(/'/g, "’").replace(/\bcommunique\b/gi, "communiqué");
  t = t.replace(/\s+([?!:;])/g, "\u202f$1");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];

/** L'équipe écrit le lieu et la date dans le résumé : « SONGON le 13 Novembre 2026 ». */
export const lieuEtDate = (resume: string | null | undefined): { lieu: string; date: Date } | null => {
  const m = nettoyer(resume ?? "").match(/^([\p{L} '-]+?)\s+le\s+(\d{1,2})[^\p{L}\d]*([\p{L}]+)\s+(\d{4})/iu);
  if (!m) return null;
  const mois = MOIS.indexOf(sansAccent(m[3]));
  if (mois < 0) return null;
  return { lieu: m[1][0].toUpperCase() + m[1].slice(1).toLowerCase(), date: new Date(Number(m[4]), mois, Number(m[2])) };
};

const LIEU_DATE = /^\s*[\p{L} '’-]+?\s+le\s+\d{1,2}[^\p{L}\d]*[\p{L}]+\s+\d{4}[\s.,:;-]*/iu;

/** Le résumé, séparé en trois champs simples à remplir. La date est au format des calendriers : 2026-11-13. */
export const decomposerResume = (resume: string | null | undefined) => {
  const l = lieuEtDate(resume);
  if (!l) return { lieu: "", date: "", resume: resume ?? "" };
  const deux = (n: number) => String(n).padStart(2, "0");
  return {
    lieu: l.lieu,
    date: `${l.date.getFullYear()}-${deux(l.date.getMonth() + 1)}-${deux(l.date.getDate())}`,
    resume: (resume ?? "").replace(LIEU_DATE, "").trim(),
  };
};

export const composerResume = ({ lieu, date, resume }: { lieu: string; date: string; resume: string }): string | null => {
  const ou = lieu.replace(/[^\p{L} '-]/gu, " ").replace(/\s+/g, " ").trim();
  const d = date ? new Date(`${date}T12:00:00`) : null;
  const tete = ou && d ? `${ou} le ${d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })}` : "";
  return [tete, resume.trim()].filter(Boolean).join(". ") || null;
};

export const enTexte = (html: string) =>
  html.replace(/<(?:br|\/p|\/h\d|\/li|\/blockquote)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").trim();

/** Beaucoup de fiches vidéo n'ont qu'un « Très important » : on ne propose pas de lire ça. */
export const aDuTexte = (html: string | null | undefined) => enTexte(html ?? "").length > 240;

/** Le jour de la semaine où l'on enseigne, seulement si les dates récentes le confirment. */
export const jourHabituel = (resumes: (string | null)[]): string | null => {
  const jours = resumes.map(lieuEtDate).filter(Boolean).slice(0, 8).map((x) => x!.date.getDay());
  if (jours.length < 3) return null;
  const compte = jours.reduce<Record<number, number>>((a, j) => ({ ...a, [j]: (a[j] ?? 0) + 1 }), {});
  const [jour, n] = Object.entries(compte).sort((a, b) => b[1] - a[1])[0];
  return n / jours.length >= 0.7 ? ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][Number(jour)] : null;
};
