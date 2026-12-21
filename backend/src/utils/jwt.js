import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const parseDurationToMs = (duration) => {
  const match = /^(\d+)([smhd])$/.exec(String(duration).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000; // Default 7 days

  const value = Number(match[1]);
  const unitMs = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * unitMs[match[2]];
};

export const signToken = (payload) =>
  jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

export const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'none' : 'lax',
  maxAge: parseDurationToMs(env.jwtExpiresIn),
  path: '/',
});

export const setAuthCookie = (res, user) => {
  const token = signToken({ userId: user._id.toString(), role: user.role });
  res.cookie(env.jwtCookieName, token, getCookieOptions());
  return token;
};

export const clearAuthCookie = (res) => {
  res.clearCookie(env.jwtCookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });
};