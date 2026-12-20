import { AIProvider } from './AIProvider.js';

export class MockAIProvider extends AIProvider {
  constructor() {
    super();
    this.isMock = true;
  }

  async generateText({ prompt }) {
    return `The royal scribe is presently using the local fallback. Your request was received: "${prompt}"`;
  }
}
