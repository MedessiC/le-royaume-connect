import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, UserPlus, BookOpen, MessageCircle, Heart } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const steps = [
  { icon: UserPlus, number: "01", title: "Créer votre compte", description: "Rejoignez notre communauté mondiale", color: "from-royal to-primary" },
  { icon: BookOpen, number: "02", title: "Explorez les contenus", description: "Découvrez des enseignements riches", color: "from-primary to-royal-light" },
  { icon: MessageCircle, number: "03", title: "Connectez-vous", description: "Participez aux échanges fraternels", color: "from-gold-dark to-gold" },
  { icon: Heart, number: "04", title: "Partagez & soutenez", description: "Contribuez à la mission commune", color: "from-gold to-gold-light" },
];

const GettingStartedSection = () => {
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
          <div className="section-eyebrow mx-auto mb-2" style={{ width: "fit-content" }}>Commencer</div>
          <h2 className="font-display text-2xl md:text-4xl lg:text-5xl font-extrabold text-foreground tracking-tight mb-2">
            Quatre étapes pour débuter
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-xs sm:text-sm">
            Rejoindre le Règne Millénaire est simple et rapide.
          </p>
        </div>

        {/* 2x2 grid on mobile, 4 columns on desktop */}
        <div ref={ref} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 max-w-5xl mx-auto mb-10 md:mb-12">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={i}
                className={`border-t border-border pt-5 transition-all duration-500 ${
                  visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                }`}
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                <div className="flex items-center justify-between mb-3">
                  <Icon className="w-5 h-5 text-gold-dark dark:text-gold" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-display text-xs font-semibold text-muted-foreground">{step.number}</span>
                </div>
                <h3 className="font-display text-sm sm:text-base font-bold text-foreground mb-1.5 leading-tight">{step.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/auth?mode=signup">
            <Button size="sm" className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center justify-center gap-2 rounded-full px-6 font-bold">
              Créer un compte <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/feed">
            <Button size="sm" variant="outline" className="w-full sm:w-auto rounded-full px-6 font-semibold">
              Explorer sans compte
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default GettingStartedSection;
