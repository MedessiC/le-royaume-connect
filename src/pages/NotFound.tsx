import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import PageCiel from "@/components/millenium/PageCiel";

const NotFound = () => {
  const { pathname } = useLocation();
  useEffect(() => { console.error("404:", pathname); }, [pathname]);

  return (
    <PageCiel>
      <div className="mil-large mil-tete-page mil-vide" data-heure="nuit">
        <h1>Cette page n’existe pas.</h1>
        <p>Le lien est peut-être ancien. Les enseignements, eux, sont toujours là.</p>
        <div className="mil-boutons">
          <Link to="/feed" className="mil-bouton mil-plein">Voir les enseignements</Link>
          <Link to="/" className="mil-bouton">Aller à l’accueil</Link>
        </div>
      </div>
    </PageCiel>
  );
};

export default NotFound;
