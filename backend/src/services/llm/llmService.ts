import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';

export async function generateText(prompt: string): Promise<string> {
  if (!env.llmApiKey) {
    throw new AppError(500, 'LLM_NOT_CONFIGURED', 'LLM_API_KEY is not configured');
  }
  switch (env.llmProvider) {
    case 'groq':
      return generateGroq(prompt);
    case 'openai':
      return generateOpenAI(prompt);
    default:
      return generateGemini(prompt);
  }
}

async function generateGemini(prompt: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: env.llmApiKey });
  const result = await ai.models.generateContent({
    model: env.llmModel,
    contents: prompt,
  });
  const text = result.text?.trim();
  if (!text) {
    throw new AppError(502, 'LLM_FAILED', 'The language model returned an empty response');
  }
  return text;
}

async function generateOpenAI(prompt: string): Promise<string> {
  return requestChatCompletion('https://api.openai.com/v1/chat/completions', 'OpenAI', prompt);
}

async function generateGroq(prompt: string): Promise<string> {
  return requestChatCompletion('https://api.groq.com/openai/v1/chat/completions', 'Groq', prompt);
}

async function requestChatCompletion(url: string, provider: string, prompt?: string): Promise<string> {
  const isGroqGptOss = provider === 'Groq' && env.llmModel.startsWith('openai/gpt-oss-');
  const body = {
    model: env.llmModel,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    ...(isGroqGptOss && {
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: 4096,
    }),
  };

  for (let attempt = 0; attempt <= env.llmMaxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.llmTimeoutMs);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.llmApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        const details = await response.text();
        if (response.status === 429 && attempt < env.llmMaxRetries) {
          const retryAfter = Number(response.headers.get('retry-after') || 1);
          await delay(Math.min(Math.max(retryAfter * 1000, 1000), 30000));
          continue;
        }
        if (response.status >= 500 && attempt < env.llmMaxRetries) {
          await delay(500 * (attempt + 1));
          continue;
        }
        throw providerResponseError(provider, response.status, details);
      }

      const json = await response.json() as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (!text) {
        throw new AppError(502, 'LLM_MALFORMED_RESPONSE', `${provider} returned no text content`);
      }
      return text;
    } catch (error) {
      clearTimeout(timer);
      if (error instanceof AppError) throw error;
      if (controller.signal.aborted) {
        throw new AppError(504, 'LLM_TIMEOUT', `${provider} request timed out`);
      }
      if (attempt < env.llmMaxRetries) {
        await delay(500 * (attempt + 1));
        continue;
      }
      throw new AppError(502, 'LLM_FAILED', `${provider} request failed`);
    }
  }
  throw new AppError(502, 'LLM_FAILED', `${provider} request failed`);
}

export function parseJsonFromLlm<T>(raw: string): T {
  let cleaned = raw.trim();
  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) cleaned = fence[1].trim();

  const objectStart = cleaned.indexOf('{');
  const arrayStart = cleaned.indexOf('[');
  const starts = [objectStart, arrayStart].filter((index) => index >= 0);
  const start = starts.length ? Math.min(...starts) : -1;
  if (start < 0) throw new AppError(502, 'LLM_MALFORMED_JSON', 'The language model response did not contain JSON');

  const opening = cleaned[start];
  const closing = opening === '{' ? '}' : ']';
  const end = cleaned.lastIndexOf(closing);
  if (end <= start) throw new AppError(502, 'LLM_MALFORMED_JSON', 'The language model response contained incomplete JSON');

  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    throw new AppError(502, 'LLM_MALFORMED_JSON', 'The language model response contained invalid JSON');
  }
}

function providerResponseError(provider: string, status: number, details: string): AppError {
  if (status === 401 || status === 403) {
    return new AppError(502, 'LLM_AUTH_FAILED', `${provider} rejected the configured API key`);
  }
  if (status === 429) {
    return new AppError(429, 'LLM_RATE_LIMITED', `${provider} rate limit exceeded`);
  }
  return new AppError(502, 'LLM_FAILED', `${provider} request failed with status ${status}`);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function transcribeImage(buffer: Buffer, mimeType: string): Promise<string> {
  if (!env.ocrApiKey) {
    throw new AppError(500, 'LLM_NOT_CONFIGURED', 'Image OCR requires OCR_API_KEY or a Gemini API key');
  }
  const ai = new GoogleGenAI({ apiKey: env.ocrApiKey });
  const result = await ai.models.generateContent({
    model: env.ocrModel,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: 'Extract every readable word from this study material image. Preserve headings and lists. Return plain text only.',
          },
          {
            inlineData: {
              mimeType,
              data: buffer.toString('base64'),
            },
          },
        ],
      },
    ],
  });
  return result.text?.trim() || '';
}
