import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Radio, ArrowRight } from "lucide-react";

type Props = {
  liveEnabled: boolean;
  liveUrl: string | null;
};

const LiveSection = ({ liveEnabled, liveUrl }: Props) => {
  if (!liveEnabled || !liveUrl) {
    return null;
  }

  return (
    <section className="py-12 md:py-16 bg-slate-950 text-white border-y border-white/10">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="rounded-2xl border border-white/15 bg-slate-900/70 p-6 sm:p-8 md:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-3 flex-wrap text-xs font-semibold uppercase tracking-[0.16em] text-gold">
                <span className="inline-flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                  En direct maintenant
                </span>
                <span className="text-slate-400 font-normal normal-case tracking-normal">
                  Session officielle Millenium
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-white leading-tight">
                Transmission en Direct de Sion
              </h2>

              <p className="text-slate-300 text-sm md:text-base max-w-xl leading-relaxed">
                Rejoignez la communauté en direct. Suivez les enseignements, les moments forts et la prière en temps réel.
              </p>
            </div>

            <div className="flex-shrink-0">
              <Link to={liveUrl} target="_blank" rel="noopener noreferrer">
                <Button
                  size="lg"
                  className="bg-gold text-slate-950 hover:bg-gold-light font-bold px-7 py-5 rounded-full transition-colors flex items-center gap-2.5 text-sm sm:text-base"
                >
                  <Radio className="w-4 h-4" aria-hidden="true" />
                  <span>Rejoindre le direct</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LiveSection;