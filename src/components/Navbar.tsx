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
import Logo from "@/components/millenium/Logo";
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

type NavbarProps = { surCiel?: boolean; sansOnglets?: boolean };

/** surCiel : posée sur la page, sans fond. sansOnglets : la page a déjà sa barre en bas. */
const Navbar = ({ surCiel = false, sansOnglets = false }: NavbarProps) => {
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
    `whitespace-nowrap text-[13px] xl:text-sm font-semibold py-1.5 border-b-2 transition-colors ${
      isActive(path)
        ? surCiel ? "border-[#ffb13d] text-[color:var(--encre)]" : "border-gold text-gold-dark dark:text-gold"
        : surCiel ? "border-transparent text-[color:var(--encre)] opacity-80 hover:opacity-100" : "border-transparent text-foreground/75 hover:text-foreground"
    }`;

  const primaryNavLinks = [
    { to: "/", label: t("nav.home") },
    { to: "/feed", label: t("nav.feed") },
    { to: "/discographie", label: t("nav.discography") },
    { to: "/community", label: t("nav.community") },
  ];

  const desktopNavLinks = [
    ...primaryNavLinks,
    { to: "/about", label: t("nav.about") },
    { to: "/donate", label: t("nav.donate") },
  ];

  const mobileDrawerLinks = [
    { to: "/", label: t("nav.home"), icon: Home },
    { to: "/feed", label: t("nav.feed"), icon: BookOpen },
    { to: "/discographie", label: t("nav.discography"), icon: Music },
    { to: "/community", label: t("nav.community"), icon: Users },
    { to: "/about", label: t("nav.about"), icon: Info },
    { to: "/donate", label: t("nav.donate"), icon: Heart },
  ];

  const iconBtn = surCiel
    ? "inline-flex items-center justify-center h-12 w-10 text-[color:var(--encre)] transition-colors hover:text-[color:var(--or)] shrink-0"
    : "inline-flex items-center justify-center h-10 w-10 text-foreground/80 transition-colors hover:text-gold shrink-0";

  return (
    <>
      <nav
        className={surCiel ? "absolute top-0 left-0 right-0 z-20" : `fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${
          scrolled
            ? "bg-background/95 backdrop-blur-md border-b border-border"
            : "bg-background/90 border-b border-border/50"
        }`}
      >
        {/* Loading progress bar */}
        {pageLoading && (
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gold" />
        )}

        <div className="w-full flex items-center justify-between gap-3 h-14 sm:h-16 px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
          {/* Logo */}
          <Link to="/" onClick={handleNavClick} className={`shrink-0 font-display text-xl sm:text-2xl font-extrabold notranslate ${surCiel ? "text-[color:var(--encre)]" : "text-foreground"}`} translate="no">
            <Logo />
          </Link>

          {/* Tablet center links (768px - 1023px) */}
          <div className="hidden md:flex lg:hidden items-center gap-5 min-w-0">
            {primaryNavLinks.map((item) => (
              <Link key={item.to} to={item.to} onClick={handleNavClick} className={navLinkClass(item.to)}>
                {item.label}
              </Link>
            ))}
          </div>

          {/* Desktop center links (1024px+) */}
          <div className="hidden lg:flex items-center gap-4 xl:gap-7">
            {desktopNavLinks.map((item) => (
              <Link key={item.to} to={item.to} onClick={handleNavClick} className={navLinkClass(item.to)}>
                {item.label}
              </Link>
            ))}
          </div>

          {/* Mobile & Tablet right actions (max 3 clean controls + drawer, plus Admin shortcut when admin) */}
          <div className="flex items-center gap-1 sm:gap-2 lg:hidden shrink-0">
            <Link to="/search" onClick={handleNavClick} className={iconBtn} aria-label="Recherche">
              <SearchIcon className="w-4 h-4" />
            </Link>

            {user ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={handleNavClick}
                    className={`${iconBtn} ${surCiel ? "text-[color:var(--or)]" : "text-gold-dark dark:text-gold"}`}
                    aria-label={t("nav.admin")}
                    title={t("nav.admin")}
                  >
                    <Shield className="w-4 h-4" />
                  </Link>
                )}
                <NotificationBell />
              </>
            ) : (
              <Link
                to="/auth"
                onClick={handleNavClick}
                className="rounded-full bg-gold hover:bg-gold-light px-3.5 h-8 inline-flex items-center justify-center text-xs font-bold text-slate-950 transition-colors whitespace-nowrap"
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
                <SheetHeader className="px-5 py-4 border-b border-border text-left">
                  <SheetTitle className="font-display text-base font-extrabold tracking-tight flex items-center gap-2">
                    <Logo />
                  </SheetTitle>
                </SheetHeader>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                  <Link
                    to="/search"
                    onClick={() => {
                      handleNavClick();
                      setMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-2.5 rounded-full border border-border px-3.5 py-2 text-xs text-muted-foreground hover:border-gold/60 hover:text-foreground transition-colors"
                  >
                    <SearchIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Rechercher...</span>
                  </Link>

                  <nav className="divide-y divide-border/60">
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
                          className={`flex items-center gap-3 py-3 text-sm font-semibold transition-colors ${
                            active
                              ? "text-gold-dark dark:text-gold"
                              : "text-foreground/85 hover:text-foreground"
                          }`}
                        >
                          <Icon className={`w-4 h-4 shrink-0 ${active ? "text-gold-dark dark:text-gold" : "text-muted-foreground"}`} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </nav>

                  {user && (
                    <div className="pt-2 border-t border-border divide-y divide-border/60">
                      <Link
                        to="/account"
                        onClick={() => {
                          handleNavClick();
                          setMobileMenuOpen(false);
                        }}
                        className={`flex items-center gap-3 py-3 text-sm font-semibold transition-colors ${
                          isActive("/account")
                            ? "text-gold-dark dark:text-gold"
                            : "text-foreground/85 hover:text-foreground"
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
                          className="flex items-center gap-3 py-3 text-sm font-semibold text-gold-dark dark:text-gold hover:opacity-85 transition-opacity"
                        >
                          <Shield className="w-4 h-4" />
                          <span>{t("nav.admin")}</span>
                        </Link>
                      )}
                    </div>
                  )}
                </div>

                {/* Preferences inside drawer (Theme + Language + Account/Logout) */}
                <div className="p-4 border-t border-border space-y-3 bg-muted/20">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={toggle}
                      className="flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 rounded-full border border-border bg-card text-xs font-semibold hover:border-gold/50 transition-colors"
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

                    <LanguageSelector variant="navbar" />
                  </div>

                  {user ? (
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full h-9 flex items-center justify-center gap-2 px-4 rounded-full border border-destructive/30 text-destructive text-xs font-bold hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t("nav.logout")}</span>
                    </button>
                  ) : (
                    <Link
                      to="/auth"
                      onClick={() => {
                        handleNavClick();
                        setMobileMenuOpen(false);
                      }}
                      className="w-full h-9 flex items-center justify-center rounded-full bg-gold hover:bg-gold-light text-slate-950 text-xs font-bold transition-colors"
                    >
                      {t("nav.login")}
                    </Link>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop right actions */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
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
                  <Link to="/admin" className={`${iconBtn} text-gold border-gold/40 hover:bg-gold/10`} aria-label={t("nav.admin")}>
                    <Shield className="w-4 h-4" />
                  </Link>
                )}
                <Link to="/account" onClick={handleNavClick} aria-label={t("nav.account")}>
                  <button type="button" className={`${iconBtn} gap-2 w-9 xl:w-auto xl:px-3.5 text-xs font-semibold`}>
                    {profile?.avatar_url ? (
                      <UserAvatar src={profile.avatar_url} name={profile.full_name || user?.email || "Utilisateur"} className="w-5 h-5 rounded-full" />
                    ) : (
                      <UserIcon className="w-4 h-4" />
                    )}
                    <span className="hidden xl:inline max-w-[100px] truncate">
                      {profile?.full_name?.split(" ")[0] || t("nav.account")}
                    </span>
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
                className="rounded-full bg-gold hover:bg-gold-light px-4 h-9 inline-flex items-center justify-center text-xs font-bold text-slate-950 transition-colors whitespace-nowrap"
              >
                {t("nav.login")}
              </Link>
            )}
          </div>
        </div>
      </nav>

      {!sansOnglets && <BottomNav />}
    </>
  );
};

export default Navbar;
