import { useLayoutEffect, useRef } from "react";

type Props = { children: string; haut: number; as?: "h1" | "h2" | "span"; className?: string };

/** Un mot qui remplit toujours la largeur : c'est la largeur des lettres qui change, pas la mise en page. */
const TexteAjuste = ({ children, haut, as: Balise = "span", className = "" }: Props) => {
  const cadre = useRef<HTMLSpanElement>(null);
  const mot = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const c = cadre.current, m = mot.current;
    if (!c || !m) return;
    const ajuster = () => {
      const place = c.clientWidth;
      if (!place) return;
      m.style.fontSize = `${haut}px`;
      let a = 50, b = 150;
      for (let i = 0; i < 9; i++) {
        const milieu = (a + b) / 2;
        m.style.fontStretch = `${milieu}%`;
        if (m.offsetWidth > place) b = milieu; else a = milieu;
      }
      m.style.fontStretch = `${a}%`;
      // trop long : on réduit ; trop court (« Foi ») : on grandit, sans dépasser la moitié en plus
      if (m.offsetWidth < place * 0.98) m.style.fontSize = `${haut * Math.min(1.5, place / m.offsetWidth)}px`;
      if (m.offsetWidth > place) m.style.fontSize = `${(parseFloat(m.style.fontSize) * place) / m.offsetWidth}px`;
    };
    ajuster();
    document.fonts?.load("900 100px Anybody").then(ajuster).catch(() => undefined);
    if (typeof ResizeObserver === "undefined") return;
    const veille = new ResizeObserver(ajuster);
    veille.observe(c);
    return () => veille.disconnect();
  }, [children, haut]);

  return (
    <Balise className={`mil-ajuste ${className}`}>
      <span ref={cadre} className="mil-ajuste-cadre"><span ref={mot} className="mil-ajuste-mot notranslate" translate="no">{children}</span></span>
    </Balise>
  );
};

export default TexteAjuste;
