import dotenv from 'dotenv';

dotenv.config();

const requiredInProduction = ['DATABASE_URL', 'JWT_SECRET', 'CORS_ORIGIN'];

if (process.env.NODE_ENV === 'production') {
  for (const key of requiredInProduction) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable in production: ${key}`);
    }
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://joineazy:joineazy_dev_password@localhost:5433/joineazy_db',
  dbSsl: process.env.DB_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_insecure_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  adminName: process.env.ADMIN_NAME || 'Dr. Meera Nair',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@joineazy.edu').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
  professorInviteCode: process.env.PROFESSOR_INVITE_CODE || 'JOINEAZY-FACULTY-2026',
  seedDemoData: process.env.SEED_DEMO_DATA === 'true',
};
