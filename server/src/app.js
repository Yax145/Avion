import express from 'express';
import cors from 'cors';
import session from 'express-session';
import pgSession from 'connect-pg-simple';
import { pool } from './config/db.js';
import sessionConfig from './config/session.js';
import authRoutes from './routes/auth.js';
import flightRoutes from './routes/flights.js';
import reservationRoutes from './routes/reservations.js';
import paymentRoutes from './routes/payments.js';
import profileRoutes from './routes/profile.js';
import adminRoutes from './routes/admin.js';
import { attachUser } from './middleware/user.js';
import { errorHandler } from './middleware/error.js';

const app = express();
app.use(express.json());

const corsEnv = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';
const allowedOrigins = corsEnv.split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
    origin: function(origin, callback) {
        if (!origin) return callback(null, true); // non-browser or same-origin
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

// Trust proxy if running behind one (useful when deploying behind nginx, heroku, etc.)
if (process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true') {
    app.set('trust proxy', 1);
}

const PgSession = pgSession(session);
// adjust cookie secure flag when using HTTPS origin
const sessionOpts = {
    store: new PgSession({ pool, tableName: 'session', schemaName: 'public', ttl: parseInt(process.env.SESSION_TTL_SEC || '') || 60 * 60 * 24 * 7 }),
    ...sessionConfig
};
if (allowedOrigins.some(o => (/^https:\/\//i).test(o))) {
    sessionOpts.cookie = {...sessionOpts.cookie, secure: true };
}
app.use(session(sessionOpts));

// attach user to res.locals for easier access in templates or middlewares
app.use(attachUser);

app.use('/api/auth', authRoutes);
app.use('/api/flights', flightRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// centralized error handler (should be last middleware)
app.use(errorHandler);

export default app;