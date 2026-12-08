import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import logger from './middleware/logger.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/auth.js';
import hubRoutes from './routes/hubs.js';
import parcelRoutes from './routes/parcels.js';
import adminRoutes from './routes/admin.js';

import { registerSmsListener } from './events/smsListener.js';
import { registerEventLog } from './events/eventLog.js';

const app = express();
registerSmsListener();
registerEventLog();

// ---- middleware pipeline (order matters) ------------------------------
app.use(helmet());                      // security headers
app.use(cors({
  origin: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173').split(','),
}));
app.use(express.json({ limit: '10kb' })); // body parsing + payload cap
app.use(rateLimit({
  windowMs: 60_000,
  limit: 120,                          // 120 requests/minute/IP
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many requests — slow down.' },
}));
app.use(logger);                      // request/response trace

// ---- routes -----------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/hubs', hubRoutes);
app.use('/api/parcels', parcelRoutes);
app.use('/api', adminRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// ---- error handling ---------------------------------------------------
app.use(notFound);
app.use(errorHandler);

// ---- start ------------------------------------------------------------
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/swiftparcel';

mongoose.set('strictQuery', true);

try {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  console.log('[db] connected');
} catch (err) {
  console.error('[db] could not connect to MongoDB at', MONGO_URI);
  console.error('     Start MongoDB first (mongod or Docker), then re-run: npm run dev');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`[api] Swift Parcel backend listening on http://localhost:${PORT}`);
});
