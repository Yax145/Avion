import { body, validationResult } from 'express-validator';
import { createUser, validateUserPassword, findUserByEmail } from '../models/UserModel.js';

export const validateRegister = [
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 8 }).withMessage('Mínimo 8 caracteres'),
  body('first_name').notEmpty(),
  body('last_name').notEmpty(),
  body('phone').notEmpty()
];

export async function register(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const { email, password, first_name, last_name, phone } = req.body;

  const exists = await findUserByEmail(email);
  if (exists) return res.status(409).json({ error: 'Email ya registrado' });

  const user = await createUser({ email, password, first_name, last_name, phone, role: 'cliente' });
  req.session.user = { id: user.id, email: user.email, role: user.role, name: user.first_name };
  res.status(201).json({ user: req.session.user });
}

export const validateLogin = [
  body('email').isEmail(),
  body('password').isString().notEmpty()
];

export async function login(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;
  const user = await validateUserPassword(email, password);
  if (!user) return res.status(401).json({ error: 'Credenciales inválidas' });

  req.session.user = { id: user.id, email: user.email, role: user.role, name: user.first_name };
  res.json({ user: req.session.user });
}

export async function logout(req, res) {
  if (!req.session) return res.json({ ok: true });
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'Error cerrando sesión' });
    res.json({ ok: true });
  });
}

export async function me(req, res) {
  res.json({ user: (req.session && req.session.user) ? req.session.user : null });
}