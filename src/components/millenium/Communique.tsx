import { useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const PIXELS_PAR_SECONDE = 62;

/** Le communiqué, en bande défilante. On le touche pour le lire en entier, sans courir après. */
const Communique = ({ texte, direct }: { texte: string | null; direct: string | null }) => {
  const piste = useRef<HTMLSpanElement>(null);
  const [duree, setDuree] = useState(30);
  const [ouvert, setOuvert] = useState(false);
  const message = texte?.trim() ?? "";
  const ligne = message.replace(/\s+/g, " ");

  // Même vitesse de lecture pour un texte court ou long.
  useLayoutEffect(() => {
    const mesurer = () => piste.current && setDuree(Math.max(8, piste.current.offsetWidth / PIXELS_PAR_SECONDE));
    mesurer();
    document.fonts?.ready.then(mesurer).catch(() => undefined);
    window.addEventListener("resize", mesurer);
    return () => window.removeEventListener("resize", mesurer);
  }, [ligne]);

  if (!message && !direct) return null;

  return (
    <aside className="mil-bande" aria-label="Communiqué">
      <div>
        {direct && <a href={direct} target="_blank" rel="noopener noreferrer"><i aria-hidden="true" />En direct</a>}
        {message && (
          <button type="button" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}>
            <strong>Communiqué</strong>
            <span className="mil-bande-fenetre" style={{ "--duree": `${duree}s` } as React.CSSProperties} data-arret={ouvert || undefined}>
              <span ref={piste}>{ligne}</span>
              <span aria-hidden="true">{ligne}</span>
            </span>
            <ChevronDown aria-hidden="true" />
          </button>
        )}
      </div>
      {ouvert && <p>{message}</p>}
    </aside>
  );
};

export default Communique;
