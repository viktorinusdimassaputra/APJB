export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

export function formatShortDayTab(dateStr: string): {
  weekday: string;
  dayNum: string;
  monthLabel: string;
} {
  const parts = dateStr.split('-').map(Number);
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(dateObj);
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(dateObj);
  return {
    weekday: weekday.replace('.', ''),
    dayNum: String(d),
    monthLabel: monthLabel.replace('.', ''),
  };
}

// Keep Bearer session token strictly in JS memory (never in localStorage/sessionStorage)
let inMemoryBearerToken: string | null = null;

export function getSessionToken(): string | null {
  return inMemoryBearerToken;
}

export function setSessionToken(token: string | null): void {
  inMemoryBearerToken = token;
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryBearerToken) {
    headers.set('Authorization', `Bearer ${inMemoryBearerToken}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Terjadi kesalahan saat memproses permintaan.');
  }
  return data as T;
}
