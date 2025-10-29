import { el } from '../utils/dom';
import { api } from '../services/api';

function summaryCard(title: string, value: string | number) {
  return el('div', { class: 'card', style: `flex:1; min-width:180px; padding:1rem; display:flex; flex-direction:column; gap:.25rem;` }, [
    // title uses darker text to match theme
    el('div', { style: 'font-size:0.9rem; color:var(--text); font-weight:600;' }, [title]),
    // value is prominent and dark for better contrast
    el('div', { style: `font-weight:900; font-size:1.6rem; color:var(--text);` }, [String(value)])
  ]);
}

function barsList(items: Array<{ label: string; value: number }>) {
  const max = Math.max(...items.map(i => i.value), 1);
  const wrap = el('div', { style: 'display:flex; flex-direction:column; gap:.5rem;' });
  for (const it of items) {
    const row = el('div', { style: 'display:flex; gap:.75rem; align-items:center; justify-content:space-between;' });
    const left = el('div', { style: 'flex:1; display:flex; flex-direction:column;' }, [el('div', { style: 'font-weight:700;' }, [it.label])]);
    const barWrap = el('div', { style: 'width:160px; margin-left:1rem; background:#eef2f6; border-radius:999px; overflow:hidden; height:12px;' });
    const pct = Math.round((it.value / max) * 100);
    const bar = el('div', { style: `height:12px; width:${pct}%; background: linear-gradient(90deg,var(--accent),var(--primary-600));` });
    barWrap.append(bar);
  const right = el('div', { style: 'width:48px; text-align:right; color:var(--text); font-weight:700;' }, [String(it.value)]);
    row.append(left, barWrap, right);
    wrap.append(row);
  }
  return wrap;
}

export async function AdminDashboardView() {
  const root = el('div', {});
  root.append(el('h2', { class: 'section-title' }, ['Panel de administración']));
  root.append(el('div', { class: 'subtle', style: 'margin-bottom:1rem;' }, ['Visión general del sistema y métricas clave']));

  const grid = el('div', { style: 'display:grid; grid-template-columns: repeat(3, 1fr); gap:1rem; margin-bottom:1rem;' });

  try {
    const data = await api.adminStats();

    // top summary
    grid.append(
      summaryCard('Clientes', data.users),
      summaryCard('Reservas', data.reservations),
      summaryCard('Vuelos', data.flights)
    );

    // routes count and top customer row
    const row2 = el('div', { style: 'display:flex; gap:1rem; margin-bottom:1rem; flex-wrap:wrap;' });
  row2.append(summaryCard('Rutas distintas', data.routesCount));
    const cust = data.topCustomer ? `${data.topCustomer.name} (${data.topCustomer.email})` : '—';
    const custCard = el('div', { class: 'card', style: 'flex:1; min-width:240px; padding:1rem;' }, [
      el('div', { style: 'font-size:0.9rem; color:var(--text); font-weight:600;' }, ['Cliente más frecuente']),
      el('div', { style: 'font-weight:800; margin-top:.5rem; color:var(--text);' }, [cust]),
      el('div', { style: 'color:var(--text); margin-top:.25rem; font-weight:600;' }, [data.topCustomer ? `${data.topCustomer.reservations} reservas` : '—'])
    ]);
    row2.append(custCard);

    // main area: left = airlines bars, right = top routes table
    const main = el('div', { style: 'display:flex; gap:1rem; align-items:flex-start; flex-wrap:wrap;' });
    const airlinesCard = el('div', { class: 'card', style: 'flex:1; min-width:360px; padding:1rem;' });
    airlinesCard.append(el('h3', { style: 'margin:0 0 .5rem 0;' }, ['Aerolíneas más usadas']));
    const list = (data.topAirlines || []).map((a: any) => ({ label: `${a.name} (${a.code})`, value: Number(a.count) }));
    airlinesCard.append(barsList(list));

  const routesCard = el('div', { class: 'card', style: 'flex:1; min-width:360px; padding:1rem;' });
  routesCard.append(el('h3', { style: 'margin:0 0 .5rem 0; color:var(--text);' }, ['Rutas más reservadas']));
    const rlist = el('div', {});
  const header = el('div', { style: 'display:flex; gap:1rem; font-weight:700; color:var(--muted); padding:.25rem 0; border-bottom:1px solid var(--muted);' }, [el('div', { style: 'flex:1;' }, ['Ruta']), el('div', { style: 'width:80px; text-align:right; color:var(--text);' }, ['Reservas'])]);
    rlist.append(header);
    for (const r of (data.topRoutes || [])) {
  rlist.append(el('div', { style: 'display:flex; gap:1rem; align-items:center; padding:.45rem 0; border-bottom:1px solid #f1f5f9;' }, [el('div', { style: 'flex:1; font-weight:600; color:var(--text);' }, [`${r.origin} → ${r.dest}`]), el('div', { style: 'width:80px; text-align:right; color:var(--text); font-weight:700;' }, [String(r.count)])]));
    }
    routesCard.append(rlist);

    root.append(grid, row2, main);
    main.append(airlinesCard, routesCard);

  } catch (e: any) {
    root.append(el('div', { class: 'card', style: 'background:#fee2e2; border-color:#fecaca;' }, [String(e.message || e)]));
  }

  return root;
}
