import { pool } from '../config/db.js';

export async function createReservation({ user_id, passengers = [], items }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: rRows } = await client.query(
      `INSERT INTO travel.reservations(user_id,status) VALUES ($1,'pendiente') RETURNING id, code`,
      [user_id]
    );
    const reservation_id = rRows[0].id;
    const code = rRows[0].code;

    // Insert passengers and link to reservation
    // If no passengers provided, default to one based on user profile
    let paxList = passengers;
    if (!paxList || paxList.length === 0) {
      const { rows: uRows } = await client.query(`SELECT first_name, last_name FROM core.users WHERE id=$1`, [user_id]);
      const first_name = uRows[0]?.first_name || 'Pasajero';
      const last_name = uRows[0]?.last_name || 'Titular';
      paxList = [{ first_name, last_name }];
    }

    const rpIds = [];
    for (const p of paxList) {
      const { rows: pRows } = await client.query(
        `INSERT INTO travel.passengers(user_id, first_name, last_name, dob, document_type, document_number)
         VALUES ($1,$2,$3,$4,$5,$6)
         RETURNING id`,
        [user_id || null, p.first_name, p.last_name, p.dob || null, p.document_type || null, p.document_number || null]
      );
      const passenger_id = pRows[0].id;
      const { rows: rpRows } = await client.query(
        `INSERT INTO travel.reservation_passengers(reservation_id, passenger_id)
         VALUES ($1,$2)
         RETURNING id`,
        [reservation_id, passenger_id]
      );
      rpIds.push(rpRows[0].id);
    }

    for (const it of items) {
      for (const seat of it.seats) {
        const pidx = (seat.passenger_index == null) ? 0 : seat.passenger_index;
        if (pidx < 0 || pidx >= rpIds.length) { throw new Error('Asiento sin passenger_index válido'); }

        // Reserve seat and obtain seat id atomically
        const { rows: seatRows } = await client.query(
          `UPDATE travel.flight_seats
              SET is_reserved=true
            WHERE id = (
              SELECT id FROM travel.flight_seats
               WHERE flight_id=$1 AND seat_no=$2 AND is_reserved=false
               FOR UPDATE SKIP LOCKED
               LIMIT 1
            )
          RETURNING id`,
          [it.flight_id, seat.seat_no]
        );
        if (!seatRows[0]) throw new Error(`Asiento ${seat.seat_no} ya ocupado`);
        const flight_seat_id = seatRows[0].id;

        const { rows: priceRows } = await client.query(
          `SELECT base_fare FROM travel.flights WHERE id=$1`,
          [it.flight_id]
        );
        const base = Number(priceRows[0].base_fare);
        const tier = seat.tier || 'Classic';
        const fare = tier === 'Premium' ? base * 1.5 : (tier === 'Basic' ? base * 0.85 : base);

        await client.query(
          `INSERT INTO travel.reservation_items(reservation_id,flight_id,seat_no,fare,tier,flight_seat_id,reservation_passenger_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [reservation_id, it.flight_id, seat.seat_no, fare, tier, flight_seat_id, rpIds[pidx]]
        );
      }
    }

    await client.query('COMMIT');
    return { reservation_id, code };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function getReservation(id) {
  const { rows: r } = await pool.query(`SELECT * FROM travel.reservations WHERE id=$1`, [id]);
  if (!r[0]) return null;

  const { rows: items } = await pool.query(
    `SELECT flight_id, seat_no, fare, tier FROM travel.reservation_items WHERE reservation_id=$1`,
    [id]
  );
  const { rows: totals } = await pool.query(
    `SELECT * FROM travel.v_reservation_total WHERE reservation_id=$1`,
    [id]
  );
  return { ...r[0], items, totals: totals[0] };
}

export async function getReservationByCode(code) {
  const { rows: r } = await pool.query(`SELECT * FROM travel.reservations WHERE code=$1`, [code]);
  if (!r[0]) return null;

  const id = r[0].id;
  const { rows: items } = await pool.query(
    `SELECT flight_id, seat_no, fare, tier FROM travel.reservation_items WHERE reservation_id=$1`,
    [id]
  );
  const { rows: totals } = await pool.query(
    `SELECT * FROM travel.v_reservation_total WHERE reservation_id=$1`,
    [id]
  );
  return { ...r[0], items, totals: totals[0] };
}

export async function addExtras(reservation_id, extras) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const ex of extras) {
      await client.query(
        `INSERT INTO travel.reservation_extras(reservation_id,extra_code,quantity,unit_price)
         VALUES ($1,$2,$3,$4)`,
        [reservation_id, ex.extra_code, ex.quantity || 1, ex.unit_price]
      );
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function cancelAndRefund({ reservation_id, user_id, reason = 'Solicitud de cliente' }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock reservation and verify ownership/status
    const { rows: rRows } = await client.query(
      `SELECT user_id, status FROM travel.reservations WHERE id=$1 FOR UPDATE`,
      [reservation_id]
    );
    if (!rRows[0]) { const err = new Error('Reserva no encontrada'); err.status = 404; throw err; }
    if (String(rRows[0].user_id) !== String(user_id)) { const err = new Error('Sin permiso'); err.status = 403; throw err; }
    if (rRows[0].status === 'cancelada') { const err = new Error('La reserva ya está cancelada'); err.status = 409; throw err; }

    // Política: permitir devolución solo si la tarifa es Standard/Full/Premium Business
    const { rows: fareRows } = await client.query(
      `SELECT 1 FROM travel.reservation_extras
       WHERE reservation_id=$1 AND extra_code IN ('fare_standard','fare_full','fare_biz')
       LIMIT 1`,
      [reservation_id]
    );
    if (!fareRows[0]) { const err = new Error('La tarifa Light no permite devolución'); err.status = 422; throw err; }

    // (Opcional) Bloqueo si el vuelo ya partió: usa el primer vuelo
    const { rows: timeRows } = await client.query(
      `SELECT MIN(f.departure_time) AS dep
       FROM travel.reservation_items ri JOIN travel.flights f ON f.id=ri.flight_id
       WHERE ri.reservation_id=$1`,
      [reservation_id]
    );
    const dep = timeRows[0]?.dep ? new Date(timeRows[0].dep) : null;
    if (dep && dep <= new Date()) { const err = new Error('No es posible devolver después de la salida'); err.status = 422; throw err; }

    // Total a reembolsar
    const { rows: totRows } = await client.query(
      `SELECT (items_total + extras_total) AS total
       FROM travel.v_reservation_total WHERE reservation_id=$1`,
      [reservation_id]
    );
    const amount = Number(totRows[0]?.total || 0);
    if (amount <= 0) { const err = new Error('Monto inválido para devolución'); err.status = 400; throw err; }

    // Crear registro de devolución
    await client.query(
      `INSERT INTO travel.refunds(reservation_id, amount, status, reason)
       VALUES ($1,$2,'aprobado',$3)`,
      [reservation_id, amount, reason]
    );

    // Liberar asientos
    await client.query(
      `UPDATE travel.flight_seats fs
         SET is_reserved=false
       WHERE fs.id IN (
         SELECT flight_seat_id FROM travel.reservation_items WHERE reservation_id=$1 AND flight_seat_id IS NOT NULL
       )`,
      [reservation_id]
    );

    // Marcar reserva como cancelada
    await client.query(`UPDATE travel.reservations SET status='cancelada' WHERE id=$1`, [reservation_id]);

    await client.query('COMMIT');
    return { refunded: amount };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function listReservationsByUser(user_id) {
  const { rows } = await pool.query(
    `SELECT r.id, r.status, r.created_at,
            COALESCE(t.items_total,0) AS items_total,
            COALESCE(t.extras_total,0) AS extras_total
       FROM travel.reservations r
       LEFT JOIN travel.v_reservation_total t ON t.reservation_id=r.id
      WHERE r.user_id=$1
      ORDER BY r.created_at DESC
      LIMIT 100`,
    [user_id]
  );
  return rows;
}