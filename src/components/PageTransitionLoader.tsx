import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

const PageTransitionLoader = () => {
  const location = useLocation();
  const hasMounted = useRef(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      window.scrollTo(0, 0);
      return;
    }

    window.scrollTo(0, 0);
    setIsVisible(true);
    const timer = window.setTimeout(() => setIsVisible(false), 650);

    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  if (!isVisible) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 animate-in fade-in duration-150"
      role="status"
      aria-live="polite"
      aria-label="Chargement de la page"
    >
      <div className="relative flex flex-col items-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-gold/30 bg-white/5">
          <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-gold border-r-gold/30 animate-spin" />
          <img
            src="/android-chrome-512x512.png"
            alt="Logo du Règne Millénaire"
            className="h-14 w-14 object-contain"
          />
        </div>
        <p className="mt-6 font-display text-xs font-bold uppercase tracking-[0.28em] text-white">MILLENIUM</p>
        <p className="mt-2 text-xs text-white/60">Préparation de votre espace</p>
      </div>
    </div>
  );
};

export default PageTransitionLoader;