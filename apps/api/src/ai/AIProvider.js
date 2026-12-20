/**
 * Common AI provider contract.
 * Providers accept a prompt and return generated text without mutating game state.
 */
export class AIProvider {
  async generateText(_input) {
    throw new Error('AIProvider.generateText() must be implemented by a provider');
  }
}

export class AIProviderError extends Error {
  constructor(message, { status = 502, code = 'AI_PROVIDER_ERROR', cause } = {}) {
    super(message, { cause });
    this.name = 'AIProviderError';
    this.status = status;
    this.code = code;
  }
}
