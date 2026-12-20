import { z } from 'zod';
import { kingdomTotals } from '@medieval/game-core';

const interpretationSchema = z.object({
  intent: z.enum(['KINGDOM_REPORT', 'TREASURY_REPORT', 'MILITARY_REPORT', 'TERRITORY_REPORT', 'NOBLE_CONVERSATION', 'GENERAL_QUESTION']),
  targetNoble: z.string().nullable().optional(),
  targetTerritory: z.string().nullable().optional()
});

const nobleNames = ['Aldric', 'Elowen', 'Veyron'];
const territoryNames = ['Northwatch', 'Silvermere', 'Blackmoor'];

function deterministicInterpretation(message) {
  const lower = message.toLowerCase();
  const targetNoble = nobleNames.find((name) => lower.includes(name.toLowerCase())) ?? null;
  const targetTerritory = territoryNames.find((name) => lower.includes(name.toLowerCase())) ?? null;
  let intent = 'GENERAL_QUESTION';
  if (lower.includes('report') || lower.includes('kingdom overview') || lower.includes('complete overview')) intent = 'KINGDOM_REPORT';
  else if (lower.includes('gold') || lower.includes('treasury') || lower.includes('tax')) intent = 'TREASURY_REPORT';
  else if (lower.includes('soldier') || lower.includes('military') || lower.includes('army')) intent = 'MILITARY_REPORT';
  else if (lower.includes('territory') || lower.includes('food production') || targetTerritory) intent = 'TERRITORY_REPORT';
  else if (targetNoble || lower.includes('summon') || lower.includes('speak')) intent = 'NOBLE_CONVERSATION';
  return { intent, targetNoble, targetTerritory };
}

function parseJson(text) {
  const cleaned = text.replace(/```json|```/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('AI did not return JSON');
  return JSON.parse(cleaned.slice(start, end + 1));
}

export async function interpretCouncilMessage(aiProvider, message) {
  try {
    const text = await aiProvider.generateText({
      prompt: `Classify this royal council message. Return JSON only with intent, targetNoble, and targetTerritory. Valid intents: KINGDOM_REPORT, TREASURY_REPORT, MILITARY_REPORT, TERRITORY_REPORT, NOBLE_CONVERSATION, GENERAL_QUESTION. Message: ${message}`,
      systemInstruction: 'You classify commands only. Never answer the user. Return valid JSON and no markdown.'
    });
    return interpretationSchema.parse(parseJson(text));
  } catch {
    return deterministicInterpretation(message);
  }
}

function factsFor(state) {
  return { kingdom: state.name, ruler: state.rulerName, year: state.year, season: state.season, treasury: state.treasury, territories: state.territories, nobles: state.nobles, totals: kingdomTotals(state) };
}

function findNoble(state, name) {
  if (!name) return null;
  return state.nobles.find((noble) => noble.name.toLowerCase().includes(name.toLowerCase())) ?? null;
}

function deterministicReply(state, interpretation) {
  const totals = kingdomTotals(state);
  if (interpretation.intent === 'TREASURY_REPORT') return `The royal treasury holds ${state.treasury.toLocaleString()} gold. Estimated tax income at current rates is ${Math.round(totals.taxIncome).toLocaleString()} gold.`;
  if (interpretation.intent === 'MILITARY_REPORT') return `The noble houses command ${totals.militaryStrength.toLocaleString()} soldiers: ${state.nobles.map((noble) => `${noble.name} commands ${noble.militaryStrength.toLocaleString()}`).join('; ')}.`;
  if (interpretation.intent === 'TERRITORY_REPORT') return state.territories.map((territory) => `${territory.name}: ${territory.population.toLocaleString()} people, ${territory.foodProduction.toLocaleString()} food produced, ${territory.foodReserves.toLocaleString()} in reserve.`).join(' ');
  const noble = findNoble(state, interpretation.targetNoble);
  if (interpretation.intent === 'NOBLE_CONVERSATION') return noble ? `${noble.name} of ${noble.territoryName} has ${noble.loyalty}% loyalty and commands ${noble.militaryStrength.toLocaleString()} soldiers. Their current stance is ${noble.stance}.` : 'Which noble would you have summoned, Your Highness?';
  return `The ${state.name} has ${totals.population.toLocaleString()} people, ${state.treasury.toLocaleString()} gold, ${totals.foodProduction.toLocaleString()} seasonal food production, and ${totals.militaryStrength.toLocaleString()} soldiers under noble command.`;
}

export async function answerCouncilMessage(aiProvider, state, interpretation, message) {
  const facts = factsFor(state);
  if (aiProvider.isMock) return deterministicReply(state, interpretation);
  try {
    return await aiProvider.generateText({
      prompt: `Answer the king's council request using only the verified facts below. Do not invent or change numbers. If speaking as a noble, roleplay their stance but keep the facts accurate. Request: ${message}\nVerified facts: ${JSON.stringify(facts)}`,
      systemInstruction: 'You are the Royal Secretary. Write a concise, immersive council response. The database facts are authoritative.'
    });
  } catch {
    return deterministicReply(state, interpretation);
  }
}
