import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { BookOpen, Home, Music, Users } from "lucide-react";
import { useTranslation } from "@/i18n";

type NavItem = {
  to: string;
  icon: React.ReactNode;
  label: string;
  exact?: boolean;
  alsoMatches?: string;
};

const BottomNav = () => {
  const location = useLocation();
  const [pageLoading, setPageLoading] = useState(false);

  useEffect(() => {
    setPageLoading(false);
  }, [location]);

  const handleNavClick = () => setPageLoading(true);
  const { t } = useTranslation();

  const navItems: NavItem[] = [
    { to: "/", icon: <Home strokeWidth={1.75} className="w-4 h-4" />, label: t("bottomNav.home"), exact: true },
    { to: "/feed", icon: <BookOpen strokeWidth={1.75} className="w-4 h-4" />, label: t("bottomNav.teachings") },
    {
      to: "/discographie",
      alsoMatches: "/discography",
      icon: <Music strokeWidth={1.75} className="w-4 h-4" />,
      label: t("bottomNav.music"),
    },
    { to: "/community", icon: <Users strokeWidth={1.75} className="w-4 h-4" />, label: t("bottomNav.community") },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 md:hidden z-40 bg-background/95 backdrop-blur-md border-t border-border pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigation mobile"
    >
      {pageLoading && (
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gold" />
      )}

      <div className="grid grid-cols-4 h-14 max-w-md mx-auto">
        {navItems.map((item) => {
          const forceActive =
            item.alsoMatches && location.pathname.startsWith(item.alsoMatches);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              onClick={handleNavClick}
              className={({ isActive }) => {
                const active = isActive || Boolean(forceActive);
                return `relative flex flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none transition-colors ${
                  active
                    ? "text-gold-dark dark:text-gold font-semibold"
                    : "text-muted-foreground hover:text-foreground font-medium"
                }`;
              }}
            >
              {({ isActive }) => {
                const active = isActive || Boolean(forceActive);
                return (
                  <>
                    <span
                      aria-hidden="true"
                      className={`absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full transition-colors ${
                        active ? "bg-gold" : "bg-transparent"
                      }`}
                    />
                    <span className="flex items-center justify-center">
                      {item.icon}
                    </span>
                    <span className="truncate max-w-full">{item.label}</span>
                  </>
                );
              }}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
