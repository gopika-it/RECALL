import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { getProfileStats } from '../services/progress/progressService.js';
import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!name || !email || password.length < 6) {
    throw new AppError(400, 'INVALID_INPUT', 'Name, email, and a password of at least 6 characters are required');
  }
  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount) {
    throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const created = await query<{ id: string; name: string; email: string }>(
    `INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING id, name, email`,
    [name, email, passwordHash]
  );
  const user = created.rows[0];
  const token = signToken(user);
  return ok(res, { token, user }, 'Account created', 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const found = await query<{ id: string; name: string; email: string; password_hash: string }>(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1',
    [email]
  );
  if (!found.rowCount) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  const user = found.rows[0];
  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
  const token = signToken({ id: user.id, name: user.name, email: user.email });
  return ok(res, { token, user: { id: user.id, name: user.name, email: user.email } }, 'Signed in');
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const stats = await getProfileStats(req.user!.id);
  return ok(res, stats, 'Profile loaded');
});

const defaultPreferences = {
  dailyStudyTarget: '15 min',
  spacedRepetitionAlgorithm: 'SuperMemo SM-2 (Optimized)',
  memoryDecayAlerts: true,
  instantQuizExplanations: true,
} as const;

const preferenceOptions = {
  dailyStudyTarget: ['10 min', '15 min', '30 min'],
  spacedRepetitionAlgorithm: [
    'SuperMemo SM-2 (Optimized)',
    'Ebbinghaus Exponential Decay',
    'Leitner Box System',
  ],
} as const;

type PreferenceKey = keyof typeof defaultPreferences;

function parsePreferences(value: unknown) {
  const parsed = typeof value === 'string' ? JSON.parse(value) : value;
  const stored = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
    ? parsed as Record<string, unknown>
    : {};
  return { ...defaultPreferences, ...stored };
}

export const getPreferences = asyncHandler(async (req: Request, res: Response) => {
  const result = await query<{ preferences: unknown }>(
    'SELECT preferences FROM users WHERE id = $1',
    [req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User account was not found');
  return ok(res, parsePreferences(result.rows[0].preferences), 'Preferences loaded');
});

export const updatePreferences = asyncHandler(async (req: Request, res: Response) => {
  const updates = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body as Record<string, unknown>
    : {};
  const allowedKeys = Object.keys(defaultPreferences);
  const keys = Object.keys(updates || {});
  if (!keys.length || keys.some((key) => !allowedKeys.includes(key))) {
    throw new AppError(400, 'INVALID_PREFERENCES', 'Provide one or more valid learning preference values');
  }

  for (const key of keys as PreferenceKey[]) {
    const value = updates[key];
    if (key in preferenceOptions) {
      const options = preferenceOptions[key as keyof typeof preferenceOptions] as readonly string[];
      if (typeof value !== 'string' || !options.includes(value)) {
        throw new AppError(400, 'INVALID_PREFERENCES', `Invalid value for ${key}`);
      }
    } else if (typeof value !== 'boolean') {
      throw new AppError(400, 'INVALID_PREFERENCES', `Invalid value for ${key}`);
    }
  }

  const result = await query<{ preferences: unknown }>(
    `UPDATE users SET preferences = preferences || $2::jsonb, updated_at = NOW()
     WHERE id = $1 RETURNING preferences`,
    [req.user!.id, JSON.stringify(updates)]
  );
  if (!result.rowCount) throw new AppError(404, 'USER_NOT_FOUND', 'User account was not found');
  return ok(res, parsePreferences(result.rows[0].preferences), 'Preferences saved');
});
