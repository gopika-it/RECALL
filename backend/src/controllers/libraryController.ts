import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { mapMaterial } from '../utils/mappers.js';

function normalizeName(value: unknown): string {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizeKey(value: unknown): string {
  return normalizeName(value).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export const listLibrary = asyncHandler(async (req: Request, res: Response) => {
  const subjects = await query(
    `SELECT s.*,
       (SELECT COUNT(*)::int FROM materials m
        WHERE m.subject_id=s.id AND m.user_id=s.user_id) AS material_count,
       (SELECT MAX(COALESCE(m.last_accessed_at,m.updated_at,m.created_at))
        FROM materials m
        WHERE m.subject_id=s.id AND m.user_id=s.user_id) AS recently_updated,
       (
       SELECT json_agg(t.* ORDER BY t.updated_at DESC)
       FROM learning_topics t
       WHERE t.subject_id = s.id AND t.user_id = s.user_id
     ) AS topics
     FROM learning_subjects s
     WHERE s.user_id = $1
     ORDER BY s.updated_at DESC`,
    [req.user!.id]
  );

  const materialFilter = await query(
    `SELECT m.*,
            s.name AS subject_name,
            t.name AS topic_name
     FROM materials m
     LEFT JOIN learning_subjects s ON s.id = m.subject_id AND s.user_id = m.user_id
     LEFT JOIN learning_topics t ON t.id = m.topic_id AND t.user_id = m.user_id
     WHERE m.user_id = $1
     ORDER BY COALESCE(m.last_accessed_at, m.updated_at) DESC, m.created_at DESC
     LIMIT 20`,
    [req.user!.id]
  );

  return ok(res, {
    subjects: subjects.rows.map((subject) => ({
      ...subject,
      topics: subject.topics || [],
    })),
    recentMaterials: materialFilter.rows.map(mapMaterial),
  }, 'Learning library loaded');
});

export const createSubject = asyncHandler(async (req: Request, res: Response) => {
  const name = normalizeName(req.body.name);
  if (!name) throw new AppError(400, 'SUBJECT_NAME_REQUIRED', 'Subject name is required');
  if (name.length > 80) throw new AppError(400, 'SUBJECT_NAME_TOO_LONG', 'Subject name must be 80 characters or fewer');
  const normalized = normalizeKey(name);
  const result = await query(
    `INSERT INTO learning_subjects (user_id, name, normalized_name, is_smart)
     VALUES ($1,$2,$3,FALSE)
     ON CONFLICT (user_id, normalized_name) DO UPDATE SET updated_at = NOW()
     RETURNING *`,
    [req.user!.id, name, normalized]
  );
  return ok(res, result.rows[0], 'Subject created', 201);
});

export const updateSubject = asyncHandler(async (req: Request, res: Response) => {
  const name = normalizeName(req.body.name);
  if (!name) throw new AppError(400, 'SUBJECT_NAME_REQUIRED', 'Subject name is required');
  const normalized = normalizeKey(name);
  const duplicate = await query(
    'SELECT id FROM learning_subjects WHERE user_id=$1 AND normalized_name=$2 AND id<>$3',
    [req.user!.id, normalized, req.params.id]
  );
  if (duplicate.rowCount) throw new AppError(409, 'SUBJECT_DUPLICATE', 'A collection with this name already exists');
  const result = await query(
    `UPDATE learning_subjects SET name=$3, normalized_name=$4, updated_at=NOW()
     WHERE id=$1 AND user_id=$2
     RETURNING *`,
    [req.params.id, req.user!.id, name, normalized]
  );
  if (!result.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  return ok(res, result.rows[0], 'Subject updated');
});

export const deleteSubject = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    'DELETE FROM learning_subjects WHERE id=$1 AND user_id=$2 RETURNING id',
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  return ok(res, { id: req.params.id }, 'Subject deleted');
});

export const createTopic = asyncHandler(async (req: Request, res: Response) => {
  const name = normalizeName(req.body.name);
  if (!name) throw new AppError(400, 'TOPIC_NAME_REQUIRED', 'Topic name is required');
  const subject = await query(
    'SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2',
    [req.params.subjectId, req.user!.id]
  );
  if (!subject.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  const normalized = normalizeKey(name);
  const result = await query(
    `INSERT INTO learning_topics (user_id, subject_id, name, normalized_name)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (subject_id, normalized_name) DO UPDATE SET updated_at=NOW()
     RETURNING *`,
    [req.user!.id, req.params.subjectId, name, normalized]
  );
  return ok(res, result.rows[0], 'Topic created', 201);
});

export const updateTopic = asyncHandler(async (req: Request, res: Response) => {
  const name = normalizeName(req.body.name);
  if (!name) throw new AppError(400, 'TOPIC_NAME_REQUIRED', 'Topic name is required');
  const normalized = normalizeKey(name);
  const existing = await query<{ subject_id: string }>(
    'SELECT subject_id FROM learning_topics WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  if (!existing.rowCount) throw new AppError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
  const duplicate = await query(
    'SELECT id FROM learning_topics WHERE subject_id=$1 AND normalized_name=$2 AND id<>$3',
    [existing.rows[0].subject_id, normalized, req.params.id]
  );
  if (duplicate.rowCount) throw new AppError(409, 'TOPIC_DUPLICATE', 'A topic with this name already exists');
  const result = await query(
    `UPDATE learning_topics SET name=$3, normalized_name=$4, updated_at=NOW()
     WHERE id=$1 AND user_id=$2
     RETURNING *`,
    [req.params.id, req.user!.id, name, normalized]
  );
  if (!result.rowCount) throw new AppError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
  return ok(res, result.rows[0], 'Topic updated');
});

export const deleteTopic = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(
    'DELETE FROM learning_topics WHERE id=$1 AND user_id=$2 RETURNING id',
    [req.params.id, req.user!.id]
  );
  if (!result.rowCount) throw new AppError(404, 'TOPIC_NOT_FOUND', 'Topic not found');
  return ok(res, { id: req.params.id }, 'Topic deleted');
});

export const confirmMaterialClassification = asyncHandler(async (req: Request, res: Response) => {
  const subjectName = normalizeName(req.body.subjectName);
  const topicName = normalizeName(req.body.topicName);
  if (!subjectName) throw new AppError(400, 'SUBJECT_NAME_REQUIRED', 'Confirm or enter a subject name');

  const owned = await query(
    'SELECT id FROM materials WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  if (!owned.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');

  const subjectKey = normalizeKey(subjectName);
  const subject = await query<{ id: string }>(
    `INSERT INTO learning_subjects (user_id, name, normalized_name, is_smart)
     VALUES ($1,$2,$3,FALSE)
     ON CONFLICT (user_id, normalized_name) DO UPDATE SET updated_at=NOW()
     RETURNING id`,
    [req.user!.id, subjectName, subjectKey]
  );
  const subjectId = subject.rows[0].id;

  let topicId: string | null = null;
  if (topicName) {
    const topicKey = normalizeKey(topicName);
    const topic = await query<{ id: string }>(
      `INSERT INTO learning_topics (user_id, subject_id, name, normalized_name)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (subject_id, normalized_name) DO UPDATE SET updated_at=NOW()
       RETURNING id`,
      [req.user!.id, subjectId, topicName, topicKey]
    );
    topicId = topic.rows[0].id;
  }

  await query(
    `UPDATE materials
     SET subject_id=$3, topic_id=$4,
         classification_status='confirmed',
         classification_confidence=1,
         suggested_subject_name=NULL,
         suggested_topic_name=NULL,
         updated_at=NOW()
     WHERE id=$1 AND user_id=$2`,
    [req.params.id, req.user!.id, subjectId, topicId]
  );
  return ok(res, { id: req.params.id, subjectId, topicId }, 'Collection confirmed');
});

export const pinMaterial = asyncHandler(async (req: Request, res: Response) => {
  const isPinned = Boolean(req.body.isPinned);
  const result = await query(
    `UPDATE materials SET is_pinned=$3, updated_at=NOW()
     WHERE id=$1 AND user_id=$2
     RETURNING id,is_pinned`,
    [req.params.id, req.user!.id, isPinned]
  );
  if (!result.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  return ok(res, result.rows[0], isPinned ? 'Material pinned' : 'Material unpinned');
});

export const removeCollection = asyncHandler(async (req: Request, res: Response) => {
  const owned = await query(
    'SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  if (!owned.rowCount) throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Subject not found');
  await query(
    'UPDATE materials SET subject_id=NULL, topic_id=NULL, updated_at=NOW() WHERE subject_id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  await query(
    'DELETE FROM learning_subjects WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  return ok(res, { id: req.params.id }, 'Collection removed; learning materials were preserved');
});

export const mergeCollections = asyncHandler(async (req: Request, res: Response) => {
  const targetId = normalizeName(req.body.targetId);
  if (!targetId) throw new AppError(400, 'TARGET_COLLECTION_REQUIRED', 'Choose a target collection');
  const source = await query(
    'SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  const target = await query(
    'SELECT id FROM learning_subjects WHERE id=$1 AND user_id=$2',
    [targetId, req.user!.id]
  );
  if (!source.rowCount) throw new AppError(404, 'SOURCE_COLLECTION_NOT_FOUND', 'Source collection not found');
  if (!target.rowCount) throw new AppError(404, 'TARGET_COLLECTION_NOT_FOUND', 'Target collection not found');
  await query(
    'UPDATE materials SET subject_id=$2, topic_id=NULL, updated_at=NOW() WHERE subject_id=$1 AND user_id=$3',
    [req.params.id, targetId, req.user!.id]
  );
  await query(
    'DELETE FROM learning_subjects WHERE id=$1 AND user_id=$2',
    [req.params.id, req.user!.id]
  );
  return ok(res, { sourceId: req.params.id, targetId }, 'Collections merged');
});
