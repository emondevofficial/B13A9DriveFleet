import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const generatedJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || '').trim() || generatedJwtFallback,
  clientUrl: (process.env.CLIENT_URL || '').trim(),
  appUrl: (process.env.APP_URL || '').trim(),
  googleClientId: (process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || '').trim(),
  googleClientSecret: (process.env.GOOGLE_CLIENT_SECRET || '').trim(),
  cookieName: 'drivefleet_token',
};
