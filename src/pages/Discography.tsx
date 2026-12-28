import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Pause, Play, Search, Video, X, Youtube } from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import SEO from "@/components/SEO";
import ShareButton from "@/components/ShareButton";
import Telecharger from "@/components/Telecharger";
import VideoPlayer from "@/components/VideoPlayer";
import PageCiel from "@/components/millenium/PageCiel";
import Pochette from "@/components/millenium/Pochette";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { correspond } from "@/lib/bibliotheque";
import { type DiscographyTrack, formatTrackDuration, getReleaseTypeLabel, getTrackDownloadUrl, getTrackPath, toAudioTrack } from "@/lib/discography";
import { normalizeExternalUrl } from "@/lib/url";

const FILTRES: { id: string; nom: string; garder: (t: DiscographyTrack) => boolean }[] = [
  { id: "tout", nom: "Tout", garder: () => true },
  { id: "cantique", nom: "Cantiques", garder: (t) => t.release_type === "cantique" },
  { id: "hymne", nom: "Hymnes", garder: (t) => t.release_type === "hymne" },
  { id: "single", nom: "Singles", garder: (t) => t.release_type === "single" },
  { id: "album", nom: "Albums et EP", garder: (t) => t.release_type === "album" || t.release_type === "ep" },
  { id: "clip", nom: "Clips", garder: (t) => !!t.video_url },
];

const infos = (t: DiscographyTrack) =>
  [getReleaseTypeLabel(t.release_type), t.release_year, t.duration_seconds ? formatTrackDuration(t.duration_seconds).replace(/^0/, "") : null].filter(Boolean).join(", ");

const AILLEURS = [
  ["YouTube", "youtube_url"], ["Spotify", "spotify_url"], ["Apple Music", "apple_music_url"], ["Audiomack", "audiomack_url"],
] as const;

const aFiche = (t: DiscographyTrack) => !!(t.lyrics || t.description || AILLEURS.some(([, k]) => t[k]));

const Discography = () => {
  const { isAdmin } = useAuth();
  const [params, setParams] = useSearchParams();
  const { currentTrack, isPlaying, playTrack, setOpen } = useAudioPlayer();
  const [chants, setChants] = useState<DiscographyTrack[] | null>(null);
  const [panne, setPanne] = useState(false);
  const [youtube, setYoutube] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tout");
  const [fiche, setFiche] = useState<DiscographyTrack | null>(null);
  const [clip, setClip] = useState<DiscographyTrack | null>(null);

  useEffect(() => {
    let parti = false;
    supabase
      .from("discography_tracks")
      .select("*")
      .eq("is_published", true)
      .order("is_featured", { ascending: false })
      .order("order_index", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (parti) return;
        if (error) { console.warn("discography_tracks:", error.message); setPanne(true); }
        setChants(data ?? []);
      });
    supabase.from("home_settings").select("youtube_channel_url").limit(1).maybeSingle()
      .then(({ data }) => { if (!parti) setYoutube(data?.youtube_channel_url ?? null); });
    return () => { parti = true; };
  }, []);

  // Un lien partagé (?track=…) ouvre directement la fiche du chant.
  const voulu = params.get("track");
  useEffect(() => {
    const t = voulu && chants?.find((c) => c.id === voulu || c.slug === voulu);
    if (t) setFiche(t);
  }, [voulu, chants]);

  const tous = useMemo(() => chants ?? [], [chants]);
  const filtres = FILTRES.map((f) => ({ ...f, n: tous.filter(f.garder).length })).filter((f) => f.n > 0);
  const garder = FILTRES.find((f) => f.id === filtre)!.garder;
  const trouves = tous.filter((t) => garder(t) && correspond(recherche, t.title, t.artist_name, t.album_name, t.theme, t.description, t.lyrics));
  const file = (l: DiscographyTrack[]) => l.filter((t) => t.audio_url).map(toAudioTrack);
  const libre = filtre === "tout" && !recherche.trim();

  // Les albums d'abord, chacun avec ses titres dans l'ordre ; les titres seuls ensuite.
  const groupes = useMemo(() => {
    const g = new Map<string, DiscographyTrack[]>();
    trouves.forEach((t) => { const a = t.album_name?.trim() || ""; g.set(a, [...(g.get(a) ?? []), t]); });
    return [...g].sort(([a], [b]) => Number(!a) - Number(!b))
      .map(([nom, l]) => ({ nom, l: nom ? [...l].sort((a, b) => (a.track_number ?? 0) - (b.track_number ?? 0)) : l }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tous, filtre, recherche]);

  const joue = (t: DiscographyTrack) => currentTrack?.id === t.id && isPlaying;
  // Au téléphone, un chant qu'on lance s'ouvre en grand ; sur ordinateur, la barre du bas montre déjà tout.
  const voirLecteur = () => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    if (fiche) fermerFiche();
    setOpen(true);
  };
  const ouvrir = (t: DiscographyTrack) => (joue(t) ? voirLecteur() : lancer(t));
  const lancer = (t: DiscographyTrack) => {
    if (t.audio_url) {
      const demarre = !joue(t);
      playTrack(toAudioTrack(t), file(trouves.includes(t) ? trouves : tous));
      if (demarre) voirLecteur();
    }
    else if (t.video_url) setClip(t);
    else setFiche(t);
  };

  const fermerFiche = () => {
    setFiche(null);
    if (params.has("track")) { const p = new URLSearchParams(params); p.delete("track"); setParams(p, { replace: true }); }
  };

  const une = tous.find((t) => t.is_featured) ?? tous[0];

  return (
    <PageCiel className="mil-biblio mil-disco" cle={`${chants?.length}-${filtre}-${recherche}`}>
      <SEO
        title="Discographie du Roi ZOVIZO — Musiques & Cantiques | MILLENIUM"
        description="Écoutez la discographie officielle du Roi ZOVIZO : cantiques, hymnes, singles, albums et clips spirituels du Règne Millénaire."
        path="/discographie"
        keywords={["discographie ZOVIZO", "musique ZOVIZO", "cantiques MILLENIUM", "chants du Roi", "Règne Millénaire musique", "Banikoara"]}
      />

      <header className="mil-large mil-biblio-tete" data-heure="nuit">
        <h1>Les chants du Roi <span className="notranslate" translate="no">ZOVIZO</span></h1>
        {une && (
          <>
            <div className="mil-champ" role="search">
              <Search aria-hidden="true" />
              <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Un chant, une parole" aria-label="Chercher un chant" enterKeyHint="search" />
              {recherche && <button type="button" onClick={() => setRecherche("")} aria-label="Effacer la recherche"><X /></button>}
            </div>
            {filtres.length > 2 && (
              <div className="mil-choix" role="group" aria-label="Filtrer">
                {filtres.map((f) => <button key={f.id} type="button" aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)}>{f.nom} <span>{f.n}</span></button>)}
              </div>
            )}
          </>
        )}
      </header>

      {!chants && <div data-heure="nuit"><Chargement quoi="Chargement des chants" /></div>}

      {chants && !une && (
        <section className="mil-large mil-silence" data-heure="nuit">
          <div className="mil-platine" aria-hidden="true"><i /></div>
          <div>
            <h2>{panne ? "Les chants ne se chargent pas." : "Les premiers chants arrivent bientôt."}</h2>
            <p>{panne ? "Vérifiez votre connexion, puis réessayez." : "Ils s’écouteront ici, sans quitter le site, même en changeant de page."}</p>
            <div className="mil-boutons">
              {panne && <button type="button" className="mil-bouton mil-plein" onClick={() => window.location.reload()}>Réessayer</button>}
              {youtube && <a className="mil-bouton mil-plein" href={normalizeExternalUrl(youtube)} target="_blank" rel="noopener noreferrer"><Youtube /> Voir la chaîne YouTube</a>}
              {isAdmin && <Link className="mil-bouton" to="/admin?section=discography">Ajouter un chant</Link>}
              {!isAdmin && !panne && <Link className="mil-bouton" to="/feed">Voir les enseignements</Link>}
            </div>
          </div>
        </section>
      )}

      {une && libre && (
        <section className="mil-large mil-dernier mil-une-chant" data-heure="nuit" aria-label="À écouter d’abord">
          <div>
            <Pochette titre={une.title} image={une.cover_image_url} grande />
            <div>
              <h2>{une.title}</h2>
              <p>{infos(une)}</p>
              <div className="mil-boutons mil-duo">
                <button type="button" className="mil-bouton mil-plein" onClick={() => lancer(une)}>
                  {joue(une) ? <Pause className="fill-current" /> : <Play className="fill-current" />}{joue(une) ? "Pause" : une.audio_url || une.video_url ? "Écouter" : "Lire les paroles"}
                </button>
                <Telecharger lien={getTrackDownloadUrl(une)} titre={une.title} />
              </div>
            </div>
          </div>
        </section>
      )}

      {une && (
        <div className="mil-large mil-mois-liste" data-heure={libre ? "aube" : "nuit"}>
          {groupes.map(({ nom, l }, i) => (
            <section key={nom || "seuls"} data-heure={!libre ? "nuit" : i === 0 ? "aube" : "jour"}>
              <h2>{nom || (groupes.length > 1 ? "Titres seuls" : "Tous les chants")}</h2>
              <ul>
                {l.map((t) => (
                  <li key={t.id} className={currentTrack?.id === t.id ? "mil-joue" : undefined}>
                    <button type="button" className="mil-touche" onClick={() => lancer(t)} aria-label={`${joue(t) ? "Mettre en pause" : t.audio_url ? "Écouter" : "Ouvrir"} ${t.title}`}>
                      <Pochette titre={t.title} image={t.cover_image_url} />
                      <span>{joue(t) ? <Pause className="fill-current" /> : t.audio_url ? <Play className="fill-current" /> : <Video />}</span>
                    </button>
                    <div>
                      <h3><button type="button" onClick={() => ouvrir(t)}>{t.title}</button></h3>
                      <p>{infos(t)}</p>
                      <div className="mil-suites">
                        {aFiche(t) && <button type="button" onClick={() => setFiche(t)}>Paroles</button>}
                        {t.video_url && <button type="button" onClick={() => setClip(t)}>Clip</button>}
                        <ShareButton title={`${t.title} — ${t.artist_name}`} description={t.description || "Écoutez ce chant du Règne Millénaire."} url={getTrackPath(t)} size="sm" />
                      </div>
                    </div>
                    <Telecharger lien={getTrackDownloadUrl(t)} titre={t.title} court />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!trouves.length && (
            <div className="mil-rien">
              <h2>Rien pour « {recherche} ».</h2>
              <p>Essayez un seul mot du titre ou des paroles.</p>
              <button type="button" className="mil-bouton mil-nuit" onClick={() => { setRecherche(""); setFiltre("tout"); }}>Tout revoir</button>
            </div>
          )}
          {youtube && <a className="mil-lien" href={normalizeExternalUrl(youtube)} target="_blank" rel="noopener noreferrer">Voir aussi la chaîne YouTube</a>}
        </div>
      )}

      <Dialog open={!!fiche} onOpenChange={(o) => !o && fermerFiche()}>
        <DialogContent className="mil-fiche">
          {fiche && (
            <>
              <DialogTitle>{fiche.title}</DialogTitle>
              <DialogDescription>{[fiche.artist_name, fiche.album_name, infos(fiche)].filter(Boolean).join(", ")}</DialogDescription>
              <div className="mil-paroles">
                {fiche.description && <p className="mil-mot">{fiche.description}</p>}
                {fiche.lyrics ? <p>{fiche.lyrics}</p> : <p>Les paroles ne sont pas encore en ligne.</p>}
                {AILLEURS.some(([, k]) => fiche[k]) && (
                  <p className="mil-ailleurs">Aussi sur {AILLEURS.filter(([, k]) => fiche[k]).map(([nom, k]) => <a key={k} href={normalizeExternalUrl(fiche[k]!)} target="_blank" rel="noopener noreferrer">{nom}</a>)}</p>
                )}
              </div>
              {(fiche.audio_url || fiche.video_url) && (
                <div className="mil-boutons mil-duo">
                  {fiche.audio_url && (
                    <button type="button" className="mil-bouton mil-plein" onClick={() => lancer(fiche)}>
                      {joue(fiche) ? <Pause className="fill-current" /> : <Play className="fill-current" />}{joue(fiche) ? "Pause" : "Écouter"}
                    </button>
                  )}
                  <Telecharger lien={getTrackDownloadUrl(fiche)} titre={fiche.title} />
                  {!fiche.audio_url && <button type="button" className="mil-bouton" onClick={() => { const t = fiche; fermerFiche(); setClip(t); }}>Voir le clip</button>}
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!clip} onOpenChange={(o) => !o && setClip(null)}>
        <DialogContent className="mil-fiche mil-fiche-video">
          {clip?.video_url && (
            <>
              <DialogTitle>{clip.title}</DialogTitle>
              <DialogDescription>{infos(clip)}</DialogDescription>
              <VideoPlayer src={clip.video_url} title={clip.title} poster={clip.cover_image_url} lazy={false} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageCiel>
  );
};

export default Discography;
