/** Le logo du Règne Millénaire : l'emblème, et le nom à côté car il est illisible dans l'emblème en petit. */
const Logo = ({ grand }: { grand?: boolean }) => (
  <span className={`mil-logo notranslate ${grand ? "mil-logo-grand" : ""}`} translate="no">
    <img src={grand ? "/logo-regne.webp" : "/logo-regne-168.webp"} alt="" width={168} height={168} />
    <span>Le Règne <span>Millénaire</span></span>
  </span>
);

export default Logo;
