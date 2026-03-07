export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '/api';

// simple fetcher used by SWR; always send credentials so cookies travel
export const fetcher = (path: string) => {
  // allow callers to pass either `/foo` or `${API_BASE}/foo`
  const url = path.startsWith(API_BASE) ? path : `${API_BASE}${path}`;
  return fetch(url, { credentials: 'include' }).then((res) => res.json());
};