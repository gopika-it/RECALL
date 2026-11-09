import { query } from '../config/db.js';

export interface DashboardActivity {
  id: string;
  type: 'material' | 'quiz' | 'review';
  title: string;
  description: string;
  createdAt: string;
  materialId: string | null;
  conceptId: string | null;
}

export async function getDashboardAnalytics(userId: string) {
  const [quizStats, practiceQuestions, activities] = await Promise.all([
    query<{ quiz_count: number; average_score: number | null }>(
      `SELECT COUNT(*)::int AS quiz_count, ROUND(AVG(percentage))::int AS average_score
       FROM quiz_results
       WHERE user_id = $1`,
      [userId]
    ),
    query<{ question_count: number }>(
      `SELECT COUNT(*)::int AS question_count
       FROM quizzes q
       JOIN questions question ON question.quiz_id = q.id
       WHERE q.user_id = $1
         AND q.status = 'ready'
         AND NOT EXISTS (
           SELECT 1 FROM quiz_results result
           WHERE result.quiz_id = q.id AND result.user_id = q.user_id
         )`,
      [userId]
    ),
    query<DashboardActivity>(
      `SELECT id, type, title, description, created_at AS "createdAt",
              material_id AS "materialId", concept_id AS "conceptId"
       FROM (
         SELECT m.id, 'material'::text AS type, m.title,
                'Study material added'::text AS description, m.created_at,
                m.id AS material_id, NULL::uuid AS concept_id
         FROM materials m
         WHERE m.user_id = $1

         UNION ALL

         SELECT result.id, 'quiz'::text AS type, 'Quiz completed'::text AS title,
                (result.score::text || ' of ' || result.total::text ||
                 ' correct · ' || result.percentage::text || '%') AS description,
                result.created_at, quiz.material_id, quiz.concept_id
         FROM quiz_results result
         JOIN quizzes quiz ON quiz.id = result.quiz_id
         WHERE result.user_id = $1 AND quiz.user_id = $1

         UNION ALL

         SELECT concept.id, 'review'::text AS type, concept.title,
                'Concept reviewed'::text AS description, concept.last_reviewed_at AS created_at,
                concept.material_id, concept.id AS concept_id
         FROM concepts concept
         WHERE concept.user_id = $1 AND concept.last_reviewed_at IS NOT NULL
       ) activity
       ORDER BY created_at DESC
       LIMIT 5`,
      [userId]
    ),
  ]);

  return {
    quizCount: quizStats.rows[0]?.quiz_count ?? 0,
    averageQuizScore: quizStats.rows[0]?.average_score ?? null,
    questionsToPractice: practiceQuestions.rows[0]?.question_count ?? 0,
    recentActivity: activities.rows,
  };
}
