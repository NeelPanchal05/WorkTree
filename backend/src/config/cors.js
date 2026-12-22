import { env } from './env.js';

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => `https://${host}`);

const allowedOrigins = [
  ...env.clientUrl.split(',').map((origin) => origin.trim()).filter(Boolean),
  ...vercelOrigins,
];

const isVercelPreviewOrAlias = (origin) => {
  if (!process.env.VERCEL) return false;
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === 'https:' && hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
};

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser tools (curl/Postman), whitelisted origins, or Vercel *.vercel.app origins
    if (!origin || allowedOrigins.includes(origin) || isVercelPreviewOrAlias(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true, // Required for HTTP-only JWT cookies
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};