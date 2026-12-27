import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search as SearchIcon } from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import SEO from "@/components/SEO";
import UserAvatar from "@/components/UserAvatar";
import PageCiel from "@/components/millenium/PageCiel";
import Pochette from "@/components/millenium/Pochette";
import RangEnseignement from "@/components/millenium/RangEnseignement";
import { supabase } from "@/integrations/supabase/client";
import { type DiscographyTrack, getReleaseTypeLabel, getTrackPath } from "@/lib/discography";

type Teaching = {
  id: string;
  slug: string | null;
  title: string;
  excerpt: string | null;
  created_at: string;
  cover_image_url: string | null;
  video_url: string | null;
  video_thumbnail_url: string | null;
  author?: { full_name?: string } | null;
};

type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
};

const normalizeSearchTerm = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const getSearchVariants = (value: string) => {
  const normalized = normalizeSearchTerm(value);
  const variants = new Set([value.toLowerCase().trim(), normalized]);
  const aliases: Record<string, string[]> = {
    milenium: ["millenium", "millénium", "mouvement spirituel"],
    millenium: ["milenium", "millénium", "mouvement spirituel"],
    millénium: ["milenium", "millenium", "mouvement spirituel"],
    regne: ["règne", "royaume", "millénaire"],
    royaume: ["règne", "regne", "millénaire"],
    enseignement: ["enseignements", "prédication", "sermon"],
    enseignements: ["enseignement", "prédication", "sermon"],
    predication: ["prédication", "enseignement", "sermon"],
    zoviso: ["zovizo"],
    zovizo: ["zoviso"],
    banikoira: ["banikoara"],
    banikoara: ["banikoira"],
  };

  for (const [key, values] of Object.entries(aliases)) {
    if (normalized.includes(key)) values.forEach((variant) => variants.add(variant));
  }

  return [...variants].filter((term) => term.length >= 2);
};

const escapeSearchTerm = (term: string) => term.replace(/[,%()]/g, " ").trim();

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [searchInput, setSearchInput] = useState(query);
  const [teachings, setTeachings] = useState<Teaching[]>([]);
  const [tracks, setTracks] = useState<DiscographyTrack[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setTeachings([]);
      setTracks([]);
      setProfiles([]);
      return;
    }

    performSearch();
  }, [query]);

  const performSearch = async () => {
    setLoading(true);
    const searchTerms = getSearchVariants(query).map(escapeSearchTerm);
    const teachingFilters = searchTerms.flatMap((term) => [
      `title.ilike.%${term}%`,
      `content.ilike.%${term}%`,
      `excerpt.ilike.%${term}%`,
    ]);
    const profileFilters = searchTerms.flatMap((term) => [
      `full_name.ilike.%${term}%`,
      `bio.ilike.%${term}%`,
    ]);
    const trackFilters = searchTerms.flatMap((term) => [
      `title.ilike.%${term}%`,
      `album_name.ilike.%${term}%`,
      `theme.ilike.%${term}%`,
      `description.ilike.%${term}%`,
      `lyrics.ilike.%${term}%`,
    ]);

    try {
      const [teachingsRes, profilesRes, tracksRes] = await Promise.all([
        supabase
          .from("teachings")
          .select(
            `
          id,
          slug,
          title,
          excerpt,
          created_at,
          cover_image_url,
          video_url,
          video_thumbnail_url,
          author:author_id(id, full_name)
        `
          )
          .eq("published", true)
          .or(teachingFilters.join(","))
          .limit(12),
        supabase
          .from("profiles")
          .select("id, full_name, avatar_url, bio")
          .or(profileFilters.join(","))
          .limit(12),
        supabase
          .from("discography_tracks")
          .select("*")
          .eq("is_published", true)
          .or(trackFilters.join(","))
          .limit(12),
      ]);

      setTeachings((teachingsRes.data || []) as Teaching[]);
      setProfiles((profilesRes.data || []) as Profile[]);
      setTracks((tracksRes.error ? [] : tracksRes.data || []) as DiscographyTrack[]);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim().length < 2) return;
    setSearchParams({ q: searchInput.trim() });
  };

  const total = teachings.length + tracks.length + profiles.length;

  return (
    <PageCiel className="mil-biblio" cle={`${query}-${loading}`}>
      <SEO
        title="Recherche d’enseignements et membres | MILLENIUM"
        description="Recherchez parmi les enseignements et membres de la communauté MILLENIUM. Trouvez les messages de ZOVIZO et du Règne Millénaire."
        path="/search"
        keywords={["recherche MILLENIUM", "milenium", "millénium", "trouver enseignement ZOVIZO", "chercher Règne Millénaire", "prédication Bénin", "zoviso"]}
      />
      <header className="mil-large mil-biblio-tete" data-heure="nuit">
        <h1>Chercher partout</h1>
        <form onSubmit={handleSearch} className="mil-champ" role="search">
          <SearchIcon aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Enseignement, chant, membre"
            aria-label="Chercher dans tout le site"
            enterKeyHint="search"
          />
          <button type="submit" aria-label="Lancer la recherche"><ArrowRight /></button>
        </form>
        {query && <p className="mil-compte" aria-live="polite">{loading ? "" : total ? `${total} résultat${total > 1 ? "s" : ""} pour « ${query} »` : ""}</p>}
      </header>

      <div className="mil-large mil-mois-liste" data-heure="nuit">
        {loading && <Chargement quoi="Recherche en cours" />}
        {!loading && teachings.length > 0 && (
          <section><h2>Enseignements</h2><ul>{teachings.map((t) => <RangEnseignement key={t.id} {...t} />)}</ul></section>
        )}
        {!loading && tracks.length > 0 && (
          <section>
            <h2>Chants</h2>
            <ul>
              {tracks.map((t) => (
                <li key={t.id}>
                  <Pochette titre={t.title} image={t.cover_image_url} />
                  <div>
                    <h3><Link to={getTrackPath(t)}>{t.title}</Link></h3>
                    <p>{[getReleaseTypeLabel(t.release_type), t.release_year].filter(Boolean).join(", ")}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!loading && profiles.length > 0 && (
          <section>
            <h2>Membres</h2>
            <ul className="mil-membres">
              {profiles.map((p) => (
                <li key={p.id}>
                  <UserAvatar src={p.avatar_url} name={p.full_name || "Membre"} className="h-14 w-14" />
                  <div><h3><Link to={`/profile/${p.id}`}>{p.full_name || "Membre"}</Link></h3>{p.bio && <p className="line-clamp-2">{p.bio}</p>}</div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {query && !loading && !total && (
          <div className="mil-rien">
            <h2>Rien pour « {query} ».</h2>
            <p>Essayez un seul mot, ou parcourez tous les enseignements.</p>
            <Link to="/feed" className="mil-bouton mil-nuit">Voir les enseignements</Link>
          </div>
        )}
      </div>
    </PageCiel>
  );
};

export default SearchResults;
