const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const isLocalApiUrl = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(rawApiUrl);
const isMixedHttpOnHttps =
  typeof window !== 'undefined' &&
  window.location.protocol === 'https:' &&
  rawApiUrl.startsWith('http://');

export const isOracleStorageConfigured = Boolean(rawApiUrl && !isLocalApiUrl && !isMixedHttpOnHttps);
const API_URL = isOracleStorageConfigured ? rawApiUrl : '';

export async function uploadToOracleStorage(file: File, folder: string) {
  if (!isOracleStorageConfigured) {
    throw new Error("Stockage de secours non configuré pour cet environnement.");
  }

  const endpoint = `${API_URL}/api/uploads?folder=${encodeURIComponent(folder)}&fileName=${encodeURIComponent(file.name)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });

  if (!response.ok) {
    let errorBody: any;
    try {
      errorBody = await response.json();
    } catch {
      errorBody = { error: response.statusText };
    }
    throw new Error(errorBody.error || errorBody.message || `Upload failed with status ${response.status}`);
  }

  const data = await response.json();
  return data.url as string;
}
