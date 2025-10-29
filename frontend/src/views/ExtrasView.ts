import { el } from '../utils/dom';
import { api } from '../services/api';
import { notify } from '../utils/toast';

export function ExtrasView(params: any, query?: URLSearchParams) {
  const flightId = params?.id;
  const q = query || new URLSearchParams(window.location.hash.split('?')[1] || '');
  const fare = q.get('fare') || '';

  const wrap = el('div');
  const container = el('div', { class: 'container' });
  wrap.append(container);

  container.append(el('h2', {}, ['Complementa tu viaje']));
  container.append(el('p', {}, ['Selecciona servicios adicionales antes de ir a seleccionar asientos.']));

  // Services definition - image paths are placeholders; replace with real assets in /assets/extras/*
  const services: any[] = [
    { code: 'seat_sel', title: 'Elige tu asiento', desc: 'Selecciona tu asiento preferido', price: 0, img: '/assets/extras/seat.svg' },
    { code: 'hand_bag', title: 'Equipaje de mano', desc: 'Maleta de mano incluida o adicional', price: 33, img: '/assets/extras/handbag.svg' },
    { code: 'assist', title: 'Asistencia en viaje', desc: 'Seguro y asistencia durante el viaje', price: 7, img: '/assets/extras/assist.svg' },
    { code: 'sports', title: 'Equipaje deportivo', desc: 'Transporta tu equipo deportivo', price: 40, img: '/assets/extras/sport.svg' }
  ];

  const grid = el('div', { class: 'grid cols-3', style: 'margin-top:1rem; gap:1rem;' });
  container.append(grid);

  // Actions/footer (single instance) with total display - will be updated when extras change
  const actionsFooter = el('div', { style: 'margin-top:1rem; display:flex; justify-content:space-between; align-items:center; gap:.5rem;' });
  const footerLeft = el('div', {});
  const footerRight = el('div', { style: 'display:flex; gap:.75rem; align-items:center;' });
  const omitBtn = el('a', { href: `#/flight/${flightId}`, class: 'btn secondary' }, ['Omitir extras']);
  const continueBtn = el('a', { href: `#/flight/${flightId}`, class: 'btn' }, ['Continuar a selección de asientos']);
  const totalWrap = el('div', { style: 'text-align:right;' }, [el('div', { style: 'color:#64748b; font-size:.9rem;' }, ['Total (vuelo + extras)']), el('div', { class: 'extras-total', style: 'font-weight:900; font-size:1.25rem;' }, ['USD 0.00'])]);
  footerRight.append(omitBtn, continueBtn, totalWrap);
  actionsFooter.append(footerLeft, footerRight);
  container.append(actionsFooter);

  // Load current extras from localStorage to mark selected
  const KEY = 'airreserve_cart';
  let currentExtras: any[] = [];
  try { const s = localStorage.getItem(KEY); currentExtras = s ? (JSON.parse(s).extras || []) : []; } catch { currentExtras = []; }

  // consider services that may store variants like 'hand_bag_hold' as selected for 'hand_bag'
  function isSelected(code: string) { return currentExtras.some(x => String(x.extra_code || '').startsWith(code)); }

  function toggleService(svc: any, node: HTMLElement) {
    const sel = isSelected(svc.code);
    if (sel) {
      currentExtras = currentExtras.filter(x => x.extra_code !== svc.code);
    } else {
      currentExtras.push({ extra_code: svc.code, quantity: 1, unit_price: svc.price, label: svc.title });
    }
    // persist
    try {
      const cur = localStorage.getItem(KEY);
      const parsed = cur ? JSON.parse(cur) : { items: [], extras: [] };
      const filtered = (parsed.extras || []).filter((x: any) => !currentExtras.find(n => n.extra_code === x.extra_code));
      const next = { ...(parsed || {}), extras: [...filtered, ...currentExtras] };
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch { }
    renderGrid();
    updateActionsTotal();
  }

  function computeTotals() {
    try {
      const cur = localStorage.getItem(KEY);
      const parsed = cur ? JSON.parse(cur) : { items: [], extras: [], flight: null };
      const base = parsed.flight?.base ? Number(parsed.flight.base) : 0;
      const extras = parsed.extras || [];
      const extrasTotal = extras.reduce((s: number, x: any) => s + (Number(x.unit_price || 0) * Number(x.quantity || 1)), 0);
      return { base, extrasTotal, total: base + extrasTotal };
    } catch { return { base: 0, extrasTotal: 0, total: 0 }; }
  }

  function updateActionsTotal() {
    const t = computeTotals();
    const totalEl = actionsFooter.querySelector('.extras-total') as HTMLElement;
    if (totalEl) totalEl.textContent = `USD ${t.total.toFixed(2)}`;
  }

  // modal for selecting quantities/options for a service (e.g. hand baggage)
  function openServiceModal(svc: any) {
    const overlay = el('div', { class: 'overlay show' });
    const modal = el('div', { class: 'modal show' });
    const title = el('h3', {}, [svc.title]);
    const body = el('div', {}, []);

  // Default quantities: try to read existing selection (match variants like 'hand_bag_hold')
  let existing = currentExtras.find(x => String(x.extra_code || '').startsWith(svc.code));
  let qty = existing ? Number(existing.quantity || 0) : 0;

    // For hand_bag show two options: incluido (0) and bodega (priced)
    const optWrap = el('div', { class: 'grid cols-2', style: 'gap:1rem; margin-top:1rem;' });

    function mkOptCard(opts: { code: string; title: string; price: number; included?: boolean }) {
      const card = el('div', { class: 'card' }, [
        el('div', { style: 'height:110px; display:flex; align-items:center; justify-content:center;' }, [
          el('img', { src: svc.img, alt: opts.title, style: 'max-height:90px; object-fit:contain;' })
        ]),
        el('h4', {}, [opts.title]),
        el('div', { style: 'color:#64748b; margin-bottom:.6rem;' }, [opts.included ? 'Incluido en la tarifa' : `USD ${opts.price.toFixed(2)}`]),
        el('div', { style: 'display:flex; align-items:center; justify-content:center; gap:.5rem; margin-top:.25rem;' }, [
          el('button', { class: 'btn secondary', style: 'width:36px; height:36px; padding:0; border-radius:50%;' }, ['−']),
          el('div', { style: 'min-width:36px; text-align:center; font-weight:700;' }, [String(opts.included ? 1 : qty)]),
          el('button', { class: 'btn', style: 'width:36px; height:36px; padding:0; border-radius:50%;' }, ['+'])
        ])
      ]);
      return card;
    }

    // define options for hand_bag (included and bodega)
    const options = [
      { code: svc.code + '_hand', title: 'Equipaje de mano (10 kg)', price: 0, included: true },
      { code: svc.code + '_hold', title: 'Equipaje de bodega (23 kg)', price: svc.price, included: false }
    ];

    // build option cards with interactive qty for the hold option
    let holdQty = existing && String(existing.extra_code || '').startsWith(svc.code + '_hold') ? Number(existing.quantity || 0) : 0;

    const handCard = mkOptCard(options[0]);
    const holdCard = mkOptCard(options[1]);

    // wire buttons: for hand (no qty changes) keep as 1, for hold allow +/-
    const holdMinus = holdCard.querySelectorAll('button')[0] as HTMLButtonElement;
    const holdCount = holdCard.querySelectorAll('div')[3] as HTMLElement; // the counter element
    const holdPlus = holdCard.querySelectorAll('button')[1] as HTMLButtonElement;

    function updateTotal() {
      const total = holdQty * options[1].price;
      totalEl.textContent = `USD ${total.toFixed(2)}`;
    }

    holdMinus.addEventListener('click', () => {
      holdQty = Math.max(0, holdQty - 1);
      holdCount.textContent = String(holdQty);
      updateTotal();
    });
    holdPlus.addEventListener('click', () => {
      holdQty = Math.min(5, holdQty + 1);
      holdCount.textContent = String(holdQty);
      updateTotal();
    });

    optWrap.append(handCard, holdCard);

    const totalRow = el('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-top:1rem; padding-top:1rem; border-top:1px solid #eef2f6;' }, [
      el('div', {}, ['Precio total del servicio']),
      el('div', { style: 'font-weight:900; font-size:1.25rem;' }, ['USD 0.00'])
    ]);
    const totalEl = totalRow.querySelectorAll('div')[1] as HTMLElement;

    const actions = el('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-top:1rem;' }, [
      el('button', { class: 'btn secondary' }, ['Cancelar']),
      el('button', { class: 'btn' }, ['Confirmar'])
    ]);

    body.append(optWrap, totalRow, actions);
    modal.append(title, body);
    document.body.append(overlay);
    document.body.append(modal);

    // init total
    updateTotal();

    // action handlers
    const cancelBtn = actions.querySelector('button') as HTMLButtonElement;
    const confirmBtn = actions.querySelectorAll('button')[1] as HTMLButtonElement;
    cancelBtn.addEventListener('click', () => { modal.remove(); overlay.remove(); });
    confirmBtn.addEventListener('click', () => {
      // persist holdQty as extras: remove previous entries for this svc
      currentExtras = currentExtras.filter(x => !(String(x.extra_code || '').startsWith(svc.code)));
      if (holdQty > 0) {
        currentExtras.push({ extra_code: svc.code + '_hold', quantity: holdQty, unit_price: options[1].price, label: options[1].title });
      } else {
        // if zero and hand included, maintain included as implicit (no extra stored)
      }
      try {
        const cur = localStorage.getItem(KEY);
        const parsed = cur ? JSON.parse(cur) : { items: [], extras: [] };
        const filtered = (parsed.extras || []).filter((x: any) => !currentExtras.find(n => n.extra_code === x.extra_code));
        const next = { ...(parsed || {}), extras: [...filtered, ...currentExtras] };
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch { }
      modal.remove(); overlay.remove();
      renderGrid();
      updateActionsTotal();
    });
  }

  function renderGrid() {
    grid.innerHTML = '';
    services.forEach(svc => {
      const imgWrap = el('div', { style: 'height:80px; display:flex; align-items:center; justify-content:center; width:100%;' });
      const imgEl = el('img', { src: svc.img, alt: svc.title, style: 'max-height:74px; max-width:100%; object-fit:contain;' }) as HTMLImageElement;
      // fallback emoji mapping
      const emojiMap: any = {
        seat_sel: '🎟️',
        hand_bag: '🧳',
        assist: '🩺',
        sports: '🏄'
      };
      imgEl.addEventListener('error', () => {
        // replace image with emoji fallback
        const fallback = el('div', { style: 'font-size:34px; line-height:1; color:var(--text);' }, [emojiMap[svc.code] || '🛄']);
        imgWrap.innerHTML = '';
        imgWrap.append(fallback);
      });
      imgWrap.append(imgEl);
      const card = el('div', { class: 'card' }, [
        // Image placeholder (with onerror fallback to emoji)
        imgWrap,
        el('h4', {}, [svc.title]),
        el('div', { style: 'color:#64748b; margin-bottom:.6rem;' }, [svc.desc]),
        el('div', { style: 'display:flex; justify-content:space-between; align-items:center; gap:.5rem;' }, [
          el('div', { style: 'font-weight:800; color:var(--text);' }, [`USD ${svc.price.toFixed(2)}`]),
          el('button', { class: 'btn' + (isSelected(svc.code) ? ' secondary' : '' ) }, [ isSelected(svc.code) ? 'Quitar' : 'Añadir' ])
        ])
      ]);
      const btn = card.querySelector('button') as HTMLButtonElement;
      // Label for modal services should be Editar if already selected
      if (svc.code === 'hand_bag' || svc.code === 'sports') {
        const has = currentExtras.some(x => String(x.extra_code || '').startsWith(svc.code));
        btn.textContent = has ? 'Editar' : 'Añadir';
      }
      btn.addEventListener('click', () => {
        // for services that need quantity/options, open modal (hand baggage, sports)
        if (svc.code === 'hand_bag' || svc.code === 'sports') {
          openServiceModal(svc);
        } else {
          toggleService(svc, card as HTMLElement);
        }
      });
      grid.append(card);
    });

    // actions/footer moved to top-level (actionsFooter) to avoid duplicates
  }

  renderGrid();
  // update footer total initially
  updateActionsTotal();

  return wrap;
}
