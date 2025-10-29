import { pool } from '../config/db.js';

export async function findUserByEmail(email) {
  const { rows } = await pool.query(
    'SELECT id, role, email, first_name, last_name, phone, password_hash FROM core.users WHERE lower(email)=lower($1)',
    [email]
  );
  return rows[0] || null;
}

export async function createUser({ role = 'cliente', email, password, first_name, last_name, phone }) {
  const { rows } = await pool.query(
    `INSERT INTO core.users(role,email,password_hash,first_name,last_name,phone)
     VALUES ($1,$2, core.hash_password($3), $4,$5,$6)
     RETURNING id, role, email, first_name, last_name, phone`,
    [role, email, password, first_name, last_name, phone]
  );
  return rows[0];
}

export async function validateUserPassword(email, plain) {
  const { rows } = await pool.query(
    `SELECT id, role, email, first_name, last_name, phone
       FROM core.users
      WHERE lower(email)=lower($1)
        AND password_hash = crypt($2, password_hash)`,
    [email, plain]
  );
  return rows[0] || null;
}

export async function getUserById(id) {
  const { rows } = await pool.query(
    `SELECT id, role, email, first_name, last_name, phone FROM core.users WHERE id=$1::uuid`,
    [id]
  );
  return rows[0] || null;
}

export async function updateUserProfile(id, { first_name, last_name, phone, email, password } = {}) {
  // Update fields that are provided. Use CASE to avoid overwriting when undefined.
  const { rows } = await pool.query(
    `UPDATE core.users
        SET first_name = COALESCE($2, first_name),
            last_name  = COALESCE($3, last_name),
            phone      = COALESCE($4, phone),
            email      = COALESCE($5, email),
            password_hash = CASE WHEN $6 IS NOT NULL THEN core.hash_password($6) ELSE password_hash END,
            updated_at = now()
      WHERE id = $1::uuid
      RETURNING id, role, email, first_name, last_name, phone`,
    [id, first_name, last_name, phone, email, password]
  );
  return rows[0] || null;
}