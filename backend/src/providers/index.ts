import { AIProvider } from './AIProvider';
import { MockAIProvider } from './MockAIProvider';

const AI_PROVIDER = process.env.AI_PROVIDER || 'mock';

let aiProvider: AIProvider;

switch (AI_PROVIDER.toLowerCase()) {
  case 'mock':
  default:
    aiProvider = new MockAIProvider();
    break;
}

export function getAIProvider(): AIProvider {
  return aiProvider;
}

export { AIProvider, MockAIProvider, parseAIResponse } from './AIProvider';
