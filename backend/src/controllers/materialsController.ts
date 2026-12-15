import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import multer from 'multer';
import { v4 as uuid } from 'uuid';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { retryProcessing, startProcessing } from '../services/ingestion/processor.js';
import { mapMaterial } from '../utils/mappers.js';
import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateText } from '../services/llm/llmService.js';

fs.mkdirSync(env.uploadDir, { recursive: true });

const allowed = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^\w.]/g, '');
    cb(null, `${uuid()}${ext}`);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const okExt = ['.pdf', '.txt', '.md', '.markdown', '.png', '.jpg', '.jpeg', '.webp'].includes(ext);
    if (allowed.has(file.mimetype) || okExt) cb(null, true);
    else cb(new AppError(415, 'UNSUPPORTED_FILE', 'Supported formats: PDF, TXT, MD, PNG, JPG, WEBP'));
  },
});

export const uploadMaterial = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) throw new AppError(400, 'FILE_REQUIRED', 'Choose a study material to upload');
  const safeName = path.basename(file.originalname).replace(/[^\w.\- ()]/g, '_');
  const subjectId = typeof req.body.subjectId === 'string' && req.body.subjectId.trim()
    ? req.body.subjectId.trim()
    : null;
  const topicId = typeof req.body.topicId === 'string' && req.body.topicId.trim()
    ? req.body.topicId.trim()
    : null;
  if (subjectId) {
    const ownedSubject = await query(
      'SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2',
      [subjectId, req.user!.id]
    );
    if (!ownedSubject.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }
  if (topicId) {
    const ownedTopic = await query(
      'SELECT id FROM learning_topics WHERE id=$1 AND user_id=$2',
      [topicId, req.user!.id]
    );
    if (!ownedTopic.rowCount) throw new AppError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
    if (subjectId) {
      const matchingTopic = await query(
        'SELECT id FROM learning_topics WHERE id=$1 AND subject_id=$2 AND user_id=$3',
        [topicId, subjectId, req.user!.id]
      );
      if (!matchingTopic.rowCount) throw new AppError(400, 'TOPIC_SUBJECT_MISMATCH', 'Topic does not belong to this subject');
    }
  }
  const created = await query(
    `INSERT INTO materials (user_id, subject_id, topic_id, title, original_filename, file_type, file_size, storage_path, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'uploaded')
     RETURNING *`,
    [
      req.user!.id,
      subjectId,
      topicId,
      path.parse(safeName).name,
      safeName,
      file.mimetype || path.extname(safeName),
      file.size,
      file.filename,
    ]
  );
  startProcessing(created.rows[0].id);
  return ok(res, mapMaterial(created.rows[0]), 'Material uploaded and processing started', 201);
});

export const uploadNotes = asyncHandler(async (req: Request, res: Response) => {
  const title = String(req.body.title || 'Untitled notes').trim();
  const content = String(req.body.content || '').trim();
  const subjectId = typeof req.body.subjectId === 'string' && req.body.subjectId.trim()
    ? req.body.subjectId.trim()
    : null;
  const topicId = typeof req.body.topicId === 'string' && req.body.topicId.trim()
    ? req.body.topicId.trim()
    : null;
  if (!content) throw new AppError(400, 'EMPTY_NOTES', 'Paste some notes first');
  if (subjectId) {
    const ownedSubject = await query('SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2', [subjectId, req.user!.id]);
    if (!ownedSubject.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }
  if (topicId) {
    const ownedTopic = await query('SELECT id FROM learning_topics WHERE id=$1 AND user_id=$2', [topicId, req.user!.id]);
    if (!ownedTopic.rowCount) throw new AppError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
    if (subjectId) {
      const matchingTopic = await query(
        'SELECT id FROM learning_topics WHERE id=$1 AND subject_id=$2 AND user_id=$3',
        [topicId, subjectId, req.user!.id]
      );
      if (!matchingTopic.rowCount) throw new AppError(400, 'TOPIC_SUBJECT_MISMATCH', 'Topic does not belong to this subject');
    }
  }
  fs.mkdirSync(env.uploadDir, { recursive: true });
  const filename = `${uuid()}.txt`;
  fs.writeFileSync(path.join(env.uploadDir, filename), content, 'utf8');
  const created = await query(
    `INSERT INTO materials (user_id, subject_id, topic_id, title, original_filename, file_type, file_size, storage_path, status)
     VALUES ($1,$2,$3,$4,$5,'text/plain',$6,$7,'uploaded')
     RETURNING *`,
    [req.user!.id, subjectId, topicId, title, `${title}.txt`, Buffer.byteLength(content), filename]
  );
  startProcessing(created.rows[0].id);
  return ok(res, mapMaterial(created.rows[0]), 'Notes uploaded and processing started', 201);
});

export const listMaterials = asyncHandler(async (req: Request, res: Response) => {
  const search = String(req.query.q || '').trim();
  const fileType = String(req.query.fileType || '').trim().toLowerCase();
  const subjectId = String(req.query.subjectId || '').trim();
  const topicId = String(req.query.topicId || '').trim();
  const params: unknown[] = [req.user!.id];
  const filters: string[] = ['m.user_id = $1'];
  if (search) {
    params.push(`%${search}%`);
    filters.push(`(m.title ILIKE $${params.length} OR m.original_filename ILIKE $${params.length}
                   OR s.name ILIKE $${params.length} OR t.name ILIKE $${params.length})`);
  }
  if (subjectId) {
    params.push(subjectId);
    filters.push(`m.subject_id = $${params.length}`);
  }
  if (topicId) {
    params.push(topicId);
    filters.push(`m.topic_id = $${params.length}`);
  }
  if (fileType) {
    params.push(`%${fileType}%`);
    filters.push(`LOWER(m.file_type) LIKE $${params.length}`);
  }
  const result = await query(
    `SELECT m.*, s.name AS subject_name, t.name AS topic_name,
            COALESCE(array_agg(c.id) FILTER (WHERE c.id IS NOT NULL), '{}') AS concept_ids
     FROM materials m
     LEFT JOIN learning_subjects s ON s.id = m.subject_id AND s.user_id = m.user_id
     LEFT JOIN learning_topics t ON t.id = m.topic_id AND t.user_id = m.user_id
     LEFT JOIN concepts c ON c.material_id = m.id AND c.user_id = m.user_id
     WHERE ${filters.join(' AND ')}
     GROUP BY m.id, s.name, t.name
     ORDER BY COALESCE(m.last_accessed_at, m.updated_at, m.created_at) DESC`,
    params
  );
  return ok(res, result.rows.map(mapMaterial), 'Materials loaded');
});

export const getMaterial = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    `SELECT m.*, s.name AS subject_name, t.name AS topic_name,
            COALESCE(array_agg(c.id) FILTER (WHERE c.id IS NOT NULL), '{}') AS concept_ids
     FROM materials m
     LEFT JOIN learning_subjects s ON s.id=m.subject_id AND s.user_id=m.user_id
     LEFT JOIN learning_topics t ON t.id=m.topic_id AND t.user_id=m.user_id
     LEFT JOIN concepts c ON c.material_id = m.id AND c.user_id = m.user_id
     WHERE m.id = $1 AND m.user_id = $2
     GROUP BY m.id, s.name, t.name`,
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  await query(
    'UPDATE materials SET last_accessed_at=NOW(), updated_at=NOW() WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  const concepts = await query(
    `SELECT title FROM concepts WHERE material_id = $1 AND user_id = $2 ORDER BY created_at`,
    [req.params.id, req.user!.id]
  );
  return ok(
    res,
    { ...mapMaterial(result.rows[0]), conceptTitles: concepts.rows.map((c) => c.title) },
    'Material loaded'
  );
});

export const getMaterialStatus = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    `SELECT id, status, error_message, chunk_count, concept_count, page_count, title, original_filename
     FROM materials WHERE id = $1 AND user_id = $2`,
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  const row = result.rows[0];
  const titles = await query(`SELECT title FROM concepts WHERE material_id = $1 AND user_id = $2`, [
    req.params.id,
    req.user!.id,
  ]);
  return ok(
    res,
    {
      id: row.id,
      status: row.status,
      errorMessage: row.error_message,
      chunkCount: row.chunk_count,
      conceptCount: row.concept_count,
      pageCount: row.page_count,
      title: row.title,
      filename: row.original_filename,
      conceptTitles: titles.rows.map((c) => c.title),
    },
    'Status loaded'
  );
});

export const retryMaterial = asyncHandler(async (req: Request, res: Response) => {
  const owned = await query(
    'SELECT id FROM materials WHERE id = $1 AND user_id = $2',
    [req.params.id, req.user!.id]
  );
  if (!owned.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  try {
    await retryProcessing(req.params.id);
  } catch (error) {
    throw new AppError(409, 'PROCESSING_RETRY_UNAVAILABLE', error instanceof Error ? error.message : 'Processing retry is unavailable');
  }
  return ok(res, { id: req.params.id, status: 'uploaded' }, 'Material processing restarted');
});

export const getMaterialFile = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    'SELECT storage_path, original_filename, file_type FROM materials WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  const row = result.rows[0];
  if (!row.storage_path) throw new AppError(404, 'FILE_NOT_FOUND', 'The uploaded file is unavailable');
  const fullPath = path.join(env.uploadDir, path.basename(row.storage_path));
  if (!fs.existsSync(fullPath)) throw new AppError(404, 'FILE_NOT_FOUND', 'The uploaded file is unavailable');
  await query(
    'UPDATE materials SET last_accessed_at=NOW(), updated_at=NOW() WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  res.setHeader('Content-Disposition', `inline; filename="${row.original_filename.replace(/"/g, '')}"`);
  if (row.file_type) res.setHeader('Content-Type', row.file_type);
  return res.sendFile(fullPath);
});

export const updateMaterialOrganization = asyncHandler(async (req: Request, res: Response) => {
  const subjectId = req.body.subjectId || null;
  const topicId = req.body.topicId || null;
  if (subjectId) {
    const subject = await query(
      'SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2',
      [subjectId, req.user!.id]
    );
    if (!subject.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  }
  if (topicId) {
    const topic = await query(
      'SELECT id, subject_id FROM learning_topics WHERE id=$1 AND user_id=$2',
      [topicId, req.user!.id]
    );
    if (!topic.rowCount) throw new AppError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
    if (subjectId && topic.rows[0].subject_id !== subjectId) {
      throw new AppError(400, 'TOPIC_SUBJECT_MISMATCH', 'Topic does not belong to this subject');
    }
  }
  const result = await query(
    `UPDATE materials SET subject_id=$3, topic_id=$4, updated_at=NOW()
     WHERE id=$1 AND user_id=$2
     RETURNING *`,
    [req.params.id, req.user!.id, subjectId, topicId]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  return ok(res, mapMaterial(result.rows[0]), 'Material organization updated');
});

export const generateMaterialSummary = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    `SELECT m.*, COALESCE(string_agg(c.text, E'\n\n'), '') AS source_text
     FROM materials m
     LEFT JOIN chunks c ON c.material_id=m.id AND c.user_id=m.user_id
     WHERE m.id=$1 AND m.user_id=$2
     GROUP BY m.id`,
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  const material = result.rows[0];
  if (!material.source_text && !material.summary) {
    throw new AppError(409, 'SUMMARY_UNAVAILABLE', 'Wait until the material finishes processing');
  }
  const prompt = `Create a clear, concise study summary for "${material.title}". Use only the supplied material context.
Write 5-8 bullet points followed by a short "Key takeaway" section.

Material context:
${String(material.source_text || material.summary).slice(0, 14000)}`;
  const summary = (await generateText(prompt)).trim();
  if (!summary) throw new AppError(502, 'SUMMARY_GENERATION_FAILED', 'The AI summary could not be generated');
  await query(
    'UPDATE materials SET summary=$2, updated_at=NOW() WHERE id=$1',
    [req.params.id, summary]
  );
  return ok(res, { id: req.params.id, summary }, 'AI summary generated');
});

export const deleteMaterial = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    `DELETE FROM materials WHERE id = $1 AND user_id = $2 RETURNING storage_path`,
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  const stored = result.rows[0].storage_path;
  if (stored) {
    const full = path.join(env.uploadDir, path.basename(stored));
    fs.rmSync(full, { force: true });
  }
  return ok(res, { id: req.params.id }, 'Material deleted');
});
