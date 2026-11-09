import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';

function requireKey() {
  if (!env.embeddingApiKey) {
    throw new AppError(500, 'EMBEDDING_NOT_CONFIGURED', 'EMBEDDING_API_KEY is not configured');
  }
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  requireKey();
  if (env.embeddingProvider === 'openai') {
    return embedOpenAI(texts);
  }
  return embedGemini(texts);
}

export async function embedQuery(text: string): Promise<number[]> {
  const [vec] = await embedTexts([text]);
  return vec;
}

async function embedGemini(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];
  for (const text of texts) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.embeddingModel)}:embedContent?key=${encodeURIComponent(env.embeddingApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: `models/${env.embeddingModel}`,
          content: { parts: [{ text: text.slice(0, 8000) }] },
          outputDimensionality: env.embeddingDimensions,
        }),
      }
    );
    if (!response.ok) {
      throw new AppError(502, 'EMBEDDING_FAILED', `Gemini embeddings failed: ${response.status}`);
    }
    const result = await response.json() as {
      embedding?: { values?: number[] };
    };
    const values = result.embedding?.values;
    if (!values?.length) {
      throw new AppError(502, 'EMBEDDING_FAILED', 'Embedding provider returned an empty vector');
    }
    validateEmbedding(values, text);
    vectors.push(values);
  }
  return vectors;
}

async function embedOpenAI(texts: string[]): Promise<number[][]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.embeddingApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: env.embeddingModel || 'text-embedding-3-small',
      input: texts.map((t) => t.slice(0, 8000)),
    }),
  });
  if (!response.ok) {
    throw new AppError(502, 'EMBEDDING_FAILED', `OpenAI embeddings failed: ${await response.text()}`);
  }
  const json = (await response.json()) as { data: Array<{ embedding: number[] }> };
  return json.data.map((item, index) => {
    validateEmbedding(item.embedding, `embedding ${index + 1}`);
    return item.embedding;
  });
}

function validateEmbedding(values: number[], source: string): void {
  if (values.length !== env.embeddingDimensions) {
    throw new AppError(
      502,
      'EMBEDDING_DIMENSION_MISMATCH',
      `${source} returned ${values.length} dimensions; expected ${env.embeddingDimensions}`
    );
  }
}

export function toVectorLiteral(values: number[]): string {
  return `[${values.join(',')}]`;
}
