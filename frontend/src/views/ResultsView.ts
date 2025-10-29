import { el } from '../utils/dom';
import { api } from '../services/api';
import { notify } from '../utils/toast';

export async function ResultsView(query: URLSearchParams) {
  const wrap = el('div');
  const container = el('div', { class: 'container' });
  wrap.append(container);

  // Read params and pagination before building header controls
  const params = Object.fromEntries(query.entries());
  const page = Number(params['page'] || '1');
  const pageSize = Number(params['pageSize'] || '10');

  // Header and actions
  const header = el('div', { style: 'display:flex; gap:.75rem; align-items:center; justify-content:space-between; margin:.5rem 0 1rem;' }, [
    el('h2', { style: 'margin:0;' }, ['Seleccionar vuelo de ida']),
    (() => {
      const right = el('div', { style: 'display:flex; gap:.5rem; align-items:center;' });
      const sizeWrap = el('label', { style: 'display:flex; align-items:center; gap:.35rem; color:#475569; font-size:.9rem;' }, [
        'Por página:',
        (() => {
          const s = el('select', { class: 'input', style: 'width:100px; padding:.35rem .5rem; height:36px;' }) as HTMLSelectElement;[10, 20, 50, 100].forEach(n => s.append(new Option(String(n), String(n))));
          s.value = String(pageSize);
          s.addEventListener('change', () => {
            const q = new URLSearchParams(params as any);
            q.set('page', '1');
            q.set('pageSize', s.value);
            location.hash = '/results?' + q.toString();
          });
          return s;
        })()
      ]);
      right.append(sizeWrap,
        el('button', { class: 'btn secondary', id: 'btn-filter' }, ['Ordenar y filtrar']),
        el('a', { class: 'btn', href: '#/search' }, ['Nueva búsqueda'])
      );
      return right;
    })()
  ]);
  container.append(header);

  // Date bar redesigned (like screenshot): 7 days window with center focused on searched date
  const dateStrip = el('div');
  container.append(dateStrip);

  // Parse YYYY-MM-DD as local date to avoid TZ shifts (off-by-one)
  const parseLocalYMD = (s: string) => {
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return new Date(s);
    const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
    return new Date(y, mo, d);
  };
  
  const baseDate = params['date'] ? parseLocalYMD(params['date']) : null;
  function ymd(d: Date) { return d.toISOString().slice(0, 10); }
  function fmtDayLabel(d: Date) {
    const parts = new Intl.DateTimeFormat('es-ES', { weekday: 'short', month: 'short', day: '2-digit' }).formatToParts(d);
    const w = parts.find(p => p.type === 'weekday')?.value || '';
    const m = parts.find(p => p.type === 'month')?.value || '';
    const day = parts.find(p => p.type === 'day')?.value || '';
    return `${w}, ${m} ${day}`;
  }

  function renderDateBar() {
    if (!baseDate) return;
    dateStrip.innerHTML = '';
    const bar = el('div', { class: 'date-bar card' });
    const btnPrev = el('button', { class: 'date-nav', 'aria-label': 'Anterior' }, ['‹']) as HTMLButtonElement;
    const btnNext = el('button', { class: 'date-nav', 'aria-label': 'Siguiente' }, ['›']) as HTMLButtonElement;
    const items = el('div', { class: 'date-items' });

    // exactly 5 days with the searched date in the middle
    const offsets = [-2, -1, 0, 1, 2];
    for (const off of offsets) {
      const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + off);
      const isSelected = d.toDateString() === baseDate.toDateString();
      const item = el('div', { class: 'date-item' + (isSelected ? ' active' : '') }) as HTMLElement;
      item.setAttribute('data-date', ymd(d));
      item.append(
        el('div', { class: 'label' }, [fmtDayLabel(d)]),
        el('div', { class: 'price' }, ['—']),
        el('div', { class: 'underline' })
      );
      item.addEventListener('click', () => {
        const q = new URLSearchParams(params as any);
        q.set('date', ymd(d));
        location.hash = '/results?' + q.toString();
      });
      items.append(item);
    }
    // Soft-scroll the items without changing the selected (searched) date
    btnPrev.addEventListener('click', () => { (items as any).scrollBy?.({ left: -160, behavior: 'smooth' }); });
    btnNext.addEventListener('click', () => { (items as any).scrollBy?.({ left: 160, behavior: 'smooth' }); });

    bar.append(btnPrev, items, btnNext);
    dateStrip.append(bar);
  }

  function fillDatePrices() {
    const cells = Array.from(dateStrip.querySelectorAll('.date-item')) as HTMLElement[];
    (async () => {
      for (const cell of cells) {
        const cellDate = cell.getAttribute('data-date');
        if (!cellDate) continue;
        try {
          const dq = new URLSearchParams(params as any);
          dq.set('date', cellDate);
          dq.set('sort', 'price');
          dq.set('page', '1');
          dq.set('pageSize', '1');
          const res: any = await api.searchFlights(Object.fromEntries(dq.entries()));
          const flights: any[] = res.flights || [];
          const priceEl = cell.querySelector('.price') as HTMLElement;
          if (flights.length) {
            const min = Math.min(...flights.map(ff => Number(ff.base_fare || 0)));
            priceEl.textContent = `$${min.toFixed(2)} USD`;
          } else {
            priceEl.textContent = 'No disponible';
          }
        } catch { /* ignore */ }
      }
    })();
  }

  if (baseDate) {
    renderDateBar();
  }

  // Removed tabs (Todos/Económica/Ejecutiva) per request.

  const list = el('div');
  container.append(list);
  const loading = el('div', { class: 'card' }, ['Cargando resultados…']);
  list.append(loading);

  function fmtTime(s: string) { return new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
  function duration(a: string, b: string) { const ms = new Date(b).getTime() - new Date(a).getTime(); const m = Math.round(ms / 60000); const h = Math.floor(m / 60); const mm = m % 60; return `${h}h ${mm}m`; }

  // State and render
  const flightsData: any[] = [];
  function renderList() {
    list.innerHTML = '';
    const flights = flightsData;
    if (!flights.length) { list.append(el('div', { class: 'card' }, ['No hay vuelos para los filtros seleccionados.'])); return; }
    flights.forEach(f => {
      const econPrice = Number(f.base_fare || 0);
      // Build a three-column row: left (time/airport), middle (timeline + badge), right (price)
      const row = el('div', { class: 'card result-card' });

      const left = el('div', { class: 'result-left' }, [
        el('div', { style: 'font-size:.85rem; color:#64748b; margin-bottom:.35rem;' }, [`${f.airline_code} · ${f.flight_no}`]),
        el('div', { style: 'font-weight:800; font-size:2rem; line-height:1; color:var(--text);' }, [fmtTime(f.departure_time)]),
        el('div', { style: 'font-size:.85rem; color:#64748b; margin-top:.25rem; font-weight:700;' }, [f.origin_code])
      ]);

      const durationMinutes = (() => {
        try { const ms = new Date(f.arrival_time).getTime() - new Date(f.departure_time).getTime(); return Math.round(ms / 60000); } catch { return 0; }
      })();
      const durLabel = durationMinutes < 60 ? `${durationMinutes}m` : `${Math.floor(durationMinutes / 60)}h ${durationMinutes % 60}m`;

      const middle = el('div', { class: 'result-middle' }, [
        // show "Tiempo estimado · {duración}" as requested
        el('div', { class: 'route-badge' }, [
          'Tiempo estimado',
          el('span', { style: 'margin-left:.5rem; font-weight:800;' }, [durLabel])
        ]),
        el('div', { class: 'timeline' }, [
          el('div', { class: 'dot left-dot' }),
          el('div', { class: 'line' }),
          el('div', { class: 'plane' , innerHTML: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 12h6l2 2 4-2 6 6-2 2-6-6-4 2L8 20 6 18 2 12z" fill="currentColor"/></svg>' }),
          el('div', { class: 'dot right-dot' })
        ]),
        el('div', { style: 'font-size:.85rem; color:#64748b; margin-top:.35rem; text-align:center;' }, [`Operado por ${f.airline}`]),
        (() => {
          const btn = el('button', { class: 'btn secondary', style: 'padding:.4rem .75rem; font-size:.9rem; margin-top:.5rem; width: fit-content;' }, ['Ver detalles']) as HTMLButtonElement;
          btn.addEventListener('click', () => openDetails(f));
          return btn;
        })()
      ]);

      const right = el('div', { class: 'result-right' }, [
        el('div', { class: 'price-box' }, [
          el('div', { style: 'font-size:.9rem; color:#64748b; margin-bottom:.25rem;' }, ['Desde']),
          el('div', { style: 'display:flex; align-items:baseline; gap:.35rem; justify-content:flex-end;' }, [
            el('div', { style: 'font-size:.95rem; color:#64748b; font-weight:700;' }, ['USD']),
            el('div', { style: 'font-size:2rem; font-weight:900; color:var(--text);' }, [econPrice.toFixed(2)]),
            el('div', { style: 'font-size:1rem; color:#64748b; transform:translateY(2px);' }, ['▾'])
          ])
        ])
      ]);

      const entry = el('div', {});
      entry.append(row);
      row.append(left, middle, right);
      list.append(entry);
    });
  }

  // Fetch results once
  const pager = el('div', { class: 'pagination', style: 'margin-top:.75rem;' });
  function renderPager(total: number, page: number, pageSize: number) {
    pager.innerHTML = '';
    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
    const mkHref = (p: number) => {
      const q = new URLSearchParams(params as any);
      q.set('page', String(Math.max(1, Math.min(totalPages, p))));
      q.set('pageSize', String(pageSize));
      return '#/results?' + q.toString();
    };
    const left = page <= 1
      ? el('span', { class: 'page-nav disabled' }, ['‹ ', 'Página anterior'])
      : el('a', { class: 'page-nav', href: mkHref(page - 1) }, ['‹ ', 'Página anterior']);

    // Build numeric sequence with ellipsis
    const numsWrap = el('div', { class: 'page-nums' });
    function items(tp: number, cur: number): (number | '…')[] {
      if (tp <= 7) return Array.from({ length: tp }, (_, i) => i + 1);
      if (cur <= 3) return [1, 2, 3, 4, '…', tp];
      if (cur >= tp - 2) return [1, '…', tp - 3, tp - 2, tp - 1, tp];
      return [1, '…', cur - 1, cur, cur + 1, '…', tp];
    }
    for (const it of items(totalPages, page)) {
      if (it === '…') {
        numsWrap.append(el('span', { class: 'ellipsis' }, ['…']));
      } else if (it === page) {
        numsWrap.append(el('span', { class: 'page-num current' }, [String(it)]));
      } else {
        numsWrap.append(el('a', { class: 'page-num', href: mkHref(it as number) }, [String(it)]));
      }
    }

    const right = page >= totalPages
      ? el('span', { class: 'page-nav disabled' }, ['Página siguiente', ' ›'])
      : el('a', { class: 'page-nav', href: mkHref(page + 1) }, ['Página siguiente', ' ›']);

    pager.append(left, numsWrap, right);
  }

  try {
    const data: any = await api.searchFlights({ ...params, page: String(page), pageSize: String(pageSize) } as any);
    (data.flights || []).forEach((f: any) => flightsData.push(f));
    loading.remove();
    renderList();
    const total = Number(data.total || flightsData.length);
    renderPager(total, Number(data.page || page), Number(data.pageSize || pageSize));
    container.append(pager);
    notify.info(`Se encontraron ${total} vuelo(s)`);
    // Defer price fetching for date bar after main list renders
    if (baseDate) { setTimeout(() => fillDatePrices(), 0); }
  } catch (e: any) {
    loading.remove();
    list.append(el('div', { class: 'card', style: 'background:#fee2e2; border-color:#fecaca;' }, ['Error cargando resultados: ', e.message]));
    notify.error('Error en la búsqueda: ' + e.message);
  }

  // No tabs; just render results once and re-render on filter changes if any.

  // Filter drawer
  const overlay = el('div', { class: 'overlay', id: 'overlay' });
  const drawer = el('div', { class: 'drawer', id: 'drawer' });
  const dTitle = el('h3', {}, ['Ordenar y filtrar']);
  const sortSel = el('select', { class: 'input' }) as HTMLSelectElement;
  sortSel.append(new Option('Hora (salida)', 'time'), new Option('Precio (menor primero)', 'price'));
  sortSel.value = (params['sort'] as string) || 'time';
  const airSel = el('select', { class: 'input' }) as HTMLSelectElement;
  airSel.append(new Option('Cualquier aerolínea', ''));
  api.airlines().then((d: any) => {
    (d.airlines || []).forEach((al: any) => airSel.append(new Option(`${al.name} (${al.code})`, al.code)));
    if (params['airline']) airSel.value = params['airline'];
  }).catch(() => { });
  const applyBtn = el('button', { class: 'btn', style: 'width:100%; margin-top:1rem;' }, ['Aplicar']);
  const closeBtn = el('button', { class: 'btn secondary', style: 'width:100%; margin-top:.5rem;' }, ['Cerrar']);
  drawer.append(dTitle,
    el('div', { style: 'margin:.5rem 0' }, [el('label', { class: 'label' }, ['Ordenar por']), sortSel]),
    el('div', { style: 'margin:.5rem 0' }, [el('label', { class: 'label' }, ['Aerolínea']), airSel]),
    applyBtn, closeBtn);
  // Modal for flight details
  const modal = el('div', { class: 'modal', id: 'details-modal' });
  function closeModal() { modal.classList.remove('show'); overlay.classList.remove('show'); modal.innerHTML = ''; }
  function openDetails(f: any) {
    overlay.classList.add('show');
    modal.innerHTML = '';
    // Build content defensively; only show when ready
    const safeTime = (s: any) => {
      try { return new Date(s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return '--:--'; }
    };
    const head = el('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:.5rem;' }, [
      el('h3', { style: 'margin:0;' }, ['Detalles del vuelo']),
      (() => { const x = el('button', { class: 'btn secondary', style: 'padding:.3rem .6rem; font-size:.85rem;' }, ['Cerrar']) as HTMLButtonElement; x.addEventListener('click', closeModal); return x; })()
    ]);
    let body: HTMLElement;
    try {
      body = el('div', { class: 'grid', style: 'gap:.75rem;' }, [
        el('div', { class: 'card' }, [
          el('div', { style: 'font-size:.9rem; color:#64748b;' }, [`${f?.airline_code || ''} · ${f?.flight_no || ''}`]),
          el('div', { style: 'display:flex; gap:1rem; align-items:center; margin-top:.35rem;' }, [
            el('div', { style: 'font-size:1.2rem; font-weight:700;' }, [safeTime(f?.departure_time)]),
            el('div', { style: 'height:1px; background:#cbd5e1; flex:1' }),
            el('div', { style: 'font-size:1.2rem; font-weight:700;' }, [safeTime(f?.arrival_time)])
          ]),
          el('div', { style: 'font-size:.9rem; color:#64748b; margin-top:.25rem;' }, [duration(f?.departure_time, f?.arrival_time)]),
          el('div', { style: 'font-size:.95rem; margin-top:.35rem;' }, [`${f?.origin_code || ''} → ${f?.dest_code || ''}`]),
          el('div', { style: 'font-size:.9rem; color:#64748b; margin-top:.25rem;' }, [`Operado por ${f?.airline || ''}`])
        ]),
        (() => {
          const base = Number(f?.base_fare || 0);
          const fareGrid = el('div', { class: 'grid', style: 'grid-template-columns: repeat(4, minmax(0, 1fr)); gap:.75rem;' });
          type FareOpt = { code: 'fare_light' | 'fare_standard' | 'fare_full' | 'fare_biz'; label: string; unit: number; perks: string[] };
          const fares: FareOpt[] = [
            { code: 'fare_light', label: 'Light', unit: 0, perks: ['Bolso o mochila', 'Maleta pequeña 12 kg', 'Cambio con cargo'] },
            { code: 'fare_standard', label: 'Standard', unit: 66, perks: ['1 equipaje bodega 23 kg', 'Cambio con cargo', 'Postulación a UPG', 'Devolución permitida'] },
            { code: 'fare_full', label: 'Full', unit: 198, perks: ['Devolución permitida', 'Selección de asiento estándar', 'Cambio sin cargo'] },
            { code: 'fare_biz', label: 'Premium Business', unit: base * 0.5, perks: ['Devolución permitida', 'Mejor oferta gastronómica', 'Embarque prioritario'] }
          ];

          let selectedFare: FareOpt = fares[0];
          let bagQty = 0;
          const BAG_PRICE = 33.00;

          const mkFare = (opt: FareOpt, displayPrice: number) => {
            // map fare codes to variant classes and friendly names
            const variant = opt.code; // 'fare_light' | 'fare_standard' | 'fare_full' | 'fare_biz'

            const emojiFor = (code: string) => {
              switch (code) {
                case 'fare_light': return '🎒';
                case 'fare_standard': return '🧳';
                case 'fare_full': return '💼';
                case 'fare_biz': return '🌟';
                default: return '🛄';
              }
            };

            const iconForPerk = (p: string) => {
              const s = p.toLowerCase();
              if (s.includes('bolso') || s.includes('personal')) return '👜';
              if (s.includes('maleta') || s.includes('bodega') || s.includes('equipaje')) return '🧳';
              if (s.includes('cambio')) return '🔁';
              if (s.includes('devoluci') || s.includes('reembolso')) return '↩️';
              if (s.includes('embarque') || s.includes('priorit')) return '🛫';
              if (s.includes('asiento')) return '💺';
              if (s.includes('men')) return '🍽️';
              if (s.includes('acumula') || s.includes('lifemiles')) return '⭐';
              return '•';
            };

            const perksList = el('ul', { style: 'margin:.25rem 0; padding-left:0; color:#475569; font-size:.9rem; list-style:none;' },
              opt.perks.map(p => el('li', { style: 'display:flex; gap:.5rem; align-items:flex-start; margin:.35rem 0;' }, [
                el('span', { class: 'perk-icon' }, [iconForPerk(p)]),
                el('span', {}, [p])
              ]))
            );

            const node = el('div', { class: `card fare-card ${variant}`, style: 'position:relative; padding:1rem;' }, [
              // top-right small illustration / emoji
              el('div', { class: 'fare-illustration', title: opt.label }, [emojiFor(variant)]),
              el('h4', { style: 'margin:.25rem 0; display:flex; align-items:center; gap:.4rem;' }, [opt.label]),
              perksList,
              el('div', { style: 'font-weight:700; margin-top:.25rem;' }, [`USD ${displayPrice.toFixed(2)}`]),
              el('button', { class: 'btn fare-select', style: 'margin-top:.5rem;' }, ['Elegir'])
            ]);
            return node;
          };
          const g = fareGrid;
          const nodes = fares.map(fa => mkFare(fa, fa.code === 'fare_biz' ? base * 1.5 : base + fa.unit));
          nodes.forEach(n => g.append(n));

          // selection behavior
          function setSelected(idx: number) {
            selectedFare = fares[idx];
            nodes.forEach((n, i) => n.classList.toggle('selected', i === idx));
          }
          nodes.forEach((n, i) => {
            const btn = n.querySelector('button') as HTMLButtonElement;
            // instead of selecting only, when clicking Elegir navigate to extras upsell page
            btn.addEventListener('click', (e) => {
              e.preventDefault();
              // persist minimal selection so ExtrasView can read it if needed
              try {
                const KEY = 'airreserve_cart';
                const current = localStorage.getItem(KEY);
                const parsed = current ? JSON.parse(current) : { items: [], extras: [] };
                // remove previous fare_* extras and set new fare as pending
                const filtered = (parsed.extras || []).filter((x: any) => !(String(x.extra_code || '').startsWith('fare_')) && x.extra_code !== 'bag');
                const fare = fares[i];
                const baseFare = Number(base || 0);
                const fareUnit = fare.code === 'fare_biz' ? Number((baseFare * 0.5).toFixed(2)) : Number(fare.unit.toFixed(2));
                const fareExtra = { extra_code: fare.code, quantity: 1, unit_price: fareUnit, perSeat: true, label: fare.label };
                const next = { ...(parsed || {}), extras: [...filtered, fareExtra], flight: { id: f.id, base: baseFare } };
                localStorage.setItem(KEY, JSON.stringify(next));
              } catch { /* ignore storage errors */ }
              // navigate to the extras/upsell route for this flight
              location.hash = `#/flight/${f.id}/extras?fare=${encodeURIComponent(fares[i].code)}`;
            });
          });

          // summary and baggage selector removed per request; initialize default selection
          setSelected(0);

          return el('div', {}, [fareGrid]);
        })()
      ]);
    } catch (e: any) {
      body = el('div', {}, [
        el('div', { class: 'card', style: 'background:#fee2e2; border-color:#fecaca;' }, ['No se pudieron cargar los detalles del vuelo. ', e?.message || ''])
      ]);
    }
    modal.append(head, body);
    modal.classList.add('show');
  }

  wrap.append(overlay, drawer, modal);

  const btnFilter = header.querySelector('#btn-filter') as HTMLButtonElement;
  const openDrawer = () => { overlay.classList.add('show'); drawer.classList.add('show'); };
  const closeDrawer = () => { overlay.classList.remove('show'); drawer.classList.remove('show'); };
  btnFilter.addEventListener('click', openDrawer);
  overlay.addEventListener('click', () => { closeDrawer(); closeModal(); });
  closeBtn.addEventListener('click', closeDrawer);
  applyBtn.addEventListener('click', () => {
    const q = new URLSearchParams(params as any);
    q.set('sort', sortSel.value);
    if (airSel.value) q.set('airline', airSel.value); else q.delete('airline');
    q.set('page', '1'); 
    location.hash = '/results?' + q.toString();
    closeDrawer();
  });
  return wrap;
}
