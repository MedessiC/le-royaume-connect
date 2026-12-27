import DOMPurify from "dompurify";

/** Le texte d'un enseignement, nettoyé : la mise en forme et les vidéos restent, tout ce qui exécute du code part. */
export const nettoyerHtml = (html: string): string => {
  const propre = DOMPurify.sanitize(html, {
    ADD_TAGS: ["iframe"],
    ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "target", "scrolling"],
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select"],
    RETURN_DOM_FRAGMENT: true,
  });
  const boite = document.createElement("div");
  boite.append(propre);
  boite.querySelectorAll("iframe").forEach((f) => { if (!/^(https:)?\/\//i.test(f.getAttribute("src") ?? "")) f.remove(); });
  boite.querySelectorAll("a[target]").forEach((a) => a.setAttribute("rel", "noopener noreferrer"));
  return boite.innerHTML;
};

export const echapperHtml = (texte: string): string =>
  texte.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
