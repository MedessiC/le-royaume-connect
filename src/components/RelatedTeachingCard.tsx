import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import UserAvatar from "@/components/UserAvatar";
import TeachingCoverFallback from "@/components/TeachingCoverFallback";
import { getTeachingPath } from "@/lib/teachingUrl";

type Profile = { id: string; full_name: string | null; avatar_url?: string | null };

type RelatedTeachingProps = {
  id: string;
  slug?: string | null;
  title: string;
  excerpt?: string | null;
  cover_image_url: string | null;
  author?: Profile | null;
  author_id: string | null;
  created_at: string;
  country?: string | null;
  category_name?: string;
  is_admin?: boolean;
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: new Date(dateString).getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
};

export const RelatedTeachingCard = ({
  id,
  slug,
  title,
  excerpt,
  cover_image_url,
  created_at,
  country,
  category_name,
}: RelatedTeachingProps) => {
  const officialName = "@leregnemillenaire";

  return (
    <Link
      to={getTeachingPath({ id, slug })}
      className="group overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200 hover:border-gold/50 flex flex-col h-full"
    >
      {/* Image Container */}
      {cover_image_url ? (
        <div className="relative overflow-hidden bg-muted aspect-video w-full">
          <img
            src={cover_image_url}
            alt={title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      ) : (
        <TeachingCoverFallback title={title} className="aspect-video w-full h-full" />
      )}

      {/* Content */}
      <div className="flex-1 flex flex-col p-4 space-y-2.5">
        {(category_name || country) && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {category_name && <span className="font-semibold text-gold-dark dark:text-gold">{category_name}</span>}
            {country && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {country}
              </span>
            )}
          </div>
        )}

        {/* Title */}
        <h3 className="font-display font-bold text-sm sm:text-base text-foreground line-clamp-2 group-hover:text-gold transition-colors leading-tight">
          {title}
        </h3>

        {/* Excerpt */}
        {excerpt && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {excerpt}
          </p>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Footer */}
        <div className="border-t border-border/50 pt-3 flex items-center gap-2">
          <UserAvatar src="/android-chrome-512x512.png" name="Le Règne Millénaire" className="h-7 w-7 border border-gold/30" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{officialName}</p>
            <p className="text-[11px] text-muted-foreground">{formatDate(created_at)}</p>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default RelatedTeachingCard;
