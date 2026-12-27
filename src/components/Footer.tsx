import { Link } from "react-router-dom";
import Logo from "@/components/millenium/Logo";
import LanguageSelector from "@/components/LanguageSelector";

const LIENS = [
  { to: "/", nom: "Accueil" },
  { to: "/feed", nom: "Enseignements" },
  { to: "/discographie", nom: "Discographie" },
  { to: "/community", nom: "Communauté" },
  { to: "/about", nom: "À propos" },
  { to: "/donate", nom: "Soutenir" },
];

const Footer = () => (
  <footer className="mil-pied">
    <div>
      <Logo grand />
      <nav aria-label="Pied de page">
        {LIENS.map((l) => <Link key={l.to} to={l.to}>{l.nom}</Link>)}
      </nav>
      <div className="mil-pied-bas">
        <p>© {new Date().getFullYear()} Le Règne Millénaire, Banikoara, Bénin</p>
        <LanguageSelector variant="footer" />
      </div>
    </div>
  </footer>
);

export default Footer;
