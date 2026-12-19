import dotenv from 'dotenv';

dotenv.config();
if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || /change_me|dev_secret/i.test(process.env.JWT_SECRET))) throw new Error('Set a cryptographically random JWT_SECRET (32+ characters) in production');

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/leetshield',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_in_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  extensionId: process.env.EXTENSION_ID || '',
  trustProxyHops: process.env.TRUST_PROXY_HOPS === '1' ? 1 : false as const,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};
