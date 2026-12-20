import { AIProvider, AIProviderError } from './AIProvider.js';

export class GroqProvider extends AIProvider {
  constructor({ apiKey = process.env.GROQ_API_KEY, model = process.env.GROQ_MODEL ?? 'openai/gpt-oss-20b' } = {}) {
    super();
    if (!apiKey) throw new AIProviderError('GROQ_API_KEY is not configured.', { status: 503, code: 'GROQ_NOT_CONFIGURED' });
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = process.env.GROQ_BASE_URL ?? 'https://api.groq.com/openai/v1';
  }

  async generateText({ prompt, systemInstruction }) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, messages: [{ role: 'system', content: systemInstruction ?? 'You are a helpful assistant.' }, { role: 'user', content: prompt }] })
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        const status = response.status === 429 ? 429 : response.status >= 500 ? 503 : 502;
        throw new AIProviderError(body?.error?.message ?? 'Groq request failed.', { status, code: response.status === 429 ? 'GROQ_RATE_LIMITED' : 'GROQ_REQUEST_FAILED' });
      }
      const text = body.choices?.[0]?.message?.content?.trim();
      if (!text) throw new AIProviderError('Groq returned an empty response.', { code: 'GROQ_EMPTY_RESPONSE' });
      return text;
    } catch (error) {
      if (error instanceof AIProviderError) throw error;
      throw new AIProviderError('Groq is unavailable. Check your network connection and API key.', { status: 503, code: 'GROQ_UNAVAILABLE', cause: error });
    }
  }
}
