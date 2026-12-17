import { DEMO,demoApi } from './demo';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export function getStoredToken(): string | null {
  return localStorage.getItem('leetshield_token');
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem('leetshield_token', token);
  } else {
    localStorage.removeItem('leetshield_token');
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if(DEMO)return demoApi<T>(path,options);
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }

  return res.json() as Promise<T>;
}
