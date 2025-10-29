import { el } from '../utils/dom';
import { api } from '../services/api';
import { notify } from '../utils/toast';

export async function CheckoutView(query: URLSearchParams) {
  const wrap = el('div', { class: 'grid cols-2' });
  const left = el('div', { class: 'card' });
  const right = el('div', { class: 'card' });
  wrap.append(left, right);
  const rid = Number(query.get('rid') || 0);
  let res: any = null;
  try {
    res = rid ? await api.getReservation(rid) : null;
  } catch (e: any) {
    notify.error('No se pudo cargar la reserva: ' + e.message);
  }
  if (res) {
    left.append(el('h3', {}, [`Resumen de reserva #${rid}`]),
      el('ul', {}, res.items.map((it: any) => el('li', {}, [`Vuelo ${it.flight_id} — Asiento ${it.seat_no} (${it.tier}) — $${Number(it.fare).toFixed(2)}`]))),
      el('p', {}, [el('strong', {}, [`Total: $${Number((res.totals?.items_total || 0) + (res.totals?.extras_total || 0)).toFixed(2)}`])])
    );
  }
  const box = el('div');
  right.append(el('h3', {}, ['Pago']), box);
  const btn = el('button', { class: 'btn' }, ['Pagar con tarjeta']);
  box.append(btn);
  btn.addEventListener('click', async () => {
    try {
      const p: any = await api.pay(rid, 'tarjeta');
      box.innerHTML = '';
      box.append(
        el('div', { class: 'card', style: 'background:#dcfce7; border-color:#bbf7d0;' }, [
          el('p', {}, ['Pago aprobado ✔️']),
          el('p', {}, [`Auth code: ${p.auth_code}`]),
          (p.ticket_number ? el('p', {}, [`Ticket: ${p.ticket_number}`]) : el('span')),
          el('a', { class: 'btn', href: '#/profile' }, ['Ver mis tickets'])
        ])
      );
      notify.success('Pago realizado correctamente');
    } catch (e: any) {
      notify.error('Error en el pago: ' + e.message);
    }
  });
  return wrap;
}
