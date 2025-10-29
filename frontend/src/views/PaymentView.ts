import { el } from '../utils/dom';
import { api } from '../services/api';
import { cart, CartItem, CartPayload, ExtraSel } from '../models/cart';
import { notify } from '../utils/toast';
import { Steps } from '../utils/steps';

export async function PaymentView() {
    const root = el('div');
    const title = el('h2', { class: 'section-title' }, ['Pagar con tarjeta de crédito o débito']);
    const steps = Steps('pago');
    const body = el('div');
    root.append(title, steps, body);

    let reservationId: number | null = null;
    let payMethod: 'tarjeta' | 'transferencia' = 'tarjeta';
    const card = { number: '', name: '', expiry: '', cvv: '' };

    // Formatters & validators (copied from CartView)
    const onlyDigits = (s: string) => s.replace(/\D/g, '');
    const luhn = (num: string) => {
        const s = onlyDigits(num);
        if (s.length < 13) return false;
        let sum = 0; let dbl = false;
        for (let i = s.length - 1; i >= 0; i--) { let d = Number(s[i]); if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; }
        return sum % 10 === 0;
    };
    const validExpiry = (exp: string) => {
        const m = exp.trim().match(/^(\d{2})\/(\d{2})$/); if (!m) return false;
        let mm = Number(m[1]); let yy = Number(m[2]); if (mm < 1 || mm > 12) return false;
        const now = new Date(); const year = 2000 + yy; const lastDay = new Date(year, mm, 0);
        return lastDay >= new Date(now.getFullYear(), now.getMonth(), 1);
    };
    const validCVV = (c: string) => /^\d{3,4}$/.test(c.trim());
    const validName = (n: string) => n.trim().length >= 2;
    // Nombre no es obligatorio en este diseño
    const cardValid = () => luhn(card.number) && validExpiry(card.expiry) && validCVV(card.cvv);
    const formatCardNumberInput = (raw: string) => {
        const digits = onlyDigits(raw).slice(0, 16);
        const groups = digits.match(/.{1,4}/g) || []; return groups.join(' ');
    };
    const normalizeExpiryInput = (raw: string) => {
        let d = (raw || '').replace(/\D/g, '').slice(0, 4); if (d.length >= 1) { if (d[0] > '1') d = '0' + d; }
        if (d.length >= 2) { let mm = parseInt(d.slice(0, 2), 10); if (!mm || mm < 1) mm = 1; if (mm > 12) mm = 12; const mmStr = String(mm).padStart(2, '0'); const yy = d.slice(2); return yy ? `${mmStr}/${yy}` : mmStr; }
        return d;
    };
    const money = (n: number) => `$${n.toFixed(2)}`;
    const seatFare = (base: number, tier: 'Premium' | 'Classic' | 'Basic' | 'Full', hasFareBiz: boolean) => hasFareBiz ? base : (tier === 'Premium' ? base * 1.5 : (tier === 'Basic' ? base * 0.85 : base));

    async function ensureReservation(): Promise<number> {
        if (reservationId) return reservationId;
        const me = await api.me().catch(() => null);
        if (!me?.user) { notify.error('Debes iniciar sesión'); location.hash = '/login'; throw new Error('Auth required'); }
        const c = cart.get();
        if (!c) { notify.info('Tu carrito está vacío'); location.hash = '/cart'; throw new Error('Empty cart'); }
        const res: any = await api.createReservation(c);
        reservationId = res.reservation_id;
        const extras = (c as CartPayload).extras || [];
        if (extras.length) {
            const payloadExtras = extras.map((e: any) => ({ extra_code: e.extra_code, quantity: e.quantity, unit_price: e.unit_price }));
            await api.addExtras(reservationId as number, payloadExtras);
        }
        return reservationId as number;
    }

    async function render() {
        body.innerHTML = '';
        // Load cart and flight info for summary
        const c = cart.get();
        if (!c || !c.items || c.items.length === 0) {
            body.append(el('p', {}, ['No hay selección.']));
            return;
        }

        const items = c.items as CartItem[];
        const infos = await Promise.all(items.map(it => api.flightInfo(it.flight_id)));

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
            thead.append(el('tr', {}, [el('th', {}, ['Asiento']), el('th', {}, ['Clase']), el('th', {}, ['Tarifa'])]));
            const tbody = el('tbody');
            let sub = 0; it.seats.forEach(s => { const fare = seatFare(base, s.tier, hasFareBiz); sub += fare; tbody.append(el('tr', {}, [el('td', {}, [s.seat_no]), el('td', {}, [s.tier]), el('td', {}, [money(fare)])])); });
            table.append(thead, tbody);
            const subtotal = el('div', { style: 'text-align:right; margin-top:.5rem;' }, [el('strong', {}, ['Subtotal: ' + money(sub)])]);
            grandTotal += sub;
            const block = el('div', {}); block.append(header, table, subtotal); summaryNodes.push(block);
        });

        let extrasTotal = 0;
        if (extras.length) {
            const exTable = el('table', { class: 'table' });
            const thead = el('thead'); thead.append(el('tr', {}, [el('th', {}, ['Extra']), el('th', {}, ['Cantidad']), el('th', {}, ['Unitario']), el('th', {}, ['Subtotal'])]));
            const tbody = el('tbody');
            extras.forEach((ex: ExtraSel) => { const sub = ex.quantity * ex.unit_price; extrasTotal += sub; const name = ex.label || (ex.extra_code === 'bag' ? 'Equipaje adicional' : ex.extra_code.replace('fare_', 'Tarifa ')); tbody.append(el('tr', {}, [el('td', {}, [name]), el('td', {}, [String(ex.quantity)]), el('td', {}, [money(ex.unit_price)]), el('td', {}, [money(sub)])])); });
            exTable.append(thead, tbody);
            summaryNodes.push(el('div', { class: 'card' }, [el('h3', {}, ['Extras seleccionados']), exTable]));
        }

        summaryNodes.push(el('div', { class: 'card', style: 'text-align:right;' }, [el('span', { style: 'margin-right:.5rem;' }, ['Total estimado:']), el('strong', {}, [money(grandTotal + extrasTotal)])]));

        // Two columns: left payment form, right summary
        const grid = el('div', { class: 'grid cols-2' });
        const left = el('div', { class: 'card' });
        const right = el('div', { class: 'card' });
        grid.append(left, right);

        // Brand row + method chips (simple visual)
        const methodBar = el('div', { style: 'display:flex; gap:.5rem; align-items:center; margin-bottom:.75rem; flex-wrap:wrap;' }, [
            el('span', { class: 'label', style: 'margin:0;' }, ['Método de pago']),
            (() => { const a = el('a', { href: '#', class: 'chip' + (payMethod==='tarjeta'?' active':'') }, ['Tarjeta']) as HTMLAnchorElement; a.addEventListener('click', (e) => { e.preventDefault(); payMethod = 'tarjeta'; render(); }); return a; })(),
            (() => { const a = el('a', { href: '#', class: 'chip' + (payMethod==='transferencia'?' active':'') }, ['Transferencia']) as HTMLAnchorElement; a.addEventListener('click', (e) => { e.preventDefault(); payMethod = 'transferencia'; render(); }); return a; })(),
            el('span', { class: 'subtle', style: 'margin-left:auto;' }, ['VISA · MasterCard · Amex'])
        ]);
        left.append(methodBar);

        if (payMethod === 'tarjeta') {
            const payBtn = el('button', { class: 'btn', disabled: 'true', style: 'height:44px; width:100%; margin-top:.75rem;' }, ['Pagar ahora']);
            const updateBtn = () => { (payBtn as HTMLButtonElement).disabled = !cardValid(); };
            let mmSelRef: HTMLSelectElement | null = null;
            let yySelRef: HTMLSelectElement | null = null;
            const form = el('div', {}, [
                // Número de tarjeta
                el('div', {}, [
                    (() => { const input = el('input', { class:'input', type: 'text', placeholder: 'Número de tarjeta', inputmode: 'numeric', autocomplete: 'cc-number', maxlength: '19', value: formatCardNumberInput(card.number) }) as HTMLInputElement; const handle = () => { const formatted = formatCardNumberInput(input.value); input.value = formatted; card.number = formatted.replace(/\s+/g, ''); input.style.borderColor = luhn(card.number) ? '#d1d5db' : '#f87171'; updateBtn(); }; input.addEventListener('input', handle); input.addEventListener('paste', () => { setTimeout(handle, 0); }); return input; })()
                ]),
                // Expiration and CVV
                el('div', { style: 'display:grid; grid-template-columns: 1fr 1fr 1fr; gap:.5rem; margin-top:.5rem;' }, [
                    // Mes
                    (() => { const wrap = el('div', {}); const sel = el('select', { class:'input', id:'mm-select' }) as HTMLSelectElement; mmSelRef = sel; wrap.append(el('label', { class:'label' }, ['Mes']), sel); sel.append(el('option', { value:'' }, ['Mes'])); for (let m=1;m<=12;m++){ const mm=String(m).padStart(2,'0'); sel.append(el('option', { value:mm }, [mm])); } sel.addEventListener('change', () => { const yy = yySelRef?.value ? String(Number(yySelRef.value)%100).padStart(2,'0') : ''; const mm = sel.value; card.expiry = (mm && yy) ? `${mm}/${yy}` : ''; updateBtn(); }); return wrap; })(),
                    // Año
                    (() => { const wrap = el('div', {}); const sel = el('select', { class:'input', id:'yy-select' }) as HTMLSelectElement; yySelRef = sel; wrap.append(el('label', { class:'label' }, ['Año']), sel); sel.append(el('option', { value:'' }, ['Año'])); const now = new Date().getFullYear(); for (let y=0;y<15;y++){ sel.append(el('option', { value:String(now + y) }, [String(now + y)])); } sel.addEventListener('change', () => { const yy = sel.value ? String(Number(sel.value)%100).padStart(2,'0') : ''; const mm = mmSelRef?.value || ''; card.expiry = (mm && yy) ? `${mm}/${yy}` : ''; updateBtn(); }); return wrap; })(),
                    el('div', {}, [ el('label', { class:'label' }, ['CVV']), (() => { const input = el('input', { class:'input', type: 'password', placeholder: 'CVV', inputmode: 'numeric', autocomplete: 'cc-csc', maxlength: '4', value: card.cvv }) as HTMLInputElement; const handle = () => { const digits = (input.value || '').replace(/\D/g, '').slice(0, 4); input.value = digits; card.cvv = digits; input.style.borderColor = validCVV(card.cvv) ? '#d1d5db' : '#f87171'; updateBtn(); }; input.addEventListener('input', handle); input.addEventListener('paste', () => setTimeout(handle, 0)); return input; })() ])
                ]),
                // Split switch
                (() => { const row = el('div', { class:'switch', style:'margin-top:.5rem;' }, [ (() => { const t = el('div', { class:'toggle' }) as HTMLElement; const dot = el('div', { class:'dot' }); t.append(dot); t.addEventListener('click', () => { t.classList.toggle('active'); }); return t; })(), el('span', {}, ['Quiero dividir el pago en ', el('strong', {}, ['dos tarjetas'])]) ]); return row; })(),
                // Billing info
                el('h4', { style:'margin:1rem 0 .5rem;' }, ['Datos de facturación']),
                el('div', {}, [ (() => { const i = el('input', { class:'input', type:'email', placeholder:'Correo electrónico' }) as HTMLInputElement; i.addEventListener('input', ()=>{}); return i; })() ]),
                el('div', { style:'display:grid; grid-template-columns: 1fr; gap:.5rem; margin-top:.5rem;' }, [
                    el('div', {}, [ (() => { const i = el('input', { class:'input', placeholder:'Dirección de residencia' }) as HTMLInputElement; return i; })() ])
                ]),
                el('div', { style:'display:grid; grid-template-columns: 1fr 1fr; gap:.5rem; margin-top:.5rem;' }, [
                    el('div', {}, [ (() => { const i = el('input', { class:'input', placeholder:'Ciudad' }) as HTMLInputElement; return i; })() ]),
                    el('div', {}, [ (() => { const i = el('input', { class:'input', placeholder:'País' }) as HTMLInputElement; return i; })() ])
                ])
            ]);
            payBtn.addEventListener('click', async () => {
                if (!cardValid()) { notify.error('Datos de tarjeta inválidos'); return; }
                try {
                    const rid = await ensureReservation();
                    const pay: any = await api.pay(rid, 'tarjeta');
                    cart.clear();
                    sessionStorage.setItem('lastPayment', JSON.stringify({ method: 'tarjeta', auth_code: pay.auth_code, ticket_number: pay.ticket_number, reservation_id: rid }));
                    location.hash = '/confirmation';
                } catch (e: any) { notify.error(e.message || 'No se pudo procesar el pago'); }
            });
            left.append(form, payBtn, el('div', { class: 'help', style: 'margin-top:.5rem;' }, ['Tus datos se transmiten de forma segura.']));
        } else {
            // Transferencia
            const infoBox = el('div', { class: 'card', style: 'background:#f8fafc; border-color:#e2e8f0;' });
            left.append(
                el('div', { class: 'help', style: 'margin:.25rem 0 .5rem;' }, ['Completa el pago por transferencia. Una vez confirmada, emitiremos tu ticket.']),
                infoBox,
                (() => { const b = el('button', { class: 'btn', style: 'width:100%; margin-top:.75rem;' }, ['Confirmar transferencia']) as HTMLButtonElement; b.addEventListener('click', async () => { try { const rid = await ensureReservation(); const p: any = await api.pay(rid, 'transferencia'); cart.clear(); sessionStorage.setItem('lastPayment', JSON.stringify({ method: 'transferencia', status: p.status || 'pendiente', reservation_id: rid })); location.hash = '/confirmation'; } catch (e: any) { notify.error(e.message || 'No se pudo registrar'); } }); return b; })()
            );
            // Fill transfer reference after reservation exists
            ensureReservation().then((rid) => {
                infoBox.innerHTML = '';
                infoBox.append(
                    el('div', {}, ['Banco: ', el('strong', {}, ['AirBank'])]),
                    el('div', {}, ['Cuenta: ', el('strong', {}, ['000-123456-00'])]),
                    el('div', {}, ['Titular: ', el('strong', {}, ['AirReserve S.A.'])]),
                    el('div', {}, ['Referencia: ', el('strong', {}, ['RES-' + String(rid)])])
                );
            }).catch(() => { });
        }

        right.append(
            el('h3', {}, ['Resumen de compra']),
            ...summaryNodes,
            el('div', { style: 'display:flex; justify-content:flex-end; gap:.5rem; margin-top:.75rem;' }, [
                (() => { const back = el('a', { class: 'btn secondary', href: '#/cart' }, ['Volver al carrito']) as HTMLAnchorElement; return back; })(),
                (() => { const edit = el('a', { class: 'btn secondary', href: '#/cart' }, ['Editar extras']); return edit; })()
            ])
        );

        body.append(grid);
    }

    await render();
    return root;
}
