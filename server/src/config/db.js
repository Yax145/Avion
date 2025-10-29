import pg from 'pg';
import 'dotenv/config';

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

pool.on('connect', () => { console.log('Connected to PostgreSQL'); });