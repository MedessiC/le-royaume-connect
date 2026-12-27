import { Play } from "lucide-react";
import TexteAjuste from "@/components/millenium/TexteAjuste";
import { couvertureDe } from "@/lib/couverture";

/** Cinq heures du jour : ciel haut, ciel bas, soleil, hauteur du soleil. */
const CIELS = [
  ["#0b1036", "#5b2f6e", "#ffb13d", "clair"],
  ["#3a0d1c", "#c8371f", "#ffd76a", "clair"],
  ["#ff9d4d", "#ffdf9a", "#ffffff", "sombre"],
  ["#8cc8ff", "#e8f5ff", "#ffb13d", "sombre"],
  ["#1a1140", "#d9584a", "#ffc35a", "clair"],
] as const;

const tirer = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

type Props = { titre: string; pied?: string; video?: boolean; format?: "haut" | "large" | "petit"; className?: string;
  /** Remplace le chiffre du titre, par exemple le nombre de parties d'une série. */
  nombre?: string };

const Couverture = ({ titre, pied, video, format = "haut", className = "", nombre: impose }: Props) => {
  const { mot, nombre: lu } = couvertureDe(titre);
  const nombre = impose ?? lu;
  const [a, b, soleil, encre] = CIELS[tirer(mot + (nombre ?? "")) % CIELS.length];
  return (
    <div
      className={`mil-couv mil-couv-${format} mil-couv-${encre} ${className}`}
      style={{ "--a": a, "--b": b, "--s": soleil } as React.CSSProperties}
      aria-hidden="true"
    >
      <TexteAjuste haut={{ haut: 58, large: 64, petit: 25 }[format]}>{mot}</TexteAjuste>
      <i>{nombre && <em>{nombre}</em>}</i>
      {video && <b><Play className="h-4 w-4 fill-current" /></b>}
      {pied && <small>{pied}</small>}
    </div>
  );
};

export default Couverture;
