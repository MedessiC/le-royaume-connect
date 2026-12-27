import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import MapComponent from "@/components/MapComponent";
import PageCiel from "@/components/millenium/PageCiel";
import TexteAjuste from "@/components/millenium/TexteAjuste";

/* Les textes viennent de l'ancienne page : seule la mise en forme a changé. */

const BIO: [string, string][] = [
  ["Nom de naissance", "Moucharafou Dîne YESSOUFOU"],
  ["Naissance", "7 avril 1987 à 01h43, à Cotonou (Gbégamey)"],
  ["Nationalité", "Béninoise. Marié, avec enfants"],
  ["Ascendance", "Mère : KAKPO SEKAN Gisèle (Guezin Zikpanou)"],
  ["Tutelle", "Collectivité FANOUVI LOKOSSOU Codjo Ferdinand (Bopa)"],
  ["Révélation officielle", "7 avril 2023 : «\u00a0Mon nom est ZOVIZO\u00a0»"],
  ["Sens de ZOVIZO", "Enfant du FEU qui est FEU, issu du Saint-Esprit"],
];

const NOM = [
  { mot: "Moucharafou", origine: "Arabe", sens: "Honorable, noble. Titre de haute valeur attribué aux leaders et notables." },
  { mot: "Dîne", origine: "Arabe", sens: "Foi, religion, souveraineté et loi divine. Le jugement juste de Dieu." },
  { mot: "Yessoufou", origine: "Yoruba, Bénin et Nigéria", sens: "Dieu augmente. La bénédiction et la multiplication de la maison de Dieu." },
];

const MALHEURS = [
  ["Mt 23:13", "Fermeture du Royaume", "Vous fermez aux hommes le royaume des cieux."],
  ["Mt 23:14", "Hypocrisie", "Vous dévorez les maisons des veuves sous couvert de longues prières."],
  ["Mt 23:15", "Faux prosélytisme", "Vous parcourez la mer et la terre pour faire un prosélyte deux fois plus fils de géhenne."],
  ["Mt 23:27", "Sépulcres blanchis", "Beaux au dehors, mais pleins d'ossements de morts et d'impuretés au dedans."],
  ["Mt 23:29", "Fausse piété", "Vous bâtissez les tombeaux des prophètes tout en pratiquant l'iniquité."],
  ["Mt 23:33", "Châtiment divin", "Serpents, race de vipères ! comment échapperez-vous à la géhenne ?"],
  ["Mt 23:36", "Accomplissement générationnel", "Tout cela retombera sur cette génération."],
];

const PILIERS = [
  { mot: "Élever", texte: "Élever la conscience des enfants de Dieu par des enseignements modernes, numériques et de maison en maison pour les libérer du joug satanique." },
  { mot: "Rassembler", texte: "Rassembler tous les fils de Dieu éparpillés à travers le monde pour les converger sur Sion, Banikoara, en République du Bénin." },
  { mot: "Bâtir", texte: "Bâtir un empire puissant dans une ère nouvelle, sous la seule et unique Loi divine à laquelle obéiront les nations." },
];

const About = () => (
  <PageCiel className="mil-propos">
    <SEO
      title="À propos – MILLENIUM & ZOVIZO"
      description="Découvrez la vision, l'histoire et la mission du mouvement MILLENIUM guidé par ZOVIZO depuis Banikoara, Bénin. Présentation complète de l'ère du Règne Millénaire."
      path="/about"
      image="/android-chrome-512x512.png"
      keywords={["MILLENIUM", "ZOVIZO", "Règne Millénaire", "Banikoara", "Bénin", "Mouvement spirituel", "Enseignement biblique", "Sion Banikoara"]}
    />

    <header className="mil-large mil-tete-page" data-heure="nuit">
      <h1>Une nuit, une aube, un jour.</h1>
      <p>
        Le plan de salut tient en trois ères et 6 000 ans. Il conduit à Sion, Banikoara, au Bénin, où <span className="notranslate" translate="no">ZOVIZO</span> guide le mouvement.
      </p>
    </header>

    <section className="mil-large mil-ere" data-heure="nuit">
      <TexteAjuste as="h2" haut={210}>Loi</TexteAjuste>
      <div>
        <p className="mil-duree">4 000 ans, de Noé à Jésus</p>
        <p>Dieu se faisait appeler l’ÉTERNEL et gouvernait Israël par les lois de Moïse (Exode 19:6). Les 613 commandements servaient de miroir révélateur avant la Grâce (Galates 3:24).</p>
      </div>
    </section>

    <section className="mil-large mil-ere" data-heure="aube">
      <TexteAjuste as="h2" haut={210}>Grâce</TexteAjuste>
      <div>
        <p className="mil-duree">2 000 ans, Jésus-Christ</p>
        <p>L’avènement du Christ offre l’amour et la rédemption inconditionnelle pour l’humanité (Jean 3:16).</p>
        <details>
          <summary>Les sept malheurs, Matthieu 23</summary>
          <ul>{MALHEURS.map(([ref, titre, texte]) => <li key={ref}><strong>{titre}</strong> {texte} <span>{ref}</span></li>)}</ul>
        </details>
      </div>
    </section>

    <section className="mil-large mil-ere" data-heure="jour">
      <TexteAjuste as="h2" haut={210}>Règne</TexteAjuste>
      <div>
        <p className="mil-duree">Aujourd’hui, 1 000 ans et plus</p>
        <p>
          Annoncé dans Zacharie 14:9 et Apocalypse 3:12, Dieu s’est fait chair le 7 avril 1987 sous le nom de <span className="notranslate" translate="no">ZOVIZO</span> pour rassembler les croyants à Sion (Banikoara, Bénin).
        </p>
        <Link to="/feed" className="mil-bouton mil-nuit">Écouter les enseignements</Link>
      </div>
    </section>

    <section className="mil-large mil-bloc mil-qui" data-heure="jour">
      <div>
        <h2>Qui est <span className="notranslate" translate="no">ZOVIZO</span>{"\u202f"}?</h2>
        <p>L’incarnation de l’Esprit Saint sur terre et le chef spirituel du Règne Millénaire.</p>
        <img src="/android-chrome-512x512.png" alt="Emblème de l’ère du Règne Millénaire" width={512} height={512} loading="lazy" />
      </div>
      <dl>{BIO.map(([quoi, valeur]) => <div key={quoi}><dt>{quoi}</dt><dd translate="no">{valeur}</dd></div>)}</dl>
    </section>

    <section className="mil-large mil-bloc mil-deux" data-heure="jour">
      <h2>Son parcours</h2>
      <div className="mil-prose">
        <p>Transit maritime au Port Autonome de Cotonou, exportateur de bois vers la Chine de 2010 à 2013, puis plomberie et ferronnerie à Malanville, Tanguiéta, Porto-Novo et Bohicon.</p>
        <p>Auteur, compositeur et interprète de plus de six compositions spirituelles dédiées à l’extension du Règne Millénaire. <Link to="/discographie">Voir la discographie</Link></p>
        <p>Baptisé dans plusieurs congrégations pour briser les chaînes sataniques qui lient le peuple de Dieu et les libérer totalement.</p>
      </div>
    </section>

    <section className="mil-large mil-bloc mil-deux" data-heure="jour">
      <h2>Le sens de son nom</h2>
      <dl className="mil-noms">
        {NOM.map((n) => <div key={n.mot}><dt className="notranslate" translate="no">{n.mot}</dt><dd>{n.sens} <span>{n.origine}</span></dd></div>)}
      </dl>
    </section>

    <section className="mil-large mil-bloc mil-deux" data-heure="jour">
      <h2>Ce que fait le mouvement</h2>
      <dl className="mil-noms">
        {PILIERS.map((p) => <div key={p.mot}><dt>{p.mot}</dt><dd>{p.texte}</dd></div>)}
      </dl>
    </section>

    <section className="mil-bloc mil-sion" data-heure="jour">
      <div className="mil-large">
        <h2>Sion, c’est à Banikoara</h2>
        <p>Au nord du Bénin, dans l’Alibori. La ville est le centre décisionnel et le lieu de rassemblement international du Règne Millénaire.</p>
        <Link to="/community" className="mil-bouton mil-nuit">Rejoindre la communauté</Link>
      </div>
      <div className="mil-carte"><MapComponent /></div>
    </section>
  </PageCiel>
);

export default About;
