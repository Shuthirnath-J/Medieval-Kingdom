import { AIProvider, AIProviderError } from './AIProvider.js';

export class OllamaProvider extends AIProvider {
  constructor({ model = process.env.OLLAMA_MODEL, baseUrl = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434' } = {}) {
    super();
    if (!model) throw new AIProviderError('OLLAMA_MODEL is not configured.', { status: 503, code: 'OLLAMA_MODEL_NOT_CONFIGURED' });
    this.model = model;
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async generateText({ prompt, systemInstruction }) {
    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, stream: false, messages: [{ role: 'system', content: systemInstruction ?? 'You are a helpful assistant.' }, { role: 'user', content: prompt }] })
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new AIProviderError(body?.error ?? 'Ollama request failed.', { status: response.status >= 500 ? 503 : 502, code: 'OLLAMA_REQUEST_FAILED' });
      const text = body.message?.content?.trim();
      if (!text) throw new AIProviderError('Ollama returned an empty response.', { code: 'OLLAMA_EMPTY_RESPONSE' });
      return text;
    } catch (error) {
      if (error instanceof AIProviderError) throw error;
      throw new AIProviderError('Ollama is unavailable. Confirm Ollama is running and the model is installed.', { status: 503, code: 'OLLAMA_UNAVAILABLE', cause: error });
    }
  }
}
