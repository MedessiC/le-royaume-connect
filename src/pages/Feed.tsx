import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import Miniature from "@/components/millenium/Miniature";
import useHeure from "@/hooks/useHeure";
import { correspond, dateDeFiche, Entree, FicheBiblio, nomDePartie, parMois, reunir } from "@/lib/bibliotheque";
import { aDuTexte, enTexte, lieuEtDate, titreLisible } from "@/lib/couverture";
import { getTeachingPath } from "@/lib/teachingUrl";
import { supabase } from "@/integrations/supabase/client";

type Categorie = { id: string; name: string; slug: string };
type Texte = { minutes: number; brut: string };

const nomPropre = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const enJour = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
/** « du 9 au 23 octobre », ou « du 28 août au 4 septembre ». */
const periode = (a: Date, b: Date) =>
  `du ${a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? a.getDate() : enJour(a)} au ${enJour(b)}`;

const Feed = () => {
  const page = useRef<HTMLDivElement>(null);
  const { slug } = useParams<{ slug?: string }>();
  const [params, setParams] = useSearchParams();
  const [fiches, setFiches] = useState<FicheBiblio[] | null>(null);
  const [panne, setPanne] = useState(false);
  const [textes, setTextes] = useState<Record<string, Texte>>({});
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [recherche, setRecherche] = useState(params.get("q") ?? "");
  const [filtre, setFiltre] = useState("tout");
  const [pays, setPays] = useState("tous");
  const cherche = useDeferredValue(recherche.trim());

  useEffect(() => {
    supabase
      .from("teachings")
      .select("id, slug, title, excerpt, cover_image_url, video_url, video_thumbnail_url, audio_url, country, category_id, created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data, error }) => {
        if (error) { console.error("teachings", error.message); setPanne(true); }
        setFiches((data as FicheBiblio[]) ?? []);
      });

    // Les textes arrivent après la liste : ils servent à la durée de lecture et à chercher dedans.
    supabase.from("teachings").select("id, content").eq("published", true).limit(1000).then(({ data }) => {
      const t: Record<string, Texte> = {};
      data?.forEach(({ id, content }) => {
        if (!aDuTexte(content)) return;
        const brut = enTexte(content);
        t[id] = { brut, minutes: Math.max(1, Math.round(brut.split(/\s+/).length / 200)) };
      });
      setTextes(t);
    });

    supabase.from("categories").select("id, name, slug").order("name").then(({ data }) => setCategories(data ?? []));
  }, []);

  // Les anciennes adresses /feed/category/… et ?category=… continuent de marcher.
  useEffect(() => {
    const voulue = slug || params.get("category");
    const c = voulue && categories.find((x) => x.slug === voulue || x.id === voulue);
    if (c) setFiltre(c.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categories, slug]);

  // La recherche reste dans l'adresse : on peut la partager, et le retour en arrière la retrouve.
  useEffect(() => {
    const p = new URLSearchParams(params);
    if (cherche) p.set("q", cherche); else p.delete("q");
    if (p.toString() !== params.toString()) setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cherche]);

  const toutes = useMemo(() => fiches ?? [], [fiches]);
  const garder = (id: string) => (f: FicheBiblio) =>
    id === "tout" || (id === "video" ? !!f.video_url : id === "texte" ? !!textes[f.id] : id === "audio" ? !!f.audio_url : f.category_id === id);

  const choix = [
    { id: "tout", nom: "Tout" },
    { id: "video", nom: "À regarder" },
    { id: "texte", nom: "À lire" },
    { id: "audio", nom: "À écouter" },
    // « Enseignement » contient presque tout : ce filtre n'aiderait personne.
    ...categories.filter((c) => !/^enseignement/i.test(c.name)).map((c) => ({ id: c.id, nom: nomPropre(c.name) })),
  ].map((c) => ({ ...c, n: toutes.filter(garder(c.id)).length })).filter((c) => c.n > 0 || c.id === filtre);

  const listePays = useMemo(() => [...new Set(toutes.map((f) => f.country).filter(Boolean))].sort() as string[], [toutes]);

  const trouvees = toutes.filter(
    (f) => garder(filtre)(f) && (pays === "tous" || f.country === pays)
      && (!cherche || correspond(cherche, f.title, titreLisible(f.title), f.excerpt, textes[f.id]?.brut)),
  );
  const libre = filtre === "tout" && pays === "tous" && !cherche;
  const entrees = reunir(trouvees);
  // Sans recherche, le dernier enseignement ouvre la page en grand.
  const premiere = libre ? entrees.find((e) => !/^communiqu/i.test(e.titre)) : undefined;
  const mois = parMois(entrees.filter((e) => e !== premiere));

  useHeure(page, `${fiches?.length}-${filtre}-${cherche}`);

  const quoi = (f: FicheBiblio) => {
    const m = textes[f.id]?.minutes;
    return [f.video_url && "Vidéo", f.audio_url && "Audio", m && `${m} min de lecture`].filter(Boolean).join(", ");
  };
  const ouEtQuand = (f: FicheBiblio) => {
    const l = lieuEtDate(f.excerpt);
    return l ? `${enJour(l.date)}, à ${l.lieu}` : enJour(dateDeFiche(f));
  };

  const ligne = (e: Entree<FicheBiblio>) => {
    if (e.fiches.length > 1) {
      return (
        <li key={e.cle} className="mil-serie">
          <h3>{e.titre}</h3>
          <p>{e.fiches.length} parties, {periode(dateDeFiche(e.fiches[0]), e.date)}</p>
          <div className="mil-parties" style={{ "--n": Math.min(3, e.fiches.length) } as React.CSSProperties}>
            {e.fiches.map((x) => (
              <Link key={x.id} to={getTeachingPath(x)}>
                <Miniature fiche={x} largeur={480} />
                <span>{nomDePartie(x.title) ?? enJour(dateDeFiche(x))}</span>
              </Link>
            ))}
          </div>
        </li>
      );
    }
    const f = e.fiches[0];
    return (
      <li key={e.cle}>
        <Miniature fiche={f} largeur={480} />
        <div>
          <h3><Link to={getTeachingPath(f)}>{titreLisible(f.title)}</Link></h3>
          <p>{ouEtQuand(f)}</p>
          {quoi(f) && <p className="mil-quoi">{quoi(f)}</p>}
        </div>
      </li>
    );
  };

  const tete = premiere && premiere.fiches[premiere.fiches.length - 1];

  return (
    <div>
      <SEO
        title="Enseignements — Bibliothèque spirituelle | MILLENIUM"
        description="Accédez à tous les enseignements de MILLENIUM. Audios, vidéos et articles du mouvement spirituel mondial fondé par ZOVIZO."
        path="/feed"
        keywords={["enseignements MILLENIUM", "ZOVIZO enseignement", "enseignement biblique", "Le Règne Millénaire", "sermons"]}
      />
      <div className="mil mil-biblio" ref={page} data-ciel="nuit">
        <Navbar surCiel />
        <main>
          <header className="mil-large mil-biblio-tete" data-heure="nuit">
            <h1>Que cherchez-vous{"\u202f"}?</h1>
            <div className="mil-champ" role="search">
              <Search aria-hidden="true" />
              <input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder="Un passage, un mot"
                aria-label="Chercher un enseignement"
                enterKeyHint="search"
              />
              {recherche && <button type="button" onClick={() => setRecherche("")} aria-label="Effacer la recherche"><X /></button>}
            </div>
            <div className="mil-choix" role="group" aria-label="Filtrer">
              {fiches && choix.map((c) => (
                <button key={c.id} type="button" aria-pressed={filtre === c.id} onClick={() => setFiltre(c.id)}>
                  {c.nom} <span>{c.n}</span>
                </button>
              ))}
              {listePays.length > 1 && (
                <select value={pays} onChange={(e) => setPays(e.target.value)} aria-label="Pays">
                  <option value="tous">Tous les pays</option>
                  {listePays.map((p) => <option key={p}>{p}</option>)}
                </select>
              )}
            </div>
            <p className="sr-only" aria-live="polite">{fiches ? `${trouvees.length} résultats` : "Chargement"}</p>
          </header>

          {tete && (
            <section className="mil-large mil-dernier" data-heure="nuit" aria-label="Le dernier enseignement">
              <Link to={getTeachingPath(tete)}>
                <Miniature fiche={tete} largeur={1280} vite />
                <div>
                  <h2>{titreLisible(tete.title)}</h2>
                  <p>Le dernier, {ouEtQuand(tete)}{quoi(tete) ? `. ${quoi(tete)}.` : ""}</p>
                </div>
              </Link>
            </section>
          )}

          <div className="mil-large mil-mois-liste" data-heure={libre ? "aube" : "nuit"}>
            {!fiches && <Chargement quoi="Chargement des enseignements" />}
            {mois.map((m, i) => (
              <section key={m.cle} data-heure={!libre ? "nuit" : i === 0 ? "aube" : "jour"} aria-labelledby={`mois-${m.cle}`}>
                <h2 id={`mois-${m.cle}`}>{m.nom}</h2>
                <ul>{m.entrees.map(ligne)}</ul>
              </section>
            ))}

            {fiches && !trouvees.length && (
              <div className="mil-rien">
                <h2>{panne ? "Les enseignements ne se chargent pas." : `Rien pour « ${cherche || choix.find((c) => c.id === filtre)?.nom} ».`}</h2>
                <p>{panne ? "Vérifiez votre connexion, puis réessayez." : "Essayez un seul mot, ou un livre de la Bible comme Ésaïe."}</p>
                <button
                  type="button"
                  className="mil-bouton mil-nuit"
                  onClick={() => (panne ? window.location.reload() : (setRecherche(""), setFiltre("tout"), setPays("tous")))}
                >
                  {panne ? "Réessayer" : "Tout revoir"}
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default Feed;
