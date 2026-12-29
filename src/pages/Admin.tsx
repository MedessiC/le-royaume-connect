import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  BookOpen, Ellipsis, ExternalLink, Home, LayoutList, Mail, Megaphone, Menu, Music, Plus, Quote, ScrollText, Search, Tags, Trash2, Users, X,
} from "lucide-react";
import Chargement from "@/components/millenium/Chargement";
import GoldBadge from "@/components/GoldBadge";
import DiscographyAdmin from "@/components/admin/DiscographyAdmin";
import EditeurEnseignement, { type Champs, type FicheAdmin } from "@/components/admin/EditeurEnseignement";
import NewsletterCampaigns from "@/components/admin/NewsletterCampaigns";
import PopupsAdmin from "@/components/admin/PopupsAdmin";
import StoriesAdmin from "@/components/admin/StoriesAdmin";
import TestimonialsAdmin from "@/components/admin/TestimonialsAdmin";
import Logo from "@/components/millenium/Logo";
import Miniature, { imagesDe } from "@/components/millenium/Miniature";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { correspond } from "@/lib/bibliotheque";
import { lieuEtDate, titreLisible } from "@/lib/couverture";
import { getTeachingPath } from "@/lib/teachingUrl";

type Categorie = { id: string; name: string; slug: string; description: string | null };
type Commentaire = { id: string; content: string; created_at: string; teaching_id: string; user_id: string };
type Membre = { id: string; full_name: string | null; country: string | null; has_gold_badge: boolean };
type Reglages = Database["public"]["Tables"]["home_settings"]["Row"];

const SECTIONS = {
  overview: { nom: "Résumé", Icone: LayoutList },
  teachings: { nom: "Enseignements", Icone: BookOpen },
  discography: { nom: "Discographie", Icone: Music },
  users: { nom: "Membres", Icone: Users },
  home: { nom: "Page d’accueil", Icone: Home },
  newsletter: { nom: "E-mail à tous", Icone: Mail },
  popups: { nom: "Annonces", Icone: Megaphone },
  categories: { nom: "Catégories", Icone: Tags },
  testimonials: { nom: "Témoignages", Icone: Quote },
  stories: { nom: "Histoires", Icone: ScrollText },
} as const;
type Section = keyof typeof SECTIONS;
const TOUTES = Object.keys(SECTIONS) as Section[];
/** Ces contenus ne sont plus montrés par la nouvelle page d'accueil. */
const HORS_SITE: Section[] = ["testimonials", "stories"];

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const enDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const dateDe = (t: FicheAdmin) => lieuEtDate(t.excerpt)?.date ?? new Date(t.created_at);
const pluriel = (n: number, un: string, des = `${un}s`) => `${n.toLocaleString("fr-FR")} ${n > 1 ? des : un}`;

const Admin = () => {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();

  const [fiches, setFiches] = useState<FicheAdmin[] | null>(null);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [membres, setMembres] = useState<Membre[]>([]);
  const [admins, setAdmins] = useState<Set<string>>(new Set());
  const [reglages, setReglages] = useState<Reglages | null>(null);
  const [parFiche, setParFiche] = useState<Record<string, number>>({});
  const [chants, setChants] = useState(0);
  const [menu, setMenu] = useState(false);
  const [lus, setLus] = useState<{ fiche: FicheAdmin; liste: Commentaire[] | null } | null>(null);

  const demande = params.get("section") as Section | null;
  const section: Section = demande && TOUTES.includes(demande) ? demande : "overview";
  // L'éditeur est dans l'adresse : le bouton retour du téléphone le ferme au lieu de quitter la page.
  const edition = params.get("edit");

  const aller = (s: Section) => { setMenu(false); setParams(s === "overview" ? {} : { section: s }); window.scrollTo(0, 0); };
  const editer = (id: string) => setParams({ section: "teachings", edit: id });
  const fermer = () => { setParams({ section: "teachings" }, { replace: true }); window.scrollTo(0, 0); };

  useEffect(() => {
    if (!loading && !user) navigate("/auth");
    if (!loading && user && !isAdmin) navigate("/feed");
  }, [user, isAdmin, loading, navigate]);

  useEffect(() => { document.title = `${SECTIONS[section].nom}, administration Millenium`; }, [section]);

  const charger = useCallback(async () => {
    const [cats, ens, profils, roles, home, comms, disco] = await Promise.all([
      supabase.from("categories").select("*").order("name"),
      supabase.from("teachings").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id, full_name, country, has_gold_badge").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id").eq("role", "admin"),
      supabase.from("home_settings").select("*").limit(1).maybeSingle(),
      supabase.from("teaching_comments").select("teaching_id"),
      supabase.from("discography_tracks").select("id", { count: "exact", head: true }),
    ]);
    if (ens.error) toast({ title: "Les enseignements ne se chargent pas", description: ens.error.message, variant: "destructive" });
    setCategories((cats.data as Categorie[]) ?? []);
    setFiches((ens.data as unknown as FicheAdmin[]) ?? []);
    setMembres((profils.data as unknown as Membre[]) ?? []);
    setAdmins(new Set(((roles.data as { user_id: string }[]) ?? []).map((r) => r.user_id)));
    setReglages((home.data as Reglages) ?? null);
    setChants(disco.count ?? 0);
    const n: Record<string, number> = {};
    (comms.data as { teaching_id: string }[] | null)?.forEach((c) => { n[c.teaching_id] = (n[c.teaching_id] ?? 0) + 1; });
    setParFiche(n);
  }, [toast]);

  useEffect(() => { if (isAdmin) charger(); }, [isAdmin, charger]);

  /** Lance une action, dit clairement si elle a échoué, puis recharge. */
  const agir = async (action: PromiseLike<{ error: { message: string } | null }>, reussi: string) => {
    const { error } = await action;
    toast(error ? { title: "Ça n’a pas marché", description: error.message, variant: "destructive" } : { title: reussi });
    await charger();
    return !error;
  };

  const enregistrer = (champs: Champs) => {
    const table = supabase.from("teachings");
    return edition === "nouveau"
      ? agir(table.insert({ ...champs, author_id: user!.id }), champs.published ? "Publié sur le site" : "Gardé en brouillon")
      : agir(table.update(champs).eq("id", edition!), champs.published ? "Enregistré" : "Gardé en brouillon, plus visible sur le site");
  };

  const basculer = (t: FicheAdmin) => agir(supabase.from("teachings").update({ published: !t.published }).eq("id", t.id), t.published ? "Retiré du site" : "Publié sur le site");
  const supprimer = (t: FicheAdmin) => {
    if (confirm(`Supprimer « ${titreLisible(t.title)} » ? C’est définitif.`)) agir(supabase.from("teachings").delete().eq("id", t.id), "Supprimé");
  };
  const envoyerParMail = async (t: FicheAdmin) => {
    if (!confirm(`Envoyer « ${titreLisible(t.title)} » par e-mail à tous les membres et abonnés ?`)) return;
    toast({ title: "Envoi en cours…" });
    const { data, error } = await supabase.functions.invoke("send-teaching-newsletter", { body: { teaching_id: t.id } });
    const rate = error?.message || (data?.success === false && [data.error, data.details].filter(Boolean).join(" "));
    toast(rate ? { title: "L’e-mail n’est pas parti", description: rate, variant: "destructive" } : { title: "E-mail envoyé", description: data?.message });
  };
  const lire = async (fiche: FicheAdmin) => {
    setLus({ fiche, liste: null });
    const { data } = await supabase.from("teaching_comments").select("id, content, created_at, teaching_id, user_id").eq("teaching_id", fiche.id).order("created_at", { ascending: false });
    setLus({ fiche, liste: (data as Commentaire[]) ?? [] });
  };

  if (loading || (isAdmin && !fiches)) return <Chargement page />;
  if (!isAdmin || !fiches) return null;

  const ouverte = edition && edition !== "nouveau" ? fiches.find((t) => t.id === edition) ?? null : null;
  const enEdition = section === "teachings" && (edition === "nouveau" || !!ouverte);
  const outils = { editer, basculer, supprimer, envoyerParMail, lire, parFiche };

  const lien = (s: Section) => {
    const { nom, Icone } = SECTIONS[s];
    return <button key={s} type="button" onClick={() => aller(s)} aria-current={section === s ? "page" : undefined}><Icone aria-hidden="true" />{nom}</button>;
  };

  return (
    <div className={`mil adm ${enEdition ? "adm-en-edition" : ""}`}>
      <aside className="adm-rail">
        <Logo />
        <button type="button" className="mil-bouton mil-plein" onClick={() => editer("nouveau")}><Plus aria-hidden="true" />Nouvel enseignement</button>
        <nav aria-label="Administration">{TOUTES.map(lien)}</nav>
        <Link to="/">Voir le site</Link>
      </aside>

      <main>
        {enEdition ? (
          <EditeurEnseignement key={edition} fiche={ouverte} categories={categories} enregistrer={enregistrer} fermer={fermer} />
        ) : (
          <>
            <header className="adm-tete">
              <h1>{SECTIONS[section].nom}</h1>
              <Link to="/" aria-label="Voir le site"><ExternalLink aria-hidden="true" /></Link>
            </header>
            {HORS_SITE.includes(section) && <p className="adm-note">La nouvelle page d’accueil ne montre plus ces contenus. Vous pouvez les garder ici sans qu’ils s’affichent.</p>}
            {section === "overview" && <Resume fiches={fiches} reglages={reglages} membres={membres.length} chants={chants} outils={outils} agir={agir} aller={aller} />}
            {section === "teachings" && <Enseignements fiches={fiches} outils={outils} />}
            {section === "users" && <Membres membres={membres} admins={admins} moi={user!.id} agir={agir} />}
            {section === "home" && <Accueil reglages={reglages} agir={agir} />}
            {section === "categories" && <Categories categories={categories} fiches={fiches} agir={agir} />}
            <div className="adm-enfant">
              {section === "discography" && <DiscographyAdmin />}
              {section === "newsletter" && <NewsletterCampaigns />}
              {section === "popups" && <PopupsAdmin />}
              {section === "testimonials" && <TestimonialsAdmin />}
              {section === "stories" && <StoriesAdmin />}
            </div>
          </>
        )}
      </main>

      {!enEdition && (
        <nav className="mil-onglets adm-onglets" aria-label="Administration">
          <button type="button" className={section === "overview" ? "ici" : undefined} onClick={() => aller("overview")}><LayoutList aria-hidden="true" /><span>Résumé</span></button>
          <button type="button" className={section === "teachings" ? "ici" : undefined} onClick={() => aller("teachings")}><BookOpen aria-hidden="true" /><span>Enseignements</span></button>
          <button type="button" className="adm-ajouter" onClick={() => editer("nouveau")}><Plus aria-hidden="true" /><span>Ajouter</span></button>
          <button type="button" className={section === "discography" ? "ici" : undefined} onClick={() => aller("discography")}><Music aria-hidden="true" /><span>Discographie</span></button>
          <button type="button" className={!["overview", "teachings", "discography"].includes(section) ? "ici" : undefined} onClick={() => setMenu(true)} aria-haspopup="dialog"><Menu aria-hidden="true" /><span>Plus</span></button>
        </nav>
      )}

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="bottom" className="adm-feuille">
          <SheetTitle>Plus</SheetTitle>
          <SheetDescription className="sr-only">Les autres parties de l’administration</SheetDescription>
          <nav>{TOUTES.filter((s) => !["overview", "teachings", "discography"].includes(s)).map(lien)}<Link to="/"><ExternalLink aria-hidden="true" />Voir le site</Link></nav>
        </SheetContent>
      </Sheet>

      <Sheet open={!!lus} onOpenChange={(o) => !o && setLus(null)}>
        <SheetContent side="bottom" className="adm-feuille">
          <SheetTitle>Commentaires</SheetTitle>
          <SheetDescription>{lus && titreLisible(lus.fiche.title)}</SheetDescription>
          {lus?.liste ? (
            <ul className="adm-commentaires">
              {lus.liste.map((c) => (
                <li key={c.id}>
                  <div><strong>{membres.find((m) => m.id === c.user_id)?.full_name || "Membre"}</strong><span>{enDate(new Date(c.created_at))}</span><p>{c.content}</p></div>
                  <button type="button" aria-label="Supprimer ce commentaire" onClick={async () => {
                    if (!confirm("Supprimer ce commentaire ? C’est définitif.")) return;
                    if (await agir(supabase.from("teaching_comments").delete().eq("id", c.id), "Commentaire supprimé")) lire(lus.fiche);
                  }}><Trash2 aria-hidden="true" /></button>
                </li>
              ))}
              {!lus.liste.length && <li>Aucun commentaire.</li>}
            </ul>
          ) : <Chargement />}
        </SheetContent>
      </Sheet>
    </div>
  );
};

type Agir = (action: PromiseLike<{ error: { message: string } | null }>, reussi: string) => Promise<boolean>;
type Outils = {
  editer: (id: string) => void; basculer: (t: FicheAdmin) => void; supprimer: (t: FicheAdmin) => void;
  envoyerParMail: (t: FicheAdmin) => void; lire: (t: FicheAdmin) => void; parFiche: Record<string, number>;
};

/** Une ligne : on touche pour modifier, le reste est dans le menu. */
const LigneFiche = ({ t, outils, note }: { t: FicheAdmin; outils: Outils; note?: string }) => {
  const n = outils.parFiche[t.id] ?? 0;
  return (
    <li>
      <Miniature fiche={t} largeur={320} lecture={false} />
      <div>
        <button type="button" className="adm-ouvrir" onClick={() => outils.editer(t.id)}>{titreLisible(t.title)}</button>
        <p>{note ?? enDate(dateDe(t))}{!note && n > 0 && `, ${pluriel(n, "commentaire")}`}</p>
        {!t.published && <p className="adm-brouillon">Brouillon</p>}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger className="adm-points" aria-label={`Actions pour ${titreLisible(t.title)}`}><Ellipsis aria-hidden="true" /></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="adm-menu">
          <DropdownMenuItem onSelect={() => outils.editer(t.id)}>Modifier</DropdownMenuItem>
          {t.published && <DropdownMenuItem asChild><Link to={getTeachingPath(t)}>Voir sur le site</Link></DropdownMenuItem>}
          <DropdownMenuItem onSelect={() => outils.basculer(t)}>{t.published ? "Retirer du site" : "Publier"}</DropdownMenuItem>
          {n > 0 && <DropdownMenuItem onSelect={() => outils.lire(t)}>Lire {n > 1 ? `les ${n} commentaires` : "le commentaire"}</DropdownMenuItem>}
          {t.published && <DropdownMenuItem onSelect={() => outils.envoyerParMail(t)}>Envoyer par e-mail à tous</DropdownMenuItem>}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="adm-danger" onSelect={() => outils.supprimer(t)}>Supprimer</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
};

const Direct = ({ reglages, agir }: { reglages: Reglages; agir: Agir }) => (
  <label className="adm-interrupteur">
    <span>
      <strong>{reglages.live_enabled ? "Le direct est affiché" : "Pas de direct en ce moment"}</strong>
      {reglages.live_enabled ? "Un bouton rouge « En direct » est en haut de l’accueil. Éteignez-le après la diffusion." : reglages.live_url ? "Allumez pour afficher « En direct » en haut de l’accueil." : "Ajoutez d’abord le lien dans Page d’accueil."}
    </span>
    <Switch
      checked={!!reglages.live_enabled}
      disabled={!reglages.live_enabled && !reglages.live_url}
      onCheckedChange={(v) => agir(supabase.from("home_settings").update({ live_enabled: v }).eq("id", reglages.id), v ? "Direct affiché" : "Direct retiré")}
    />
  </label>
);

const Resume = ({ fiches, reglages, membres, chants, outils, agir, aller }: {
  fiches: FicheAdmin[]; reglages: Reglages | null; membres: number; chants: number; outils: Outils; agir: Agir; aller: (s: Section) => void;
}) => {
  const brouillons = fiches.filter((t) => !t.published);
  const sansImage = fiches.filter((t) => t.published && !imagesDe(t).length);
  const commentaires = Object.values(outils.parFiche).reduce((a, b) => a + b, 0);
  return (
    <>
      <p className="adm-chiffres">
        {pluriel(fiches.length - brouillons.length, "enseignement")} en ligne, {pluriel(chants, "chant")}, {pluriel(membres, "membre")} et {pluriel(commentaires, "commentaire")}.
      </p>
      {reglages && <Direct reglages={reglages} agir={agir} />}
      <div className="adm-boutons">
        <button type="button" className="mil-bouton" onClick={() => aller("discography")}><Music aria-hidden="true" />Discographie ({chants})</button>
        <button type="button" className="mil-bouton" onClick={() => aller("users")}><Users aria-hidden="true" />Membres ({membres})</button>
      </div>
      {(brouillons.length > 0 || sansImage.length > 0) && (
        <section>
          <h2>À terminer</h2>
          <ul className="adm-liste">
            {brouillons.slice(0, 4).map((t) => <LigneFiche key={t.id} t={t} outils={outils} />)}
            {sansImage.slice(0, 4).map((t) => <LigneFiche key={t.id} t={t} outils={outils} note="Il manque une image" />)}
          </ul>
        </section>
      )}
      <section>
        <h2>Les derniers en ligne</h2>
        <ul className="adm-liste">{fiches.filter((t) => t.published).slice(0, 5).map((t) => <LigneFiche key={t.id} t={t} outils={outils} />)}</ul>
        <button type="button" className="mil-lien" onClick={() => aller("teachings")}>Voir tous les enseignements</button>
      </section>
    </>
  );
};

const Chercher = ({ valeur, changer, exemple }: { valeur: string; changer: (v: string) => void; exemple: string }) => (
  <div className="mil-champ">
    <Search aria-hidden="true" />
    <input type="search" value={valeur} onChange={(e) => changer(e.target.value)} placeholder={exemple} aria-label={exemple} enterKeyHint="search" />
    {valeur && <button type="button" onClick={() => changer("")} aria-label="Effacer la recherche"><X /></button>}
  </div>
);

const Enseignements = ({ fiches, outils }: { fiches: FicheAdmin[]; outils: Outils }) => {
  const [mot, setMot] = useState("");
  const [etat, setEtat] = useState("tous");
  const choix = [
    { id: "tous", nom: "Tous", garder: () => true },
    { id: "ligne", nom: "En ligne", garder: (t: FicheAdmin) => t.published },
    { id: "brouillon", nom: "Brouillons", garder: (t: FicheAdmin) => !t.published },
    { id: "image", nom: "Sans image", garder: (t: FicheAdmin) => !imagesDe(t).length },
    { id: "avis", nom: "Commentés", garder: (t: FicheAdmin) => !!outils.parFiche[t.id] },
  ].map((c) => ({ ...c, n: fiches.filter(c.garder).length })).filter((c) => c.n > 0 || c.id === etat);
  const vus = fiches.filter((t) => choix.find((c) => c.id === etat)!.garder(t) && correspond(mot, t.title, titreLisible(t.title), t.excerpt, t.country));
  return (
    <>
      <Chercher valeur={mot} changer={setMot} exemple="Chercher un enseignement" />
      <div className="mil-choix" role="group" aria-label="Filtrer">
        {choix.map((c) => <button key={c.id} type="button" aria-pressed={etat === c.id} onClick={() => setEtat(c.id)}>{c.nom} <span>{c.n}</span></button>)}
      </div>
      <ul className="adm-liste">{vus.map((t) => <LigneFiche key={t.id} t={t} outils={outils} />)}</ul>
      {!vus.length && <p className="adm-vide">{mot ? `Rien pour « ${mot} ».` : "Rien ici pour le moment."}</p>}
    </>
  );
};

const Membres = ({ membres, admins, moi, agir }: { membres: Membre[]; admins: Set<string>; moi: string; agir: Agir }) => {
  const [mot, setMot] = useState("");
  const [combien, setCombien] = useState(20);
  // Les administrateurs d'abord : ce sont eux que l'on vérifie.
  const vus = useMemo(
    () => membres.filter((m) => correspond(mot, m.full_name, m.country)).sort((a, b) => Number(admins.has(b.id)) - Number(admins.has(a.id))),
    [membres, mot, admins],
  );
  return (
    <>
      <Chercher valeur={mot} changer={(v) => { setMot(v); setCombien(20); }} exemple="Chercher un membre" />
      <ul className="adm-liste adm-membres">
        {vus.slice(0, combien).map((m) => {
          const admin = admins.has(m.id);
          const nom = m.full_name || "Sans nom";
          return (
            <li key={m.id}>
              <div>
                <strong>{nom} <GoldBadge hasGoldBadge={!!m.has_gold_badge} /></strong>
                <p>{[admin && (m.id === moi ? "Administrateur, c’est vous" : "Administrateur"), m.country].filter(Boolean).join(", ") || "Membre"}</p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger className="adm-points" aria-label={`Actions pour ${nom}`}><Ellipsis aria-hidden="true" /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="adm-menu">
                  <DropdownMenuItem asChild><Link to={`/profile/${m.id}`}>Voir le profil</Link></DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => agir(supabase.rpc("update_user_gold_badge" as never, { target_user_id: m.id, should_have_badge: !m.has_gold_badge } as never), m.has_gold_badge ? "Badge retiré" : "Badge donné")}>
                    {m.has_gold_badge ? "Retirer le badge doré" : "Donner le badge doré"}
                  </DropdownMenuItem>
                  {m.id !== moi && (
                    <DropdownMenuItem className={admin ? "adm-danger" : undefined} onSelect={() => {
                      if (admin) {
                        if (confirm(`Retirer l’accès administrateur à ${nom} ?`)) agir(supabase.from("user_roles").delete().eq("user_id", m.id).eq("role", "admin"), "Accès retiré");
                      } else if (confirm(`Nommer ${nom} administrateur ? Cette personne pourra tout modifier et tout supprimer.`)) {
                        agir(supabase.from("user_roles").insert({ user_id: m.id, role: "admin" }), "Administrateur nommé");
                      }
                    }}>{admin ? "Retirer l’accès administrateur" : "Nommer administrateur"}</DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          );
        })}
      </ul>
      {!vus.length && <p className="adm-vide">Personne pour « {mot} ».</p>}
      {vus.length > combien && <button type="button" className="mil-bouton" onClick={() => setCombien((n) => n + 30)}>Voir la suite, encore {vus.length - combien}</button>}
    </>
  );
};

const Champ = ({ nom, aide, children }: { nom: string; aide?: string; children: ReactNode }) => (
  <label>{nom}{aide && <small>{aide}</small>}{children}</label>
);

const Accueil = ({ reglages, agir }: { reglages: Reglages | null; agir: Agir }) => {
  const lire = (r: Reglages | null) => ({
    live_url: r?.live_url ?? "", marquee_text: r?.marquee_text ?? "", youtube_url: r?.youtube_url ?? "", active: r?.active ?? true,
    youtube_channel_url: r?.youtube_channel_url ?? "", tiktok_url: r?.tiktok_url ?? "", whatsapp_url: r?.whatsapp_url ?? "", facebook_url: r?.facebook_url ?? "",
  });
  const [f, setF] = useState(() => lire(reglages));
  const [envoi, setEnvoi] = useState(false);
  const change = JSON.stringify(f) !== JSON.stringify(lire(reglages));
  const mettre = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  const lien = (k: "live_url" | "youtube_url" | "youtube_channel_url" | "tiktok_url" | "whatsapp_url" | "facebook_url") => (
    <input type="url" inputMode="url" value={f[k]} onChange={mettre(k)} placeholder="https://" autoComplete="off" />
  );

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setEnvoi(true);
    const champs = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === "string" ? v.trim() || null : v]));
    const table = supabase.from("home_settings");
    await agir(reglages ? table.update(champs as never).eq("id", reglages.id) : table.insert(champs as never), "Page d’accueil enregistrée");
    setEnvoi(false);
  };

  return (
    <>
      {reglages && <Direct reglages={reglages} agir={agir} />}
      <form onSubmit={enregistrer} className="adm-form">
        <Champ nom="Lien du direct" aide="TikTok, YouTube ou Facebook">{lien("live_url")}</Champ>
        <Champ nom="Communiqué" aide="Défile tout en haut de l’accueil. On le touche pour le lire en entier. Laissez vide pour ne rien afficher.">
          <textarea rows={4} value={f.marquee_text} onChange={mettre("marquee_text")} />
        </Champ>
        <Champ nom="Vidéo à la une" aide="Un lien YouTube, montré sur l’accueil en plus des enseignements">{lien("youtube_url")}</Champ>
        <label className="adm-interrupteur"><span><strong>Afficher la vidéo à la une</strong></span><Switch checked={!!f.active} onCheckedChange={(v) => setF((x) => ({ ...x, active: v }))} /></label>
        <h2>Vos pages</h2>
        <Champ nom="YouTube">{lien("youtube_channel_url")}</Champ>
        <Champ nom="TikTok">{lien("tiktok_url")}</Champ>
        <Champ nom="WhatsApp">{lien("whatsapp_url")}</Champ>
        <Champ nom="Facebook">{lien("facebook_url")}</Champ>
        {change && <div className="adm-barre adm-barre-page"><div><button type="button" className="mil-bouton" onClick={() => setF(lire(reglages))}>Annuler</button><button type="submit" className="mil-bouton mil-plein" disabled={envoi}>{envoi ? "Enregistrement…" : "Enregistrer"}</button></div></div>}
      </form>
    </>
  );
};

const Categories = ({ categories, fiches, agir }: { categories: Categorie[]; fiches: FicheAdmin[]; agir: Agir }) => {
  const [nom, setNom] = useState("");
  return (
    <>
      <form className="adm-form adm-ligne-form" onSubmit={async (e) => {
        e.preventDefault();
        if (nom.trim() && (await agir(supabase.from("categories").insert({ name: nom.trim(), slug: slugify(nom), description: null }), "Catégorie ajoutée"))) setNom("");
      }}>
        <Champ nom="Nouvelle catégorie"><input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Prière" /></Champ>
        <button type="submit" className="mil-bouton mil-plein" disabled={!nom.trim()}>Ajouter</button>
      </form>
      <ul className="adm-liste adm-membres">
        {categories.map((c) => {
          const n = fiches.filter((t) => t.category_id === c.id).length;
          return (
            <li key={c.id}>
              <div><strong>{c.name}</strong><p>{n ? pluriel(n, "enseignement") : "Vide"}</p></div>
              <button type="button" className="adm-points" aria-label={`Supprimer ${c.name}`} onClick={() => {
                if (confirm(n ? `« ${c.name} » contient ${pluriel(n, "enseignement")}. Supprimer quand même la catégorie ?` : `Supprimer la catégorie « ${c.name} » ?`)) agir(supabase.from("categories").delete().eq("id", c.id), "Catégorie supprimée");
              }}><Trash2 aria-hidden="true" /></button>
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default Admin;
