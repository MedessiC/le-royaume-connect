import { FaGlobeEurope, FaComments, FaBookOpen, FaDonate } from "react-icons/fa";
import { useEffect, useRef, useState } from "react";

const features = [
  { icon: FaGlobeEurope, title: "Communauté Mondiale", desc: "Connectez-vous avec des frères et sœurs du monde entier" },
  { icon: FaComments, title: "Forums & Échanges", desc: "Débattez, partagez et grandissez ensemble dans la foi" },
  { icon: FaBookOpen, title: "Enseignements", desc: "Accédez aux prédications, études bibliques et contenus spirituels" },
  { icon: FaDonate, title: "Soutenir L'œuvre", desc: "Soutenez le mouvement via Mobile Money ou carte bancaire" },
];

const CommunitySection = () => {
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
    <section id="community" className="py-20 md:py-28 bg-slate-950 text-white">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="max-w-2xl mb-12 md:mb-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold mb-3">
            Pourquoi nous rejoindre
          </p>
          <h2 className="font-display text-3xl md:text-5xl font-extrabold text-white tracking-tight mb-4">
            Un Espace Souverain pour Chaque Membre
          </h2>
          <p className="text-white/70 text-sm md:text-base leading-relaxed">
            Notre plateforme réunit foi, enseignement et fraternité dans un espace numérique unique.
          </p>
        </div>

        <div ref={ref} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((f, i) => (
            <div
              key={f.title}
              className={`border-t border-white/15 pt-6 transition-all duration-500 ${
                visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <f.icon className="w-5 h-5 text-gold mb-4" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-white mb-2">{f.title}</h3>
              <p className="font-body text-sm text-white/65 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CommunitySection;
