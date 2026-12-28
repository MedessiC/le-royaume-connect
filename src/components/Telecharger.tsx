import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { navigateurIntegre } from "@/lib/telechargement";

/** Un vrai lien : il marche au doigt, au clavier et par appui long. Avec `court`, seule l'icône se voit. */
const Telecharger = ({ lien, titre, court, className }: { lien?: string | null; titre: string; court?: boolean; className?: string }) => {
  const { toast } = useToast();
  if (!lien) return null;
  return (
    <a
      href={lien}
      download
      // Si l'hébergeur ne sait pas donner une pièce jointe, on ne quitte pas la page qui joue.
      {...(/fl_attachment|[?&]download=/.test(lien) ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      className={className ?? (court ? "mil-rond" : "mil-bouton")}
      aria-label={`Télécharger ${titre}`}
      onClick={() =>
        toast({
          description: navigateurIntegre()
            ? "Si rien ne se télécharge, ouvrez cette page dans Chrome ou Safari."
            : "Téléchargement lancé. Le chant arrive dans vos fichiers.",
          duration: 5000,
        })
      }
    >
      <Download aria-hidden="true" />
      {!court && "Télécharger"}
    </a>
  );
};

export default Telecharger;
