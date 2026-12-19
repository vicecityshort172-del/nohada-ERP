export interface StaffUser {
  username: string;
  displayName: string;
  role: string;
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('nohada_jwt_token') || sessionStorage.getItem('nohada_jwt_token');
}

export function getStoredUser(): StaffUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('nohada_staff_user') || sessionStorage.getItem('nohada_staff_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StaffUser;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('nohada_staff_user');
  sessionStorage.removeItem('nohada_staff_user');
  localStorage.removeItem('nohada_jwt_token');
  sessionStorage.removeItem('nohada_jwt_token');
}

export async function apiFetch<T = unknown>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatEtb(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
}
