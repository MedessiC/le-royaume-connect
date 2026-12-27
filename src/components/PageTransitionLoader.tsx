import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Chaque page s'ouvre en haut. L'ancien écran d'attente de 650 ms a été retiré. */
const PageTransitionLoader = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, search]);
  return null;
};

export default PageTransitionLoader;
