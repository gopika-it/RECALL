import { query } from '../../config/db.js';
import { generateText, parseJsonFromLlm } from '../llm/llmService.js';

export interface Classification {
  subject: string;
  topic: string | null;
  confidence: number;
}

export function normalizeCollectionName(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function classifyMaterial(params: {
  userId: string;
  materialId: string;
  title: string;
  filename: string;
  sampleText: string;
  existingSubjects?: string[];
}): Promise<Classification | null> {
  const prompt = `Identify the academic subject and topic for this study material.
Return JSON only:
{"subject":"","topic":"","confidence":0.95}
Confidence must be from 0 to 1. Use 0.65 or lower if uncertain. Keep subject names concise and normalized.
Filename: "${params.filename}"
Title: "${params.title}"
Document excerpt:
${params.sampleText.slice(0, 12000)}
Existing collections for this student: ${params.existingSubjects?.join(', ') || 'None'}

Rules:
- Example mappings: "DT Unit 1" belongs to subject "Design Thinking"; "Maths Unit 1" belongs to "Mathematics"; "Java Collections" belongs to "Java Programming".
- Do not invent a subject when evidence is insufficient.
- Topic should be specific only when the document clearly supports it.
- Never use generic labels such as "Document" or "Study Material" for subject.`;

  try {
    const parsed = parseJsonFromLlm<{ subject?: string; topic?: string; confidence?: number }>(
      await generateText(prompt)
    );
    const subject = String(parsed.subject || '').trim().replace(/\s+/g, ' ');
    const confidence = Number.isFinite(parsed.confidence) ? Math.max(0, Math.min(1, Number(parsed.confidence))) : 0;
    if (!subject || normalizeCollectionName(subject).length < 2) return null;
    return {
      subject,
      topic: String(parsed.topic || '').trim().replace(/\s+/g, ' ') || null,
      confidence,
    };
  } catch (error) {
    console.warn('Smart collection classification failed', params.materialId, error);
    return null;
  }
}

export async function applyClassification(params: {
  userId: string;
  materialId: string;
  classification: Classification | null;
}): Promise<void> {
  const existingOrganization = await query<{ subject_id: string | null; topic_id: string | null }>(
    'SELECT subject_id, topic_id FROM materials WHERE id=$1 AND user_id=$2',
    [params.materialId, params.userId]
  );
  if (existingOrganization.rows[0]?.subject_id) {
    await query(
      `UPDATE materials
       SET classification_status='confirmed',
           classification_confidence=$3,
           suggested_subject_name=NULL,
           suggested_topic_name=NULL,
           updated_at=NOW()
       WHERE id=$1 AND user_id=$2`,
      [
        params.materialId,
        params.userId,
        params.classification?.confidence ?? 1,
      ]
    );
    return;
  }
  if (!params.classification) {
    await query(
      `UPDATE materials
       SET classification_status='needs_confirmation',
           classification_confidence=0,
           suggested_subject_name=NULL,
           suggested_topic_name=NULL,
           subject_id=NULL,
           topic_id=NULL,
           updated_at=NOW()
       WHERE id=$1 AND user_id=$2`,
      [params.materialId, params.userId]
    );
    return;
  }

  const { subject, topic, confidence } = params.classification;
  if (confidence < 0.65) {
    await query(
      `UPDATE materials
       SET classification_status='needs_confirmation',
           classification_confidence=$3,
           suggested_subject_name=$4,
           suggested_topic_name=$5,
           updated_at=NOW()
       WHERE id=$1 AND user_id=$2`,
      [params.materialId, params.userId, confidence, subject, topic]
    );
    return;
  }

  const normalized = normalizeCollectionName(subject);
  const existing = await query<{ id: string }>(
    `SELECT id FROM learning_subjects
     WHERE user_id=$1 AND normalized_name=$2
     LIMIT 1`,
    [params.userId, normalized]
  );

  let subjectId: string;
  if (existing.rowCount) {
    subjectId = existing.rows[0].id;
    await query(
      'UPDATE learning_subjects SET is_smart=TRUE, updated_at=NOW() WHERE id=$1',
      [subjectId]
    );
  } else {
    const created = await query<{ id: string }>(
      `INSERT INTO learning_subjects (user_id, name, normalized_name, is_smart)
       VALUES ($1,$2,$3,TRUE)
       ON CONFLICT (user_id, normalized_name) DO UPDATE SET updated_at=NOW()
       RETURNING id`,
      [params.userId, subject, normalized]
    );
    subjectId = created.rows[0].id;
  }

  let topicId: string | null = null;
  if (topic) {
    const normalizedTopic = normalizeCollectionName(topic);
    if (normalizedTopic) {
      const topicResult = await query<{ id: string }>(
        `INSERT INTO learning_topics (user_id, subject_id, name, normalized_name)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (subject_id, normalized_name) DO UPDATE SET updated_at=NOW()
         RETURNING id`,
        [params.userId, subjectId, topic, normalizedTopic]
      );
      topicId = topicResult.rows[0].id;
    }
  }

  await query(
    `UPDATE materials
     SET subject_id=$3, topic_id=$4,
         classification_status='classified',
         classification_confidence=$5,
         suggested_subject_name=NULL,
         suggested_topic_name=NULL,
         updated_at=NOW()
     WHERE id=$1 AND user_id=$2`,
    [params.materialId, params.userId, subjectId, topicId, confidence]
  );
}
