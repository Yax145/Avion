import { el } from '../utils/dom';
import { api } from '../services/api';
import { cart, CartPayload } from '../models/cart';
import { notify } from '../utils/toast';
import { Steps } from '../utils/steps';

type Seat = { seat_no: string; class: 'Premium' | 'Classic' | 'Basic' | 'Full'; is_reserved: boolean };

export async function FlightView(params: Record<string, string>) {
  const id = Number(params.id);
  const container = el('div');
  const steps = Steps('selecciona');
  const wrap = el('div', { class: 'grid cols-2' });
  container.append(steps, wrap);
  const left = el('div', { class: 'card' });
  const right = el('div', { class: 'card' });
  wrap.append(left, right);

  const info = await api.flightInfo(id);
  left.append(
    el('h3', {}, [`${info.airline_code} ${info.flight_no} — ${info.origin_code} → ${info.dest_code}`]),
    el('p', {}, [`Salida: ${info.dep_ts} — Llegada: ${info.arr_ts}`]),
    el('p', {}, ['Tarifa base: ', el('strong', {}, [`$${Number(info.base_fare || 0).toFixed(2)}`])]),
    el('div', { class: 'seat-legend' }, [
      el('span', { class: 'swatch', style: 'background:#06b6d4' }), ' Premium ',
      el('span', { class: 'swatch', style: 'background:#e0e7ff' }), ' Classic ',
      el('span', { class: 'swatch', style: 'background:#f59e0b' }), ' Full ',
      el('span', { class: 'swatch', style: 'background:#fecaca' }), ' Basic '
    ])
  );

  const seatResp: any = await api.seatmap(id);
  const seats: Seat[] = seatResp.seats;
  const selected: Seat[] = [];
  const existing = cart.get();
  // detect selected fare in cart extras (fare_light, fare_standard, fare_full, fare_biz)
  const fareExtra = (existing?.extras || []).find((x: any) => x && String(x.extra_code || '').startsWith('fare_'));
  const hasFareBiz = !!(fareExtra && String(fareExtra.extra_code) === 'fare_biz');
  // map fare codes to seat class names used by seatmap
  // We support four visual seat classes: Premium, Classic, Full, Basic
  let allowedClass: Seat['class'] | null = null;
  if (fareExtra) {
    switch (String(fareExtra.extra_code)) {
      case 'fare_light': allowedClass = 'Basic'; break;
      case 'fare_standard': allowedClass = 'Classic'; break;
      case 'fare_full': allowedClass = 'Full'; break;
      case 'fare_biz': allowedClass = 'Premium'; break;
      default: allowedClass = null;
    }
  }

  // Render grid with exactly 8 seats per row
  const grid = el('div', { style: 'display:grid; grid-template-columns: repeat(8, 40px); gap:10px; justify-content:start;' });
  seats.forEach(s => {
  // Derive a visual class. If the backend already provides a matching class use it,
  // otherwise map by seat letter to ensure four distinct visual classes exist.
  const seatLetter = (s.seat_no || '').replace(/\d+/g, '').charAt(0) || '';
  // default derived mapping by letter: A->Premium, B->Classic, C->Full, D->Basic, E->Classic, F->Full
  const letterMap: Record<string, Seat['class']> = { A: 'Premium', B: 'Classic', C: 'Full', D: 'Basic', E: 'Classic', F: 'Full' };
  const derived = (seatLetter && letterMap[seatLetter.toUpperCase()]) ? letterMap[seatLetter.toUpperCase()] : (s.class as Seat['class']);
  const cls = derived.toLowerCase();
  // If a fare package was selected, block seats that are not of the same class
  const blockedByFare = allowedClass ? derived !== allowedClass : false;
    // make seats keyboard accessible when selectable
    const attrs: any = { class: `seat ${cls} ${s.is_reserved ? 'reserved' : ''} ${blockedByFare ? 'disabled' : ''}` };
    if (!s.is_reserved && !blockedByFare) {
      attrs.tabindex = '0';
      attrs.role = 'button';
      attrs['aria-pressed'] = 'false';
    }
    const cell = el('div', attrs, [s.seat_no.replace(/^[A-Z]/, '')]);

    if (!s.is_reserved && !blockedByFare) {
      const toggle = () => {
        const idx = selected.findIndex(x => x.seat_no === s.seat_no);
        if (idx >= 0) { selected.splice(idx, 1); cell.classList.remove('selected'); cell.setAttribute('aria-pressed', 'false'); }
        else {
          // enforce a reasonable upper limit of seats selectable at once (15)
          if (selected.length >= 15) { notify.info('Puedes seleccionar hasta 15 asientos'); return; }
          // store the derived class so the saved tier matches the visual class
          selected.push({ ...s, class: derived });
          cell.classList.add('selected'); cell.setAttribute('aria-pressed', 'true');
        }
        updateBtn();
      };
      cell.addEventListener('click', toggle);
      cell.addEventListener('keydown', (ev: KeyboardEvent) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); } });
    }

    if (blockedByFare) {
      const fareLabel = fareExtra?.label || (String(fareExtra?.extra_code || '') || 'esta tarifa');
      const className = allowedClass ? allowedClass : 'el paquete seleccionado';
      cell.addEventListener('click', () => notify.info(`Con ${fareLabel} solo puedes elegir asientos ${className}`));
    }
    grid.append(cell);
  });
  const btn = el('button', { class: 'btn', style: 'margin-top:1rem;', disabled: 'true' }, ['Continuar']);
  const updateBtn = () => { (btn as HTMLButtonElement).disabled = selected.length === 0; };
  grid.addEventListener('click', updateBtn);
  const title = el('h3', {}, ['Selecciona tus asientos']);
  let note = null;
  if (allowedClass && fareExtra) {
    const readable = fareExtra.label || String(fareExtra.extra_code);
    note = el('div', { class: 'card', style: 'background:#e0f2fe; border-color:#bae6fd; margin-bottom:.5rem;' }, [`Tarifa ${readable} activa: solo asientos ${allowedClass} disponibles.`]);
  } else if (hasFareBiz) {
    note = el('div', { class: 'card', style: 'background:#e0f2fe; border-color:#bae6fd; margin-bottom:.5rem;' }, ['Tarifa Premium Business activa: solo asientos Premium disponibles.']);
  }
  right.append(title);
  if (note) right.append(note);
  right.append(grid, btn);

  btn.addEventListener('click', () => {
    const existing = cart.get();
    // Ajusta extras por pasajero (fare_*) a la cantidad de asientos seleccionados
    const scaledExtras = (existing?.extras || []).map((ex: any) => {
      if (ex && ex.perSeat && String(ex.extra_code || '').startsWith('fare_')) {
        return { ...ex, quantity: selected.length };
      }
      return ex;
    });
    const payload: CartPayload = {
      items: [{ flight_id: id, seats: selected.map(s => ({ seat_no: s.seat_no, tier: s.class })) }],
      extras: scaledExtras
    };
    cart.set(payload);
    location.hash = '/cart';
  });
  return container;
}
