import Constants from 'expo-constants';

const API_BASE = (Constants.expoConfig?.extra)?.apiBaseUrl || 'http://localhost:3000';

export async function fetchPreview(url) {
  const res = await fetch(`${API_BASE}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || `HTTP ${res.status}`);
  }

  return res.json();
}
