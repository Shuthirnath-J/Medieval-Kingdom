export type Season = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';
export const seasons: Season[] = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];

export interface Noble { id: string; name: string; title: string; territoryName: string; loyalty: number; trust: number; ambition: number; greed: number; courage: number; intelligence: number; influence: number; militaryStrength: number; stance: string; }
export interface Territory { id: string; name: string; population: number; foodProduction: number; foodConsumption: number; foodReserves: number; taxableValue: number; taxRate: number; }
export interface KingdomState { id: string; name: string; rulerName: string; year: number; season: Season; treasury: number; seed: number; territories: Territory[]; nobles: Noble[]; }

export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
}

const names = ['Eldoria', 'Valedorn', 'Ravenreach', 'Aurelia', 'Thornwall'];
const territoryNames = [['Northwatch', 'Silvermere', 'Blackmoor'], ['Frostmarch', 'Meadowfen', 'Ashenvale'], ['Highmere', 'Goldford', 'Duskvale']];

export function generateKingdom(seed: number, id = `campaign-${seed}`): KingdomState {
  const random = seededRandom(seed);
  const set = territoryNames[Math.abs(seed) % territoryNames.length];
  const kingdomName = names[Math.floor(random() * names.length)];
  const territories = set.map((name, index) => {
    const population = 4200 + Math.floor(random() * 2600);
    const production = 900 + Math.floor(random() * 500);
    return { id: `${id}-territory-${index + 1}`, name, population, foodProduction: production, foodConsumption: Math.floor(population * 0.16), foodReserves: 1800 + Math.floor(random() * 900), taxableValue: 700 + Math.floor(random() * 500), taxRate: 0.1 };
  });
  const nobleData = [
    ['Lord Aldric', 'loyal', 82, 74, 42, 30, 78, 69, 65, 620],
    ['Lady Elowen', 'neutral', 55, 62, 48, 38, 56, 84, 58, 280],
    ['Lord Veyron', 'opposed', 24, 29, 88, 76, 64, 73, 82, 540]
  ] as const;
  const nobles = nobleData.map((data, index) => ({ id: `${id}-noble-${index + 1}`, name: data[0], title: data[0].split(' ')[0] === 'Lady' ? 'Lady' : 'Lord', territoryName: territories[index].name, stance: data[1], loyalty: data[2], trust: data[3], ambition: data[4], greed: data[5], courage: data[6], intelligence: data[7], influence: data[8], militaryStrength: data[9] }));
  return { id, name: `${kingdomName} Kingdom`, rulerName: 'Prince Alaric', year: 1, season: 'SPRING', treasury: 5200 + Math.floor(random() * 1800), seed, territories, nobles };
}

export function kingdomTotals(state: KingdomState) {
  return { population: state.territories.reduce((sum, t) => sum + t.population, 0), foodProduction: state.territories.reduce((sum, t) => sum + t.foodProduction, 0), foodConsumption: state.territories.reduce((sum, t) => sum + t.foodConsumption, 0), militaryStrength: state.nobles.reduce((sum, n) => sum + n.militaryStrength, 0), taxIncome: state.territories.reduce((sum, t) => sum + t.taxableValue * t.taxRate, 0) };
}
