import { FormEvent, useState } from "react";
import { MessageCircle, Phone } from "lucide-react";
import SEO from "@/components/SEO";
import PageCiel from "@/components/millenium/PageCiel";
import { useToast } from "@/hooks/use-toast";

const env = import.meta.env;
const contactEmail: string = env.VITE_CONTACT_EMAIL ?? "contact@leregnemillenaire.com";
const whatsappUrl: string = env.VITE_WHATSAPP_URL ?? "";
const NUMEROS = [
  { pays: "Côte d’Ivoire", numeros: ["+225 27 24 46 68 06", "+225 07 592 32944", env.VITE_CI_PHONE_1, env.VITE_CI_PHONE_2] },
  { pays: "Bénin", numeros: [env.VITE_BENIN_PHONE_1, env.VITE_BENIN_PHONE_2, env.VITE_BENIN_PHONE_3] },
]
  .map((p) => ({ ...p, numeros: p.numeros.filter(Boolean) as string[] }))
  .filter((p) => p.numeros.length);

const chiffres = (n: string) => n.replace(/\D/g, "");

const Donate = () => {
  const { toast } = useToast();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [message, setMessage] = useState("Bonjour, je souhaite soutenir la mission du Règne Millénaire. Pouvez-vous m’expliquer comment faire ?");

  const envoyer = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const corps = [`Nom : ${nom}`, `Email : ${email}`, ...(telephone ? [`Téléphone : ${telephone}`] : []), "", message].join("\n");
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent("Soutenir le Règne Millénaire")}&body=${encodeURIComponent(corps)}`;
    toast({ title: "Votre messagerie s’ouvre", description: "Relisez le message, puis envoyez-le." });
  };

  return (
    <PageCiel>
      <SEO
        title="Contacter MILLENIUM | Soutenir la mission"
        description="Contactez directement l'organisation MILLENIUM par email, téléphone, WhatsApp ou formulaire pour soutenir la mission."
        path="/donate"
        keywords={["contact MILLENIUM", "soutenir ZOVIZO", "WhatsApp Règne Millénaire", "contact Bénin", "contact Côte d'Ivoire"]}
      />
      <header className="mil-large mil-tete-page" data-heure="nuit">
        <h1>Parlons directement.</h1>
        <p>Pour aider la mission, demander comment faire ou poser une question, appelez ou écrivez.</p>
        {whatsappUrl && (
          <a href={whatsappUrl} target="_blank" rel="noreferrer noopener" className="mil-bouton mil-plein"><MessageCircle /> Écrire sur WhatsApp</a>
        )}
      </header>

      <section className="mil-large mil-numeros" data-heure="nuit" aria-label="Numéros de téléphone">
        {NUMEROS.map((p) => (
          <div key={p.pays}>
            <h2>{p.pays}</h2>
            <ul>
              {p.numeros.map((n) => (
                <li key={n}>
                  <a href={`tel:+${chiffres(n)}`}>{n}</a>
                  <a href={`tel:+${chiffres(n)}`} aria-label={`Appeler le ${n}`}><Phone /></a>
                  <a href={`https://wa.me/${chiffres(n)}`} target="_blank" rel="noreferrer noopener" aria-label={`Écrire au ${n} sur WhatsApp`}><MessageCircle /></a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mil-large mil-bloc mil-ecrire" data-heure="aube">
        <div>
          <h2>Écrire un email</h2>
          <p>Le bouton ouvre votre messagerie avec le message déjà prêt. Vous pouvez aussi écrire à <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.</p>
        </div>
        <form onSubmit={envoyer} className="mil-form">
          <label>Votre nom<input required value={nom} onChange={(e) => setNom(e.target.value)} autoComplete="name" /></label>
          <label>Votre email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
          <label>Votre téléphone, si vous voulez être rappelé<input type="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} autoComplete="tel" /></label>
          <label>Votre message<textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
          <button type="submit" className="mil-bouton mil-nuit">Préparer mon email</button>
        </form>
      </section>
    </PageCiel>
  );
};

export default Donate;
