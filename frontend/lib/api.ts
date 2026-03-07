export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '/api';

export const fetcher = (url: string) => fetch(`${API_BASE}${url}`).then((res) => res.json());