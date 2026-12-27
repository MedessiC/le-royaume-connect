import { FormEvent, ReactNode, useEffect, useState } from "react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { Link, useNavigate } from "react-router-dom";
import { Bell, Bookmark, ChevronRight, LogOut, Shield, User as Silhouette } from "lucide-react";
import AvatarUpload from "@/components/AvatarUpload";
import { PAYS } from "@/components/CountrySelect";
import GoldBadge from "@/components/GoldBadge";
import Chargement from "@/components/millenium/Chargement";
import PageCiel from "@/components/millenium/PageCiel";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const CHAMPS = "id, full_name, avatar_url, country, bio, created_at, has_gold_badge";
const CONTACT = "contact@leregnemillenaire.com";
const VIDE = { full_name: "", phone: "", country: "", bio: "" };
type Fiche = typeof VIDE;

const Volet = ({ titre, aide, children }: { titre: string; aide?: string; children: ReactNode }) => (
  <details>
    <summary><span>{titre}{aide && <small>{aide}</small>}</span></summary>
    <div>{children}</div>
  </details>
);

const Account = () => {
  const { user, isAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const id = user?.id;

  const [fiche, setFiche] = useState<Fiche>(VIDE);
  const [enregistree, setEnregistree] = useState<Fiche>(VIDE);
  const [photo, setPhoto] = useState<string | null>(null);
  const [badge, setBadge] = useState(false);
  const [depuis, setDepuis] = useState<string | null>(null);
  const [etat, setEtat] = useState<"attente" | "pret" | "panne">("attente");
  const [essai, setEssai] = useState(0);
  const [nonLues, setNonLues] = useState(0);
  const [occupe, setOccupe] = useState<"fiche" | "mail" | "renvoi" | "code" | null>(null);

  const [mail, setMail] = useState("");
  const [confirme, setConfirme] = useState(true);
  const [code, setCode] = useState("");
  const [code2, setCode2] = useState("");
  const [voir, setVoir] = useState(false);

  useEffect(() => {
    document.title = "Mon compte | Le Règne Millénaire";
    if (!loading && !id) navigate("/auth");
  }, [id, loading, navigate]);

  useEffect(() => {
    if (!user) return;
    let vivant = true;
    setEtat("attente");
    setMail(user.email ?? "");
    setConfirme(!!user.email_confirmed_at);
    (async () => {
      const lu = await supabase.from("profiles").select(CHAMPS).eq("id", user.id).maybeSingle();
      let data = lu.data as unknown as (Fiche & { avatar_url: string | null; created_at: string; has_gold_badge?: boolean }) | null;
      if (!data && !lu.error) {
        data = (await supabase
          .from("profiles")
          .insert({ id: user.id, full_name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null, avatar_url: user.user_metadata?.avatar_url ?? null })
          .select(CHAMPS)
          .maybeSingle()).data as unknown as typeof data;
      }
      // Le téléphone est privé : la base ne le donne qu'à son propriétaire, par cette fonction.
      let telephone = "";
      const prive = await supabase.rpc("mon_telephone" as never);
      if (!prive.error) telephone = typeof prive.data === "string" ? prive.data : "";
      else telephone = (await supabase.from("profiles").select("phone").eq("id", user.id).maybeSingle()).data?.phone ?? "";
      if (!vivant) return;
      if (!data) { setEtat("panne"); return; }
      const f = { full_name: data.full_name ?? "", phone: telephone, country: data.country ?? "", bio: data.bio ?? "" };
      setFiche(f);
      setEnregistree(f);
      setPhoto(data.avatar_url);
      setBadge(!!data.has_gold_badge);
      setDepuis(data.created_at);
      setEtat("pret");
    })();
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false)
      .then(({ count }) => { if (vivant) setNonLues(count ?? 0); });
    return () => { vivant = false; };
    // Seul le changement de membre recharge la fiche : un jeton rafraîchi ne doit pas effacer la saisie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, essai]);

  const erreur = (title: string, description: string) => toast({ title, description, variant: "destructive" });
  const changer = (champ: keyof Fiche) => (valeur: string) => setFiche((f) => ({ ...f, [champ]: valeur }));
  const modifiee = (Object.keys(VIDE) as (keyof Fiche)[]).some((c) => fiche[c].trim() !== enregistree[c].trim());

  if (loading || !user || etat === "attente") return <PageCiel cle="attente"><Chargement page /></PageCiel>;

  if (etat === "panne") {
    return (
      <PageCiel cle="panne">
        <div className="mil-large mil-tete-page mil-vide">
          <h1>Votre compte ne s’ouvre pas.</h1>
          <p>Vérifiez votre connexion internet, puis réessayez.</p>
          <button type="button" className="mil-bouton mil-plein" onClick={() => setEssai((n) => n + 1)}>Réessayer</button>
        </div>
      </PageCiel>
    );
  }

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setOccupe("fiche");
    const propre = { full_name: fiche.full_name.trim(), phone: fiche.phone.trim(), country: fiche.country.trim(), bio: fiche.bio.trim() };
    const { error } = await supabase.from("profiles")
      .update({ full_name: propre.full_name || null, phone: propre.phone || null, country: propre.country || null, bio: propre.bio || null })
      .eq("id", user.id);
    setOccupe(null);
    if (error) return erreur("Rien n’a été enregistré", error.message);
    setFiche(propre);
    setEnregistree(propre);
    toast({ title: "Profil enregistré" });
  };

  const garderPhoto = async (url: string | null) => {
    const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
    if (error) return void erreur("La photo n’a pas changé", error.message);
    setPhoto(url);
    toast({ title: url ? "Photo enregistrée" : "Photo retirée" });
  };

  const changerMail = async (e: FormEvent) => {
    e.preventDefault();
    setOccupe("mail");
    const { error } = await supabase.auth.updateUser({ email: mail.trim() });
    setOccupe(null);
    if (error) return erreur("L’adresse n’a pas changé", error.message);
    toast({ title: "Vérifiez votre boîte mail", description: "Ouvrez le lien reçu pour confirmer la nouvelle adresse." });
  };

  const renvoyer = async () => {
    setOccupe("renvoi");
    const { error } = await supabase.auth.resend({ type: "signup", email: user.email! });
    setOccupe(null);
    if (error) return erreur("Le lien n’est pas parti", error.message);
    toast({ title: "Lien envoyé", description: `Regardez la boîte de ${user.email}.` });
  };

  const changerCode = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length < 6) return erreur("Mot de passe trop court", "Il faut au moins 6 caractères.");
    if (code !== code2) return erreur("Les deux mots de passe sont différents", "Retapez le même dans les deux cases.");
    setOccupe("code");
    const { error } = await supabase.auth.updateUser({ password: code });
    setOccupe(null);
    if (error) return erreur("Le mot de passe n’a pas changé", error.message);
    setCode("");
    setCode2("");
    toast({ title: "Mot de passe changé" });
  };

  const sortir = async () => { await signOut(); navigate("/"); };
  const demande = `mailto:${CONTACT}?subject=${encodeURIComponent("Supprimer mon compte")}&body=${encodeURIComponent(`Bonjour,\n\nJe demande la suppression de mon compte et de mes données.\nAdresse du compte : ${user.email}\n\nMerci.`)}`;
  const pays = fiche.country && !PAYS.includes(fiche.country) ? [fiche.country, ...PAYS] : PAYS;

  return (
    <PageCiel cle="pret">
      <div className="mil-large mil-moncompte">
        <header>
          <AvatarUpload currentAvatarUrl={photo} userName={enregistree.full_name || user.email || "Membre"} userId={user.id} onAvatarChange={garderPhoto} onAvatarDelete={() => garderPhoto(null)} />
          <h1>{enregistree.full_name || "Mon compte"} <GoldBadge hasGoldBadge={badge} /></h1>
          <p>{user.email}{depuis && <span>Membre depuis {new Date(depuis).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</span>}</p>
          <nav aria-label="Mon espace">
            <Link to="/collections"><Bookmark aria-hidden="true" />Enseignements enregistrés<ChevronRight aria-hidden="true" /></Link>
            <Link to="/notifications"><Bell aria-hidden="true" />Notifications{nonLues > 0 && <b>{nonLues > 99 ? "99+" : nonLues}<span className="sr-only"> non lues</span></b>}<ChevronRight aria-hidden="true" /></Link>
            <Link to={`/profile/${user.id}`}><Silhouette aria-hidden="true" />Voir mon profil public<ChevronRight aria-hidden="true" /></Link>
            {isAdmin && <Link to="/admin"><Shield aria-hidden="true" />Administration<ChevronRight aria-hidden="true" /></Link>}
          </nav>
        </header>

        <div>
          <form onSubmit={enregistrer} className="mil-form">
            <h2>Mon profil</h2>
            <label>Nom complet<input value={fiche.full_name} onChange={(e) => changer("full_name")(e.target.value)} maxLength={100} autoComplete="name" /></label>
            <label>Pays
              <select value={fiche.country} onChange={(e) => changer("country")(e.target.value)}>
                <option value="">Choisir un pays</option>
                {pays.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label>Quelques mots sur vous
              <textarea value={fiche.bio} onChange={(e) => changer("bio")(e.target.value)} rows={4} maxLength={500} />
              {fiche.bio.length > 400 && <small>{500 - fiche.bio.length} caractères restants</small>}
            </label>
            <label>Téléphone
              <PhoneInput international defaultCountry="BJ" value={fiche.phone || undefined} onChange={(v) => changer("phone")(v ?? "")} autoComplete="tel" />
              <small>Il n’est pas affiché sur votre profil.</small>
            </label>
            <button type="submit" className="mil-bouton mil-plein" disabled={!modifiee || !!occupe}>{occupe === "fiche" ? "Enregistrement…" : "Enregistrer"}</button>
          </form>

          <section className="mil-volets">
            <h2>Connexion et sécurité</h2>
            <Volet titre="Adresse e-mail" aide={confirme ? user.email : `${user.email}, pas encore confirmée`}>
              {!confirme && <p>Ouvrez le lien reçu par e-mail pour confirmer cette adresse. <button type="button" className="mil-lien" onClick={renvoyer} disabled={!!occupe}>{occupe === "renvoi" ? "Envoi…" : "Renvoyer le lien"}</button></p>}
              <form onSubmit={changerMail} className="mil-form">
                <label>Nouvelle adresse<input type="email" required value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" /></label>
                <button type="submit" className="mil-bouton" disabled={!!occupe || !mail.trim() || mail.trim() === user.email}>{occupe === "mail" ? "Envoi…" : "Changer l’adresse"}</button>
              </form>
            </Volet>
            <Volet titre="Mot de passe">
              <form onSubmit={changerCode} className="mil-form">
                <label>Nouveau mot de passe<input type={voir ? "text" : "password"} required minLength={6} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="new-password" /><small>6 caractères au moins.</small></label>
                <label>Le même, encore une fois<input type={voir ? "text" : "password"} required minLength={6} value={code2} onChange={(e) => setCode2(e.target.value)} autoComplete="new-password" /></label>
                <button type="button" className="mil-lien" onClick={() => setVoir((v) => !v)}>{voir ? "Masquer" : "Afficher"} le mot de passe</button>
                <button type="submit" className="mil-bouton" disabled={!!occupe || !code || !code2}>{occupe === "code" ? "Enregistrement…" : "Changer le mot de passe"}</button>
              </form>
            </Volet>
            <Volet titre="Supprimer mon compte">
              <p>Écrivez-nous depuis {user.email}. Un responsable supprimera votre compte et vos données.</p>
              <a href={demande} className="mil-bouton">Demander la suppression</a>
            </Volet>
            <Volet titre="Besoin d’aide">
              <p>Écrivez à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
            </Volet>
          </section>

          <button type="button" className="mil-bouton mil-sortir" onClick={sortir}><LogOut aria-hidden="true" />Se déconnecter</button>
        </div>
      </div>
    </PageCiel>
  );
};

export default Account;
