import { body, validationResult } from 'express-validator';
import { getUserById, updateUserProfile, findUserByEmail, validateUserPassword } from '../models/UserModel.js';

export async function getProfile(req, res) {
  const u = await getUserById(req.session.user.id);
  res.json({ user: u });
}

export const validateProfileUpdate = [
  body('first_name').optional().isString().isLength({ min: 1, max: 100 }),
  body('last_name').optional().isString().isLength({ min: 1, max: 100 }),
  body('phone').optional().isString().isLength({ min: 3, max: 30 }),
  body('email').optional().isEmail().withMessage('Email inválido').normalizeEmail(),
  body('password').optional().isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  // confirm password must match when password is present
  body('confirm_password').custom((v, { req }) => {
    if (req.body.password) {
      if (!v) throw new Error('Confirma la contraseña');
      if (v !== req.body.password) throw new Error('Las contraseñas no coinciden');
    }
    return true;
  })
  ,
  // require current_password when changing email or password
  body('current_password').custom((v, { req }) => {
    if (req.body.email || req.body.password) {
      if (!v) throw new Error('La contraseña actual es requerida para cambios de email/contraseña');
    }
    return true;
  })
];

export async function updateProfileController(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const current = await getUserById(req.session.user.id);
  // If changing email or password, verify current password first
  if (req.body.email || req.body.password) {
    const currPass = req.body.current_password;
    if (!currPass) return res.status(400).json({ message: 'La contraseña actual es requerida' });
    const valid = await validateUserPassword(current.email, currPass);
    if (!valid) return res.status(401).json({ message: 'Contraseña actual incorrecta' });
    // If email provided, ensure it's not used by another account
    if (req.body.email) {
      const existing = await findUserByEmail(req.body.email);
      if (existing && existing.id !== req.session.user.id) {
        return res.status(400).json({ message: 'El email ya está en uso por otra cuenta' });
      }
    }
  }

  const payload = {
    first_name: req.body.first_name ?? current.first_name,
    last_name: req.body.last_name ?? current.last_name,
    phone: req.body.phone ?? current.phone,
    email: req.body.email ?? current.email,
    password: req.body.password ?? null
  };
  let updated;
  try {
    updated = await updateUserProfile(req.session.user.id, payload);
  } catch (err) {
    // Handle DB unique violation or other constraint errors
    const msg = (err && err.code === '23505') ? 'El email ya está en uso' : (err && err.message) || 'Error actualizando perfil';
    return res.status(400).json({ message: msg });
  }
  // refresh session name
  if (updated) {
    req.session.user.name = updated.first_name;
    if (updated.email) req.session.user.email = updated.email;
  }
  res.json({ user: updated });
}
