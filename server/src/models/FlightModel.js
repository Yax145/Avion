import { pool } from '../config/db.js';

export async function searchFlights({ origin, dest, date, airline, directOnly, sort = 'time', seatClass, page = 1, pageSize = 20 }) {
  const params = [];
  let where = `1=1`;

  if (origin) { params.push(origin); where += ` AND ao.code = $${params.length}`; }
  if (dest) { params.push(dest); where += ` AND ad.code = $${params.length}`; }
  if (date) {
    // Sargable range filter using start/end of day to allow index usage
    const start = `${date} 00:00:00`;
    const end = `${date} 23:59:59.999`;
    params.push(start); where += ` AND f.departure_time >= $${params.length}`;
    params.push(end); where += ` AND f.departure_time <= $${params.length}`;
  }
  if (airline) { params.push(airline); where += ` AND al.code = $${params.length}`; }
  // Filter by availability for a certain class if requested
  if (seatClass) {
    params.push(seatClass);
    where += ` AND EXISTS (SELECT 1 FROM travel.flight_seats fs WHERE fs.flight_id=f.id AND fs.is_reserved=false AND fs.class=$${params.length})`;
  }

  const order = (sort === 'price') ? 'f.base_fare ASC, f.departure_time ASC' : 'f.departure_time ASC, f.base_fare ASC';
  const limit = Math.min(100, Number(pageSize) || 20);
  const offset = Math.max(0, ((Number(page) || 1) - 1) * limit);

  // Total count (robust even if page is empty)
  const countSql = `
    SELECT COUNT(*) AS c
      FROM travel.flights f
      JOIN travel.airlines al ON al.id=f.airline_id
      JOIN travel.airports ao ON ao.id=f.origin_airport_id
      JOIN travel.airports ad ON ad.id=f.dest_airport_id
     WHERE ${where}
  `;

  const dataSql = `
    SELECT f.id, al.name AS airline, al.code AS airline_code, f.flight_no,
           ao.code AS origin_code, ao.city AS origin_city,
           ad.code AS dest_code,   ad.city AS dest_city,
           f.departure_time, f.arrival_time, f.base_fare, f.status,
           seats.seats_available, seats.avail_premium, seats.avail_classic, seats.avail_basic
      FROM travel.flights f
      JOIN travel.airlines al ON al.id=f.airline_id
      JOIN travel.airports ao ON ao.id=f.origin_airport_id
      JOIN travel.airports ad ON ad.id=f.dest_airport_id
      LEFT JOIN LATERAL (
        SELECT 
          COUNT(*) FILTER (WHERE NOT fs.is_reserved)                                     AS seats_available,
          COUNT(*) FILTER (WHERE NOT fs.is_reserved AND fs.class='Premium')             AS avail_premium,
          COUNT(*) FILTER (WHERE NOT fs.is_reserved AND fs.class='Classic')             AS avail_classic,
          COUNT(*) FILTER (WHERE NOT fs.is_reserved AND fs.class='Basic')               AS avail_basic
        FROM travel.flight_seats fs
        WHERE fs.flight_id = f.id
      ) AS seats ON TRUE
     WHERE ${where}
     ORDER BY ${order}
     LIMIT ${limit}
     OFFSET ${offset}
  `;
  const [{ rows: countRows }, { rows }] = await Promise.all([
    pool.query(countSql, params),
    pool.query(dataSql, params)
  ]);
  const total = Number(countRows[0]?.c || 0);
  return { rows, total };
}

export async function getFlightById(id) {
  const { rows } = await pool.query(
    `SELECT f.id,
            al.name AS airline, al.code AS airline_code, f.flight_no,
            ao.code AS origin_code, ao.city AS origin_city,
            ad.code AS dest_code,   ad.city AS dest_city,
            to_char(f.departure_time,'YYYY-MM-DD HH24:MI') AS dep_ts,
            to_char(f.arrival_time,'YYYY-MM-DD HH24:MI')   AS arr_ts,
            f.departure_time, f.arrival_time,
            f.base_fare, f.status,
            (SELECT COUNT(*) FROM travel.v_seatmap s WHERE s.flight_id=f.id AND s.is_reserved=false) AS seats_available,
    (CASE WHEN DATE(f.departure_time)=CURRENT_DATE AND f.status='Programado'
      THEN (now() <= f.departure_time + interval '15 minutes')
      ELSE (f.status NOT IN ('Cancelado','Retrasado')) END) AS on_time
       FROM travel.flights f
       JOIN travel.airlines al ON al.id=f.airline_id
       JOIN travel.airports ao ON ao.id=f.origin_airport_id
       JOIN travel.airports ad ON ad.id=f.dest_airport_id
      WHERE f.id=$1`,
    [id]
  );
  return rows[0] || null;
}

export async function getSeatMap(flightId) {
  const { rows } = await pool.query(
    `SELECT seat_no, class, is_reserved
       FROM travel.v_seatmap
      WHERE flight_id = $1
      ORDER BY seat_no`,
    [flightId]
  );
  return rows;
}

export async function listAirports() {
  const { rows } = await pool.query(
    `SELECT id, code, city, name FROM travel.airports ORDER BY city, code`
  );
  return rows;
}

export async function listAirlines() {
  const { rows } = await pool.query(
    `SELECT id, code, name FROM travel.airlines ORDER BY name`
  );
  return rows;
}

export async function destinationsFor({ origin_id, origin_code }) {
  let oid = origin_id;
  if (!oid && origin_code) {
    const { rows } = await pool.query(`SELECT id FROM travel.airports WHERE code=$1`, [origin_code]);
    oid = rows[0]?.id;
  }
  if (!oid) return [];
  const { rows } = await pool.query(`SELECT id, code, city, name FROM travel.destinations_for($1)`, [oid]);
  return rows;
}