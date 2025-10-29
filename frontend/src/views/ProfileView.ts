import { el } from '../utils/dom';
import { api } from '../services/api';
import { notify } from '../utils/toast';

type TabKey = 'personal' | 'trips' | 'account';

export async function ProfileView() {
  const layout = el('div', { class: 'grid cols-2' });
  const sidebar = el('div', { class: 'card', style: 'padding:0; overflow:hidden;' });
  const content = el('div', { class: 'card' });
  layout.append(sidebar, content);

  const me = await api.me();
  if (!me?.user) {
    sidebar.append(el('h3', { class: 'section-title' }, ['Mi cuenta']), el('p', {}, ['Debes iniciar sesión.']));
    return layout;
  }

  // Sidebar header (greeting)
  const fullName = `${(me.user.first_name || '').toUpperCase()} ${(me.user.last_name || '').toUpperCase()}`.trim();
  const header = el('div', { style: 'background: var(--primary); color:white; padding:1rem 1.25rem;' }, [
    el('div', { class: 'subtle', style: 'color:#c7d2fe; font-weight:600;' }, ['Hola,']),
    el('div', { style: 'font-size:1.25rem; font-weight:800; line-height:1.2;' }, [fullName || me.user.email])
  ]);
  const nav = el('div', {});
  const mkItem = (label: string, key: TabKey) => {
    const a = el('a', { href: '#', style: 'display:block; padding:.75rem 1.25rem; border-top:1px solid var(--muted);' }, [label]) as HTMLAnchorElement;
    a.addEventListener('click', (e) => { e.preventDefault(); setActive(key); });
    (a as any)._key = key;
    return a;
  };
  const itPersonal = mkItem('Datos personales', 'personal');
  const itTrips = mkItem('Registro de viajes', 'trips');
  const itAccount = mkItem('Configuración de cuenta', 'account');
  nav.append(itPersonal, itTrips, itAccount);
  sidebar.append(header, nav);

  let active: TabKey = 'personal';
  function highlight() {
    [itPersonal, itTrips, itAccount].forEach(a => {
      const is = (a as any)._key === active; (a as HTMLElement).style.background = is ? '#f8fafc' : 'transparent'; (a as HTMLElement).style.fontWeight = is ? '700' : '500';
    });
  }

  // Helpers shared by tabs
  async function renderPersonal() {
    content.innerHTML = '';
    const prof = await api.getProfile();
    const first = el('input', { class: 'input', value: prof?.user?.first_name || '', placeholder: 'Nombre' }) as HTMLInputElement;
    const last = el('input', { class: 'input', value: prof?.user?.last_name || '', placeholder: 'Apellido' }) as HTMLInputElement;
    const email = el('input', { class: 'input', value: prof?.user?.email || me.user.email || '', disabled: 'true' }) as HTMLInputElement;
    const phone = el('input', { class: 'input', value: prof?.user?.phone || '', placeholder: 'Celular/Teléfono' }) as HTMLInputElement;
    // Extras de UI (no soportados por API actual): se muestran deshabilitados para consistencia visual
    const dob = el('input', { class: 'input', placeholder: 'Fecha nacimiento', disabled: 'true' }) as HTMLInputElement;
    const dni = el('input', { class: 'input', placeholder: 'DNI', disabled: 'true' }) as HTMLInputElement;

    let editable = false;
    const toggle = () => {
      editable = !editable;
      [first, last, phone].forEach(i => i.disabled = !editable);
      saveBtn.style.display = editable ? '' : 'none';
      cancelBtn.style.display = editable ? '' : 'none';
    };

    [first, last, phone].forEach(i => i.disabled = true);

    const titleBar = el('div', { style: 'display:flex; justify-content:space-between; align-items:center;' }, [
      el('h3', { class: 'section-title', style: 'margin:0;' }, ['Datos personales']),
      (() => { const p = el('button', { class: 'btn outline', style: 'padding:.35rem .6rem; font-size:.85rem;' }, ['Editar']) as HTMLButtonElement; p.addEventListener('click', toggle); return p; })()
    ]);

    const grid = el('div', { class: 'grid cols-2' });
    grid.append(
      el('div', {}, [el('label', { class: 'label' }, ['Nombre']), first]),
      el('div', {}, [el('label', { class: 'label' }, ['Apellido']), last]),
      el('div', {}, [el('label', { class: 'label' }, ['Email']), email]),
      el('div', {}, [el('label', { class: 'label' }, ['Celular/Teléfono']), phone]),
      el('div', {}, [el('label', { class: 'label' }, ['Fecha Nacimiento']), dob]),
      el('div', {}, [el('label', { class: 'label' }, ['DNI']), dni])
    );

    const actions = el('div', { style: 'display:flex; gap:.5rem; margin-top:.75rem;' });
    const saveBtn = el('button', { class: 'btn outline' }, ['Guardar']);
    const cancelBtn = el('button', { class: 'btn outline' }, ['Cancelar']);
    saveBtn.style.display = 'none';
    cancelBtn.style.display = 'none';
    saveBtn.addEventListener('click', async () => {
      try {
        await api.updateProfile({ first_name: first.value, last_name: last.value, phone: phone.value });
        notify.success('Perfil actualizado'); toggle();
      } catch (e: any) { notify.error(e.message || 'No se pudo actualizar'); }
    });
    cancelBtn.addEventListener('click', () => { first.value = prof?.user?.first_name || ''; last.value = prof?.user?.last_name || ''; phone.value = prof?.user?.phone || ''; toggle(); });
    actions.append(saveBtn, cancelBtn);

    content.append(titleBar, grid, actions);
  }

  async function renderTrips() {
    content.innerHTML = '';
    content.append(el('h3', { class: 'section-title' }, ['Mis reservas']), el('div', { class: 'subtle', style: 'margin-top:-.25rem;' }, ['Consulta, busca por código y gestiona cancelaciones.']));
    const tableWrap = el('div', {});
    const resBox = el('div', { class: 'card', style: 'margin-top:1rem; display:none' });
    // PNR search
    const codeSearch = (() => {
      const box = el('div', { class: 'card', style: 'margin-bottom:.75rem;' });
      const label = el('label', { class: 'label' }, ['Buscar por código (PNR)']);
      const input = el('input', { class: 'input', placeholder: 'Ej: ABC123' }) as HTMLInputElement;
      const btn = el('button', { class: 'btn outline', style: 'margin-left:.5rem;' }, ['Buscar']);
      const row = el('div', { style: 'display:flex; gap:.5rem; align-items:center;' }, [input, btn]);
      btn.addEventListener('click', async () => {
        const code = (input.value || '').trim(); if (!code) return;
        try { const r: any = await api.getReservationByCode(code); await showReservation(r.id); }
        catch (e: any) { notify.error(e.message || 'Reserva no encontrada'); }
      });
      box.append(label, row); return box;
    })();
    content.append(codeSearch, tableWrap, resBox);

    async function loadMine() {
      tableWrap.innerHTML = '';
      try {
        const resp: any = await api.listReservations();
        const list: any[] = resp?.reservations || [];
        if (!list || list.length === 0) { tableWrap.append(el('div', { class: 'card' }, ['No tienes reservas recientes.'])); return; }
        const t = el('table', { class: 'table' });
        t.append(
          // show 'Reserva' column (PNR if available, otherwise list index) instead of DB id
          el('thead', {}, [el('tr', {}, [el('th', {}, ['Reserva']), el('th', {}, ['Fecha']), el('th', {}, ['Estado']), el('th', {}, ['Acciones'])])]),
          el('tbody', {}, list.map((r: any, idx: number) => {
            const isCanceled = String(r.status).toLowerCase() === 'cancelada';
            const actionsCell = (() => {
              if (isCanceled) { return el('span', { class: 'subtle' }, ['—']); }
              // show a simple inline "Ver" link (not a button)
              const viewLink = el('a', { href: '#', class: 'action-text' }, ['Ver']) as HTMLAnchorElement;
              viewLink.addEventListener('click', (ev) => { ev.preventDefault(); showReservation(r.id); });
              return viewLink;
            })();
            const statusBadge = (() => { const st = String(r.status).toLowerCase(); const cls = st === 'confirmada' ? 'badge success' : (st === 'cancelada' ? 'badge error' : 'badge warning'); const cap = st.charAt(0).toUpperCase() + st.slice(1); return el('span', { class: cls }, [cap]); })();
            const reserveLabel = r.code ? String(r.code) : String(idx + 1);
            return el('tr', {}, [el('td', {}, [reserveLabel]), el('td', {}, [new Date(r.created_at).toLocaleString()]), el('td', {}, [statusBadge]), el('td', {}, [actionsCell])]);
          }))
        );
  const card = el('div', { class: 'card' });
  const wrapTable = el('div', { class: 'table-wrap' }, [t]);
  card.append(wrapTable);
  tableWrap.append(card);
      } catch (e: any) { tableWrap.append(el('div', { class: 'card', style: 'background:#fee2e2; border-color:#fecaca;' }, ['Error: ', e.message])); }
    }

    async function showReservation(id: number) {
      try {
        const r: any = await api.getReservation(id);
        resBox.innerHTML = ''; (resBox as HTMLElement).style.display = '';
        const statusBadge = (() => { const st = String(r.status).toLowerCase(); const cls = st === 'confirmada' ? 'badge success' : (st === 'cancelada' ? 'badge error' : 'badge warning'); const cap = st.charAt(0).toUpperCase() + st.slice(1); return el('span', { class: cls }, [cap]); })();
        resBox.append(
          el('h4', {}, [`Reserva #${r.code}`]),
          el('div', { style: 'margin:.25rem 0;' }, [el('span', {}, ['Estado: ']), statusBadge]),
          (r.code ? el('div', {}, ['Código (PNR): ', el('strong', {}, [r.code])]) : el('span'))
        );
        const items = r.items || [];
        if (items.length) {
          const t = el('table', { class: 'table' });
          t.append(el('thead', {}, [el('tr', {}, [el('th', {}, ['Vuelo']), el('th', {}, ['Asiento']), el('th', {}, ['Clase']), el('th', {}, ['Tarifa'])])]), el('tbody', {}, items.map((it: any) => el('tr', {}, [el('td', {}, [String(it.flight_id)]), el('td', {}, [it.seat_no]), el('td', {}, [it.tier]), el('td', {}, [`$${Number(it.fare).toFixed(2)}`])]))));
          resBox.append(el('h5', {}, ['Asientos']), t);
        }
        if (r.totals) {
          const itemsTotal = Number(r.totals.items_total || 0); const extrasTotal = Number(r.totals.extras_total || 0);
          resBox.append(el('div', { class: 'card' }, [el('div', {}, [`Total asientos: $${itemsTotal.toFixed(2)}`]), el('div', {}, [`Total extras: $${extrasTotal.toFixed(2)}`]), el('div', { style: 'text-align:right; margin-top:.25rem;' }, [el('strong', {}, [`Total pagado: $${(itemsTotal + extrasTotal).toFixed(2)}`])])]));
        }
        // Add "Ver ticket" button to show a printable boarding pass modal
        const viewTicketBtn = el('button', { class: 'btn', style: 'margin-top:.5rem;' }, ['Ver ticket']) as HTMLButtonElement;
        viewTicketBtn.addEventListener('click', () => renderTicketModal(r));
        resBox.append(viewTicketBtn);

        if (r.status === 'confirmada') { const cancelBtn = el('button', { class: 'btn outline', style: 'margin-top:.5rem;' }, ['Cancelar y solicitar devolución']) as HTMLButtonElement; cancelBtn.addEventListener('click', async () => triggerCancel(r.id)); resBox.append(cancelBtn); }
      } catch (e: any) { resBox.innerHTML = ''; (resBox as HTMLElement).style.display = ''; resBox.append(el('div', { class: 'card', style: 'background:#fee2e2; border-color:#fecaca;' }, [e.message || 'Error'])); }
    }

    // Render a simple boarding-pass modal (printable) for a reservation
    async function renderTicketModal(res: any) {
      const overlay = el('div', { class: 'overlay' });
      const modal = el('div', { class: 'modal', style: 'max-width:900px; width:100%;' });
      const header = el('div', { style: 'display:flex; justify-content:space-between; align-items:center; margin-bottom:.5rem;' }, [
        el('h3', { style: 'margin:0;' }, ['Ticket']),
        (() => { const b = el('button', { class: 'btn outline' }, ['Cerrar']); b.addEventListener('click', () => { overlay.remove(); modal.remove(); }); return b; })()
      ]);

      const infoRow = el('div', { style: 'display:flex; gap:1rem; align-items:center; justify-content:space-between; margin-bottom:.5rem;' }, [
        el('div', {}, [ el('strong', {}, ['Reserva: ']), el('span', {}, [res.code || String(res.id || '-')]) ]),
        el('div', {}, [ el('strong', {}, ['Estado: ']), el('span', {}, [String(res.status || '-').toUpperCase()]) ]),
        el('div', {}, [ el('strong', {}, ['Fecha: ']), el('span', {}, [ new Date(res.created_at || Date.now()).toLocaleString() ]) ])
      ]);

      const passesContainer = el('div', { id: 'boarding-pass-list', style: 'display:flex; flex-direction:column; gap:.8rem;' });
      const items = res.items || [];
      const passengerName = (me?.user && ((me.user.first_name || '') + ' ' + (me.user.last_name || ''))) || me?.user?.email || 'Pasajero';

      for (const it of items) {
        let finfo: any = null;
        try { finfo = it.flight ? it.flight : (it.flight_id ? await api.flightInfo(Number(it.flight_id)) : null); } catch { finfo = null; }
        const origin = finfo?.origin_code || (it.origin_code || '---');
        const dest = finfo?.dest_code || (it.dest_code || '---');
        const flightNo = finfo?.airline_code ? `${finfo.airline_code} ${finfo.flight_no || ''}` : (it.flight_no || String(it.flight_id || ''));
        const date = finfo?.dep_ts ? new Date(finfo.dep_ts).toLocaleDateString() : (it.date || new Date().toLocaleDateString());
        const depTime = finfo?.dep_time || (finfo?.dep_ts ? new Date(finfo.dep_ts).toLocaleTimeString() : '');
        const arrTime = finfo?.arr_time || (finfo?.arr_ts ? new Date(finfo.arr_ts).toLocaleTimeString() : '');
        const gate = it.gate || (finfo?.gate || 'D-10');
        const terminal = it.terminal || (finfo?.terminal || '2A');

        const fmtDate = (ts: any) => { try { const d = ts ? new Date(ts) : new Date(); const dd = String(d.getDate()).padStart(2, '0'); const mm = String(d.getMonth() + 1).padStart(2, '0'); const yyyy = d.getFullYear(); return `${dd}.${mm}.${yyyy}`; } catch { return String(ts || ''); } };
        const fmtTime = (ts: any) => { try { const d = ts ? new Date(ts) : new Date(); return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ts || ''; } };

        const depDate = finfo?.dep_ts || it.dep_ts || it.date;
        const boardingTime = finfo?.dep_ts || finfo?.dep_time || it.time || depDate;

        const ticketId = `bp-${String(it.seat_no || Math.random().toString(36).slice(2,7))}`;
        const single = el('div', { class: 'bp-ticket-wrap', id: ticketId }, [
          el('div', { class: 'ticket-edge' }, [ el('div', { class: 'edge-bars' }, String(res.ticket_number || '').split('').map(ch => el('span', {}, [ch])) ) ]),
          el('div', { class: 'ticket-left' }, [
            el('div', { class: 't-left-inner' }, [
              el('div', { class: 'label small' }, ['Passenger']),
              el('div', { class: 'bigname' }, [passengerName]),

              el('div', { class: 'dotted-group' }, [
                el('div', { class: 'grid-row' }, [ el('div', {}, ['Boarding Time']), el('div', {}, ['Gate']), el('div', {}, ['Flight']) ]),
                el('div', { class: 'grid-row values' }, [ el('div', {}, [fmtTime(boardingTime)]), el('div', {}, [gate]), el('div', {}, [flightNo]) ])
              ]),

              el('div', { class: 'dotted-group' }, [
                el('div', { class: 'grid-row' }, [ el('div', {}, ['Date']), el('div', {}, ['From']) ]),
                el('div', { class: 'grid-row values' }, [ el('div', {}, [fmtDate(depDate)]), el('div', {}, [finfo?.origin || origin || '---']) ])
              ]),

              el('div', { class: 'dotted-group' }, [
                el('div', { class: 'grid-row' }, [ el('div', {}, ['To']) ]),
                el('div', { class: 'grid-row values' }, [ el('div', {}, [finfo?.destination || dest || '---']) ])
              ]),

              el('div', { class: 'dotted-group bottom' }, [
                el('div', { class: 'grid-row' }, [ el('div', {}, ['Seat']), el('div', {}, ['Group']) ]),
                el('div', { class: 'grid-row values' }, [ el('div', {}, [it.seat_no || '-']), el('div', {}, [it.group || '-']) ])
              ])
            ])
          ]),

          el('div', { class: 'ticket-middle' }, [
            el('div', { class: 'class-title' }, [ (it.tier || finfo?.cabin || 'CLASS').toUpperCase() ]),
            el('div', { class: 'plane-ico' }, ['✈']),
            el('p', { class: 'note' }, ['Please watch the departure board for the boarding & gate update. Boarding ends 15 min before departure.'])
          ]),

          el('div', { class: 'ticket-right' }, [
            el('div', { class: 'barcode-rect' }, [ el('div', { class: 'barcode' }, ['|||| ||| || ||||| ||| | ||| ||||']) ]),
            el('div', { class: 'right-info' }, [
              el('div', { class: 'label small' }, ['Passenger']),
              el('div', { class: 'bigname white' }, [passengerName]),
              el('div', { class: 'divider' }),
              el('div', { class: 'grid-row values white' }, [ el('div', {}, [fmtTime(boardingTime)]), el('div', {}, [gate]), el('div', {}, [flightNo]) ]),
              el('div', { class: 'divider' }),
              el('div', { class: 'grid-row values white' }, [ el('div', {}, [finfo?.origin || origin || '---']), el('div', {}, [finfo?.destination || dest || '---']) ])
            ])
          ])
        ]);
        passesContainer.append(single);
      }

      const actions = el('div', { style: 'margin-top:.75rem; display:flex; gap:.5rem; align-items:center;' }, [
        el('button', { class: 'btn', id: 'printBtn' }, ['Imprimir tickets']),
        el('button', { class: 'btn outline', id: 'downloadBtn' }, ['Descargar (guardar como PDF)']),
        el('a', { class: 'btn', href: '#/profile' }, ['Ver mis tickets'])
      ]);

      modal.append(header, infoRow, passesContainer, actions);
      document.body.append(overlay, modal);

      const printBtn = actions.querySelector('#printBtn') as HTMLButtonElement;
      const dlBtn = actions.querySelector('#downloadBtn') as HTMLButtonElement;
      printBtn.addEventListener('click', () => {
        const elBP = document.getElementById('boarding-pass-list');
        if (!elBP) return;
        const w = window.open('', '_blank', 'width=900,height=700');
        if (!w) { alert('No se pudo abrir la ventana de impresión'); return; }
        const styles = `body{font-family:Arial,Helvetica,sans-serif;padding:20px;} .bp-ticket-wrap{border-radius:6px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;border:1px solid #e5e7eb;}`;
        w.document.write('<html><head><title>Boarding passes</title><style>' + styles + '</style></head><body>');
        w.document.write(elBP.outerHTML);
        w.document.write('</body></html>');
        w.document.close(); w.focus(); setTimeout(() => { w.print(); }, 300);
      });
      dlBtn.addEventListener('click', () => {
        const elBP = document.getElementById('boarding-pass-list'); if (!elBP) return;
        const w = window.open('', '_blank', 'width=900,height=700'); if (!w) { alert('No se pudo abrir la ventana'); return; }
        const styles = `body{font-family:Arial,Helvetica,sans-serif;padding:20px;} .bp-ticket-wrap{border-radius:6px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;border:1px solid #e5e7eb;}`;
        w.document.write('<html><head><title>Boarding passes</title><style>' + styles + '</style></head><body>');
        w.document.write(elBP.outerHTML);
        w.document.write('</body></html>');
        w.document.close(); w.focus();
      });

      setTimeout(() => { overlay.classList.add('show'); modal.classList.add('show'); }, 0);
    }

    async function triggerCancel(id: number) {
      const ok = window.confirm('¿Confirmas cancelar y solicitar devolución?'); if (!ok) return;
      try { const resp: any = await api.cancelReservation(id, 'Solicitud desde Perfil'); notify.success(`Devolución aprobada: $${Number(resp.refunded || 0).toFixed(2)}`); await loadMine(); resBox.innerHTML = ''; (resBox as HTMLElement).style.display = 'none'; }
      catch (e: any) { notify.error(e.message || 'No se pudo cancelar'); }
    }

    await loadMine();
  }

  async function renderAccount() {
    content.innerHTML = '';
    const prof = await api.getProfile();
    const email = el('input', { class: 'input', value: prof?.user?.email || me.user.email || '' }) as HTMLInputElement;
  const current = el('input', { class: 'input', type: 'password', placeholder: 'Contraseña actual' }) as HTMLInputElement;
  const pass = el('input', { class: 'input', type: 'password', placeholder: 'Nueva contraseña' }) as HTMLInputElement;
  // confirm password removed per request
    const actions = el('div', { style: 'display:flex; gap:.5rem; margin-top:.75rem;' });
    const save = el('button', { class: 'btn outline' }, ['Guardar']);
    const cancel = el('button', { class: 'btn outline' }, ['Cancelar']);
    save.addEventListener('click', async () => {
      const e = (email.value || '').trim();
  const p = (pass.value || '').trim();
  if (!e) { notify.error('El email no puede estar vacío'); return; }
  if (p && p.length < 8) { notify.error('La contraseña debe tener al menos 8 caracteres'); return; }
  // no confirm password check (single new password field)
  const changing = (e !== (prof?.user?.email || me.user.email || '')) || Boolean(p);
  if (changing && !(current.value || '').trim()) { notify.error('La contraseña actual es requerida para realizar cambios'); return; }
      try {
  const body: any = { email: e };
  if (p) body.password = p;
  if (changing) body.current_password = (current.value || '').trim();
        const resp: any = await api.updateProfile(body);
        notify.success('Cuenta actualizada');
        // refresh displayed values
        email.value = resp?.user?.email || e;
  pass.value = '';
      } catch (err: any) {
        notify.error(err.message || 'No se pudo actualizar la cuenta');
      }
    });
    cancel.addEventListener('click', () => { email.value = prof?.user?.email || me.user.email || ''; current.value=''; pass.value = ''; });
    actions.append(save, cancel);
    content.append(
      el('h3', { class: 'section-title' }, ['Configuración de cuenta']),
      el('div', { class: 'grid cols-2' }, [
        el('div', {}, [el('label', { class: 'label' }, ['Email']), email]),
        el('div', {}, [el('label', { class: 'label' }, ['Contraseña']), pass]),
        el('div', {}, [el('label', { class: 'label' }, ['Contraseña actual']), current])
      ]),
      actions,
      el('div', { class: 'help', style: 'margin-top:.5rem;' }, ['Para cambiar el email o la contraseña se solicitará la contraseña actual.'])
    );
  }

  async function setActive(k: TabKey) {
    active = k; highlight();
    if (active === 'personal') await renderPersonal();
    else if (active === 'trips') await renderTrips();
    else await renderAccount();
  }

  await setActive('personal');
  return layout;
}
