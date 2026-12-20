import { GoogleGenAI } from '@google/genai';
import { AIProvider, AIProviderError } from './AIProvider.js';

function classifyGeminiError(error) {
  const status = Number(error?.status ?? error?.statusCode ?? error?.code);
  const message = String(error?.message ?? error).toLowerCase();

  if (status === 401 || status === 403 || message.includes('api key') || message.includes('permission')) {
    return { status: 502, code: 'GEMINI_AUTH_ERROR', message: 'Gemini authentication failed. Check GEMINI_API_KEY and its restrictions.' };
  }

  if (status === 429 || message.includes('quota') || message.includes('rate limit') || message.includes('resource exhausted')) {
    return { status: 429, code: 'GEMINI_RATE_LIMITED', message: 'Gemini quota or rate limit reached. Try again later.' };
  }

  if (status >= 500 || message.includes('unavailable') || message.includes('timeout')) {
    return { status: 503, code: 'GEMINI_UNAVAILABLE', message: 'Gemini is temporarily unavailable. Try again shortly.' };
  }

  return { status: 502, code: 'GEMINI_REQUEST_FAILED', message: 'Gemini could not complete the request.' };
}

export class GeminiProvider extends AIProvider {
  constructor({ apiKey = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash-lite' } = {}) {
    super();
    if (!apiKey) throw new AIProviderError('GEMINI_API_KEY is not configured.', { status: 503, code: 'GEMINI_NOT_CONFIGURED' });
    this.model = model;
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateText({ prompt, systemInstruction }) {
    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents: prompt,
        config: systemInstruction ? { systemInstruction } : undefined
      });
      const text = response.text?.trim();
      if (!text) throw new AIProviderError('Gemini returned an empty response.', { code: 'GEMINI_EMPTY_RESPONSE' });
      return text;
    } catch (error) {
      if (error instanceof AIProviderError) throw error;
      const details = classifyGeminiError(error);
      throw new AIProviderError(details.message, { ...details, cause: error });
    }
  }
}
