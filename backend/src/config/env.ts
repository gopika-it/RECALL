import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../../.env') });

const llmProvider = (process.env.LLM_PROVIDER || 'groq').toLowerCase();
const embeddingProvider = (process.env.EMBEDDING_PROVIDER || 'gemini').toLowerCase();

export const env = {
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:3000',
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-me',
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
