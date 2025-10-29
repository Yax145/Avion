type LoginBody = { email: string; password: string };
type RegisterBody = { email: string; password: string; first_name: string; last_name: string; phone: string };

async function jsonFetch(url: string, opts: RequestInit = {}) {
  const res = await fetch(url, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...opts });
  const text = await res.text();
  if (!res.ok) {
    try {
      const json = JSON.parse(text || '{}');
      const message = json.error || json.message || (Array.isArray(json.errors) ? json.errors.map((e: any) => e.msg).join(', ') : null);
      throw new Error(message || res.statusText || 'Request failed');
    } catch {
      throw new Error(text || res.statusText || 'Request failed');
    }
  }
  return text ? JSON.parse(text) : null;
}

export const api = {
  me: () => jsonFetch('/api/auth/me'),
  login: (b: LoginBody) => jsonFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(b) }),
  logout: () => jsonFetch('/api/auth/logout', { method: 'POST' }),
  register: (b: RegisterBody) => jsonFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(b) }),
  // Profile
  getProfile: () => jsonFetch('/api/profile'),
  updateProfile: (b: { first_name?: string; last_name?: string; phone?: string }) => jsonFetch('/api/profile', { method: 'PUT', body: JSON.stringify(b) }),

  airports: () => jsonFetch('/api/flights/airports'),
  airlines: () => jsonFetch('/api/flights/airlines'),
  destinations: (p: { origin_id?: number; origin_code?: string }) => {
    // Build query without empty values to satisfy backend validators
    const qObj: Record<string, string> = {};
    if (typeof p.origin_id === 'number' && !Number.isNaN(p.origin_id)) qObj.origin_id = String(p.origin_id);
    if (p.origin_code && p.origin_code.trim().length === 3) qObj.origin_code = p.origin_code.trim().toUpperCase();
    const q = new URLSearchParams(qObj).toString();
    const url = '/api/flights/destinations' + (q ? ('?' + q) : '');
    return jsonFetch(url);
  },
  searchFlights: (params: Record<string, string>) => {
    const q = new URLSearchParams(params).toString();
    return jsonFetch('/api/flights/search?' + q);
  },
  flightInfo: (id: number) => jsonFetch('/api/flights/' + id),
  seatmap: (id: number) => jsonFetch('/api/flights/' + id + '/seatmap'),

  createReservation: (payload: any) => jsonFetch('/api/reservations', { method: 'POST', body: JSON.stringify(payload) }),
  getReservation: (id: number) => jsonFetch('/api/reservations/' + id),
  getReservationByCode: (code: string) => jsonFetch('/api/reservations/code/' + encodeURIComponent(code)),
  listReservations: () => jsonFetch('/api/reservations'),
  addExtras: (id: number, extras: any[]) => jsonFetch('/api/reservations/' + id + '/extras', { method: 'POST', body: JSON.stringify({ extras }) }),
  pay: (reservation_id: number, method: 'tarjeta' | 'transferencia' = 'tarjeta') => jsonFetch('/api/payments', { method: 'POST', body: JSON.stringify({ reservation_id, method }) }),
  cancelReservation: (id: number, reason?: string) => jsonFetch('/api/reservations/' + id + '/cancel', { method: 'POST', body: JSON.stringify({ reason }) })
  ,
  // Admin
  adminStats: () => jsonFetch('/api/admin/stats')
}
 
