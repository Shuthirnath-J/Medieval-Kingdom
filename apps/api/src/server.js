import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { generateKingdom, kingdomTotals } from '@medieval/game-core';
import { createAIProvider } from './ai/provider.js';
import { AIProviderError } from './ai/AIProvider.js';
import { answerCouncilMessage, interpretCouncilMessage } from './council.js';

const apiDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(apiDirectory, '../.env') });
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Temporary local store. This will be replaced with Prisma-backed repositories.
const campaigns = new Map();
const conversations = new Map();
const { provider: aiProvider, name: aiProviderName } = createAIProvider();

const createCampaignSchema = z.object({
  seed: z.number().int().optional(),
  rulerName: z.string().min(2).max(80).optional()
});

app.get('/api/v1/health', (_request, response) => {
  response.json({ ok: true, aiProvider: aiProviderName });
});

app.post('/api/v1/ai/test', async (request, response) => {
  const result = z.object({ message: z.string().min(1).max(4000) }).safeParse(request.body ?? {});
  if (!result.success) return response.status(400).json({ error: 'message must be between 1 and 4000 characters' });

  try {
    const text = await aiProvider.generateText({
      prompt: result.data.message,
      systemInstruction: 'You are a concise royal secretary testing the kingdom AI integration. Reply in plain text.'
    });
    return response.json({ provider: aiProviderName, model: aiProvider.model ?? null, response: text });
  } catch (error) {
    if (error instanceof AIProviderError) {
      return response.status(error.status).json({ error: error.message, code: error.code });
    }
    console.error('AI test request failed:', error);
    return response.status(500).json({ error: 'AI request failed', code: 'AI_REQUEST_FAILED' });
  }
});

app.post('/api/v1/campaigns', (request, response) => {
  const result = createCampaignSchema.safeParse(request.body ?? {});

  if (!result.success) {
    return response.status(400).json({ error: 'Invalid campaign input', details: result.error.flatten() });
  }

  const seed = result.data.seed ?? Math.floor(Math.random() * 2_000_000_000);
  const state = generateKingdom(seed);

  if (result.data.rulerName) {
    state.rulerName = result.data.rulerName;
  }

  campaigns.set(state.id, state);
  conversations.set(state.id, []);
  return response.status(201).json(state);
});

app.get('/api/v1/campaigns', (_request, response) => {
  const summaries = [...campaigns.values()].map(({ id, name, rulerName, year, season, treasury }) => ({
    id,
    name,
    rulerName,
    year,
    season,
    treasury
  }));

  response.json(summaries);
});

app.get('/api/v1/campaigns/:id', (request, response) => {
  const state = campaigns.get(request.params.id);
  return state ? response.json(state) : response.status(404).json({ error: 'Campaign not found' });
});

app.get('/api/v1/campaigns/:id/reports/kingdom', (request, response) => {
  const state = campaigns.get(request.params.id);
  return state
    ? response.json({ ...state, totals: kingdomTotals(state) })
    : response.status(404).json({ error: 'Campaign not found' });
});

app.get('/api/v1/campaigns/:id/territories', (request, response) => {
  const state = campaigns.get(request.params.id);
  return state ? response.json(state.territories) : response.status(404).json({ error: 'Campaign not found' });
});

app.get('/api/v1/campaigns/:id/nobles', (request, response) => {
  const state = campaigns.get(request.params.id);
  return state ? response.json(state.nobles) : response.status(404).json({ error: 'Campaign not found' });
});

app.get('/api/v1/campaigns/:id/council/messages', (request, response) => {
  if (!campaigns.has(request.params.id)) return response.status(404).json({ error: 'Campaign not found' });
  return response.json(conversations.get(request.params.id) ?? []);
});

app.post('/api/v1/campaigns/:id/council/messages', async (request, response) => {
  const state = campaigns.get(request.params.id);
  if (!state) return response.status(404).json({ error: 'Campaign not found' });
  const result = z.object({ message: z.string().min(1).max(4000) }).safeParse(request.body ?? {});
  if (!result.success) return response.status(400).json({ error: 'message must be between 1 and 4000 characters' });

  const history = conversations.get(state.id) ?? [];
  const userMessage = { id: crypto.randomUUID(), role: 'user', content: result.data.message, createdAt: new Date().toISOString() };
  const interpretation = await interpretCouncilMessage(aiProvider, result.data.message);
  const reply = await answerCouncilMessage(aiProvider, state, interpretation, result.data.message);
  const assistantMessage = { id: crypto.randomUUID(), role: 'assistant', content: reply, intent: interpretation.intent, createdAt: new Date().toISOString() };
  history.push(userMessage, assistantMessage);
  conversations.set(state.id, history);
  return response.status(201).json({ userMessage, assistantMessage, history });
});

const port = Number(process.env.API_PORT ?? 4000);
app.listen(port, () => {
  console.log(`Royal API listening on http://localhost:${port}`);
});
