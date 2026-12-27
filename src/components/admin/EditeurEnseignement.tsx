import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import CountrySelect from "@/components/CountrySelect";
import MediaUpload from "@/components/MediaUpload";
import RichTextEditor from "@/components/RichTextEditor";
import Miniature, { imagesDe } from "@/components/millenium/Miniature";
import { composerResume, decomposerResume, enTexte, titreLisible } from "@/lib/couverture";

export type FicheAdmin = {
  id: string; slug?: string | null; title: string; excerpt: string | null; content: string;
  cover_image_url: string | null; video_url: string | null; video_thumbnail_url: string | null; audio_url: string | null;
  country: string | null; category_id: string | null; published: boolean; created_at: string; author_id: string | null;
};
export type Champs = Omit<FicheAdmin, "id" | "slug" | "created_at" | "author_id">;

type Formulaire = {
  titre: string; lieu: string; date: string; resume: string; texte: string;
  image: string | null; video: string | null; vignette: string | null; audio: string | null; pays: string; categorie: string;
};

const CLE = "admin_teaching_draft_v2";

const depuis = (f: FicheAdmin | null): Formulaire => {
  const r = decomposerResume(f?.excerpt);
  return {
    titre: f?.title ?? "", lieu: r.lieu, date: r.date, resume: r.resume, texte: f?.content ?? "",
    image: f?.cover_image_url ?? null, video: f?.video_url ?? null, vignette: f?.video_thumbnail_url ?? null, audio: f?.audio_url ?? null,
    pays: f?.country ?? "", categorie: f?.category_id ?? "",
  };
};

const heure = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

type Props = {
  fiche: FicheAdmin | null;
  categories: { id: string; name: string }[];
  /** Renvoie vrai quand c'est enregistré. */
  enregistrer: (champs: Champs) => Promise<boolean>;
  fermer: () => void;
};

const EditeurEnseignement = ({ fiche, categories, enregistrer, fermer }: Props) => {
  const depart = useMemo(() => ({ ...depuis(fiche), categorie: fiche ? fiche.category_id ?? "" : categories.find((c) => /^enseignement/i.test(c.name))?.id ?? "" }), [fiche, categories]);
  const [f, setF] = useState<Formulaire>(depart);
  const [touche, setTouche] = useState(false);
  const [garde, setGarde] = useState<string | null>(null);
  const [ancien, setAncien] = useState<{ f: Formulaire; quand: string } | null>(null);
  const [envois, setEnvois] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [manque, setManque] = useState<string | null>(null);
  const haut = useRef<HTMLDivElement>(null);
  const id = fiche?.id ?? "nouveau";

  // Un travail commencé et jamais enregistré, sur ce même enseignement.
  useEffect(() => {
    try {
      const b = JSON.parse(localStorage.getItem(CLE) ?? "null");
      if (b?.id === id && b.f) setAncien({ f: b.f, quand: b.quand });
    } catch { /* rien à reprendre */ }
    window.scrollTo(0, 0);
  }, [id]);

  // Tout est gardé au fur et à mesure sur ce téléphone : un appel ou une coupure ne fait rien perdre.
  useEffect(() => {
    if (!touche) return;
    const quand = new Date().toISOString();
    try { localStorage.setItem(CLE, JSON.stringify({ id, f, quand })); setGarde(quand); } catch { /* stockage plein ou bloqué */ }
  }, [f, touche, id]);

  const mettre = <K extends keyof Formulaire>(k: K, v: Formulaire[K]) => { setTouche(true); setManque(null); setF((x) => ({ ...x, [k]: v })); };
  const occupe = (oui: boolean) => setEnvois((n) => Math.max(0, n + (oui ? 1 : -1)));
  const oublier = () => { try { localStorage.removeItem(CLE); } catch { /* rien */ } };

  const valider = async (publier: boolean) => {
    if (!f.titre.trim()) { setManque("Il manque le titre."); document.getElementById("adm-titre")?.focus(); return; }
    if (publier && !f.video && !f.audio && !enTexte(f.texte)) {
      setManque("Ajoutez une vidéo, un audio ou un texte avant de publier.");
      haut.current?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setEnvoi(true);
    const ok = await enregistrer({
      title: f.titre.trim(), excerpt: composerResume(f), content: f.texte.trim(),
      cover_image_url: f.image, video_url: f.video, video_thumbnail_url: f.vignette, audio_url: f.audio,
      country: f.pays.trim() || null, category_id: f.categorie || null, published: publier,
    });
    setEnvoi(false);
    if (ok) { oublier(); fermer(); }
  };

  const enLigne = !!fiche?.published;
  const bloque = envoi || envois > 0;
  const apercu = { cover_image_url: f.image, video_thumbnail_url: f.vignette, video_url: f.video };
  const quand = f.date ? new Date(`${f.date}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";

  return (
    <form className="adm-editeur" onSubmit={(e: FormEvent) => { e.preventDefault(); valider(true); }}>
      <div className="adm-tete-editeur" ref={haut}>
        <button type="button" onClick={fermer}><ArrowLeft aria-hidden="true" /> Retour</button>
        <p aria-live="polite">{garde ? `Gardé sur ce téléphone à ${heure(garde)}` : ""}</p>
      </div>
      <h1>{fiche ? "Modifier l’enseignement" : "Nouvel enseignement"}</h1>

      {ancien && !touche && (
        <div className="adm-note">
          <p>Vous aviez commencé quelque chose à {heure(ancien.quand)} sans l’enregistrer{ancien.f.titre ? ` : « ${ancien.f.titre} »` : ""}.</p>
          <div className="adm-boutons">
            <button type="button" className="mil-bouton mil-plein" onClick={() => { setF(ancien.f); setTouche(true); setAncien(null); }}>Reprendre</button>
            <button type="button" className="mil-bouton" onClick={() => { oublier(); setAncien(null); }}>Effacer</button>
          </div>
        </div>
      )}

      <section>
        <h2>La vidéo</h2>
        <MediaUpload accept="video" value={f.video} onChange={(u) => mettre("video", u)} onBusy={occupe} label="Vidéo" />
      </section>

      <section>
        <h2>Le titre</h2>
        <textarea id="adm-titre" rows={2} value={f.titre} onChange={(e) => mettre("titre", e.target.value.replace(/\n/g, " "))} placeholder="Deutéronome 25, versets 1 à 19" aria-label="Titre" />
        <div className="adm-deux">
          <label>Lieu<input value={f.lieu} onChange={(e) => mettre("lieu", e.target.value)} placeholder="Songon" autoComplete="off" /></label>
          <label>Date<input type="date" value={f.date} onChange={(e) => mettre("date", e.target.value)} /></label>
        </div>
      </section>

      <section>
        <h2>L’image</h2>
        <p>{f.video && !f.image ? "La vidéo fournit déjà une image. Mettez-en une ici si elle ne convient pas." : "C’est elle que l’on voit partout sur le site. Prenez une photo en largeur."}</p>
        <MediaUpload accept="image" value={f.image} onChange={(u) => mettre("image", u)} onBusy={occupe} label="Image" />
      </section>

      <section>
        <h2>Le texte</h2>
        <p>Facultatif s’il y a une vidéo ou un audio.</p>
        <RichTextEditor value={f.texte} onChange={(h) => { if (h !== f.texte && !(h === "<p></p>" && !f.texte)) mettre("texte", h); }} placeholder="Écrivez ou collez l’enseignement ici" />
      </section>

      <details className="adm-plus-options" open={!!f.audio || undefined}>
        <summary>Audio, résumé, catégorie, pays</summary>
        <h3>L’audio</h3>
        <MediaUpload accept="audio" value={f.audio} onChange={(u) => mettre("audio", u)} onBusy={occupe} label="Audio" />
        <label>Résumé<textarea rows={3} value={f.resume} onChange={(e) => mettre("resume", e.target.value)} placeholder="Une ou deux phrases" /></label>
        <label>Catégorie
          <select value={f.categorie} onChange={(e) => mettre("categorie", e.target.value)}>
            <option value="">Aucune</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <div className="adm-champ"><span>Pays</span><CountrySelect value={f.pays} onChange={(p) => mettre("pays", p)} /></div>
      </details>

      {(f.titre || imagesDe(apercu).length > 0) && (
        <section className="adm-apercu" aria-label="Aperçu">
          <h2>Ce que les gens verront</h2>
          <div>
            <Miniature fiche={apercu} />
            <p><strong>{f.titre ? titreLisible(f.titre) : "Sans titre"}</strong>{quand && <span>{quand}{f.lieu ? `, à ${f.lieu}` : ""}</span>}</p>
          </div>
        </section>
      )}

      <div className="adm-barre">
        {manque && <p role="alert">{manque}</p>}
        {envois > 0 && <p role="status">Un fichier est en cours d’envoi. Vous pourrez enregistrer ensuite.</p>}
        <div>
          <button type="button" className="mil-bouton" disabled={bloque} onClick={() => valider(false)}>{enLigne ? "Retirer" : "Brouillon"}</button>
          <button type="submit" className="mil-bouton mil-plein" disabled={bloque}>{envoi ? "Enregistrement…" : enLigne ? "Enregistrer" : "Publier"}</button>
        </div>
      </div>
    </form>
  );
};

export default EditeurEnseignement;
