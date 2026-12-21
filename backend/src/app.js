import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { testConnection } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import assignmentRoutes from './routes/assignmentRoutes.js';
import submissionRoutes from './routes/submissionRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';

const app = express();

// Security headers (prevents several common browser-level attacks)
app.use(helmet());

// Strict CORS allowlist based on CORS_ORIGIN environment variable
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server tools (curl, Postman, health checks) with no Origin header
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
    },
    credentials: true,
  })
);

// HTTP request logging (concise in production, readable in development)
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Parse JSON payloads with a safe size limit
app.use(express.json({ limit: '1mb' }));

// Health check endpoint (verifies both API server AND live PostgreSQL connection)
app.get('/api/health', async (_req, res, next) => {
  try {
    const dbStatus = await testConnection();
    res.status(200).json({
      success: true,
      service: 'joineazy-api',
      environment: env.nodeEnv,
      database: {
        connected: true,
        name: dbStatus.database,
        time: dbStatus.now,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Mount feature API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 and centralized error handlers (always register last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
