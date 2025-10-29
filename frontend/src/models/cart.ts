export type SeatSel = { seat_no: string; tier: 'Premium' | 'Classic' | 'Basic' | 'Full' };
export type CartItem = { flight_id: number; seats: SeatSel[] };
export type ExtraSel = {
  extra_code: 'seat' | 'bag' | 'ins' | 'sport' | 'fare_light' | 'fare_standard' | 'fare_full' | 'fare_biz';
  quantity: number;
  unit_price: number;
  // client-only flags (not sent to API)
  perSeat?: boolean;
  label?: string;
};

export type CartPayload = { items: CartItem[]; extras?: ExtraSel[] };

const KEY = 'airreserve_cart';

export const cart = {
  get(): CartPayload | null { const t = localStorage.getItem(KEY); return t ? JSON.parse(t) : null; },
  set(c: CartPayload) { localStorage.setItem(KEY, JSON.stringify(c)); },
  clear() { localStorage.removeItem(KEY); }
}
