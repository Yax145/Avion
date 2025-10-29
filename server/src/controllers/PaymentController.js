import { body, validationResult } from 'express-validator';
import { payReservation } from '../models/PaymentModel.js';

export const validatePayment = [
  body('reservation_id').isInt({ min: 1 }),
  body('method').optional().isIn(['tarjeta', 'transferencia'])
];

export async function pay(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const { reservation_id, method } = req.body;
  const result = await payReservation({ user_id: req.session.user.id, reservation_id, method });
  res.status(201).json(result);
}