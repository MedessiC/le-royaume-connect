import { FormEvent, useEffect, useState } from "react";
import RichTextEditor from "@/components/RichTextEditor";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { enTexte } from "@/lib/couverture";

const NewsletterCampaigns = () => {
  const { toast } = useToast();
  const [objet, setObjet] = useState("");
  const [accroche, setAccroche] = useState("");
  const [message, setMessage] = useState("");
  const [combien, setCombien] = useState<number | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [resultat, setResultat] = useState<{ ok: boolean; texte: string } | null>(null);

  useEffect(() => {
    Promise.all([
      supabase.from("newsletter_subscribers").select("email").eq("is_active", true),
      supabase.from("profiles").select("id"),
    ]).then(([a, m]) => setCombien((a.data?.length ?? 0) + (m.data?.length ?? 0)));
  }, []);

  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    if (!objet.trim() || !enTexte(message)) {
      toast({ title: "Il manque l’objet ou le message", variant: "destructive" });
      return;
    }
    // Un e-mail parti ne se rattrape pas : on demande toujours.
    if (!confirm(`Envoyer « ${objet.trim()} » à environ ${combien ?? "tous les"} personnes ? Un e-mail envoyé ne peut pas être repris.`)) return;
    setEnvoi(true);
    setResultat(null);
    const { data, error } = await supabase.functions.invoke("send-broadcast-newsletter", {
      body: { subject: objet.trim(), preheader: accroche.trim(), content: message.trim(), format: "html" },
    });
    setEnvoi(false);
    if (error) setResultat({ ok: false, texte: `L’e-mail n’est pas parti. ${error.message}` });
    else {
      const n = data?.count ?? 0;
      setResultat({ ok: true, texte: `Envoyé à ${n} personne${n > 1 ? "s" : ""}.` });
      setObjet(""); setAccroche(""); setMessage("");
    }
  };

  return (
    <form className="adm-form" onSubmit={envoyer}>
      <p>{combien === null ? "Tous les membres et abonnés le recevront." : `Environ ${combien.toLocaleString("fr-FR")} personnes le recevront : les membres et les abonnés.`}</p>
      <label>Objet<input value={objet} onChange={(e) => setObjet(e.target.value)} placeholder="Rendez-vous vendredi" /></label>
      <label>Phrase d’accroche<small>Se lit à côté de l’objet, avant d’ouvrir. Facultatif.</small><input value={accroche} onChange={(e) => setAccroche(e.target.value)} /></label>
      <div className="adm-champ"><span>Message</span><RichTextEditor value={message} onChange={setMessage} placeholder="Bonjour à tous," /></div>
      {resultat && <p role="status" className="adm-note">{resultat.texte}</p>}
      <button type="submit" className="mil-bouton mil-plein" disabled={envoi}>{envoi ? "Envoi en cours…" : "Envoyer à tous"}</button>
    </form>
  );
};

export default NewsletterCampaigns;
