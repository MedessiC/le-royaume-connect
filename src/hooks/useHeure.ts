import { RefObject, useEffect } from "react";

/**
 * Le ciel de la page : chaque bloc porte data-heure="nuit | aube | jour",
 * la page prend l'heure du bloc qu'on est en train de lire.
 */
const useHeure = (page: RefObject<HTMLElement>, cle?: unknown) => {
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    let attente = 0;
    const suivre = () => {
      attente = 0;
      const ligne = window.innerHeight * 0.52;
      let heure = "nuit";
      el.querySelectorAll<HTMLElement>("[data-heure]").forEach((b) => {
        if (b.getBoundingClientRect().top < ligne) heure = b.dataset.heure!;
      });
      if (el.dataset.ciel !== heure) el.dataset.ciel = heure;
      const course = document.documentElement.scrollHeight - window.innerHeight;
      el.style.setProperty("--avance", (course > 0 ? window.scrollY / course : 0).toFixed(3));
      el.style.setProperty("--montee", String(Math.min(150, window.scrollY * 0.5)));
    };
    const demander = () => { attente ||= requestAnimationFrame(suivre); };
    suivre();
    window.addEventListener("scroll", demander, { passive: true });
    window.addEventListener("resize", demander);
    return () => {
      cancelAnimationFrame(attente);
      window.removeEventListener("scroll", demander);
      window.removeEventListener("resize", demander);
    };
  }, [page, cle]);
};

export default useHeure;
