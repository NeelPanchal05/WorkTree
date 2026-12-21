import { env } from './env.js';

const allowedOrigins = env.clientUrl.split(',').map((origin) => origin.trim());

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser tools (curl/Postman) or whitelisted browser origins
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true, // Required for HTTP-only JWT cookies
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};