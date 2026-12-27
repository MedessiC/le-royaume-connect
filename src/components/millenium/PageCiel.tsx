import { ReactNode, useRef } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import useHeure from "@/hooks/useHeure";

/** Une page posée sur le ciel. Ses blocs portent data-heure ; `cle` change quand leur nombre change. */
const PageCiel = ({ children, className = "", cle }: { children: ReactNode; className?: string; cle?: unknown }) => {
  const page = useRef<HTMLDivElement>(null);
  useHeure(page, cle);
  return (
    <div>
      <div className={`mil ${className}`} ref={page} data-ciel="nuit">
        <Navbar surCiel />
        <main>{children}</main>
      </div>
      <Footer />
    </div>
  );
};

export default PageCiel;
