export const normalizeExternalUrl = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Preserve complete URLs and protocol-relative URLs.
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    // Jamais de « javascript: » ni d'autre adresse qui exécute du code.
    return /^(https?|mailto|tel):/i.test(trimmed) ? trimmed : null;
  }

  if (trimmed.startsWith("//")) {
    return `https:${trimmed}`;
  }

  return `https://${trimmed.replace(/^\/*/, "")}`;
};
