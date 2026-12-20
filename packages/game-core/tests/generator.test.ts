import { describe, expect, it } from 'vitest';
import { generateKingdom, kingdomTotals } from '../src/index.js';
describe('kingdom generator', () => {
  it('is deterministic by seed', () => { expect(generateKingdom(42)).toEqual(generateKingdom(42)); expect(generateKingdom(42).territories).not.toEqual(generateKingdom(43).territories); });
  it('creates the initial playable structure', () => { const state = generateKingdom(42); expect(state.territories).toHaveLength(3); expect(state.nobles).toHaveLength(3); expect(kingdomTotals(state).population).toBeGreaterThan(0); });
});
