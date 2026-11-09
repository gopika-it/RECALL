import { pool, query } from '../../config/db.js';
import { generateText, parseJsonFromLlm } from '../llm/llmService.js';

interface ExtractedConcept {
  title: string;
  topic?: string;
  summary: string;
  keyPoints: string[];
  simpleExample?: string;
  quickRecallQuestion?: string;
  quickRecallAnswer?: string;
  category?: string;
  relatedTitles?: string[];
}

export async function extractKnowledge(params: {
  userId: string;
  materialId: string;
  title: string;
  sampleText: string;
}): Promise<{ conceptCount: number; titles: string[] }> {
  const knownConcepts = await query<{ title: string }>(
    'SELECT title FROM concepts WHERE user_id = $1 AND material_id = $2 ORDER BY created_at',
    [params.userId, params.materialId]
  );
  const prompt = `Extract the actual concepts taught in this study material titled "${params.title}".
Return JSON only:
{
  "concepts": [
    {
      "title": "",
      "topic": "",
      "summary": "",
      "keyPoints": ["", ""],
      "simpleExample": "",
      "quickRecallQuestion": "",
      "quickRecallAnswer": "",
      "category": "",
      "relatedTitles": [""]
    }
  ]
}
Rules:
- Only include concepts that appear in the material.
- 4 to 12 concepts unless the material is very short.
- Do not invent unrelated topics.
- Use exact concept titles from this response in relatedTitles; include only direct relationships supported by the material.
${knownConcepts.rowCount ? `Already extracted concept titles:\n${knownConcepts.rows.map((concept) => `- ${concept.title}`).join('\n')}\nReuse these exact titles for the same concepts. Do not add a narrower or broader alias for an existing concept.` : ''}

Material excerpt:
${params.sampleText.slice(0, 14000)}`;

  const raw = await generateText(prompt);
  const parsed = parseJsonFromLlm<{ concepts: ExtractedConcept[] }>(raw);
  const concepts = (parsed.concepts || []).filter((c) => c.title && c.summary).slice(0, 16);
  if (!concepts.length) {
    throw new Error('No concepts could be generated from this material');
  }

  const normalizeTitle = (title: string) =>
    title.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const uniqueConcepts = concepts.filter(
    (concept, index) =>
      concepts.findIndex((other) => normalizeTitle(other.title) === normalizeTitle(concept.title)) === index
  );
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existingConcepts = await client.query<{ id: string; title: string }>(
      'SELECT id, title FROM concepts WHERE user_id=$1 AND material_id=$2',
      [params.userId, params.materialId]
    );
    const existingByTitle = new Map(
      existingConcepts.rows.map((concept) => [normalizeTitle(concept.title), concept.id])
    );
    const inserted: Array<{ id: string; title: string; relatedTitles: string[] }> = [];
    for (const concept of uniqueConcepts) {
      const existingId = existingByTitle.get(normalizeTitle(concept.title));
      const values = [
        params.userId,
        params.materialId,
        concept.title.trim(),
        concept.topic || params.title,
        concept.summary,
        JSON.stringify(concept.keyPoints || []),
        concept.simpleExample || '',
        concept.quickRecallQuestion || '',
        concept.quickRecallAnswer || '',
        concept.category || concept.topic || 'General',
      ];
      const result = existingId
        ? await client.query<{ id: string }>(
            `UPDATE concepts SET title=$3, topic=$4, summary=$5, key_points=$6::jsonb,
             simple_example=$7, quick_recall_question=$8, quick_recall_answer=$9,
             category=$10, updated_at=NOW()
             WHERE user_id=$1 AND material_id=$2 AND id=$11
             RETURNING id`,
            [...values, existingId]
          )
        : await client.query<{ id: string }>(
            `INSERT INTO concepts (
              user_id, material_id, title, topic, summary, key_points, simple_example,
              quick_recall_question, quick_recall_answer, category
            ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)
            RETURNING id`,
            values
          );
      const id = result.rows[0].id;
      existingByTitle.set(normalizeTitle(concept.title), id);
      inserted.push({ id, title: concept.title.trim(), relatedTitles: concept.relatedTitles || [] });
      const cardBody = JSON.stringify({
        summary: concept.summary,
        keyPoints: concept.keyPoints || [],
        simpleExample: concept.simpleExample || '',
      });
      const card = await client.query<{ id: string }>(
        `SELECT id FROM knowledge_cards
         WHERE user_id=$1 AND material_id=$2 AND concept_id=$3
         ORDER BY created_at LIMIT 1`,
        [params.userId, params.materialId, id]
      );
      if (card.rowCount) {
        await client.query(
          `UPDATE knowledge_cards SET title=$2, body=$3::jsonb WHERE id=$1`,
          [card.rows[0].id, concept.title.trim(), cardBody]
        );
        await client.query(
          `DELETE FROM knowledge_cards
           WHERE user_id=$1 AND material_id=$2 AND concept_id=$3 AND id <> $4`,
          [params.userId, params.materialId, id, card.rows[0].id]
        );
      } else {
        await client.query(
          `INSERT INTO knowledge_cards (user_id, material_id, concept_id, title, body)
           VALUES ($1,$2,$3,$4,$5::jsonb)`,
          [params.userId, params.materialId, id, concept.title.trim(), cardBody]
        );
      }
    }

    await client.query(
      'DELETE FROM concept_relationships WHERE material_id = $1 AND user_id = $2',
      [params.materialId, params.userId]
    );
    const byTitle = new Map(inserted.map((concept) => [normalizeTitle(concept.title), concept]));
    const resolveRelatedConcept = (title: string) => {
      const normalized = normalizeTitle(title);
      const exact = byTitle.get(normalized);
      if (exact) return exact;
      const phrase = ` ${normalized} `;
      const matches = inserted.filter((concept) => ` ${normalizeTitle(concept.title)} `.includes(phrase));
      return matches.length === 1 ? matches[0] : undefined;
    };
    const relationPairs = new Set<string>();
    for (const concept of inserted) {
      for (const relatedTitle of concept.relatedTitles) {
        const related = resolveRelatedConcept(relatedTitle);
        if (!related || related.id === concept.id) continue;
        const pairKey = [concept.id, related.id].sort().join(':');
        if (relationPairs.has(pairKey)) continue;
        relationPairs.add(pairKey);
        await client.query(
          `INSERT INTO concept_relationships
           (user_id, material_id, concept_id, related_concept_id, relationship_type)
           VALUES ($1,$2,$3,$4,'related'),($1,$2,$4,$3,'related')
           ON CONFLICT DO NOTHING`,
          [params.userId, params.materialId, concept.id, related.id]
        );
      }
    }

    await client.query(
      `UPDATE materials SET concept_count = $1, updated_at = NOW()
       WHERE id = $2 AND user_id = $3`,
      [inserted.length, params.materialId, params.userId]
    );
    await client.query('COMMIT');
    return { conceptCount: inserted.length, titles: inserted.map((concept) => concept.title) };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
