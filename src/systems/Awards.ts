import type { RunResult } from '../scenes/Game';
import type { SaveData } from './Save';

// Достижения: проверяются после каждого забега, открытые хранятся в сохранении
export type Award = { id: string; name: string; desc: string; test: (r: RunResult) => boolean };

export const AWARDS: Award[] = [
  { id: 'cut100', name: 'Weekend Gardener', desc: 'Cut 100 plants in one run', test: (r) => r.kills >= 100 },
  { id: 'survive5', name: 'Hold the Line', desc: 'Survive 5 minutes', test: (r) => r.seconds >= 300 },
  { id: 'chest3', name: 'Treasure Hunter', desc: 'Open 3 chests in one run', test: (r) => r.chests >= 3 },
  { id: 'evolve', name: 'Evolution', desc: 'Evolve a weapon', test: (r) => r.evolutions > 0 },
  { id: 'cut1000', name: 'Human Lawnmower', desc: 'Cut 1000 plants in one run', test: (r) => r.kills >= 1000 },
  { id: 'win', name: 'Lawn Saved', desc: 'Win a run', test: (r) => r.won },
  { id: 'oak', name: 'Oak Slayer', desc: 'Cut down the Ancient Oak', test: (r) => r.bossKilled },
  { id: 'flawless', name: 'No Second Chances', desc: 'Win without reviving', test: (r) => r.won && !r.revived },
];

// Возвращает только что открытые достижения и записывает их в save
export function unlockAwards(save: SaveData, r: RunResult): Award[] {
  const fresh = AWARDS.filter((a) => !save.awards.includes(a.id) && a.test(r));
  save.awards.push(...fresh.map((a) => a.id));
  return fresh;
}

// Звёзды за забег: продержался 3 минуты, победил, срубил Дуб
export function starsFor(r: RunResult): boolean[] {
  return [r.seconds >= 180, r.won, r.bossKilled];
}
