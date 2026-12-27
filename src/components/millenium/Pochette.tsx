import Couverture from "./Couverture";

/** La pochette d'un chant : la vraie si elle existe, sinon une couverture dessinée à partir du titre. */
const Pochette = ({ titre, image, grande }: { titre: string; image: string | null; grande?: boolean }) =>
  image ? (
    <img src={image} alt="" loading="lazy" className={grande ? "mil-pochette-grande" : "mil-pochette"} />
  ) : (
    <Couverture titre={titre} format={grande ? "large" : "petit"} />
  );

export default Pochette;
