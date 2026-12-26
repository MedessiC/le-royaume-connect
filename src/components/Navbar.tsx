import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Heart,
  Home,
  Info,
  LogOut,
  Menu,
  Moon,
  Music,
  Search as SearchIcon,
  Shield,
  Sun,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "@/i18n";
import LanguageSelector from "@/components/LanguageSelector";
import useTheme from "@/hooks/useTheme";
import BottomNav from "@/components/BottomNav";
import NotificationBell from "@/components/NotificationBell";
import UserAvatar from "@/components/UserAvatar";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const Navbar = () => {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [pageLoading, setPageLoading] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { resolvedTheme, toggle } = useTheme();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setPageLoading(false);
    setMobileMenuOpen(false);
  }, [location]);

  const handleNavClick = () => setPageLoading(true);
  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate("/");
  };

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    if (path === "/discographie") {
      return location.pathname.startsWith("/discographie") || location.pathname.startsWith("/discography");
    }
    return location.pathname.startsWith(path);
  };

  const navLinkClass = (path: string) =>
    `relative whitespace-nowrap text-[0.825rem] font-semibold tracking-wide transition-colors duration-200 py-1 ${
      isActive(path)
        ? "text-gold nav-link-active"
        : "text-foreground/75 hover:text-foreground nav-link-hover"
    }`;

  const mobileDrawerLinks = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/feed", label: t("nav.feed"), icon: BookOpen },
    { to: "/discographie", label: t("nav.discography"), icon: Music, highlight: true },
    { to: "/community", label: t("nav.community"), icon: Users },
    { to: "/about", label: t("nav.about"), icon: Info },
    { to: "/donate", label: t("nav.donate"), icon: Heart },
  ];

  const iconBtn =
    "inline-flex items-center justify-center h-9 w-9 rounded-full border border-border/60 bg-card/60 text-foreground/75 transition-all duration-200 hover:border-gold/50 hover:text-gold hover:bg-gold/10 shrink-0";

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-background/95 backdrop-blur-xl border-b border-border/80 shadow-sm"
            : "bg-background/70 backdrop-blur-md border-b border-transparent"
        }`}
      >
        {/* Loading progress bar */}
        {pageLoading && (
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-transparent via-gold to-transparent animate-pulse" />
        )}

        <div className="w-full flex items-center justify-between gap-3 h-14 sm:h-16 px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
          {/* Logo */}
          <Link to="/" onClick={handleNavClick} className="flex items-center gap-2.5 flex-shrink-0 group">
            <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-foreground group-hover:text-gold transition-colors duration-200">
              MILLENIUM
            </span>
          </Link>

          {/* Desktop nav links (1024px+ to prevent tablet crowding) */}
          <div className="hidden lg:flex items-center gap-5 xl:gap-7">
            <Link to="/" onClick={handleNavClick} className={navLinkClass("/")}>
              {t("nav.home")}
            </Link>
            <Link to="/feed" onClick={handleNavClick} className={navLinkClass("/feed")}>
              {t("nav.feed")}
            </Link>
            <Link to="/discographie" onClick={handleNavClick} className={navLinkClass("/discographie")}>
              {t("nav.discography")}
            </Link>
            <Link to="/community" onClick={handleNavClick} className={navLinkClass("/community")}>
              {t("nav.community")}
            </Link>
            <Link to="/about" onClick={handleNavClick} className={navLinkClass("/about")}>
              {t("nav.about")}
            </Link>
            <Link to="/donate" onClick={handleNavClick} className={`${navLinkClass("/donate")} inline-flex items-center gap-1.5`}>
              <Heart className="w-3.5 h-3.5" /> {t("nav.donate")}
            </Link>
          </div>

          {/* Mobile & Tablet right actions (clean, spacious: Search + Bell/Login + Menu Drawer) */}
          <div className="flex items-center gap-2 lg:hidden ml-auto">
            <Link to="/search" onClick={handleNavClick} className={iconBtn} aria-label="Recherche">
              <SearchIcon className="w-4 h-4" />
            </Link>

            {user ? (
              <NotificationBell />
            ) : (
              <Link
                to="/auth"
                onClick={handleNavClick}
                className="rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-gold transition-all hover:bg-gold/20 whitespace-nowrap"
              >
                {t("nav.login")}
              </Link>
            )}

            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu"
                  className={iconBtn}
                >
                  <Menu className="w-4 h-4" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[85vw] max-w-xs flex flex-col p-0">
                <SheetHeader className="p-5 pb-4 border-b border-border text-left">
                  <SheetTitle className="font-display text-lg font-extrabold tracking-tight flex items-center gap-2">
                    <span className="text-gold">MILLENIUM</span>
                    <span className="text-xs font-medium text-muted-foreground">Menu</span>
                  </SheetTitle>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
                  {mobileDrawerLinks.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => {
                          handleNavClick();
                          setMobileMenuOpen(false);
                        }}
                        className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          active
                            ? "bg-gold/15 text-gold border border-gold/30"
                            : "text-foreground/85 hover:bg-muted border border-transparent"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon className={`w-4 h-4 ${active || item.highlight ? "text-gold" : "text-muted-foreground"}`} />
                          <span>{item.label}</span>
                        </span>
                        {item.highlight && (
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gold/15 text-gold">
                            Audio
                          </span>
                        )}
                      </Link>
                    );
                  })}

                  <div className="my-3 border-t border-border" />

                  {user ? (
                    <>
                      <Link
                        to="/account"
                        onClick={() => {
                          handleNavClick();
                          setMobileMenuOpen(false);
                        }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                          isActive("/account")
                            ? "bg-gold/15 text-gold border border-gold/30"
                            : "text-foreground/85 hover:bg-muted"
                        }`}
                      >
                        {profile?.avatar_url ? (
                          <UserAvatar
                            src={profile.avatar_url}
                            name={profile.full_name || user?.email || "Utilisateur"}
                            className="w-5 h-5 rounded-full"
                          />
                        ) : (
                          <UserIcon className="w-4 h-4 text-muted-foreground" />
                        )}
                        <span className="truncate">{profile?.full_name || t("nav.account")}</span>
                      </Link>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => {
                            handleNavClick();
                            setMobileMenuOpen(false);
                          }}
                          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-gold hover:bg-gold/10 transition-colors"
                        >
                          <Shield className="w-4 h-4" />
                          <span>{t("nav.admin")}</span>
                        </Link>
                      )}
                    </>
                  ) : null}
                </div>

                {/* Preferences inside drawer (Theme + Language + Logout) */}
                <div className="p-4 border-t border-border space-y-3 bg-muted/20">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Apparence</span>
                    <button
                      type="button"
                      onClick={toggle}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-semibold hover:border-gold/50 transition-colors"
                    >
                      {resolvedTheme === "dark" ? (
                        <>
                          <Sun className="w-3.5 h-3.5 text-gold" />
                          <span>Mode clair</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5" />
                          <span>Mode sombre</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Langue</span>
                    <LanguageSelector variant="navbar" />
                  </div>

                  {user && (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-full border border-destructive/30 text-destructive text-xs font-bold hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t("nav.logout")}</span>
                    </button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop right actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Link to="/search" onClick={handleNavClick} className={iconBtn} aria-label="Recherche">
              <SearchIcon className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={toggle}
              aria-label={resolvedTheme === "dark" ? t("common.lightMode") : t("common.darkMode")}
              className={iconBtn}
            >
              {resolvedTheme === "dark" ? <Sun className="w-4 h-4 text-gold" /> : <Moon className="w-4 h-4" />}
            </button>

            <LanguageSelector variant="navbar" />

            {user ? (
              <>
                <NotificationBell />
                {isAdmin && (
                  <Link to="/admin" className={`${iconBtn} text-gold border-gold/30 hover:bg-gold/15`} aria-label={t("nav.admin")}>
                    <Shield className="w-4 h-4" />
                  </Link>
                )}
                <Link to="/account" onClick={handleNavClick}>
                  <button type="button" className={`${iconBtn} gap-2 w-auto px-3 text-[0.78rem] font-semibold`}>
                    {profile?.avatar_url ? (
                      <UserAvatar src={profile.avatar_url} name={profile.full_name || user?.email || "Utilisateur"} className="w-5 h-5 rounded-full" />
                    ) : (
                      <UserIcon className="w-4 h-4" />
                    )}
                    {profile?.full_name?.split(" ")[0] || t("nav.account")}
                  </button>
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label={t("nav.logout")}
                  className={`${iconBtn} text-muted-foreground hover:text-destructive hover:border-destructive/40`}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={handleNavClick}
                className="rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-[0.775rem] font-bold uppercase tracking-wider text-gold transition-all hover:bg-gold/20 hover:border-gold/60"
              >
                {t("nav.login")}
              </Link>
            )}
          </div>
        </div>
      </nav>

      <BottomNav />

      <style>{`
        .nav-link-active::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: 0;
          right: 0;
          height: 2px;
          background: hsl(var(--gold));
          border-radius: 999px;
        }
        .nav-link-hover {
          position: relative;
        }
        .nav-link-hover::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: 50%;
          right: 50%;
          height: 2px;
          background: hsl(var(--gold));
          border-radius: 999px;
          transition: left 0.2s ease, right 0.2s ease;
        }
        .nav-link-hover:hover::after {
          left: 0;
          right: 0;
        }
      `}</style>
    </>
  );
};

export default Navbar;
