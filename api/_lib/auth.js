import jwt from 'jsonwebtoken';
import { User } from './models.js';

export const AUTH_COOKIE = 'dcm_token';

function getJwtSecret() {
  return String(process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-env').trim();
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      username: user.username,
      feId: user.feId || null,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function isSecureRequest(req) {
  if (req.headers?.['x-forwarded-proto'] === 'https') return true;
  if (process.env.VERCEL === '1') return true;
  return false;
}

export function setAuthCookie(req, res, token) {
  const maxAge = 7 * 24 * 60 * 60; // 7 days
  const parts = [
    `${AUTH_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearAuthCookie(req, res) {
  const parts = [
    `${AUTH_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isSecureRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function sanitizeUser(u) {
  if (!u) return null;
  const obj = typeof u.toObject === 'function' ? u.toObject() : { ...u };
  delete obj.passwordHash;
  delete obj.password;
  delete obj._id;
  return obj;
}

export function getTokenPayload(req) {
  const cookies = parseCookies(req);
  const authHeader = req.headers?.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearer || cookies[AUTH_COOKIE];
  if (!token) return null;
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(req) {
  const payload = getTokenPayload(req);
  if (!payload?.sub) return null;
  try {
    const user = await User.findOne({ id: payload.sub }).lean();
    if (!user || user.status !== 'Active') return null;
    return sanitizeUser(user);
  } catch {
    return null;
  }
}
