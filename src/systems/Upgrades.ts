import Phaser from 'phaser';
import passiveData from '../data/passives.json';
import player from '../data/player.json';
import { WEAPONS, WeaponId, Weapons } from './Weapons';
import type { StatKey } from './Stats';

export type PassiveId = keyof typeof passiveData;
type PassiveCfg = { name: string; desc: string; stat: StatKey; add: number; max: number };
export const PASSIVES = passiveData as Record<PassiveId, PassiveCfg>;

export type UpgradeOption =
  | { kind: 'weapon'; id: WeaponId; title: string; desc: string; level: number }
  | { kind: 'passive'; id: PassiveId; title: string; desc: string; level: number };

// Собирает пул доступных улучшений и выдаёт 3 случайных
export function rollUpgrades(weapons: Weapons, passives: Map<PassiveId, number>, n = 3): UpgradeOption[] {
  const pool: UpgradeOption[] = [];
  const owned = weapons.owned();

  for (const id of Object.keys(WEAPONS) as WeaponId[]) {
    const cfg = WEAPONS[id];
    const lvl = weapons.levels.get(id);
    if (lvl === undefined) {
      if (owned.length < player.maxWeapons) pool.push({ kind: 'weapon', id, title: cfg.name, desc: cfg.desc, level: 1 });
    } else if (lvl < cfg.levels.length - 1) {
      pool.push({ kind: 'weapon', id, title: cfg.name, desc: describeWeaponLevel(id, lvl + 1), level: lvl + 2 });
    }
  }

  for (const id of Object.keys(PASSIVES) as PassiveId[]) {
    const cfg = PASSIVES[id];
    const lvl = passives.get(id) ?? 0;
    if (lvl < cfg.max) pool.push({ kind: 'passive', id, title: cfg.name, desc: cfg.desc, level: lvl + 1 });
  }

  return Phaser.Utils.Array.Shuffle(pool).slice(0, n);
}

function describeWeaponLevel(id: WeaponId, lvl: number): string {
  const prev = WEAPONS[id].levels[lvl - 1];
  const next = WEAPONS[id].levels[lvl];
  const parts: string[] = [];
  if (next.damage > prev.damage) parts.push(`damage ${prev.damage}→${next.damage}`);
  if ((next.count ?? 0) > (prev.count ?? 0)) parts.push(`count ${prev.count}→${next.count}`);
  if ((next.cooldownMs ?? 0) < (prev.cooldownMs ?? 0)) parts.push('faster');
  if ((next.radius ?? 0) > (prev.radius ?? 0)) parts.push('bigger area');
  if ((next.pierce ?? 0) > (prev.pierce ?? 0)) parts.push(`pierce ${next.pierce}`);
  return parts.join(', ');
}
