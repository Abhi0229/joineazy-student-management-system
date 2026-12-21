import app from './app.js';
import { env } from './config/env.js';
import { pool, testConnection } from './config/db.js';

async function startServer() {
  try {
    const dbInfo = await testConnection();
    console.log(`Connected to PostgreSQL database "${dbInfo.database}"`);
  } catch (err) {
    console.error('Failed to connect to PostgreSQL on startup:', err.message);
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`Joineazy API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  // Graceful shutdown for Docker / cloud platforms
  const shutdown = async (signal) => {
    console.log(`${signal} received. Closing server and database pool...`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
