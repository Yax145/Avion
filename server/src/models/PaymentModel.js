import { pool } from '../config/db.js';

export async function payReservation({ user_id, reservation_id, method = 'tarjeta', card_last4 = '0000' }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // verify reservation ownership and status
    const { rows: rRows } = await client.query(
      `SELECT user_id, status FROM travel.reservations WHERE id=$1 FOR UPDATE`,
      [reservation_id]
    );
    if (!rRows[0]) {
      const err = new Error('Reserva no existe');
      err.status = 404; throw err;
    }
    if (String(rRows[0].user_id) !== String(user_id)) {
      const err = new Error('No autorizado para pagar esta reserva');
      err.status = 403; throw err;
    }
    if (rRows[0].status === 'confirmada') {
      const err = new Error('La reserva ya está confirmada');
      err.status = 409; throw err;
    }

    const { rows: totals } = await client.query(
      `SELECT (items_total + extras_total) AS total FROM travel.v_reservation_total WHERE reservation_id=$1`,
      [reservation_id]
    );
    const total = Number(totals[0]?.total || 0);
    if (total <= 0) {
      const err = new Error('Total inválido para pago');
      err.status = 400; throw err;
    }

    const { rows: pRows } = await client.query(
      `INSERT INTO travel.payments(user_id, reservation_id, amount, method, status, auth_code, currency)
       VALUES ($1,$2,$3,$4,'capturado',substr(md5(random()::text),1,8),'EUR')
       RETURNING id, auth_code`,
      [user_id, reservation_id, total, method]
    );
    const payment_id = pRows[0].id;

    const { rows: tRows } = await client.query(
      `INSERT INTO travel.tickets(reservation_id,payment_id,ticket_number)
       VALUES ($1,$2, CONCAT('ETKT-', encode(gen_random_bytes(6),'hex')))
       RETURNING ticket_number`,
      [reservation_id, payment_id]
    );

    await client.query(
      `UPDATE travel.reservations SET status='confirmada' WHERE id=$1`,
      [reservation_id]
    );

    await client.query('COMMIT');
    return { payment_id, amount: total, auth_code: pRows[0].auth_code, ticket_number: tRows[0].ticket_number };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}