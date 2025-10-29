import { body, validationResult, param } from 'express-validator';
import { createReservation, getReservation, getReservationByCode, addExtras, cancelAndRefund, listReservationsByUser } from '../models/ReservationModel.js';

export const validateCreateReservation = [
  body('passengers').optional().isArray({ min: 1 }),
  body('passengers.*.first_name').optional().isString().trim().notEmpty(),
  body('passengers.*.last_name').optional().isString().trim().notEmpty(),
  body('passengers.*.dob').optional().isISO8601(),
  body('passengers.*.document_type').optional().isString(),
  body('passengers.*.document_number').optional().isString(),
  body('items').isArray({ min: 1 }),
  body('items.*.flight_id').isInt({ min: 1 }),
  body('items.*.seats').isArray({ min: 1 }),
  body('items.*.seats.*.seat_no').isString(),
  body('items.*.seats.*.tier').isIn(['Premium', 'Classic', 'Basic']),
  body('items.*.seats.*.passenger_index').optional().isInt({ min: 0 })
];

export async function create(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const result = await createReservation({ user_id: req.session.user.id, passengers: req.body.passengers, items: req.body.items });
    res.status(201).json(result);
  } catch (e) {
    res.status(409).json({ error: e.message });
  }
}

export async function read(req, res) {
  const r = await getReservation(req.params.id);
  if (!r) return res.status(404).json({ error: 'Reserva no encontrada' });
  if (req.session.user.role !== 'admin' && r.user_id !== req.session.user.id) {
    return res.status(403).json({ error: 'Sin permiso' });
  }
  res.json(r);
}

export async function readByCode(req, res) {
  const r = await getReservationByCode(req.params.code);
  if (!r) return res.status(404).json({ error: 'Reserva no encontrada' });
  if (req.session.user.role !== 'admin' && r.user_id !== req.session.user.id) {
    return res.status(403).json({ error: 'Sin permiso' });
  }
  res.json(r);
}

export const validateExtras = [
  body('extras').isArray({ min: 1 }),
  body('extras.*.extra_code').isIn(['seat', 'bag', 'ins', 'sport', 'fare_light', 'fare_standard', 'fare_full', 'fare_biz']),
  body('extras.*.quantity').optional().isInt({ min: 1 }),
  body('extras.*.unit_price').isFloat({ min: 0 })
];

export async function addExtrasController(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  await addExtras(Number(req.params.id), req.body.extras);
  res.status(201).json({ ok: true });
}

export const validateCancel = [
  param('id').isInt({ min: 1 })
];

export async function cancelReservationController(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const result = await cancelAndRefund({ reservation_id: Number(req.params.id), user_id: req.session.user.id, reason: req.body?.reason || 'Solicitud de cliente' });
    res.json({ ok: true, ...result });
  } catch (e) {
    const code = e.status || 400;
    res.status(code).json({ error: e.message });
  }
}

export async function listMine(req, res) {
  const items = await listReservationsByUser(req.session.user.id);
  res.json({ reservations: items });
}