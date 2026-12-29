import { NavLink, useLocation } from "react-router-dom";
import { BookOpen, HandHeart, Music, Sunrise, Users } from "lucide-react";

const ONGLETS = [
  { to: "/", Icone: Sunrise, nom: "Aujourd’hui", end: true },
  { to: "/feed", Icone: BookOpen, nom: "Enseignements" },
  { to: "/discographie", also: "/discography", Icone: Music, nom: "Discographie" },
  { to: "/community", Icone: Users, nom: "Communauté" },
  { to: "/donate", Icone: HandHeart, nom: "Soutenir" },
];

const BottomNav = () => {
  const { pathname } = useLocation();

  return (
    <nav className="mil-onglets" aria-label="Navigation principale">
      {ONGLETS.map(({ to, also, Icone, nom, end }) => {
        const actifAilleurs = Boolean(also && pathname.startsWith(also));
        return (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive || actifAilleurs ? "ici" : undefined)}
          >
            <Icone strokeWidth={2} aria-hidden="true" />
            <span>{nom}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};

export default BottomNav;
