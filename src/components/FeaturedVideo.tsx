import { useMemo } from "react";
import { Youtube, Calendar, ArrowUpRight, Facebook, Radio, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import VideoPlayer from "@/components/VideoPlayer";
import { getVideoSource, isPlayableVideoUrl } from "@/lib/video";
import { normalizeExternalUrl } from "@/lib/url";

type HomeSettings = {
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
};

type Props = {
  settings: HomeSettings | null;
};

const FeaturedVideo = ({ settings }: Props) => {
  const isActive = settings?.active && !!settings.youtube_url;

  const expiresAt = useMemo(() => {
    if (!settings?.youtube_expires_at) return null;
    const date = new Date(settings.youtube_expires_at);
    return Number.isNaN(date.getTime()) ? null : date;
  }, [settings?.youtube_expires_at]);

  const isExpired = expiresAt ? expiresAt.getTime() < Date.now() : false;
  const videoSource = settings?.youtube_url ? getVideoSource(settings.youtube_url) : null;

  if (!isActive || isExpired || !isPlayableVideoUrl(settings?.youtube_url)) {
    return null;
  }

  return (
    <section className="py-16 md:py-24 bg-background">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid lg:grid-cols-[1fr_340px] gap-8 lg:gap-10 items-start">
          
          {/* Left Column: Player & Title */}
          <div className="space-y-6">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark dark:text-gold flex items-center gap-2">
                {videoSource === "bunny" ? (
                  <Video className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Youtube className="w-3.5 h-3.5 fill-current text-red-500" aria-hidden="true" />
                )}
                <span>Vidéo à la une</span>
              </p>
              
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-foreground leading-tight">
                Dernière Prédication & Publication Officielle
              </h2>
              <p className="text-muted-foreground text-sm max-w-2xl font-body leading-relaxed">
                Regardez l'enseignement vidéo du Règne Millénaire partagé pour guider les disciples du monde entier.
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-border bg-card">
              <VideoPlayer
                src={settings.youtube_url!}
                title="Enseignement vidéo à la Une"
                framed={false}
                lazy={false}
              />
            </div>
          </div>

          {/* Right Column: Actions / Channel Info */}
          <div className="border-t lg:border-t-0 lg:border-l border-border pt-6 lg:pt-0 lg:pl-8 space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-gold-dark dark:text-gold shrink-0" />
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">Disponibilité</h3>
                  <p className="text-xs text-muted-foreground">Publication temporaire</p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 text-xs font-body">
                {expiresAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Date limite d'affichage :</span>
                    <span className="font-semibold text-foreground">
                      {expiresAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Durée recommandée :</span>
                  <span className="font-semibold text-foreground">
                    {settings.youtube_duration_days ? `${settings.youtube_duration_days} jours` : "Illimité"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Source :</span>
                  <span
                    className={`font-semibold flex items-center gap-1 ${
                      videoSource === "bunny" ? "text-gold-dark dark:text-gold" : videoSource === "youtube" ? "text-red-500" : "text-foreground"
                    }`}
                  >
                    {videoSource === "bunny" && <Video className="w-3.5 h-3.5" />}
                    {videoSource === "youtube" && <Youtube className="w-3.5 h-3.5 fill-current" />}
                    {videoSource === "bunny"
                      ? "Bunny Stream"
                      : videoSource === "youtube"
                        ? "YouTube Official"
                        : "Vidéo directe"}
                  </span>
                </div>
              </div>
            </div>

            {settings.youtube_channel_url && (
              <div className="pt-5 border-t border-border space-y-3">
                <p className="text-xs font-body text-muted-foreground leading-normal">
                  Abonnez-vous à notre chaîne officielle pour suivre les prochains messages.
                </p>
                <a
                  href={normalizeExternalUrl(settings.youtube_channel_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold rounded-full flex items-center justify-center gap-2 py-5 transition-colors">
                    <Youtube className="w-4 h-4 fill-current" />
                    S'abonner à la chaîne
                    <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </a>
              </div>
            )}

            {(settings.facebook_url || settings.tiktok_url) && (
              <div className="pt-5 border-t border-border space-y-2.5">
                <p className="text-xs font-semibold text-muted-foreground">Suivre également sur</p>
                <div className="flex flex-col gap-2">
                  {settings.facebook_url && (
                    <a
                      href={normalizeExternalUrl(settings.facebook_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between py-2 px-3 rounded-full border border-border hover:border-gold/50 transition-colors text-xs font-semibold text-foreground group"
                    >
                      <span className="flex items-center gap-2">
                        <Facebook className="w-4 h-4 text-blue-600 fill-current" />
                        Facebook Officiel
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground" />
                    </a>
                  )}
                  {settings.live_enabled && settings.live_url && (
                    <a
                      href={normalizeExternalUrl(settings.live_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between py-2 px-3 rounded-full border border-border hover:border-gold/50 transition-colors text-xs font-semibold text-foreground group"
                    >
                      <span className="flex items-center gap-2">
                        <Radio className="w-4 h-4 text-red-500" />
                        Diffusions en Direct
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
};

export default FeaturedVideo;
