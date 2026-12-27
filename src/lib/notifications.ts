import { supabase } from "@/integrations/supabase/client";
import { titreLisible } from "@/lib/couverture";

export type Acteur = { id: string; full_name: string | null; avatar_url: string | null };
export type Avis = {
  id: string;
  type: string;
  title: string;
  message: string | null;
  href: string | null;
  read: boolean;
  created_at: string;
  actor_id: string | null;
  actor?: Acteur | null;
};

/** Les notifications d'un membre, avec la personne qui en est à l'origine. La base n'a pas de lien direct entre les deux tables : on lit les profils à part. */
export const chargerAvis = async (membre: string, limite = 200): Promise<{ avis: Avis[]; panne: boolean }> => {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, message, href, read, created_at, actor_id")
    .eq("user_id", membre)
    .order("created_at", { ascending: false })
    .limit(limite);
  if (error) {
    console.warn("notifications:", error.message);
    return { avis: [], panne: true };
  }
  const avis = (data ?? []) as Avis[];
  const ids = [...new Set(avis.map((a) => a.actor_id).filter(Boolean))] as string[];
  if (!ids.length) return { avis, panne: false };
  const { data: profils } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids);
  const parId = new Map((profils ?? []).map((p) => [p.id, p as Acteur]));
  return { avis: avis.map((a) => ({ ...a, actor: a.actor_id ? parId.get(a.actor_id) ?? null : null })), panne: false };
};

/** « Nouvel enseignement : ENSEIGNEMENT: ESAÏE 52 » devient lisible. */
export const titreAvis = (titre: string) => {
  const nouveau = titre.match(/^(Nouvel enseignement)\s*:\s*(.+)$/s);
  return nouveau ? `${nouveau[1]}\u00a0: ${titreLisible(nouveau[2])}` : titre;
};

/** « il y a 5 min », « hier à 18:20 », « 6 nov. » */
export const quand = (iso: string, maintenant = new Date()) => {
  const d = new Date(iso);
  const minutes = Math.floor((maintenant.getTime() - d.getTime()) / 60000);
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const minuit = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const jours = Math.round((minuit(maintenant) - minuit(d)) / 86400000);
  if (jours === 0) return `aujourd’hui à ${heure}`;
  if (jours === 1) return `hier à ${heure}`;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", ...(d.getFullYear() !== maintenant.getFullYear() && { year: "numeric" }) });
};
