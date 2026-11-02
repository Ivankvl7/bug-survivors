import player from '../data/player.json';
import meta from '../data/meta.json';
import type { SaveData } from './Save';

export type Stats = {
  maxHp: number;
  speed: number;
  magnet: number;
  damageMul: number;
  cooldownMul: number;
  xpMul: number;
};

export type StatKey = keyof Stats;

// Базовые характеристики + постоянная прокачка из магазина
export function baseStats(save: SaveData): Stats {
  const s: Stats = {
    maxHp: player.hp,
    speed: player.speed,
    magnet: player.magnetRadius,
    damageMul: 1,
    cooldownMul: 1,
    xpMul: 1,
  };
  for (const [key, cfg] of Object.entries(meta) as [StatKey, (typeof meta)[keyof typeof meta]][]) {
    s[key] += cfg.add * (save.meta[key] ?? 0);
  }
  return s;
}
