import { el } from '../utils/dom';
import { api } from '../services/api';
import { notify } from '../utils/toast';

export function SearchView() {
  const wrap = el('div');
  const hero = el('div', { class: 'search-hero' }, [
    el('div', { class: 'container' }, [
      el('h2', { style: 'margin:0 0 1rem 0; font-size:1.75rem; font-weight:700;' }, ['¿A dónde quieres volar?']),
      (() => {
        const bar = el('div', { class: 'search-bar' });
        const seg1 = el('div', { class: 'search-seg' });
        const seg2 = el('div', { class: 'search-seg' });
        const seg3 = el('div', { class: 'search-seg' });
        const seg4 = el('div', { class: 'search-seg' });
        const seg5 = el('div', { class: 'search-action' });

        const origin = el('select', { class: 'input' }) as HTMLSelectElement;
        const dest = el('select', { class: 'input' }) as HTMLSelectElement;
        const date = el('input', { class: 'input', type: 'date' }) as HTMLInputElement;
        const seatClass = el('select', { class: 'input' }) as HTMLSelectElement;
        const btn = el('button', { class: 'btn search-button' }, ['Buscar vuelos']);
        const direct = el('label', { class: 'chip', style: 'margin-top:.35rem; cursor:pointer; user-select:none;' }, [
          (() => { const c = el('input', { type: 'checkbox', style: 'margin-right:.25rem;' }) as HTMLInputElement; return c; })(), ' Solo directos'
        ]) as unknown as HTMLLabelElement;

        function opt(val: string, text: string) { const o = document.createElement('option'); o.value = val; o.textContent = text; return o; }
        seatClass.append(opt('', 'Clase'), opt('Premium', 'Premium'), opt('Classic', 'Classic'), opt('Basic', 'Basic'));

        seg1.append(el('span', { class: 'search-label' }, ['Desde']), origin);
        seg2.append(el('span', { class: 'search-label' }, ['Hacia']), dest);
        seg3.append(el('span', { class: 'search-label' }, ['Fecha']), date);
        seg4.append(el('span', { class: 'search-label' }, ['Clase']), seatClass, direct);
        seg5.append(btn);
        bar.append(seg1, seg2, seg3, seg4, seg5);

        btn.addEventListener('click', () => {
          const params = new URLSearchParams({ origin: origin.value, dest: dest.value, sort: 'time' });
          if (date.value) params.set('date', date.value);
          if (seatClass.value) params.set('class', seatClass.value);
          const chk = (direct.querySelector('input') as HTMLInputElement);
          if (chk && chk.checked) params.set('direct', 'true');
          location.hash = '/results?' + params.toString();
        });

        api.airports()
          .then((d: any) => {
            const items = d.airports as any[];
            origin.append(...items.map(a => opt(a.code, `${a.city} (${a.code})`)));
            if (items.length) origin.value = items[0].code;
            updateDest();
          })
          .catch(e => notify.error('Error cargando aeropuertos: ' + e.message));

        origin.addEventListener('change', updateDest);
        function updateDest() {
          dest.innerHTML = '';
          const code = (origin.value || '').trim().toUpperCase();
          if (!code || code.length !== 3) {
            // No valid origin yet; skip calling API
            return;
          }
          api.destinations({ origin_code: code })
            .then((d: any) => {
              const items = d.destinations as any[];
              dest.append(...items.map(a => opt(a.code, `${a.city} (${a.code})`)));
              if (items.length) dest.value = items[0].code;
            })
            .catch(e => notify.error('Error cargando destinos: ' + e.message));
        }

        return bar;
      })()
    ])
  ]);
  // Chips de búsquedas rápidas
  const quick = el('div', { class: 'container', style: 'margin-top:.75rem;' }, [
    el('div', { class: 'card', style: 'display:flex; gap:.5rem; align-items:center; flex-wrap:wrap;' }, [
      el('span', { class: 'subtle' }, ['Búsquedas rápidas:']),
      el('a', { class: 'chip', href: '#/results?origin=UIO&dest=GYE&sort=price' }, ['UIO → GYE']),
      el('a', { class: 'chip', href: '#/results?origin=LIM&dest=CUZ&sort=price' }, ['LIM → CUZ']),
      el('a', { class: 'chip', href: '#/results?origin=MAD&dest=BCN&sort=price' }, ['MAD → BCN'])
    ])
  ]);
  wrap.append(hero, quick);
  return wrap;
}
