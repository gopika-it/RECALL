import { query } from '../../config/db.js';
import { AppError } from '../../middleware/errorHandler.js';
import { computeMastery, masteryStatus } from './mastery.js';

export async function getProgress(userId: string) {
  const concepts = await query<{
    id: string;
    title: string;
    topic: string;
    material_id: string;
    attempts: number;
    correct_count: number;
    last_reviewed_at: string | null;
    perf_attempts: number | null;
    perf_correct: number | null;
  }>(
    `SELECT c.id, c.title, c.topic, c.material_id, c.attempts, c.correct_count, c.last_reviewed_at,
            p.attempts AS perf_attempts, p.correct AS perf_correct
     FROM concepts c
     LEFT JOIN concept_performance p ON p.concept_id = c.id AND p.user_id = c.user_id
     WHERE c.user_id = $1
     ORDER BY c.created_at DESC`,
    [userId]
  );

  const mapped = concepts.rows.map((c) => {
    const attempts = c.perf_attempts ?? c.attempts;
    const correct = c.perf_correct ?? c.correct_count;
    const mastery = computeMastery(attempts, correct);
    return {
      id: c.id,
      title: c.title,
      topic: c.topic,
      materialId: c.material_id,
      attempts,
      mastery,
      status: masteryStatus(mastery),
      lastReviewed: c.last_reviewed_at,
    };
  });

  const withData = mapped.filter((c) => c.mastery !== null);
  const overall = withData.length
    ? Math.round(withData.reduce((sum, c) => sum + (c.mastery || 0), 0) / withData.length)
    : null;

  return {
    overallProgress: overall,
    conceptCount: mapped.length,
    strong: mapped.filter((c) => c.status === 'strong'),
    needsPractice: mapped.filter((c) => c.status === 'needs_practice'),
    forgettingSoon: mapped.filter((c) => c.status === 'forgetting_soon'),
    insufficientData: mapped.filter((c) => c.status === 'unknown'),
  };
}

export async function getRevision(userId: string) {
  const progress = await getProgress(userId);
  const due = [...progress.forgettingSoon, ...progress.needsPractice].slice(0, 8);
  return {
    concepts: due,
    count: due.length,
    estimatedMinutes: Math.max(0, due.length * 2),
  };
}

export async function getFocusedRevision(userId: string) {
  const weakConcepts = await query<{
    id: string;
    title: string;
    topic: string | null;
    summary: string | null;
    key_points: string[] | string;
    simple_example: string | null;
    material_id: string;
    material_title: string;
    original_filename: string;
    attempts: number;
    correct: number;
    wrong_answers: number;
  }>(
    `SELECT c.id, c.title, c.topic, c.summary, c.key_points, c.simple_example,
            c.material_id, m.title AS material_title, m.original_filename,
            COALESCE(p.attempts, c.attempts, 0)::int AS attempts,
            COALESCE(p.correct, c.correct_count, 0)::int AS correct,
            COUNT(result.id) FILTER (WHERE qr.is_correct = FALSE)::int AS wrong_answers
     FROM concepts c
     JOIN materials m ON m.id = c.material_id AND m.user_id = c.user_id
     LEFT JOIN concept_performance p ON p.concept_id = c.id AND p.user_id = c.user_id
     LEFT JOIN question_results qr ON qr.concept_id = c.id
     LEFT JOIN quiz_results result ON result.id = qr.quiz_result_id AND result.user_id = c.user_id
     WHERE c.user_id = $1
     GROUP BY c.id, m.title, m.original_filename, p.attempts, p.correct
     HAVING COUNT(result.id) FILTER (WHERE qr.is_correct = FALSE) > 0
        OR (
          COALESCE(p.attempts, c.attempts, 0) >= 3
          AND COALESCE(p.correct, c.correct_count, 0)::float
              / GREATEST(COALESCE(p.attempts, c.attempts, 1), 1) < 0.6
        )
     ORDER BY
       CASE
         WHEN COALESCE(p.attempts, c.attempts, 0) = 0 THEN 0
         ELSE COALESCE(p.correct, c.correct_count, 0)::float
              / GREATEST(COALESCE(p.attempts, c.attempts, 0), 1)
       END ASC,
       wrong_answers DESC,
       COALESCE(p.attempts, c.attempts, 0) DESC,
       c.updated_at DESC
     LIMIT 30`,
    [userId]
  );

  if (!weakConcepts.rowCount) return [];
  const conceptIds = weakConcepts.rows.map((concept) => concept.id);
  const mistakes = await query<{
    concept_id: string;
    question_id: string;
    question: string;
    selected_answer: string | null;
    correct_answer: string | null;
    explanation: string | null;
    source_page: string | null;
    material_title: string;
    attempted_at: string;
  }>(
    `SELECT qr.concept_id, q.id AS question_id, q.question,
            q.options->>qr.selected_index AS selected_answer,
            COALESCE(q.correct_answer, q.options->>q.correct_index) AS correct_answer,
            q.explanation, q.source->>'page' AS source_page,
            m.title AS material_title, result.created_at AS attempted_at
     FROM question_results qr
     JOIN quiz_results result ON result.id = qr.quiz_result_id AND result.user_id = $1
     JOIN questions q ON q.id = qr.question_id
     JOIN quizzes quiz ON quiz.id = result.quiz_id AND quiz.user_id = $1
     JOIN concepts c ON c.id = qr.concept_id AND c.user_id = $1
     JOIN materials m ON m.id = c.material_id AND m.user_id = $1
     WHERE qr.concept_id = ANY($2::uuid[]) AND qr.is_correct = FALSE
     ORDER BY result.created_at DESC
     LIMIT 300`,
    [userId, conceptIds]
  );
  const quizAttempts = await query<{
    concept_id: string;
    result_id: string;
    created_at: string;
    correct: number;
    total: number;
  }>(
    `SELECT qr.concept_id, result.id AS result_id, result.created_at,
            COUNT(*) FILTER (WHERE qr.is_correct)::int AS correct,
            COUNT(*)::int AS total
     FROM question_results qr
     JOIN quiz_results result ON result.id = qr.quiz_result_id AND result.user_id = $1
     JOIN quizzes quiz ON quiz.id = result.quiz_id AND quiz.user_id = $1
     WHERE qr.concept_id = ANY($2::uuid[])
     GROUP BY qr.concept_id, result.id, result.created_at
     ORDER BY result.created_at DESC`,
    [userId, conceptIds]
  );
  const revisionAttempts = await query<{
    concept_id: string;
    remembered: boolean;
    attempted_at: string;
  }>(
    `SELECT concept_id, remembered, attempted_at
     FROM revision_attempts
     WHERE user_id = $1 AND concept_id = ANY($2::uuid[])
     ORDER BY attempted_at DESC
     LIMIT 300`,
    [userId, conceptIds]
  );
  const mistakesByConcept = new Map<string, typeof mistakes.rows>();
  for (const mistake of mistakes.rows) {
    const entries = mistakesByConcept.get(mistake.concept_id) || [];
    entries.push(mistake);
    mistakesByConcept.set(mistake.concept_id, entries);
  }
  const quizzesByConcept = new Map<string, typeof quizAttempts.rows>();
  for (const attempt of quizAttempts.rows) {
    const entries = quizzesByConcept.get(attempt.concept_id) || [];
    entries.push(attempt);
    quizzesByConcept.set(attempt.concept_id, entries);
  }
  const revisionsByConcept = new Map<string, typeof revisionAttempts.rows>();
  for (const attempt of revisionAttempts.rows) {
    const entries = revisionsByConcept.get(attempt.concept_id) || [];
    entries.push(attempt);
    revisionsByConcept.set(attempt.concept_id, entries);
  }

  return weakConcepts.rows.map((concept) => {
    const attempts = quizzesByConcept.get(concept.id) || [];
    const latest = attempts[0];
    const previous = attempts[1];
    const performanceAttempts = Number(concept.attempts);
    const mastery = computeMastery(performanceAttempts, Number(concept.correct));
    return {
      id: concept.id,
      title: concept.title,
      topic: concept.topic || '',
      summary: concept.summary || '',
      keyPoints: typeof concept.key_points === 'string'
        ? JSON.parse(concept.key_points) as string[]
        : concept.key_points || [],
      simpleExample: concept.simple_example || '',
      materialId: concept.material_id,
      materialTitle: concept.material_title,
      sourceFilename: concept.original_filename,
      attempts: performanceAttempts,
      correct: Number(concept.correct),
      incorrectQuizAnswers: Number(concept.wrong_answers),
      mastery,
      wrongAnswers: (mistakesByConcept.get(concept.id) || []).slice(0, 10).map((mistake) => ({
        questionId: mistake.question_id,
        question: mistake.question,
        selectedAnswer: mistake.selected_answer,
        correctAnswer: mistake.correct_answer,
        explanation: mistake.explanation || '',
        sourcePage: mistake.source_page ? Number(mistake.source_page) : null,
        materialTitle: mistake.material_title,
        attemptedAt: mistake.attempted_at,
      })),
      latestQuiz: latest ? {
        resultId: latest.result_id,
        attemptedAt: latest.created_at,
        correct: Number(latest.correct),
        total: Number(latest.total),
        percentage: Math.round((Number(latest.correct) / Number(latest.total)) * 100),
      } : null,
      previousQuiz: previous ? {
        resultId: previous.result_id,
        attemptedAt: previous.created_at,
        correct: Number(previous.correct),
        total: Number(previous.total),
        percentage: Math.round((Number(previous.correct) / Number(previous.total)) * 100),
      } : null,
      revisionAttempts: (revisionsByConcept.get(concept.id) || []).map((attempt) => ({
        remembered: attempt.remembered,
        attemptedAt: attempt.attempted_at,
      })),
    };
  });
}

export async function getProfileStats(userId: string) {
  const user = await query<{
    name: string;
    email: string;
    xp: number;
    streak_days: number;
  }>('SELECT name, email, xp, streak_days FROM users WHERE id = $1', [userId]);
  const concepts = await query('SELECT COUNT(*)::int AS n FROM concepts WHERE user_id = $1', [userId]);
  const quizzes = await query('SELECT COUNT(*)::int AS n FROM quiz_results WHERE user_id = $1', [userId]);
  const progress = await getProgress(userId);
  return {
    name: user.rows[0]?.name || '',
    email: user.rows[0]?.email || '',
    conceptsCount: concepts.rows[0]?.n || 0,
    quizzesCount: quizzes.rows[0]?.n || 0,
    xp: user.rows[0]?.xp || 0,
    streakDays: user.rows[0]?.streak_days || 0,
    retentionRate: progress.overallProgress,
  };
}

export async function recordRevisionRating(userId: string, conceptId: string, remembered: boolean) {
  const owned = await query('SELECT id FROM concepts WHERE id = $1 AND user_id = $2', [conceptId, userId]);
  if (!owned.rowCount) throw new AppError(404, 'CONCEPT_NOT_FOUND', 'Concept not found');
  await query(
    `INSERT INTO revision_attempts (user_id, concept_id, remembered) VALUES ($1,$2,$3)`,
    [userId, conceptId, remembered]
  );
  await query(
    `UPDATE users SET
       last_activity_date = CURRENT_DATE,
       streak_days = CASE
         WHEN last_activity_date = CURRENT_DATE THEN streak_days
         WHEN last_activity_date = CURRENT_DATE - 1 THEN streak_days + 1
         ELSE 1
       END
     WHERE id = $1`,
    [userId]
  );
}
