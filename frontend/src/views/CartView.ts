import { el } from '../utils/dom';
import { cart, CartItem, CartPayload, ExtraSel } from '../models/cart';
import { api } from '../services/api';
import { notify } from '../utils/toast';
import { Steps, StepKey } from '../utils/steps';

export function CartView() {
  const wrap = el('div', { class: 'card' });
  const title = el('h2', { class: 'section-title' }, ['Carrito']);
  const steps = el('div', { class: 'steps', style: 'margin:-.25rem 0 .5rem;' });
  const setSteps = (k: StepKey) => { const s = Steps(k); steps.innerHTML = s.innerHTML; };
  const body = el('div');
  const err = el('div', { class: 'card', style: 'display:none; background:#fee2e2; border-color:#fecaca;' });
  // Utils specific to summary
  function money(n: number) { return `$${n.toFixed(2)}`; }
  function seatFare(base: number, tier: 'Premium' | 'Classic' | 'Basic' | 'Full', hasFareBiz: boolean) {
    if (hasFareBiz) return base; // fare_biz extra applies separately
    return tier === 'Premium' ? base * 1.5 : (tier === 'Basic' ? base * 0.85 : base);
  }

  // Extras editor (reutilizado)
  function openExtrasEditor(infos: any[]) {
    const overlay = el('div', { class: 'overlay' });
    const modal = el('div', { class: 'modal' });
    const close = () => { overlay.remove(); modal.remove(); };
    overlay.addEventListener('click', close);
    const base = Number(infos?.[0]?.base_fare || 0);
    const BAG_PRICE = 33.00;

    const current = (cart.get() as CartPayload) || { items: [], extras: [] };
    const curFare = (current.extras || []).find((x: any) => String(x.extra_code || '').startsWith('fare_'))?.extra_code || 'fare_light';
    const curBags = Number((current.extras || []).find((x: any) => x.extra_code === 'bag')?.quantity || 0);

    type FareOpt = { code: 'fare_light' | 'fare_standard' | 'fare_full' | 'fare_biz'; label: string; unit: number };
    const fares: FareOpt[] = [
      { code: 'fare_light', label: 'Light', unit: 0 },
      { code: 'fare_standard', label: 'Standard', unit: 66 },
      { code: 'fare_full', label: 'Full', unit: 198 },
      { code: 'fare_biz', label: 'Premium Business', unit: base * 0.5 }
    ];

    let selectedFare: FareOpt = (fares.find(f => f.code === curFare) || fares[0]);
    let bagQty = Math.max(0, Math.min(3, curBags));

    const header = el('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:.5rem;' }, [
      el('h3', { style: 'margin:0;' }, ['Editar extras']),
      (() => { const x = el('button', { class: 'btn secondary', style: 'padding:.3rem .6rem; font-size:.85rem;' }, ['Cerrar']) as HTMLButtonElement; x.addEventListener('click', close); return x; })()
    ]);

    const grid = el('div', { class: 'grid', style: 'grid-template-columns: repeat(4, minmax(0,1fr)); gap:.75rem;' });
    const nodes = fares.map(fa => el('div', { class: 'card fare-card' }, [
      el('h4', { style: 'margin:.25rem 0;' }, [fa.label]),
      el('div', { style: 'font-weight:700;' }, [`USD ${(fa.code === 'fare_biz' ? base * 1.5 : base + fa.unit).toFixed(2)}`]),
      el('button', { class: 'btn', style: 'margin-top:.5rem;' }, ['Elegir'])
    ]));
    nodes.forEach(n => grid.append(n));
    function sel(idx: number) { selectedFare = fares[idx]; nodes.forEach((n, i) => n.classList.toggle('selected', i === idx)); }
    nodes.forEach((n, i) => (n.querySelector('button') as HTMLButtonElement).addEventListener('click', () => sel(i)));
    sel(fares.findIndex(f => f.code === selectedFare.code));

    const bagWrap = el('div', { class: 'card' }, [
      el('h4', { style: 'margin:.25rem 0;' }, ['Equipaje adicional']),
      el('div', { style: 'display:flex; align-items:center; gap:.5rem;' }, [
        el('label', {}, ['Maletas: ']),
        (() => { const s = el('input', { type: 'number', min: '0', max: '3', value: String(bagQty), class: 'input', style: 'width:90px;' }) as HTMLInputElement; s.addEventListener('input', () => { bagQty = Math.max(0, Math.min(3, Number(s.value || 0))); }); return s; })(),
        el('span', { style: 'color:#475569' }, [`USD ${BAG_PRICE.toFixed(2)} c/u`])
      ])
    ]);

    const actions = el('div', { style: 'display:flex; justify-content:flex-end; gap:.5rem; margin-top:.5rem;' }, [
      el('button', { class: 'btn secondary' }, ['Cancelar']),
      el('button', { class: 'btn' }, ['Guardar'])
    ]);
    const cancel = actions.children[0] as HTMLButtonElement;
    const save = actions.children[1] as HTMLButtonElement;
    cancel.addEventListener('click', close);
    save.addEventListener('click', async () => {
      try {
        const existing = cart.get();
        const prev = (existing?.extras || []) as any[];
        const filtered = prev.filter(x => !(x.extra_code && String(x.extra_code).startsWith('fare_')) && x.extra_code !== 'bag');
        const fareUnit = selectedFare.code === 'fare_biz' ? Number((base * 0.5).toFixed(2)) : Number(selectedFare.unit.toFixed(2));
        const fareExtra = { extra_code: selectedFare.code, quantity: 1, unit_price: fareUnit, perSeat: true, label: selectedFare.label };
        const nextExtras: ExtraSel[] = [fareExtra];
        if (bagQty > 0) nextExtras.push({ extra_code: 'bag', quantity: bagQty, unit_price: BAG_PRICE, label: 'Equipaje adicional' } as any);
        const next = existing ? { ...existing, extras: [...filtered, ...nextExtras] } : { items: [], extras: nextExtras } as any;
        cart.set(next);
        notify.success('Extras actualizados');
        close();
        await render();
      } catch (e: any) {
        notify.error(e.message || 'No se pudieron guardar los extras');
      }
    });

    modal.append(header, grid, bagWrap, actions);
    document.body.append(overlay, modal);
    setTimeout(() => { overlay.classList.add('show'); modal.classList.add('show'); }, 0);
  }

  async function render() {
    body.innerHTML = '';
    const c = cart.get();
    if (!c || !c.items || c.items.length === 0) {
      setSteps('carrito');
      body.append(el('p', {}, ['No hay selección.']));
      wrap.append(title, steps, body, err);
      return;
    }

    // Loading placeholder
    const loading = el('div', { class: 'card' }, ['Cargando detalles…']);
    body.append(loading);

    const items = c.items as CartItem[];
    const infos = await Promise.all(items.map(it => api.flightInfo(it.flight_id)));
    loading.remove();

    let grandTotal = 0;
    const extras = (c as CartPayload).extras || [];
    const hasFareBiz = !!extras.find((x: any) => x.extra_code === 'fare_biz');

    const summaryNodes: HTMLElement[] = [];
    items.forEach((it, idx) => {
      const info: any = infos[idx];
      const base = Number(info.base_fare || 0);
      const header = el('div', { class: 'card' }, [
        el('h3', {}, [`${info.airline_code} ${info.flight_no} — ${info.origin_code} → ${info.dest_code}`]),
        el('p', {}, [`Salida: ${info.dep_ts} — Llegada: ${info.arr_ts}`]),
        el('p', {}, ['Tarifa base: ', el('strong', {}, [money(base)])]),
        (() => { const b = el('a', { class: 'btn secondary', href: `#/flight/${it.flight_id}`, style: 'padding:.35rem .6rem; font-size:.9rem;' }, ['Editar asientos']); return b; })()
      ]);

      const table = el('table', { class: 'table' });
      const thead = el('thead');
      thead.append(el('tr', {}, [
        el('th', {}, ['Asiento']),
        el('th', {}, ['Clase']),
        el('th', {}, ['Tarifa'])
      ]));
      const tbody = el('tbody');
      let sub = 0;
      it.seats.forEach(s => {
        const fare = seatFare(base, s.tier, hasFareBiz);
        sub += fare;
        tbody.append(el('tr', {}, [
          el('td', {}, [s.seat_no]),
          el('td', {}, [s.tier]),
          el('td', {}, [money(fare)])
        ]));
      });
      table.append(thead, tbody);
      const subtotal = el('div', { style: 'text-align:right; margin-top:.5rem;' }, [el('strong', {}, ['Subtotal: ' + money(sub)])]);
      grandTotal += sub;
      const block = el('div', {});
      block.append(header, table, subtotal);
      summaryNodes.push(block);
    });

    let extrasTotal = 0;
    if (extras.length) {
      const exTable = el('table', { class: 'table' });
      const thead = el('thead');
      thead.append(el('tr', {}, [el('th', {}, ['Extra']), el('th', {}, ['Cantidad']), el('th', {}, ['Unitario']), el('th', {}, ['Subtotal'])]));
      const tbody = el('tbody');
      extras.forEach((ex: ExtraSel) => {
        const sub = ex.quantity * ex.unit_price; extrasTotal += sub;
        const name = ex.label || (ex.extra_code === 'bag' ? 'Equipaje adicional' : ex.extra_code.replace('fare_', 'Tarifa '));
        tbody.append(el('tr', {}, [el('td', {}, [name]), el('td', {}, [String(ex.quantity)]), el('td', {}, [money(ex.unit_price)]), el('td', {}, [money(sub)])]));
      });
      exTable.append(thead, tbody);
      summaryNodes.push(el('div', { class: 'card' }, [el('h3', {}, ['Extras seleccionados']), exTable]));
    }

    summaryNodes.push(
      el('div', { class: 'card', style: 'text-align:right;' }, [
        el('span', { style: 'margin-right:.5rem;' }, ['Total estimado:']),
        el('strong', {}, [money(grandTotal + extrasTotal)])
      ])
    );

    // Session check
    const me = await api.me().catch(() => null);
    if (!me?.user) {
      setSteps('carrito');
      body.append(...summaryNodes,
        el('div', { class: 'card', style: 'background:#fff7ed; border-color:#fed7aa; margin-top:.75rem;' }, [
          el('p', {}, ['Debes iniciar sesión para pagar.']),
          el('div', {}, [
            el('a', { class: 'btn', href: '#/login' }, ['Iniciar sesión']), ' ',
            el('a', { class: 'btn secondary', href: '#/register' }, ['Registrarse'])
          ])
        ])
      );
      wrap.append(title, steps, body, err);
      return;
    }

    // Edit extras button
    const editExtrasBtn = el('button', { class: 'btn secondary', style: 'height:40px;' }, ['Editar extras']);
    editExtrasBtn.addEventListener('click', () => openExtrasEditor(infos));

    setSteps('carrito');
    body.append(
      ...summaryNodes,
      el('div', { style: 'display:flex; justify-content:flex-end; gap:.5rem; margin-top:.75rem;' }, [
        editExtrasBtn,
        (() => { const b = el('button', { class: 'btn', style: 'height:40px;' }, ['Pagar ahora']) as HTMLButtonElement; b.addEventListener('click', () => { location.hash = '/payment'; }); return b; })()
      ])
    );
    wrap.append(title, steps, body, err);
  }

  // Initial layout
  setSteps('carrito');
  wrap.append(title, steps, body, err);
  render();
  return wrap;
}
