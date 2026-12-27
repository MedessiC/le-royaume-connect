type Props = { quoi?: string; page?: boolean; className?: string };

/** L'attente, partout la même : un anneau discret, qui n'apparaît que si elle dure. */
const Chargement = ({ quoi = "Chargement", page, className = "" }: Props) => (
  <div className={`mil-chargement ${page ? "mil-chargement-page" : ""} ${className}`} role="status">
    <i aria-hidden="true" />
    <span className="sr-only">{quoi}</span>
  </div>
);

export default Chargement;
