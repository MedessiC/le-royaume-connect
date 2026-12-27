import { useState } from "react";
import { Play } from "lucide-react";
import { getBunnyVideoIds, getBunnyThumbnailUrl, getYouTubeVideoId } from "@/lib/video";

export type AvecImage = { cover_image_url?: string | null; video_thumbnail_url?: string | null; video_url?: string | null };

const EMBLEME = "/android-chrome-512x512.png";

/** Cloudinary réduit l'image à la bonne taille ; les autres hébergeurs la servent telle quelle. */
const alleger = (url: string, largeur: number) =>
  /res\.cloudinary\.com\/.+\/image\/upload\/v\d/.test(url) ? url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${largeur}/`) : url;

/** Les images possibles, de la plus voulue à la plus sûre : celle choisie dans l'administration, puis celle de la vidéo. */
export const imagesDe = (f: AvecImage, largeur = 640): string[] => {
  const choisies = [f.cover_image_url, f.video_thumbnail_url].filter(Boolean) as string[];
  const yt = getYouTubeVideoId(f.video_url);
  const bunny = getBunnyVideoIds(f.video_url);
  const video = yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : bunny ? getBunnyThumbnailUrl(bunny.libraryId, bunny.videoId) : null;
  return [...new Set([...choisies.flatMap((u) => [alleger(u, largeur), u]), ...(video ? [video] : [])])];
};

type Props = { fiche: AvecImage; largeur?: number; vite?: boolean; lecture?: boolean; className?: string };

/** La vraie image d'un enseignement, en 16:9. Sans image, l'emblème du mouvement. */
const Miniature = ({ fiche, largeur = 640, vite, lecture = true, className = "" }: Props) => {
  const images = imagesDe(fiche, largeur);
  const [ratees, setRatees] = useState<string[]>([]);
  const src = images.find((u) => !ratees.includes(u));
  return (
    <span className={`mil-mini ${src ? "" : "mil-mini-vide"} ${className}`}>
      <img
        key={src ?? EMBLEME}
        src={src ?? EMBLEME}
        alt=""
        loading={vite ? "eager" : "lazy"}
        decoding="async"
        onError={() => src && setRatees((r) => [...r, src])}
      />
      {lecture && fiche.video_url && <b aria-hidden="true"><Play className="fill-current" /></b>}
    </span>
  );
};

export default Miniature;
