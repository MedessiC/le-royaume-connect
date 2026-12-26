import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import GoldBadge from "@/components/GoldBadge";
import ShareButton from "@/components/ShareButton";
import VideoPlayer from "@/components/VideoPlayer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import { normalizeExternalUrl } from "@/lib/url";
import {
  type DiscographyTrack,
  formatTrackDuration,
  getReleaseTypeLabel,
  getTrackPath,
  toAudioTrack,
} from "@/lib/discography";
import {
  Crown,
  Disc3,
  ExternalLink,
  FileText,
  Headphones,
  Music,
  Pause,
  Play,
  Radio,
  Search,
  Settings2,
  Sparkles,
  Video,
  Youtube,
} from "lucide-react";

type FilterKind = "all" | "single" | "album_ep" | "cantique" | "hymne" | "video";

const FILTER_OPTIONS: { id: FilterKind; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "single", label: "Singles" },
  { id: "album_ep", label: "Albums / EP" },
  { id: "cantique", label: "Cantiques" },
  { id: "hymne", label: "Hymnes" },
  { id: "video", label: "Clips Vidéo" },
];

const PlayingEqualizer = () => (
  <span className="inline-flex items-end gap-[2px] h-3.5" aria-hidden="true">
    <span className="w-0.5 bg-current animate-[pulse_0.6s_ease-in-out_infinite]" style={{ height: "55%" }} />
    <span className="w-0.5 bg-current animate-[pulse_0.8s_ease-in-out_infinite]" style={{ height: "100%" }} />
    <span className="w-0.5 bg-current animate-[pulse_0.5s_ease-in-out_infinite]" style={{ height: "45%" }} />
  </span>
);

const Discography = () => {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentTrack, isPlaying, playTrack, playQueue } = useAudioPlayer();

  const [tracks, setTracks] = useState<DiscographyTrack[]>([]);
  const [youtubeChannelUrl, setYoutubeChannelUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKind>("all");
  const [selectedAlbum, setSelectedAlbum] = useState<string>("all");

  const [detailsTrack, setDetailsTrack] = useState<DiscographyTrack | null>(null);
  const [videoTrack, setVideoTrack] = useState<DiscographyTrack | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadDiscography = async () => {
      setLoading(true);
      const [tracksRes, settingsRes] = await Promise.all([
        supabase
          .from("discography_tracks")
          .select("*")
          .eq("is_published", true)
          .order("is_featured", { ascending: false })
          .order("order_index", { ascending: true })
          .order("created_at", { ascending: false }),
        supabase
          .from("home_settings")
          .select("youtube_channel_url")
          .limit(1)
          .maybeSingle(),
      ]);

      if (cancelled) return;

      if (tracksRes.error) {
        console.warn("Could not load discography_tracks:", tracksRes.error.message);
      }
      setTracks(tracksRes.data ?? []);
      setYoutubeChannelUrl(settingsRes.data?.youtube_channel_url ?? null);
      setLoading(false);
    };

    loadDiscography();
    return () => {
      cancelled = true;
    };
  }, []);

  // Open track details automatically if URL contains ?track=slug-or-id
  const requestedTrackParam = searchParams.get("track");
  useEffect(() => {
    if (!requestedTrackParam || !tracks.length) return;
    const match = tracks.find(
      (t) => t.id === requestedTrackParam || t.slug === requestedTrackParam,
    );
    if (match) {
      setDetailsTrack(match);
    }
  }, [requestedTrackParam, tracks]);

  const albums = useMemo(() => {
    const names = new Set<string>();
    tracks.forEach((t) => {
      if (t.album_name?.trim()) names.add(t.album_name.trim());
    });
    return Array.from(names);
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((track) => {
      const matchesKind =
        filter === "all" ||
        (filter === "single" && track.release_type === "single") ||
        (filter === "album_ep" && (track.release_type === "album" || track.release_type === "ep")) ||
        (filter === "cantique" && track.release_type === "cantique") ||
        (filter === "hymne" && track.release_type === "hymne") ||
        (filter === "video" && Boolean(track.video_url));

      const matchesAlbum =
        selectedAlbum === "all" ||
        (track.album_name?.trim() || "") === selectedAlbum;

      const matchesQuery =
        !q ||
        track.title.toLowerCase().includes(q) ||
        track.artist_name.toLowerCase().includes(q) ||
        (track.album_name && track.album_name.toLowerCase().includes(q)) ||
        (track.theme && track.theme.toLowerCase().includes(q)) ||
        (track.description && track.description.toLowerCase().includes(q)) ||
        (track.lyrics && track.lyrics.toLowerCase().includes(q));

      return matchesKind && matchesAlbum && matchesQuery;
    });
  }, [tracks, filter, selectedAlbum, search]);

  const playableFilteredQueue = useMemo(
    () => filteredTracks.filter((t) => Boolean(t.audio_url)).map(toAudioTrack),
    [filteredTracks],
  );

  const playableAllQueue = useMemo(
    () => tracks.filter((t) => Boolean(t.audio_url)).map(toAudioTrack),
    [tracks],
  );

  const featuredTrack = useMemo(
    () => tracks.find((t) => t.is_featured) || tracks[0] || null,
    [tracks],
  );

  const videoCount = useMemo(
    () => tracks.filter((t) => Boolean(t.video_url)).length,
    [tracks],
  );

  const audioCount = playableAllQueue.length;

  const handlePlayTrack = (track: DiscographyTrack) => {
    if (!track.audio_url) {
      if (track.video_url) {
        setVideoTrack(track);
      } else {
        setDetailsTrack(track);
      }
      return;
    }

    const queueSource = playableFilteredQueue.some((item) => item.id === track.id)
      ? playableFilteredQueue
      : playableAllQueue;

    playTrack(toAudioTrack(track), queueSource);
  };

  const handlePlayAll = () => {
    if (!playableAllQueue.length) {
      if (featuredTrack?.video_url) setVideoTrack(featuredTrack);
      return;
    }
    const activeInQueue = currentTrack && playableAllQueue.some((item) => item.id === currentTrack.id);
    if (activeInQueue) {
      playTrack(currentTrack, playableAllQueue);
    } else {
      playQueue(playableAllQueue, 0);
    }
  };

  const closeDetailsModal = () => {
    setDetailsTrack(null);
    if (searchParams.has("track")) {
      const next = new URLSearchParams(searchParams);
      next.delete("track");
      setSearchParams(next, { replace: true });
    }
  };

  const isQueuePlayingNow =
    Boolean(currentTrack) &&
    isPlaying &&
    playableAllQueue.some((item) => item.id === currentTrack?.id);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground selection:bg-gold selection:text-slate-950">
      <SEO
        title="Discographie du Roi ZOVIZO — Musiques & Cantiques | MILLENIUM"
        description="Écoutez la discographie officielle du Roi ZOVIZO : cantiques, hymnes, singles, albums et clips spirituels du Règne Millénaire."
        path="/discographie"
        keywords={[
          "discographie ZOVIZO",
          "musique ZOVIZO",
          "cantiques MILLENIUM",
          "chants du Roi",
          "Règne Millénaire musique",
          "Banikoara",
        ]}
      />
      <Navbar />

      <main className="flex-1 pt-14 sm:pt-16 pb-24 md:pb-16">
        {/* ── COMPACT STREAMING HERO (Proposal 2) ── */}
        <section className="relative overflow-hidden border-b border-border/60 bg-slate-950 text-white">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute -top-24 left-1/4 w-80 h-80 rounded-full bg-gold/15 blur-[120px]" />
            <div className="absolute bottom-0 right-1/5 w-80 h-80 rounded-full bg-royal/25 blur-[120px]" />
          </div>

          <div className="relative z-10 container mx-auto px-4 sm:px-6 max-w-6xl py-8 sm:py-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-4 sm:gap-6">
                {/* Cover Medallion */}
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-gold/40 bg-gradient-to-br from-royal-deep via-slate-900 to-amber-700/70 shadow-gold flex-shrink-0 flex items-center justify-center">
                  {featuredTrack?.cover_image_url ? (
                    <img
                      src={featuredTrack.cover_image_url}
                      alt={featuredTrack.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Crown className="w-10 h-10 sm:w-12 sm:h-12 text-gold" />
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold">
                    <Music className="w-3.5 h-3.5" />
                    <span>Discographie Officielle</span>
                  </div>
                  <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight flex items-center gap-2 flex-wrap">
                    <span>Les Musiques du Roi</span>
                    <span className="text-gold notranslate inline-flex items-center gap-1.5" translate="no">
                      ZOVIZO
                      <GoldBadge hasGoldBadge={true} className="w-5 h-5" />
                    </span>
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                    Écoutez les compositions spirituelles, cantiques et clips dédiés à l'extension du Règne Millénaire. Lecture continue active sur tout le site.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
                      <Disc3 className="w-3.5 h-3.5 text-gold" />
                      {tracks.length} {tracks.length > 1 ? "œuvres" : "œuvre"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
                      <Headphones className="w-3.5 h-3.5 text-gold" />
                      {audioCount} audio{audioCount > 1 ? "s" : ""}
                    </span>
                    {videoCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
                        <Video className="w-3.5 h-3.5 text-gold" />
                        {videoCount} clip{videoCount > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Hero Actions */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {audioCount > 0 && (
                  <Button
                    onClick={handlePlayAll}
                    className="rounded-full bg-gold hover:bg-gold-light text-slate-950 font-bold text-xs sm:text-sm px-5 py-2.5 h-auto shadow-gold gap-2"
                  >
                    {isQueuePlayingNow ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" />
                        <span>Mettre en pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                        <span>Lecture continue</span>
                      </>
                    )}
                  </Button>
                )}

                {isAdmin && (
                  <Link to="/admin?section=discography">
                    <Button
                      variant="outline"
                      className="rounded-full border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white text-xs sm:text-sm gap-2"
                    >
                      <Settings2 className="w-4 h-4 text-gold" />
                      <span>Gérer (Admin)</span>
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── MAIN CATALOGUE STREAMING CONTAINER ── */}
        <section className="container mx-auto px-4 sm:px-6 max-w-6xl py-6 sm:py-10 space-y-6">
          {/* Featured Highlight Banner (compact audio-first card if featured track exists) */}
          {!loading && featuredTrack && (
            <div className="rounded-2xl border border-gold/30 bg-card/80 backdrop-blur-sm p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => handlePlayTrack(featuredTrack)}
                  aria-label={`Lire ${featuredTrack.title}`}
                  className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-gold/40 bg-gradient-to-br from-royal-deep to-slate-900 flex-shrink-0 group"
                >
                  {featuredTrack.cover_image_url ? (
                    <img
                      src={featuredTrack.cover_image_url}
                      alt={featuredTrack.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gold">
                      <Music className="w-7 h-7" />
                    </div>
                  )}
                  <span className="absolute inset-0 bg-black/35 flex items-center justify-center text-white opacity-90 group-hover:bg-black/50 transition-colors">
                    {currentTrack?.id === featuredTrack.id && isPlaying ? (
                      <Pause className="w-6 h-6 fill-current text-gold" />
                    ) : (
                      <Play className="w-6 h-6 fill-current text-gold ml-0.5" />
                    )}
                  </span>
                </button>

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold/15 text-gold text-xs font-bold uppercase tracking-wider">
                      <Sparkles className="w-3 h-3" /> À la Une
                    </span>
                    <span className="text-xs text-muted-foreground font-medium">
                      {getReleaseTypeLabel(featuredTrack.release_type)}
                      {featuredTrack.release_year ? ` · ${featuredTrack.release_year}` : ""}
                      {featuredTrack.duration_seconds ? ` · ${formatTrackDuration(featuredTrack.duration_seconds)}` : ""}
                    </span>
                  </div>
                  <h2 className="font-display text-base sm:text-xl font-extrabold text-foreground truncate">
                    {featuredTrack.title}
                  </h2>
                  {featuredTrack.description && (
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-1">
                      {featuredTrack.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {featuredTrack.audio_url && (
                  <Button
                    size="sm"
                    onClick={() => handlePlayTrack(featuredTrack)}
                    className="rounded-full bg-gold hover:bg-gold-light text-slate-950 font-bold text-xs gap-1.5"
                  >
                    {currentTrack?.id === featuredTrack.id && isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" /> Écouter
                      </>
                    )}
                  </Button>
                )}
                {featuredTrack.video_url && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setVideoTrack(featuredTrack)}
                    className="rounded-full text-xs gap-1.5 border-border hover:border-gold/50"
                  >
                    <Video className="w-3.5 h-3.5 text-red-500" /> Clip
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDetailsTrack(featuredTrack)}
                  className="rounded-full text-xs gap-1.5 border-border hover:border-gold/50"
                >
                  <FileText className="w-3.5 h-3.5 text-gold" /> Paroles & Détails
                </Button>
              </div>
            </div>
          )}

          {/* Search & Filter Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative w-full lg:max-w-sm">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un chant, un album, un thème..."
                className="pl-10 h-10 rounded-xl bg-card border-border text-sm"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {FILTER_OPTIONS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                      active
                        ? "bg-gold text-slate-950 border-gold shadow-sm"
                        : "bg-card text-foreground/80 border-border hover:border-gold/50"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Album Filter Strip (shown only when albums exist) */}
          {albums.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
                Albums / Projets :
              </span>
              <button
                type="button"
                onClick={() => setSelectedAlbum("all")}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                  selectedAlbum === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                Tous
              </button>
              {albums.map((album) => (
                <button
                  key={album}
                  type="button"
                  onClick={() => setSelectedAlbum(album)}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    selectedAlbum === album
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {album}
                </button>
              ))}
            </div>
          )}

          {/* Tracklist Container */}
          {loading ? (
            <div className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 flex items-center gap-4 animate-pulse">
                  <div className="w-12 h-12 rounded-xl bg-muted shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/2 rounded bg-muted" />
                    <div className="h-3 w-1/3 rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : tracks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 sm:p-12 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gold/15 text-gold flex items-center justify-center border border-gold/30">
                <Music className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
                  La discographie est en cours de préparation
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Les compositions spirituelles et cantiques officiels du Roi ZOVIZO seront bientôt disponibles à l'écoute ici.
                </p>
              </div>
              {isAdmin && (
                <Link to="/admin?section=discography" className="inline-block">
                  <Button className="rounded-full bg-gold hover:bg-gold-light text-slate-950 font-bold text-xs sm:text-sm gap-2">
                    <Settings2 className="w-4 h-4" />
                    Ajouter le premier titre dans l'Admin
                  </Button>
                </Link>
              )}
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-foreground">
                Aucun titre ne correspond à vos critères.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                  setSelectedAlbum("all");
                }}
                className="rounded-full text-xs"
              >
                Réinitialiser les filtres
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border shadow-sm">
              {/* Desktop / Tablet Column Header */}
              <div className="hidden md:grid md:grid-cols-[48px_1fr_140px_210px_76px] gap-4 items-center px-5 py-3 bg-muted/40 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <span>#</span>
                <span>Titre & Thème</span>
                <span>Format</span>
                <span>Actions</span>
                <span className="text-right">Durée</span>
              </div>

              {filteredTracks.map((track, index) => {
                const isSelected = currentTrack?.id === track.id;
                const isTrackPlaying = isSelected && isPlaying;
                const hasDetails = Boolean(
                  track.lyrics ||
                    track.description ||
                    track.youtube_url ||
                    track.spotify_url ||
                    track.apple_music_url ||
                    track.audiomack_url,
                );

                return (
                  <div
                    key={track.id}
                    className={`transition-colors ${
                      isSelected ? "bg-gold/10" : "hover:bg-muted/35"
                    }`}
                  >
                    {/* ── MOBILE ROW (< md): Touch-first responsive card ── */}
                    <div className="md:hidden p-3.5 space-y-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handlePlayTrack(track)}
                          aria-label={
                            track.audio_url
                              ? isTrackPlaying
                                ? `Mettre en pause ${track.title}`
                                : `Écouter ${track.title}`
                              : `Ouvrir ${track.title}`
                          }
                          className="relative w-14 h-14 rounded-xl overflow-hidden border border-border bg-gradient-to-br from-royal-deep to-slate-900 flex-shrink-0 flex items-center justify-center text-gold"
                        >
                          {track.cover_image_url ? (
                            <img
                              src={track.cover_image_url}
                              alt={track.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <Music className="w-6 h-6" />
                          )}
                          <span className="absolute inset-0 bg-black/35 flex items-center justify-center text-white">
                            {isTrackPlaying ? (
                              <Pause className="w-5 h-5 fill-current text-gold" />
                            ) : track.audio_url ? (
                              <Play className="w-5 h-5 fill-current text-gold ml-0.5" />
                            ) : track.video_url ? (
                              <Video className="w-5 h-5 text-gold" />
                            ) : (
                              <FileText className="w-5 h-5 text-gold" />
                            )}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold uppercase tracking-wide text-gold">
                              {getReleaseTypeLabel(track.release_type)}
                            </span>
                            {track.release_year && (
                              <span className="text-xs text-muted-foreground">· {track.release_year}</span>
                            )}
                            {track.duration_seconds ? (
                              <span className="text-xs font-mono text-muted-foreground ml-auto">
                                {formatTrackDuration(track.duration_seconds)}
                              </span>
                            ) : null}
                          </div>

                          <h3
                            className={`font-display font-bold text-sm leading-snug line-clamp-2 mt-0.5 ${
                              isSelected ? "text-gold" : "text-foreground"
                            }`}
                          >
                            {track.title}
                          </h3>

                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {track.album_name || track.theme || track.artist_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {track.audio_url && (
                            <Button
                              size="sm"
                              variant={isTrackPlaying ? "default" : "outline"}
                              onClick={() => handlePlayTrack(track)}
                              className={`h-8 rounded-full text-xs font-bold gap-1.5 ${
                                isTrackPlaying
                                  ? "bg-gold text-slate-950 hover:bg-gold-light"
                                  : "border-gold/35 text-foreground hover:border-gold"
                              }`}
                            >
                              {isTrackPlaying ? (
                                <>
                                  <PlayingEqualizer /> Pause
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5 fill-current" /> Écouter
                                </>
                              )}
                            </Button>
                          )}

                          {track.video_url && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setVideoTrack(track)}
                              className="h-8 rounded-full text-xs gap-1.5"
                            >
                              <Video className="w-3.5 h-3.5 text-red-500" /> Clip
                            </Button>
                          )}

                          {hasDetails && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDetailsTrack(track)}
                              className="h-8 rounded-full text-xs gap-1.5"
                            >
                              <FileText className="w-3.5 h-3.5 text-gold" /> Paroles
                            </Button>
                          )}
                        </div>

                        <ShareButton
                          title={`${track.title} — ${track.artist_name}`}
                          description={track.description || "Écoutez ce cantique du Règne Millénaire."}
                          url={getTrackPath(track)}
                          size="sm"
                        />
                      </div>
                    </div>

                    {/* ── DESKTOP / TABLET ROW (md+) ── */}
                    <div className="hidden md:grid md:grid-cols-[48px_1fr_140px_210px_76px] gap-4 items-center px-5 py-3.5">
                      <div>
                        <button
                          type="button"
                          onClick={() => handlePlayTrack(track)}
                          aria-label={
                            track.audio_url
                              ? isTrackPlaying
                                ? `Mettre en pause ${track.title}`
                                : `Écouter ${track.title}`
                              : `Ouvrir ${track.title}`
                          }
                          className={`w-9 h-9 rounded-full border flex items-center justify-center text-xs font-bold transition-all ${
                            isTrackPlaying
                              ? "bg-gold text-slate-950 border-gold shadow-gold"
                              : isSelected
                              ? "bg-gold/20 text-gold border-gold/40"
                              : "bg-background text-muted-foreground border-border hover:border-gold hover:text-gold"
                          }`}
                        >
                          {isTrackPlaying ? (
                            <PlayingEqualizer />
                          ) : track.audio_url ? (
                            <span className="tabular-nums">{String(index + 1).padStart(2, "0")}</span>
                          ) : (
                            <Video className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center gap-3.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handlePlayTrack(track)}
                          className="relative w-12 h-12 rounded-xl overflow-hidden border border-border bg-gradient-to-br from-royal-deep to-slate-900 flex-shrink-0 flex items-center justify-center group"
                        >
                          {track.cover_image_url ? (
                            <img
                              src={track.cover_image_url}
                              alt={track.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <Music className="w-5 h-5 text-gold" />
                          )}
                          <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-gold">
                            {isTrackPlaying ? (
                              <Pause className="w-4 h-4 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            )}
                          </span>
                        </button>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => (hasDetails ? setDetailsTrack(track) : handlePlayTrack(track))}
                              className={`font-display font-bold text-sm truncate text-left hover:text-gold transition-colors ${
                                isSelected ? "text-gold" : "text-foreground"
                              }`}
                            >
                              {track.title}
                            </button>
                            {track.is_featured && (
                              <Badge variant="outline" className="border-gold/40 text-gold bg-gold/10 text-[10px] shrink-0">
                                Phare
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {track.artist_name}
                            {track.album_name ? ` · ${track.album_name}` : ""}
                            {track.theme ? ` · ${track.theme}` : ""}
                            {track.release_year ? ` · ${track.release_year}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="text-xs font-semibold">
                          {getReleaseTypeLabel(track.release_type)}
                        </Badge>
                        {track.video_url && (
                          <Badge variant="outline" className="border-red-500/30 text-red-500 bg-red-500/10 text-xs">
                            Clip
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {track.audio_url && (
                          <Button
                            size="sm"
                            variant={isTrackPlaying ? "default" : "outline"}
                            onClick={() => handlePlayTrack(track)}
                            className={`h-8 rounded-full text-xs font-bold px-3 gap-1 ${
                              isTrackPlaying ? "bg-gold text-slate-950 hover:bg-gold-light" : ""
                            }`}
                          >
                            {isTrackPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                            <span>{isTrackPlaying ? "Pause" : "Écouter"}</span>
                          </Button>
                        )}

                        {track.video_url && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setVideoTrack(track)}
                            className="h-8 rounded-full text-xs px-3 gap-1"
                            title="Regarder le clip"
                          >
                            <Video className="w-3.5 h-3.5 text-red-500" />
                            <span>Clip</span>
                          </Button>
                        )}

                        {hasDetails && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDetailsTrack(track)}
                            className="h-8 rounded-full text-xs px-3"
                            title="Paroles et message"
                          >
                            Paroles
                          </Button>
                        )}

                        <ShareButton
                          title={`${track.title} — ${track.artist_name}`}
                          description={track.description || "Écoutez ce cantique du Règne Millénaire."}
                          url={getTrackPath(track)}
                          size="sm"
                        />
                      </div>

                      <div className="text-right font-mono text-xs text-muted-foreground tabular-nums">
                        {formatTrackDuration(track.duration_seconds)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Official Streaming Channels Footer Strip */}
          {youtubeChannelUrl && (
            <div className="rounded-2xl border border-border bg-card/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/15 text-red-500 flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Chaîne YouTube Officielle</p>
                  <p className="text-xs text-muted-foreground">
                    Retrouvez également les clips et diffusions musicales sur notre chaîne officielle.
                  </p>
                </div>
              </div>
              <a
                href={normalizeExternalUrl(youtubeChannelUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0"
              >
                <Button variant="outline" className="rounded-full text-xs font-bold gap-2 border-red-500/30 hover:bg-red-500/10">
                  <Youtube className="w-4 h-4 text-red-500" />
                  Ouvrir YouTube
                  <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </a>
            </div>
          )}
        </section>
      </main>

      <Footer />

      {/* ── DIALOG: PAROLES, MESSAGE & PLATEFORMES ── */}
      <Dialog open={Boolean(detailsTrack)} onOpenChange={(open) => !open && closeDetailsModal()}>
        <DialogContent className="max-w-2xl max-h-[88vh] flex flex-col overflow-hidden p-0">
          {detailsTrack && (
            <>
              <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border space-y-2 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-gold/40 bg-gradient-to-br from-royal-deep to-slate-900 shrink-0 flex items-center justify-center">
                    {detailsTrack.cover_image_url ? (
                      <img
                        src={detailsTrack.cover_image_url}
                        alt={detailsTrack.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Music className="w-6 h-6 text-gold" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold uppercase tracking-wider text-gold">
                        {getReleaseTypeLabel(detailsTrack.release_type)}
                      </span>
                      {detailsTrack.release_year && (
                        <span className="text-xs text-muted-foreground">· {detailsTrack.release_year}</span>
                      )}
                      {detailsTrack.duration_seconds ? (
                        <span className="text-xs font-mono text-muted-foreground">
                          · {formatTrackDuration(detailsTrack.duration_seconds)}
                        </span>
                      ) : null}
                    </div>
                    <DialogTitle className="font-display text-lg sm:text-xl font-extrabold text-foreground">
                      {detailsTrack.title}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      {detailsTrack.artist_name}
                      {detailsTrack.album_name ? ` · Album : ${detailsTrack.album_name}` : ""}
                      {detailsTrack.theme ? ` · ${detailsTrack.theme}` : ""}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
                {detailsTrack.description && (
                  <div className="p-4 rounded-xl bg-gold/10 border border-gold/25 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-gold">
                      Message spirituel & Contexte
                    </p>
                    <p className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                      {detailsTrack.description}
                    </p>
                  </div>
                )}

                {detailsTrack.lyrics ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Paroles
                    </p>
                    <div className="p-4 sm:p-5 rounded-xl bg-muted/40 border border-border text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-wrap font-body">
                      {detailsTrack.lyrics}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    Les paroles de cette composition seront ajoutées prochainement.
                  </p>
                )}

                {(detailsTrack.youtube_url ||
                  detailsTrack.spotify_url ||
                  detailsTrack.apple_music_url ||
                  detailsTrack.audiomack_url) && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Écouter aussi sur
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {detailsTrack.youtube_url && (
                        <a
                          href={normalizeExternalUrl(detailsTrack.youtube_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" variant="outline" className="rounded-full text-xs gap-1.5 border-red-500/30 text-red-500">
                            <Youtube className="w-3.5 h-3.5" /> YouTube <ExternalLink className="w-3 h-3" />
                          </Button>
                        </a>
                      )}
                      {detailsTrack.spotify_url && (
                        <a
                          href={normalizeExternalUrl(detailsTrack.spotify_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" variant="outline" className="rounded-full text-xs gap-1.5 border-emerald-500/30 text-emerald-500">
                            Spotify <ExternalLink className="w-3 h-3" />
                          </Button>
                        </a>
                      )}
                      {detailsTrack.apple_music_url && (
                        <a
                          href={normalizeExternalUrl(detailsTrack.apple_music_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" variant="outline" className="rounded-full text-xs gap-1.5">
                            Apple Music <ExternalLink className="w-3 h-3" />
                          </Button>
                        </a>
                      )}
                      {detailsTrack.audiomack_url && (
                        <a
                          href={normalizeExternalUrl(detailsTrack.audiomack_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" variant="outline" className="rounded-full text-xs gap-1.5 border-amber-500/30 text-amber-500">
                            Audiomack <ExternalLink className="w-3 h-3" />
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5 border-t border-border flex flex-wrap items-center justify-between gap-2 bg-card">
                <div className="flex flex-wrap items-center gap-2">
                  {detailsTrack.audio_url && (
                    <Button
                      size="sm"
                      onClick={() => handlePlayTrack(detailsTrack)}
                      className="rounded-full bg-gold hover:bg-gold-light text-slate-950 font-bold text-xs gap-1.5"
                    >
                      {currentTrack?.id === detailsTrack.id && isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5 fill-current" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" /> Écouter
                        </>
                      )}
                    </Button>
                  )}
                  {detailsTrack.video_url && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const target = detailsTrack;
                        closeDetailsModal();
                        setVideoTrack(target);
                      }}
                      className="rounded-full text-xs gap-1.5"
                    >
                      <Video className="w-3.5 h-3.5 text-red-500" /> Voir le clip
                    </Button>
                  )}
                </div>

                <Button variant="ghost" size="sm" onClick={closeDetailsModal} className="text-xs">
                  Fermer
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── DIALOG: CLIP VIDÉO ── */}
      <Dialog open={Boolean(videoTrack)} onOpenChange={(open) => !open && setVideoTrack(null)}>
        <DialogContent className="max-w-3xl p-4 sm:p-6">
          {videoTrack && videoTrack.video_url && (
            <div className="space-y-4">
              <DialogHeader className="text-left">
                <DialogTitle className="font-display text-lg sm:text-xl font-bold">
                  {videoTrack.title}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {videoTrack.artist_name} · {getReleaseTypeLabel(videoTrack.release_type)}
                  {videoTrack.release_year ? ` · ${videoTrack.release_year}` : ""}
                </DialogDescription>
              </DialogHeader>
              <VideoPlayer
                src={videoTrack.video_url}
                title={videoTrack.title}
                poster={videoTrack.cover_image_url}
                lazy={false}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Discography;
