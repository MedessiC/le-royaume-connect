import { Link } from "react-router-dom";
import Miniature, { type AvecImage } from "./Miniature";
import { lieuEtDate, titreLisible } from "@/lib/couverture";
import { getTeachingPath } from "@/lib/teachingUrl";

type Props = { id: string; slug: string | null; title: string; excerpt: string | null; created_at?: string } & AvecImage;

/** Un enseignement sur une ligne : recherche, profil. */
const RangEnseignement = (t: Props) => {
  const l = lieuEtDate(t.excerpt);
  const date = l?.date ?? (t.created_at ? new Date(t.created_at) : null);
  return (
    <li>
      <Miniature fiche={t} largeur={480} />
      <div>
        <h3><Link to={getTeachingPath(t)}>{titreLisible(t.title)}</Link></h3>
        {date && (
          <p>{date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}{l ? `, à ${l.lieu}` : ""}</p>
        )}
      </div>
    </li>
  );
};

export default RangEnseignement;
