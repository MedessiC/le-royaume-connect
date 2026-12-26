import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FaYoutube, FaWhatsapp, FaFacebook, FaTiktok } from "react-icons/fa";
import { ArrowUpRight, Users } from "lucide-react";
import { normalizeExternalUrl } from "@/lib/url";

type HomeSettings = {
  youtube_channel_url: string | null;
  whatsapp_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
};

const SocialFollowCTA = () => {
  const [settings, setSettings] = useState<HomeSettings | null>(null);

  useEffect(() => {
    supabase
      .from("home_settings")
      .select("youtube_channel_url, whatsapp_url, facebook_url, tiktok_url")
      .single()
      .then(({ data }) => {
        if (data) setSettings(data);
      });
  }, []);

  const socialPlatforms = [
    {
      name: "YouTube",
      href: normalizeExternalUrl(settings?.youtube_channel_url) || "https://youtube.com",
      icon: FaYoutube,
      color: "text-red-500",
      bgHover: "hover:bg-red-500/10 hover:border-red-500/30",
      description: "Prédications & Directs",
      action: "S'abonner"
    },
    {
      name: "WhatsApp",
      href: normalizeExternalUrl(settings?.whatsapp_url) || "https://whatsapp.com",
      icon: FaWhatsapp,
      color: "text-emerald-500",
      bgHover: "hover:bg-emerald-500/10 hover:border-emerald-500/30",
      description: "Canal Officiel",
      action: "Rejoindre"
    },
    {
      name: "Facebook",
      href: normalizeExternalUrl(settings?.facebook_url) || "https://facebook.com",
      icon: FaFacebook,
      color: "text-blue-500",
      bgHover: "hover:bg-blue-500/10 hover:border-blue-500/30",
      description: "Page officielle",
      action: "Suivre la page"
    },
    {
      name: "TikTok",
      href: normalizeExternalUrl(settings?.tiktok_url) || "https://tiktok.com",
      icon: FaTiktok,
      color: "text-foreground",
      bgHover: "hover:bg-foreground/10 hover:border-foreground/30",
      description: "Extraits vidéo",
      action: "Découvrir"
    },
  ];

  return (
    <section className="my-6 sm:my-10 py-5 border-y border-border/70">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 pb-4">
        <div>
          <h3 className="font-display font-bold text-base sm:text-lg text-foreground">
            Suivre MILLENIUM sur nos canaux officiels
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Prédications, méditations et directs en temps réel.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
        {socialPlatforms.map((platform) => {
          const Icon = platform.icon;
          return (
            <a
              key={platform.name}
              href={platform.href}
              target="_blank"
              rel="noreferrer noopener"
              className={`group flex items-center justify-between px-3.5 py-2.5 rounded-full border border-border/70 bg-background transition-colors ${platform.bgHover} min-w-0`}
              title={platform.name}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`text-base shrink-0 ${platform.color}`} />
                <span className="font-display font-semibold text-xs sm:text-sm text-foreground group-hover:text-gold transition-colors truncate">
                  {platform.name}
                </span>
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-gold transition-colors shrink-0" />
            </a>
          );
        })}
      </div>
    </section>
  );
};

export default SocialFollowCTA;
