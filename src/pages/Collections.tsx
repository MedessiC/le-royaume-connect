import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import Miniature from "@/components/millenium/Miniature";
import PageCiel from "@/components/millenium/PageCiel";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { lieuEtDate, titreLisible } from "@/lib/couverture";
import { getTeachingPath } from "@/lib/teachingUrl";

type Collection = { id: string; name: string; description: string | null; created_at: string };
type Teaching = {
  id: string; slug: string | null; title: string; excerpt: string | null; created_at: string;
  cover_image_url: string | null; video_url: string | null; video_thumbnail_url: string | null;
};
type Contenu = Record<string, Teaching[]>;

const Collections = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [contenu, setContenu] = useState<Contenu>({});
  const [etat, setEtat] = useState<"attente" | "pret" | "panne">("attente");
  const [aSupprimer, setASupprimer] = useState<string | null>(null);
  const [essai, setEssai] = useState(0);
  const id = user?.id;

  useEffect(() => {
    document.title = "Enseignements enregistrés | Le Règne Millénaire";
    if (!loading && !id) navigate("/auth");
    if (!id) return;
    let vivant = true;
    setEtat("attente");
    (async () => {
      const cs = await supabase.from("teaching_collections").select("id, name, description, created_at").eq("user_id", id).order("created_at", { ascending: false });
      if (cs.error) throw cs.error;
      const liste = (cs.data ?? []) as Collection[];
      const rangees: Contenu = {};
      if (liste.length) {
        const its = await supabase.from("teaching_collection_items").select("collection_id, teaching_id").in("collection_id", liste.map((c) => c.id));
        if (its.error) throw its.error;
        const ids = [...new Set((its.data ?? []).map((i) => i.teaching_id))];
        if (ids.length) {
          const ts = await supabase.from("teachings").select("id, slug, title, excerpt, cover_image_url, video_url, video_thumbnail_url, created_at").in("id", ids);
          if (ts.error) throw ts.error;
          const parId = new Map((ts.data ?? []).map((t) => [t.id, t as Teaching]));
          (its.data ?? []).forEach((i) => { const t = parId.get(i.teaching_id); if (t) (rangees[i.collection_id] ??= []).push(t); });
        }
      }
      if (!vivant) return;
      setCollections(liste);
      setContenu(rangees);
      setEtat("pret");
    })().catch((e) => { console.warn("collections:", e?.message); if (vivant) setEtat("panne"); });
    return () => { vivant = false; };
  }, [id, loading, navigate, essai]);

  const erreur = (m: string) => toast({ title: "Cela n’a pas marché", description: m, variant: "destructive" });

  const retirer = async (c: string, t: string) => {
    const { error } = await supabase.from("teaching_collection_items").delete().eq("collection_id", c).eq("teaching_id", t);
    if (error) return void erreur(error.message);
    setContenu((x) => ({ ...x, [c]: (x[c] ?? []).filter((y) => y.id !== t) }));
  };

  const supprimer = async (c: string) => {
    const { error } = await supabase.from("teaching_collections").delete().eq("id", c);
    if (error) return void erreur(error.message);
    setCollections((l) => l.filter((x) => x.id !== c));
    setASupprimer(null);
  };

  return (
    <PageCiel cle={`${etat}-${collections.length}`}>
      <div className="mil-large mil-avis-page">
        <h1>Enregistrés</h1>
        {etat === "attente" && <Chargement />}
        {etat === "panne" && (
          <div className="mil-rien"><h2>Vos collections n’ont pas pu s’ouvrir.</h2><p>Vérifiez votre connexion internet.</p><button type="button" className="mil-bouton mil-plein" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></div>
        )}
        {etat === "pret" && !collections.length && (
          <div className="mil-rien"><h2>Gardez ce qui vous parle.</h2><p>Sur un enseignement, touchez le marque-page. Vous le retrouverez ici.</p><Link to="/feed" className="mil-bouton mil-plein">Voir les enseignements</Link></div>
        )}
      </div>
      {etat === "pret" && collections.length > 0 && (
        <div className="mil-large mil-mois-liste mil-gardes">
          {collections.map((c) => {
            const items = contenu[c.id] ?? [];
            return (
              <section key={c.id}>
                <div>
                  <h2>{c.name}</h2>
                  {c.description && <p>{c.description}</p>}
                  {aSupprimer === c.id
                    ? <div className="mil-boutons"><button type="button" className="mil-bouton mil-plein" onClick={() => supprimer(c.id)}>Oui, supprimer</button><button type="button" className="mil-bouton" onClick={() => setASupprimer(null)}>Garder</button></div>
                    : <button type="button" className="mil-lien" onClick={() => setASupprimer(c.id)}>Supprimer la collection</button>}
                </div>
                {items.length ? (
                  <ul>
                    {items.map((t) => {
                      const l = lieuEtDate(t.excerpt);
                      return (
                        <li key={t.id}>
                          <Miniature fiche={t} largeur={480} />
                          <div>
                            <h3><Link to={getTeachingPath(t)}>{titreLisible(t.title)}</Link></h3>
                            <p>{(l?.date ?? new Date(t.created_at)).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}{l ? `, à ${l.lieu}` : ""}</p>
                          </div>
                          <button type="button" className="mil-avis-x" onClick={() => retirer(c.id, t.id)} aria-label={`Retirer ${titreLisible(t.title)}`}><X aria-hidden="true" /></button>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p>Cette collection est vide pour l’instant.</p>}
              </section>
            );
          })}
        </div>
      )}
    </PageCiel>
  );
};

export default Collections;
