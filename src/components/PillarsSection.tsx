// PillarsSection.tsx
import { useEffect, useRef, useState } from "react";
import { FaLightbulb, FaHandsHelping, FaLandmark } from "react-icons/fa";

const pillars = [
  {
    numeral: "01",
    icon: FaLightbulb,
    title: "Élever",
    description:
      "Élever la conscience des enfants de Dieu choisis par des enseignements et la Parole pour les libérer du joug satanique.",
    gradient: "from-royal-deep to-royal",
  },
  {
    numeral: "02",
    icon: FaHandsHelping,
    title: "Rassembler",
    description:
      "Rassembler tous les dignes fils de Dieu éparpillés à travers le monde pour les converger vers Sion, Banikoara.",
    gradient: "from-gold-dark to-gold",
  },
  {
    numeral: "03",
    icon: FaLandmark,
    title: "Bâtir",
    description:
      "Bâtir un empire puissant dans un monde nouveau sous une seule Loi à laquelle devront obéir toutes les nations.",
    gradient: "from-primary to-royal-light",
  },
];

const PillarsSection = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="pillars" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Heading */}
        <div className="text-center mb-12 md:mb-16">
          <div className="section-eyebrow mx-auto mb-3" style={{ width: "fit-content" }}>
            Nos Fondements
          </div>
          <h2 className="font-display text-3xl md:text-5xl font-extrabold text-foreground tracking-tight">
            Trois Piliers, Une Vision
          </h2>
          <div className="w-12 h-0.5 bg-gold mx-auto mt-4" />
        </div>

        <div ref={ref} className="grid md:grid-cols-3 gap-8 md:gap-10">
          {pillars.map((pillar, index) => (
            <div
              key={pillar.title}
              className={`border-t border-border pt-6 transition-all duration-500 ${
                visible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-6"
              }`}
              style={{ transitionDelay: visible ? `${index * 100}ms` : "0ms" }}
            >
              <div className="flex items-center justify-between mb-4">
                <pillar.icon className="w-5 h-5 text-gold-dark dark:text-gold" aria-hidden="true" />
                <span className="font-display text-xs font-semibold text-muted-foreground">
                  {pillar.numeral}
                </span>
              </div>

              <h3 className="font-display text-xl font-bold text-foreground mb-2.5">
                {pillar.title}
              </h3>
              <p className="font-body text-sm text-muted-foreground leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PillarsSection;