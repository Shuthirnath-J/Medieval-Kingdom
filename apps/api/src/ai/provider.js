import { GeminiProvider } from './GeminiProvider.js';
import { GroqProvider } from './GroqProvider.js';
import { MockAIProvider } from './MockAIProvider.js';
import { OllamaProvider } from './OllamaProvider.js';

export function createAIProvider() {
  const configuredProvider = (process.env.AI_PROVIDER ?? 'auto').toLowerCase();
  if (configuredProvider === 'mock') {
    return { provider: new MockAIProvider(), name: 'mock' };
  }
  if (configuredProvider === 'gemini' || (configuredProvider === 'auto' && process.env.GEMINI_API_KEY)) {
    return { provider: new GeminiProvider(), name: 'gemini' };
  }
  if (configuredProvider === 'groq' || (configuredProvider === 'auto' && process.env.GROQ_API_KEY)) {
    return { provider: new GroqProvider(), name: 'groq' };
  }
  if (configuredProvider === 'ollama' || (configuredProvider === 'auto' && process.env.OLLAMA_MODEL)) {
    return { provider: new OllamaProvider(), name: 'ollama' };
  }
  if (configuredProvider === 'auto') {
    return { provider: new MockAIProvider(), name: 'mock' };
  }
  if (configuredProvider !== 'gemini' && configuredProvider !== 'groq' && configuredProvider !== 'ollama') {
    throw new Error(`Unsupported AI_PROVIDER: ${configuredProvider}`);
  }
}
