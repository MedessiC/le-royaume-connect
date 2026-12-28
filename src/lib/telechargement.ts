/** Un nom de fichier que tous les téléphones acceptent : « ZOVIZO, 1 Banikoara » donne « zovizo-1-banikoara ». */
export const nomDeFichier = (...morceaux: (string | null | undefined)[]) =>
  morceaux
    .filter(Boolean)
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "chant";

/**
 * L'adresse qui enregistre le fichier au lieu de l'ouvrir. L'attribut « download » d'un lien est ignoré
 * quand le fichier vient d'un autre site : c'est donc à l'hébergeur de le donner en pièce jointe.
 */
export const lienTelechargement = (adresse: string | null | undefined, nom: string): string | null => {
  const url = adresse?.trim();
  if (!url) return null;
  if (/^https?:\/\/res\.cloudinary\.com\/[^/]+\/[^/]+\/upload\//i.test(url)) {
    return url.includes("/fl_attachment") ? url : url.replace("/upload/", `/upload/fl_attachment:${nom}/`);
  }
  if (/\/storage\/v1\/object\/public\//.test(url)) {
    const extension = url.split(/[?#]/)[0].match(/\.[a-z0-9]{2,4}$/i)?.[0] ?? ".mp3";
    return `${url}${url.includes("?") ? "&" : "?"}download=${nom}${extension}`;
  }
  return url;
};

/** Le navigateur caché dans Facebook, Instagram ou TikTok bloque souvent les téléchargements. */
export const navigateurIntegre = (agent = typeof navigator === "undefined" ? "" : navigator.userAgent) =>
  /FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview|TikTok/i.test(agent);
