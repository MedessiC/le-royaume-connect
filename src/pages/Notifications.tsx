import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import PageCiel from "@/components/millenium/PageCiel";
import UserAvatar from "@/components/UserAvatar";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { chargerAvis, quand, titreAvis, type Avis } from "@/lib/notifications";

const Notifications = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [avis, setAvis] = useState<Avis[]>([]);
  const [etat, setEtat] = useState<"attente" | "pret" | "panne">("attente");
  const [seulesNonLues, setSeules] = useState(false);
  const [sur, setSur] = useState(false);
  const [essai, setEssai] = useState(0);
  const id = user?.id;

  useEffect(() => {
    document.title = "Notifications | Le Règne Millénaire";
    if (!loading && !id) navigate("/auth");
    if (!id) return;
    let vivant = true;
    setEtat("attente");
    chargerAvis(id).then((r) => {
      if (!vivant) return;
      setAvis(r.avis);
      setEtat(r.panne ? "panne" : "pret");
    });
    return () => { vivant = false; };
  }, [id, loading, navigate, essai]);

  const nonLues = avis.filter((a) => !a.read).length;
  const groupes = useMemo(() => {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    const vus = avis.filter((a) => !seulesNonLues || !a.read);
    return [
      { nom: "Aujourd’hui", liste: vus.filter((a) => new Date(a.created_at) >= debut) },
      { nom: "Avant", liste: vus.filter((a) => new Date(a.created_at) < debut) },
    ].filter((g) => g.liste.length);
  }, [avis, seulesNonLues]);

  /** Change l'écran tout de suite, et revient en arrière si la base refuse. */
  const agir = async (apres: Avis[], requete: PromiseLike<{ error: { message: string } | null }>) => {
    const avant = avis;
    setAvis(apres);
    const { error } = await requete;
    if (!error) return;
    setAvis(avant);
    toast({ title: "Cela n’a pas marché", description: error.message, variant: "destructive" });
  };

  const lire = (a: Avis) => {
    if (!a.read) agir(avis.map((x) => (x.id === a.id ? { ...x, read: true } : x)), supabase.from("notifications").update({ read: true }).eq("id", a.id));
  };
  const toutLire = () => agir(avis.map((x) => ({ ...x, read: true })), supabase.from("notifications").update({ read: true }).eq("user_id", id!).eq("read", false));
  const retirer = (a: Avis) => agir(avis.filter((x) => x.id !== a.id), supabase.from("notifications").delete().eq("id", a.id));
  const toutEffacer = () => { setSur(false); agir([], supabase.from("notifications").delete().eq("user_id", id!)); };

  return (
    <PageCiel cle={`${etat}-${avis.length}`}>
      <div className="mil-large mil-avis-page">
        <h1>Notifications</h1>
        {etat === "attente" && <Chargement />}
        {etat === "panne" && (
          <div className="mil-rien"><h2>Elles n’ont pas pu s’ouvrir.</h2><p>Vérifiez votre connexion internet.</p><button type="button" className="mil-bouton mil-plein" onClick={() => setEssai((n) => n + 1)}>Réessayer</button></div>
        )}
        {etat === "pret" && avis.length === 0 && (
          <div className="mil-rien"><h2>Rien de nouveau.</h2><p>Vous serez prévenu ici quand un enseignement paraît ou quand quelqu’un vous répond.</p><Link to="/feed" className="mil-bouton mil-plein">Voir les enseignements</Link></div>
        )}
        {etat === "pret" && avis.length > 0 && (
          <>
            <div className="mil-avis-barre">
              <div className="mil-choix" role="group" aria-label="Filtrer">
                <button type="button" aria-pressed={!seulesNonLues} onClick={() => setSeules(false)}>Toutes <span>{avis.length}</span></button>
                <button type="button" aria-pressed={seulesNonLues} onClick={() => setSeules(true)}>Non lues <span>{nonLues}</span></button>
              </div>
              {nonLues > 0 && <button type="button" className="mil-lien" onClick={toutLire}>Tout marquer comme lu</button>}
            </div>
            {!groupes.length && <p className="mil-compte">Tout est lu.</p>}
            {groupes.map((g) => (
              <section key={g.nom}>
                <h2>{g.nom}</h2>
                <ul className="mil-avis">
                  {g.liste.map((a) => (
                    <li key={a.id} data-neuf={!a.read || undefined}>
                      <UserAvatar src={a.actor?.avatar_url ?? (a.type === "teaching" ? "/logo-regne-168.webp" : null)} name={a.actor?.full_name || "Le Règne"} className="h-12 w-12" />
                      <div>
                        {a.href
                          ? <Link to={a.href} onClick={() => lire(a)}>{titreAvis(a.title)}</Link>
                          : <button type="button" onClick={() => lire(a)}>{titreAvis(a.title)}</button>}
                        {a.message && <p>{a.message}</p>}
                        <small>{!a.read && <span className="sr-only">Non lue, </span>}{quand(a.created_at)}</small>
                      </div>
                      <button type="button" className="mil-avis-x" onClick={() => retirer(a)} aria-label={`Retirer : ${titreAvis(a.title)}`}><X aria-hidden="true" /></button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <div className="mil-avis-fin">
              {sur
                ? <><p>Effacer toutes vos notifications ?</p><div className="mil-boutons"><button type="button" className="mil-bouton mil-plein" onClick={toutEffacer}>Oui, tout effacer</button><button type="button" className="mil-bouton" onClick={() => setSur(false)}>Garder</button></div></>
                : <button type="button" className="mil-lien" onClick={() => setSur(true)}>Tout effacer</button>}
            </div>
          </>
        )}
      </div>
    </PageCiel>
  );
};

export default Notifications;
