import Constants from 'expo-constants';

type PreviewRequest = { url: string };
export type PreviewResponse = {
  title: string;
  image?: string;
  price?: number;
  currency?: string;
  siteName: string;
  sourceUrl: string;
  description?: string;
};

const API_BASE = (Constants.expoConfig?.extra as any)?.apiBaseUrl || 'http://localhost:3000';

export async function fetchPreview(url: string): Promise<PreviewResponse> {
  const res = await fetch(`${API_BASE}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url } satisfies PreviewRequest),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || `HTTP ${res.status}`);
  }

  return res.json();
}


