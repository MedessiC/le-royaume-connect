import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAudioPlayer } from "@/context/AudioPlayerContext";
import {
  type DiscographyTrack,
  formatTrackDuration,
  getReleaseTypeLabel,
  getTrackPath,
  toAudioTrack,
} from "@/lib/discography";
import { ArrowRight, Crown, FileText, Music, Pause, Play, Video } from "lucide-react";

const DiscographySection = () => {
  const { currentTrack, isPlaying, playTrack, playQueue } = useAudioPlayer();
  const [tracks, setTracks] = useState<DiscographyTrack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadTracks = async () => {
      const { data, error } = await supabase
        .from("discography_tracks")
        .select("*")
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("order_index", { ascending: true })
        .order("created_at", { ascending: false })
        .limit(6);

      if (cancelled) return;
      if (error) {
        console.debug("DiscographySection skipped:", error.message);
      }
      setTracks(data ?? []);
      setLoading(false);
    };

    loadTracks();
    return () => {
      cancelled = true;
    };
  }, []);

  const playableQueue = useMemo(
    () => tracks.filter((t) => Boolean(t.audio_url)).map(toAudioTrack),
    [tracks],
  );

  if (loading) {
    return (
      <section className="py-12 md:py-24 bg-background">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="h-56 rounded-2xl bg-muted animate-pulse" />
        </div>
      </section>
    );
  }

  if (!tracks.length) return null;

  const featured = tracks[0];
  const secondary = tracks.slice(1, 5);
  const isFeaturedPlaying = currentTrack?.id === featured.id && isPlaying;

  const handlePlay = (track: DiscographyTrack) => {
    if (!track.audio_url) return;
    playTrack(toAudioTrack(track), playableQueue);
  };

  return (
    <section className="py-14 md:py-24 bg-section-alt border-y border-border/50 relative overflow-hidden">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 md:mb-12">
          <div>
            <div className="section-eyebrow mb-2">Œuvre Musicale du Roi</div>
            <h2 className="font-display text-2xl md:text-4xl lg:text-5xl font-extrabold text-foreground tracking-tight">
              Discographie de <span className="text-gold notranslate" translate="no">ZOVIZO</span>
            </h2>
            <p className="text-muted-foreground text-xs sm:text-sm max-w-xl mt-2">
              Cantiques, hymnes et compositions spirituelles dédiés à l'extension du Règne Millénaire.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {playableQueue.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => playQueue(playableQueue, 0)}
                className="rounded-full border-gold/40 text-foreground hover:bg-gold/10 hover:text-gold font-bold text-xs gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current text-gold" /> Tout écouter
              </Button>
            )}
            <Link to="/discographie">
              <Button className="rounded-full bg-gold hover:bg-gold-light text-slate-950 font-bold text-xs sm:text-sm gap-1.5">
                Catalogue complet <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Responsive Streaming Spotlight + List */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-5 items-stretch">
          {/* Featured Royal Card */}
          <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-slate-950 via-royal-deep/90 to-slate-950 text-white p-5 sm:p-7 flex flex-col justify-between shadow-royal">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold text-slate-950 text-xs font-extrabold uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" /> À la Une
              </span>
              <span className="text-xs font-mono text-amber-200">
                {getReleaseTypeLabel(featured.release_type)}
                {featured.release_year ? ` · ${featured.release_year}` : ""}
                {featured.duration_seconds ? ` · ${formatTrackDuration(featured.duration_seconds)}` : ""}
              </span>
            </div>

            <div className="my-6 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border border-gold/40 bg-white/10 flex-shrink-0 flex items-center justify-center">
                {featured.cover_image_url ? (
                  <img
                    src={featured.cover_image_url}
                    alt={featured.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Music className="w-9 h-9 text-gold" />
                )}
              </div>
              <div className="min-w-0 space-y-1.5">
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
                  {featured.title}
                </h3>
                {featured.description && (
                  <p className="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">
                    {featured.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {featured.audio_url ? (
                <Button
                  onClick={() => handlePlay(featured)}
                  className="rounded-full bg-gold hover:bg-gold-light text-slate-950 font-bold text-xs sm:text-sm gap-2"
                >
                  {isFeaturedPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" /> En lecture
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current ml-0.5" /> Écouter
                    </>
                  )}
                </Button>
              ) : null}

              <Link to={getTrackPath(featured)}>
                <Button
                  variant="outline"
                  className="rounded-full border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white text-xs sm:text-sm gap-1.5"
                >
                  <FileText className="w-4 h-4 text-gold" /> Paroles & Détails
                </Button>
              </Link>
            </div>
          </div>

          {/* Secondary Tracklist */}
          <div className="rounded-2xl border border-border bg-card divide-y divide-border flex flex-col justify-between overflow-hidden">
            {secondary.length === 0 ? (
              <div className="p-6 flex flex-col items-center justify-center text-center h-full space-y-3">
                <Music className="w-8 h-8 text-gold/70" />
                <p className="text-sm font-semibold text-foreground">
                  Découvrez tous les détails dans le catalogue
                </p>
                <Link to="/discographie">
                  <Button variant="outline" size="sm" className="rounded-full text-xs">
                    Ouvrir la discographie
                  </Button>
                </Link>
              </div>
            ) : (
              secondary.map((track) => {
                const active = currentTrack?.id === track.id && isPlaying;
                return (
                  <div
                    key={track.id}
                    className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                      currentTrack?.id === track.id ? "bg-gold/10" : "hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handlePlay(track)}
                        disabled={!track.audio_url}
                        aria-label={`Lire ${track.title}`}
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                          active
                            ? "bg-gold text-slate-950 border-gold"
                            : "bg-muted/60 text-foreground border-border hover:border-gold hover:text-gold disabled:opacity-50"
                        }`}
                      >
                        {active ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : track.audio_url ? (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        ) : track.video_url ? (
                          <Video className="w-4 h-4 text-red-500" />
                        ) : (
                          <Music className="w-4 h-4" />
                        )}
                      </button>

                      <div className="min-w-0">
                        <Link
                          to={getTrackPath(track)}
                          className={`font-display font-bold text-sm truncate block hover:text-gold transition-colors ${
                            currentTrack?.id === track.id ? "text-gold" : "text-foreground"
                          }`}
                        >
                          {track.title}
                        </Link>
                        <p className="text-xs text-muted-foreground truncate">
                          {getReleaseTypeLabel(track.release_type)}
                          {track.release_year ? ` · ${track.release_year}` : ""}
                          {track.duration_seconds ? ` · ${formatTrackDuration(track.duration_seconds)}` : ""}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={getTrackPath(track)}
                      className="shrink-0 px-3.5 py-1.5 rounded-full border border-border text-xs font-semibold text-foreground hover:border-gold hover:text-gold transition-colors"
                    >
                      Ouvrir
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default DiscographySection;
