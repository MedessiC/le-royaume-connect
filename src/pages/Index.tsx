import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Headphones, Play } from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FeaturedVideo from "@/components/FeaturedVideo";
import SEO from "@/components/SEO";
import Miniature from "@/components/millenium/Miniature";
import Communique from "@/components/millenium/Communique";
import useHeure from "@/hooks/useHeure";
import { useAuth } from "@/hooks/useAuth";
import { aDuTexte, jourHabituel, lieuEtDate, titreLisible } from "@/lib/couverture";
import { getTeachingPath } from "@/lib/teachingUrl";
import { normalizeExternalUrl } from "@/lib/url";
import { supabase } from "@/integrations/supabase/client";

type Reglages = {
  youtube_url: string | null;
  youtube_duration_days: number | null;
  youtube_expires_at: string | null;
  active: boolean;
  tiktok_url: string | null;
  youtube_channel_url: string | null;
  whatsapp_url: string | null;
  facebook_url: string | null;
  live_enabled: boolean;
  live_url: string | null;
  marquee_text: string | null;
};

type Fiche = {
  id: string;
  slug: string | null;
  title: string;
  excerpt: string | null;
  cover_image_url: string | null;
  video_url: string | null;
  video_thumbnail_url: string | null;
  audio_url: string | null;
  created_at: string;
};

const jourEtMois = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const enDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dateDe = (f: Fiche) => lieuEtDate(f.excerpt)?.date ?? new Date(f.created_at);
const estCommunique = (f: Fiche) => /^\s*communiqu/i.test(f.title);

const Index = () => {
  const page = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const [reglages, setReglages] = useState<Reglages | null>(null);
  const [fiches, setFiches] = useState<Fiche[] | null>(null);
  const [aimes, setAimes] = useState<Record<string, number>>({});
  const [uneALire, setUneALire] = useState(false);

  useEffect(() => {
    // Supabase renvoie parfois les jetons de connexion à la racine : on les transmet à la page prévue.
    const hash = window.location.hash || "";
    if (hash.includes("access_token")) {
      window.location.replace(`/auth/reset${hash}`);
      return;
    }

    supabase.from("home_settings").select("*").limit(1).maybeSingle().then(({ data, error }) => {
      if (error) console.error("home_settings", error.message);
      if (data) setReglages(data as unknown as Reglages);
    });

    supabase
      .from("teachings")
      .select("id, slug, title, excerpt, cover_image_url, video_url, video_thumbnail_url, audio_url, created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(60)
      .then(({ data, error }) => {
        if (error) console.error("teachings", error.message);
        setFiches((data as Fiche[]) ?? []);
      });

    supabase.from("teaching_likes").select("teaching_id").limit(1000).then(({ data }) => {
      const n: Record<string, number> = {};
      data?.forEach((l) => { n[l.teaching_id] = (n[l.teaching_id] ?? 0) + 1; });
      setAimes(n);
    });
  }, []);

  const enseignements = useMemo(() => (fiches ?? []).filter((f) => !estCommunique(f)), [fiches]);
  const une = enseignements[0];

  useEffect(() => {
    if (!une) return;
    supabase.from("teachings").select("content").eq("id", une.id).maybeSingle()
      .then(({ data }) => setUneALire(aDuTexte(data?.content)));
  }, [une]);

  /** Les quatre plus aimés, remis dans l'ordre où ils ont été donnés. */
  const pourCommencer = useMemo(
    () => [...enseignements].sort((a, b) => (aimes[b.id] ?? 0) - (aimes[a.id] ?? 0)).slice(0, 4)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [enseignements, aimes],
  );
  const jour = useMemo(() => jourHabituel(enseignements.map((f) => f.excerpt)), [enseignements]);

  useHeure(page, fiches);

  const donne = une ? lieuEtDate(une.excerpt) : null;
  const direct = reglages?.live_enabled && reglages.live_url ? normalizeExternalUrl(reglages.live_url) : null;
  const reseaux = [
    ["YouTube", reglages?.youtube_channel_url], ["TikTok", reglages?.tiktok_url],
    ["WhatsApp", reglages?.whatsapp_url], ["Facebook", reglages?.facebook_url],
  ].filter(([, url]) => url) as [string, string][];

  return (
    <div>
      <SEO
        title="MILLENIUM — Mouvement Mondial | ZOVIZO | Banikoara, Bénin"
        description="MILLENIUM est le mouvement spirituel mondial fondé par ZOVIZO à Banikoara, Bénin. Rejoignez des milliers de disciples autour de la vision du Règne Millénaire, de l'enseignement biblique et de la foi."
        path="/"
        keywords={[
          "ZOVIZO", "MILLENIUM", "Le Règne Millénaire", "Banikoara", "Bénin",
          "mouvement spirituel", "enseignement biblique", "foi chrétienne Afrique",
          "leregnemillenaire", "prophète Bénin", "communauté spirituelle mondiale",
          "milenium", "millénium", "règne millénaire", "enseignement spirituel",
          "prédication Bénin", "zoviso", "banikoira", "église Bénin",
        ]}
        withFAQ={true}
      />

      <div className="mil" ref={page} data-ciel="nuit">

        <Communique texte={reglages?.marquee_text ?? null} direct={direct} />

        <main className="relative">
          <Navbar surCiel />

          <section className="mil-accueil" aria-label="Le dernier enseignement">
            {une ? (
              <>
                <Link to={getTeachingPath(une)} className="mil-accueil-photo" tabIndex={-1} aria-hidden="true"><Miniature fiche={une} largeur={1280} vite /></Link>
                <div>
                  <p>Le dernier enseignement</p>
                  <h1><Link to={getTeachingPath(une)}>{titreLisible(une.title)}</Link></h1>
                  <p>{donne ? `${enDate(donne.date)}, à ${donne.lieu}` : enDate(new Date(une.created_at))}</p>
                  {/* On ne montre que ce qui existe vraiment pour cette fiche. */}
                  <div className="mil-boutons">
                    {une.video_url && <Link className="mil-bouton mil-plein" to={getTeachingPath(une)}><Play className="fill-current" />Regarder</Link>}
                    {(une.audio_url || uneALire) && <Link className={`mil-bouton ${une.video_url ? "" : "mil-plein"}`} to={`${getTeachingPath(une)}#ecouter`}><Headphones />Écouter</Link>}
                    {uneALire && <Link className="mil-bouton" to={`${getTeachingPath(une)}#lire`}><BookOpen />Lire</Link>}
                    {!uneALire && !une.audio_url && <Link className="mil-bouton" to="/feed">Tous les voir</Link>}
                  </div>
                </div>
              </>
            ) : (
              fiches ? <div><h1>Le Règne Millénaire</h1></div> : <Chargement page quoi="Chargement du dernier enseignement" />
            )}
          </section>

          {pourCommencer.length > 0 && (
            <section className="mil-debut mil-bloc" data-heure="aube">
              <div className="mil-large">
                <h2>Vous découvrez{"\u202f"}? Commencez par {pourCommencer.length > 1 ? "ces enseignements" : "celui-ci"}.</h2>
                <ol>
                  {pourCommencer.map((f) => (
                    <li key={f.id}><Link to={getTeachingPath(f)}>{titreLisible(f.title)}</Link></li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {enseignements.length > 1 && (
            <section className="mil-bloc" data-heure="jour">
              <div className="mil-large"><h2>Les derniers enseignements</h2></div>
              <div className="mil-rang">
                {enseignements.slice(1, 9).map((f) => (
                  <Link key={f.id} to={getTeachingPath(f)}>
                    <Miniature fiche={f} />
                    <span>{titreLisible(f.title)}</span>
                    <small>{jourEtMois(dateDe(f))}</small>
                  </Link>
                ))}
              </div>
              <div className="mil-large"><Link className="mil-lien mt-3" to="/feed">Voir tous les enseignements</Link></div>
            </section>
          )}

          {reglages?.active && reglages.youtube_url && <div className="mil-clair" data-heure="jour"><FeaturedVideo settings={reglages} /></div>}

          <section className="mil-rdv mil-bloc" data-heure="jour">
            <div className="mil-large">
              <h2>{jour ? `Rendez-vous ${jour}.` : "Ne manquez pas le prochain."}</h2>
              <p>{user ? "Vous serez prévenu dès qu’un nouvel enseignement paraît." : "Créez un compte et soyez prévenu dès qu’un nouvel enseignement paraît."}</p>
              <p><Link className="mil-bouton mil-nuit" to={user ? "/account" : "/auth"}>{user ? "Régler mes notifications" : "Me prévenir"}</Link></p>
              {reseaux.length > 0 && (
                <div className="mil-reseaux">
                  {reseaux.map(([nom, url]) => (
                    <a key={nom} className="mil-lien" href={normalizeExternalUrl(url) ?? url} target="_blank" rel="noopener noreferrer">{nom}</a>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="mil-soutien mil-bloc" data-heure="jour">
            <div className="mil-large">
              <h2>Soutenir l’œuvre</h2>
              <p>Pour aider ou poser une question, tout est sur une seule page.</p>
              <Link className="mil-bouton mil-nuit" to="/donate">Voir comment soutenir</Link>
            </div>
          </section>
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default Index;
