import { el } from '../utils/dom';
import { Steps } from '../utils/steps';
import { api } from '../services/api';

export async function ConfirmationView() {
        const wrap = el('div');
        const title = el('h2', { class: 'section-title' }, ['Confirmación']);
        const steps = Steps('confirm');
        const body = el('div');
        wrap.append(title, steps, body);

        const last = (() => { try { return JSON.parse(sessionStorage.getItem('lastPayment') || 'null'); } catch { return null; } })();

        if (!last) {
                body.append(el('div', { class: 'card', style: 'background:#f8fafc; border-color:#e2e8f0;' }, [
                        el('p', {}, ['No hay información de pago reciente.']),
                        el('a', { class: 'btn', href: '#/' }, ['Ir al inicio'])
                ]));
                return wrap;
        }

        // Optional: get current user to show passenger name
        let passenger = 'Pasajero';
        try { const me = await api.me(); passenger = me?.user?.name || me?.user?.email || passenger; } catch {}

        // Success animation container
        const animWrap = el('div', { style: 'text-align:center; margin:1rem 0;' }, [
            el('div', { class: 'confirm-anim' }, [ el('div', { class: 'check' }, ['✔']) ])
        ]);
        body.append(animWrap);

        // show animation then replace with details
        setTimeout(() => {
            animWrap.remove();

            const successBox = el('div', { class: 'card', style: 'background:#dcfce7; border-color:#bbf7d0;' }, [
                    el('p', {}, [last.method === 'tarjeta' ? 'Pago aprobado ✔️' : 'Transferencia registrada 🕓']),
                    (last.auth_code ? el('p', {}, ['Auth code: ', el('strong', {}, [String(last.auth_code)])]) : el('span')),
                    (last.ticket_number ? el('p', {}, ['Ticket: ', el('strong', {}, [String(last.ticket_number)])]) : el('span')),
                    el('p', {}, ['Reserva: ', el('strong', {}, [String(last.reservation_id || '-')])])
            ]);

                    // Fetch reservation details to build detailed boarding pass(es)
                    (async () => {
                        try {
                            const reservationId = Number(last.reservation_id || 0);
                            const res = reservationId ? await api.getReservation(reservationId) : null;
                            // Build passes for each seat in reservation
                            const passesContainer = el('div', { id: 'boarding-pass-list', style: 'display:flex; flex-direction:column; gap:.8rem;' });
                            const items = res?.items || [{ flight_id: last.flight_id, seat_no: last.seat || '-', tier: '-' }];
                            for (const it of items) {
                                // fetch flight info if possible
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

                                // helper formatters
                                const fmtDate = (ts: any) => {
                                    try {
                                        const d = ts ? new Date(ts) : new Date();
                                        const dd = String(d.getDate()).padStart(2, '0');
                                        const mm = String(d.getMonth() + 1).padStart(2, '0');
                                        const yyyy = d.getFullYear();
                                        return `${dd}.${mm}.${yyyy}`;
                                    } catch { return String(ts || ''); }
                                };
                                const fmtTime = (ts: any) => {
                                    try { const d = ts ? new Date(ts) : new Date(); return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch { return ts || ''; }
                                };

                                const depDate = finfo?.dep_ts || it.dep_ts || it.date;
                                const boardingTime = finfo?.dep_ts || finfo?.dep_time || it.time || depDate;

                                const ticketId = `bp-${String(it.seat_no || Math.random().toString(36).slice(2,7))}`;
                                const single = el('div', { class: 'bp-ticket-wrap', id: ticketId }, [
                                    // left rounded vertical stub with small barcode numbers (visual)
                                    el('div', { class: 'ticket-edge' }, [ el('div', { class: 'edge-bars' }, String(last.ticket_number || '').split('').map(ch => el('span', {}, [ch])) ) ]),
                                    // main left panel
                                    el('div', { class: 'ticket-left' }, [
                                        el('div', { class: 't-left-inner' }, [
                                            el('div', { class: 'label small' }, ['Passenger']),
                                            el('div', { class: 'bigname' }, [passenger]),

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

                                    // middle column with class and plane
                                    el('div', { class: 'ticket-middle' }, [
                                        el('div', { class: 'class-title' }, [ (it.tier || finfo?.cabin || 'CLASS').toUpperCase() ]),
                                        el('div', { class: 'plane-ico' }, ['✈']),
                                        el('p', { class: 'note' }, ['Please watch the departure board for the boarding & gate update. Boarding ends 15 min before departure.'])
                                    ]),

                                    // right colored stub with barcode and summary
                                    el('div', { class: 'ticket-right' }, [
                                        el('div', { class: 'barcode-rect' }, [ el('div', { class: 'barcode' }, ['|||| ||| || ||||| ||| | ||| ||||']) ]),
                                        el('div', { class: 'right-info' }, [
                                            el('div', { class: 'label small' }, ['Passenger']),
                                            el('div', { class: 'bigname white' }, [passenger]),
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

                            body.append(successBox, passesContainer, actions);

                            const printBtn = actions.querySelector('#printBtn') as HTMLButtonElement;
                            const dlBtn = actions.querySelector('#downloadBtn') as HTMLButtonElement;
                            printBtn.addEventListener('click', () => {
                                const elBP = document.getElementById('boarding-pass-list');
                                if (!elBP) return;
                                const w = window.open('', '_blank', 'width=900,height=700');
                                if (!w) { alert('No se pudo abrir la ventana de impresión'); return; }
                                const styles = `body{font-family:Arial,Helvetica,sans-serif;padding:20px;} .bp-card{border-radius:6px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;border:1px solid #e5e7eb;} .bp-left{flex:1;} .bp-right{width:180px;display:flex;flex-direction:column;align-items:flex-end;}`;
                                w.document.write('<html><head><title>Boarding passes</title><style>' + styles + '</style></head><body>');
                                w.document.write(elBP.outerHTML);
                                w.document.write('</body></html>');
                                w.document.close(); w.focus(); setTimeout(() => { w.print(); }, 300);
                            });
                            dlBtn.addEventListener('click', () => {
                                const elBP = document.getElementById('boarding-pass-list'); if (!elBP) return;
                                const w = window.open('', '_blank', 'width=900,height=700'); if (!w) { alert('No se pudo abrir la ventana'); return; }
                                const styles = `body{font-family:Arial,Helvetica,sans-serif;padding:20px;} .bp-card{border-radius:6px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;border:1px solid #e5e7eb;} .bp-left{flex:1;} .bp-right{width:180px;display:flex;flex-direction:column;align-items:flex-end;}`;
                                w.document.write('<html><head><title>Boarding passes</title><style>' + styles + '</style></head><body>');
                                w.document.write(elBP.outerHTML);
                                w.document.write('</body></html>');
                                w.document.close(); w.focus();
                            });

                        } catch (err) {
                            // fallback: still remove lastPayment
                        } finally {
                            sessionStorage.removeItem('lastPayment');
                        }
                    })();
        }, 900);

        return wrap;
}
