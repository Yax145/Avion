import { pool } from '../config/db.js';

export async function stats(_req, res) {
  // Gather basic stats: users, reservations, flights, seat occupancy
  const client = await pool.connect();
  try {
    const [{ rows: usersRows }, { rows: resRows }, { rows: flightsRows }, { rows: routesCountRows }, { rows: topAirlinesRows }, { rows: topRoutesRows }, { rows: topCustomerRows }] = await Promise.all([
      client.query(`SELECT COUNT(*) AS c FROM core.users`),
      client.query(`SELECT COUNT(*) AS c FROM travel.reservations`),
      client.query(`SELECT COUNT(*) AS c FROM travel.flights`),
  // Count distinct origin-destination pairs in a Postgres-compatible way
  client.query(`SELECT COUNT(*) AS c FROM (SELECT origin_airport_id, dest_airport_id FROM travel.flights GROUP BY origin_airport_id, dest_airport_id) AS t`),
      client.query(`SELECT al.id, al.name, al.code, COUNT(ri.*) AS cnt
                     FROM travel.reservation_items ri
                     JOIN travel.flights f ON f.id=ri.flight_id
                     JOIN travel.airlines al ON al.id=f.airline_id
                    GROUP BY al.id, al.name, al.code
                    ORDER BY cnt DESC
                    LIMIT 8`),
      client.query(`SELECT ao.code AS origin_code, ao.city AS origin_city, ad.code AS dest_code, ad.city AS dest_city, COUNT(ri.*) AS cnt
                     FROM travel.reservation_items ri
                     JOIN travel.flights f ON f.id=ri.flight_id
                     JOIN travel.airports ao ON ao.id=f.origin_airport_id
                     JOIN travel.airports ad ON ad.id=f.dest_airport_id
                    GROUP BY ao.code, ao.city, ad.code, ad.city
                    ORDER BY cnt DESC
                    LIMIT 8`),
      client.query(`SELECT u.id, u.email, u.first_name, u.last_name, COUNT(r.id) AS reservations_count
                     FROM core.users u
                     JOIN travel.reservations r ON r.user_id = u.id
                    GROUP BY u.id, u.email, u.first_name, u.last_name
                    ORDER BY reservations_count DESC
                    LIMIT 1`)
    ]);

    const users = Number(usersRows[0]?.c || 0);
    const reservations = Number(resRows[0]?.c || 0);
    const flights = Number(flightsRows[0]?.c || 0);
    const routesCount = Number(routesCountRows[0]?.c || 0);

    const topAirlines = topAirlinesRows.map(r => ({ id: r.id, name: r.name, code: r.code, count: Number(r.cnt) }));
    const topRoutes = topRoutesRows.map(r => ({ origin: `${r.origin_city} (${r.origin_code})`, dest: `${r.dest_city} (${r.dest_code})`, count: Number(r.cnt) }));
    const topCustomer = topCustomerRows[0] ? { id: topCustomerRows[0].id, email: topCustomerRows[0].email, name: `${topCustomerRows[0].first_name} ${topCustomerRows[0].last_name}`, reservations: Number(topCustomerRows[0].reservations_count) } : null;

    res.json({ users, reservations, flights, routesCount, topAirlines, topRoutes, topCustomer });
  } finally {
    client.release();
  }
}
