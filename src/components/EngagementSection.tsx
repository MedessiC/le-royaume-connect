import { Link } from "react-router-dom";
import { MessageCircle, Users, Bookmark, Heart, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const actions = [
  { icon: MessageCircle, title: "Rejoindre les échanges", desc: "Participez aux discussions fraternelles", link: "/community", accent: "from-royal to-primary" },
  { icon: Users, title: "Découvrir la communauté", desc: "Connectez-vous avec d'autres membres", link: "/feed", accent: "from-primary to-royal-light" },
  { icon: Bookmark, title: "Vos collections", desc: "Organisez vos enseignements favoris", link: "/account", accent: "from-gold-dark to-gold" },
  { icon: Heart, title: "Soutenir l'œuvre", desc: "Contribuez au développement", link: "/donate", accent: "from-gold to-gold-light" },
];

const EngagementSection = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); observer.disconnect(); } }, { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="py-12 md:py-24 bg-section-alt relative overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8 md:mb-14">
          <div className="section-eyebrow mx-auto mb-2" style={{ width: "fit-content" }}>Agissez</div>
          <h2 className="font-display text-2xl md:text-4xl lg:text-5xl font-extrabold text-foreground tracking-tight mb-2">Engagez-vous</h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-xs sm:text-sm">
            Participez et soutenez notre mouvement mondial.
          </p>
        </div>

        {/* 2x2 grid on mobile, 4 columns on desktop */}
        <div ref={ref} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 max-w-5xl mx-auto">
          {actions.map((action, i) => {
            const Icon = action.icon;
            return (
              <Link
                key={i}
                to={action.link}
                className={`group flex flex-col justify-between border-t border-border pt-5 pb-2 transition-all duration-500 hover:border-gold ${
                  visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                <div>
                  <Icon className="w-5 h-5 text-gold-dark dark:text-gold mb-3" strokeWidth={1.75} aria-hidden="true" />
                  <h3 className="font-display text-sm sm:text-base font-bold text-foreground mb-1.5 group-hover:text-gold-dark dark:group-hover:text-gold transition-colors leading-tight">
                    {action.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground mb-3 leading-relaxed">
                    {action.desc}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  Accéder <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default EngagementSection;
