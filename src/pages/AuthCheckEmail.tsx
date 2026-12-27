import { Link, useLocation } from "react-router-dom";
import PageCiel from "@/components/millenium/PageCiel";

const AuthCheckEmail = () => {
  const email = (useLocation().state as { email?: string } | null)?.email;
  return (
    <PageCiel>
      <div className="mil-large mil-tete-page mil-vide mil-etroit">
        <h1>Regardez votre boîte mail.</h1>
        <p>Un lien est parti vers <strong>{email ?? "votre adresse e-mail"}</strong>. Ouvrez-le pour activer votre compte. Pensez à regarder dans les indésirables.</p>
        <div className="mil-boutons">
          <Link to="/auth" className="mil-bouton mil-plein">Se connecter</Link>
          <Link to="/feed" className="mil-bouton">Voir les enseignements</Link>
        </div>
      </div>
    </PageCiel>
  );
};

export default AuthCheckEmail;
