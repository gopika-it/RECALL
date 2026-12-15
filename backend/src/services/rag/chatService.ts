import { query } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';
import { retrieveChunks } from '../retrieval/retrievalService.js';
import { generateGroundedAnswer } from '../rag/ragService.js';
import { generateQuiz } from '../quiz/quizService.js';
import { generateText } from '../llm/llmService.js';

export async function sendChat(params: {
  userId: string;
  materialId?: string;
  conversationId?: string;
  question: string;
  action?: string;
  conceptId?: string;
  context?: string;
}) {
  const material = params.materialId
    ? await query<{ id: string; title: string; original_filename: string }>(
        'SELECT id, title, original_filename FROM materials WHERE id = $1 AND user_id = $2',
        [params.materialId, params.userId]
      )
    : null;
  if (params.materialId && !material?.rowCount) {
    throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  }

  let conversationId = params.conversationId;
  if (conversationId) {
    const existing = params.materialId
      ? await query(
          'SELECT id FROM conversations WHERE id = $1 AND user_id = $2 AND material_id = $3',
          [conversationId, params.userId, params.materialId]
        )
      : await query(
          'SELECT id FROM conversations WHERE id = $1 AND user_id = $2 AND material_id IS NULL',
          [conversationId, params.userId]
        );
    if (!existing.rowCount) {
      throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found');
    }
  } else {
    const created = await query<{ id: string }>(
      `INSERT INTO conversations (user_id, material_id, concept_id, context)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [params.userId, params.materialId || null, params.conceptId || null, params.context || null]
    );
    conversationId = created.rows[0].id;
  }

  if (params.action === 'generate_quiz') {
    if (!params.materialId) {
      throw new AppError(400, 'MATERIAL_REQUIRED', 'Choose a material before generating a quiz');
    }
    const quiz = await generateQuiz({
      userId: params.userId,
      materialId: params.materialId,
      conceptId: params.conceptId,
      numberOfQuestions: 5,
      type: 'concept',
    });
    const content = `I created a ${quiz.questions.length}-question quiz from this material. Open Quiz to start it.`;
    await persistMessages(conversationId!, params.userId, params.question, params.action, content, []);
    return {
      conversationId,
      quizId: quiz.quizId,
      message: {
        id: 'quiz-handoff',
        role: 'assistant',
        content,
        sources: [],
        quizId: quiz.quizId,
        questions: quiz.questions,
      },
    };
  }

  const history = await query<{ role: string; content: string }>(
    `SELECT role, content FROM messages WHERE conversation_id = $1 AND user_id = $2 ORDER BY created_at ASC`,
    [conversationId, params.userId]
  );

  if (!params.materialId) {
    const historyText = history.rows.map((row) => `${row.role}: ${row.content}`).join('\n').slice(-6000);
    const prompt = `You are RECALL, a supportive personal learning assistant.
Current application context: ${params.context || 'Home'}
Answer the student's question clearly and briefly. Use learning context when relevant.
Do not claim access to a document unless one is explicitly provided.

Conversation:
${historyText}

Student: ${params.question}`;
    const answer = (await generateText(prompt)).trim();
    const stored = await persistMessages(conversationId!, params.userId, params.question, params.action, answer, []);
    return {
      conversationId,
      message: {
        id: stored.assistantId,
        role: 'assistant',
        content: answer,
        sources: [],
      },
    };
  }

  const chunks = await retrieveChunks({
    userId: params.userId,
    materialId: params.materialId,
    query: params.question,
    k: 6,
  });

  const rag = await generateGroundedAnswer({
    question: params.question,
    action: params.action,
    materialTitle: material?.rows[0]?.original_filename || material?.rows[0]?.title || 'Learning material',
    history: history.rows,
    chunks,
  });

  const stored = await persistMessages(
    conversationId!,
    params.userId,
    params.question,
    params.action,
    rag.answer,
    rag.sources
  );

  return {
    conversationId,
    message: {
      id: stored.assistantId,
      role: 'assistant',
      content: rag.answer,
      sources: rag.sources,
    },
  };
}

async function persistMessages(
  conversationId: string,
  userId: string,
  question: string,
  action: string | undefined,
  answer: string,
  sources: unknown
) {
  await query(
    `INSERT INTO messages (conversation_id, user_id, role, content, action, sources)
     VALUES ($1,$2,'user',$3,$4,'[]'::jsonb)`,
    [conversationId, userId, question, action || null]
  );
  const assistant = await query<{ id: string }>(
    `INSERT INTO messages (conversation_id, user_id, role, content, action, sources)
     VALUES ($1,$2,'assistant',$3,$4,$5::jsonb)
     RETURNING id`,
    [conversationId, userId, answer, action || null, JSON.stringify(sources)]
  );
  await query(`UPDATE conversations SET updated_at = NOW() WHERE id = $1 AND user_id = $2`, [
    conversationId,
    userId,
  ]);
  return { assistantId: assistant.rows[0].id };
}

export async function getConversation(userId: string, conversationId: string) {
  const convo = await query(
    'SELECT id, material_id, concept_id FROM conversations WHERE id = $1 AND user_id = $2',
    [conversationId, userId]
  );
  if (!convo.rowCount) throw new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found');
  const messages = await query(
    `SELECT id, role, content, sources, created_at
     FROM messages WHERE conversation_id = $1 AND user_id = $2
     ORDER BY created_at ASC`,
    [conversationId, userId]
  );
  return { ...convo.rows[0], messages: messages.rows };
}

export async function listConversations(userId: string, materialId?: string, context?: string) {
  if (materialId) {
    const material = await query(
      'SELECT id FROM materials WHERE id = $1 AND user_id = $2',
      [materialId, userId]
    );
    if (!material.rowCount) throw new AppError(404, 'MATERIAL_NOT_FOUND', 'Material not found');
  }
  const params: unknown[] = [userId];
  let filter = 'c.user_id = $1';
  if (materialId) {
    params.push(materialId);
    filter += ` AND c.material_id = $${params.length}`;
  } else {
    filter += ' AND c.material_id IS NULL';
  }
  if (context) {
    params.push(context);
    filter += ` AND c.context = $${params.length}`;
  }
  const result = await query(
    `SELECT c.id, c.material_id, c.concept_id, c.created_at, c.updated_at,
            last_message.content AS last_message
     FROM conversations c
     LEFT JOIN LATERAL (
       SELECT content FROM messages
       WHERE conversation_id = c.id AND user_id = $1
       ORDER BY created_at DESC LIMIT 1
     ) last_message ON TRUE
     WHERE ${filter}
     ORDER BY c.updated_at DESC`,
     params
  );
  return result.rows;
}
