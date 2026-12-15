import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env') });

function getEnv(name: string): string {
  const value = process.env[name]?.trim() || '';
  const duplicatePrefix = `${name}=`;
  return value.startsWith(duplicatePrefix) ? value.slice(duplicatePrefix.length).trim() : value;
}

const llmProvider = (process.env.LLM_PROVIDER || 'groq').toLowerCase();
const embeddingProvider = (process.env.EMBEDDING_PROVIDER || 'gemini').toLowerCase();

export const env = {
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  databaseUrl: getEnv('DATABASE_URL'),
  jwtSecret: getEnv('JWT_SECRET') || 'dev-only-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  llmProvider,
  llmApiKey: process.env.LLM_API_KEY || process.env.GEMINI_API_KEY || '',
  llmModel: process.env.LLM_MODEL || (
    llmProvider === 'groq'
      ? 'openai/gpt-oss-20b'
      : 'gemini-2.0-flash'
  ),
  llmTimeoutMs: Number(process.env.LLM_TIMEOUT_MS || 30000),
  llmMaxRetries: Number(process.env.LLM_MAX_RETRIES || 2),
  embeddingProvider,
  embeddingApiKey: process.env.EMBEDDING_API_KEY || process.env.GEMINI_API_KEY || process.env.LLM_API_KEY || '',
  embeddingModel: process.env.EMBEDDING_MODEL || 'gemini-embedding-001',
  embeddingDimensions: Number(process.env.EMBEDDING_DIMENSIONS || 768),
  ocrApiKey: process.env.OCR_API_KEY
    || process.env.GEMINI_API_KEY
    || (llmProvider === 'gemini' ? process.env.LLM_API_KEY || '' : '')
    || (embeddingProvider === 'gemini' ? process.env.EMBEDDING_API_KEY || '' : ''),
  ocrModel: process.env.OCR_MODEL
    || (llmProvider === 'gemini' ? process.env.LLM_MODEL || 'gemini-2.0-flash' : 'gemini-2.0-flash'),
  allowGeneralFallback: process.env.ALLOW_GENERAL_FALLBACK === 'true',
  uploadDir: process.env.UPLOAD_DIR || path.resolve(here, '../../uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 50),
  ocrEnabled: process.env.OCR_ENABLED !== 'false',
};

export function missingRequiredEnv(): string[] {
  const missing: string[] = [];
  if (!env.databaseUrl || /^postgresql:\/\/YOUR_/i.test(env.databaseUrl)) missing.push('DATABASE_URL');
  if (!env.jwtSecret || env.jwtSecret === 'dev-only-change-me' || env.jwtSecret.startsWith('YOUR_')) {
    missing.push('JWT_SECRET');
  }
  if (!env.llmApiKey || env.llmApiKey.startsWith('YOUR_')) missing.push('LLM_API_KEY');
  if (!env.embeddingApiKey || env.embeddingApiKey.startsWith('YOUR_')) missing.push('EMBEDDING_API_KEY');
  return missing;
}
