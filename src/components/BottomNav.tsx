import { NavLink } from "react-router-dom";
import { BookOpen, HandHeart, Sunrise, Users } from "lucide-react";

const ONGLETS = [
  { to: "/", Icone: Sunrise, nom: "Aujourd’hui", end: true },
  { to: "/feed", Icone: BookOpen, nom: "Enseignements" },
  { to: "/community", Icone: Users, nom: "Communauté" },
  { to: "/donate", Icone: HandHeart, nom: "Soutenir" },
];

const BottomNav = () => (
  <nav className="mil-onglets" aria-label="Navigation principale">
    {ONGLETS.map(({ to, Icone, nom, end }) => (
      <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "ici" : undefined)}>
        <Icone strokeWidth={2} aria-hidden="true" />
        {nom}
      </NavLink>
    ))}
  </nav>
);

export default BottomNav;
