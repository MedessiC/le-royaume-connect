import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./millenium.css";

// Après une mise à jour du site, un onglet resté ouvert cherche d'anciens fichiers : on recharge une fois.
window.addEventListener("vite:preloadError", (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem("recharge") ?? 0) < 15000) return;
    sessionStorage.setItem("recharge", String(Date.now()));
  } catch { return; }
  e.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById("root")!).render(<App />);
