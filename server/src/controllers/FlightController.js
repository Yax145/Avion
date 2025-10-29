import { query, validationResult } from 'express-validator';
import { searchFlights, getFlightById, getSeatMap, listAirports, listAirlines, destinationsFor } from '../models/FlightModel.js';

// Helpers for common sanitization
const toUpperIata = (v) => (typeof v === 'string' ? v.trim().toUpperCase() : v);

export const validateSearch = [
  
  query('origin').optional({ checkFalsy: true }).isString().isLength({ min: 3, max: 3 }).bail().customSanitizer(toUpperIata),
  query('dest').optional({ checkFalsy: true }).isString().isLength({ min: 3, max: 3 }).bail().customSanitizer(toUpperIata),
  query('date').optional({ checkFalsy: true }).isISO8601({ strict: true, strictSeparator: true }),
  query('airline').optional({ checkFalsy: true }).isString().isLength({ min: 2, max: 3 }).bail().customSanitizer(toUpperIata),
  query('sort').optional({ checkFalsy: true }).isIn(['time', 'price']),
  query('direct').optional({ checkFalsy: true }).isBoolean().toBoolean(),
  query('class').optional({ checkFalsy: true }).isIn(['Premium', 'Classic', 'Basic']),
  query('page').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(),
  query('pageSize').optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt()
];

export async function search(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { origin, dest, date, airline, direct, sort, class: seatClass } = req.query;
  const page = typeof req.query.page === 'number' ? req.query.page : 1;
  const pageSize = typeof req.query.pageSize === 'number' ? req.query.pageSize : 20;

  const { rows, total } = await searchFlights({
    origin, dest, date, airline, directOnly: Boolean(direct), sort, seatClass, page, pageSize
  });
  res.json({ flights: rows, total, page, pageSize });
}

export async function info(req, res) {
  const id = Number(req.params.id);
  const f = await getFlightById(id);
  if (!f) return res.status(404).json({ error: 'Vuelo no encontrado' });
  res.json(f);
}

export async function seatmap(req, res) {
  const id = Number(req.params.id);
  const seatmap = await getSeatMap(id);
  res.json({ seats: seatmap });
}

export async function airports(_req, res) {
  const items = await listAirports();
  res.json({ airports: items });
}

export async function airlines(_req, res) {
  const items = await listAirlines();
  res.json({ airlines: items });
}

export const validateDestinations = [
  query('origin_id').optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(),
  query('origin_code').optional({ checkFalsy: true }).isString().isLength({ min: 3, max: 3 })
];

export async function destinations(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const { origin_id, origin_code } = req.query;
  const items = await destinationsFor({ origin_id, origin_code });
  res.json({ destinations: items });
}