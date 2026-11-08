import Phaser from 'phaser';
import passiveData from '../data/passives.json';
import player from '../data/player.json';
import { WEAPONS, WeaponId, Weapons } from './Weapons';
import type { StatKey } from './Stats';
import { tr } from '../i18n';

export type PassiveId = keyof typeof passiveData;
type PassiveCfg = { name: string; desc: string; stat: StatKey; add: number; max: number };
export const PASSIVES = passiveData as Record<PassiveId, PassiveCfg>;

export type UpgradeOption =
  | { kind: 'weapon'; id: WeaponId; title: string; desc: string; level: number }
  | { kind: 'passive'; id: PassiveId; title: string; desc: string; level: number }
  | { kind: 'evolve'; id: WeaponId; from: WeaponId; title: string; desc: string; level: number };

// Собирает пул доступных улучшений и выдаёт 3 случайных
export function rollUpgrades(weapons: Weapons, passives: Map<PassiveId, number>, n = 3): UpgradeOption[] {
  const pool: UpgradeOption[] = [];
  const owned = weapons.owned();

  // Эволюции: базовое оружие на максимуме + нужный перк. Если доступна, показываем всегда.
  const evolutions: UpgradeOption[] = [];
  for (const id of Object.keys(WEAPONS) as WeaponId[]) {
    const cfg = WEAPONS[id];
    if (!cfg.evolvesFrom) continue;
    const from = cfg.evolvesFrom as WeaponId;
    const lvl = weapons.levels.get(from);
    if (lvl === WEAPONS[from].levels.length - 1 && (passives.get(cfg.requires as PassiveId) ?? 0) > 0) {
      evolutions.push({ kind: 'evolve', id, from, title: tr(cfg.name), desc: tr(cfg.desc), level: 1 });
    }
  }

  for (const id of Object.keys(WEAPONS) as WeaponId[]) {
    const cfg = WEAPONS[id];
    if (cfg.evolvesFrom) continue; // эволюции не выпадают как обычное оружие
    // уже эволюционировало: базовое оружие заменено и больше не предлагается
    if ((Object.keys(WEAPONS) as WeaponId[]).some((evo) => WEAPONS[evo].evolvesFrom === id && weapons.levels.has(evo))) continue;
    const lvl = weapons.levels.get(id);
    if (lvl === undefined) {
      if (owned.length < player.maxWeapons) pool.push({ kind: 'weapon', id, title: tr(cfg.name), desc: tr(cfg.desc), level: 1 });
    } else if (lvl < cfg.levels.length - 1) {
      pool.push({ kind: 'weapon', id, title: tr(cfg.name), desc: describeWeaponLevel(id, lvl + 1), level: lvl + 2 });
    }
  }

  for (const id of Object.keys(PASSIVES) as PassiveId[]) {
    const cfg = PASSIVES[id];
    const lvl = passives.get(id) ?? 0;
    if (lvl < cfg.max) pool.push({ kind: 'passive', id, title: tr(cfg.name), desc: tr(cfg.desc), level: lvl + 1 });
  }

  const rest = Phaser.Utils.Array.Shuffle(pool).slice(0, Math.max(0, n - evolutions.length));
  return [...evolutions.slice(0, n), ...rest];
}

function describeWeaponLevel(id: WeaponId, lvl: number): string {
  const prev = WEAPONS[id].levels[lvl - 1];
  const next = WEAPONS[id].levels[lvl];
  const parts: string[] = [];
  if (next.damage > prev.damage) parts.push(tr('damage {0}→{1}', prev.damage, next.damage));
  if ((next.count ?? 0) > (prev.count ?? 0)) parts.push(tr('count {0}→{1}', prev.count ?? 0, next.count ?? 0));
  if ((next.cooldownMs ?? 0) < (prev.cooldownMs ?? 0)) parts.push(tr('faster'));
  if ((next.radius ?? 0) > (prev.radius ?? 0)) parts.push(tr('bigger area'));
  if ((next.pierce ?? 0) > (prev.pierce ?? 0)) parts.push(tr('pierce {0}', next.pierce ?? 0));
  // На последнем уровне подсказываем, с каким перком оружие эволюционирует
  if (lvl === WEAPONS[id].levels.length - 1) {
    const evo = Object.values(WEAPONS).find((w) => w.evolvesFrom === id);
    if (evo?.requires) parts.push(tr('MAX. Evolves with {0}', tr(PASSIVES[evo.requires as PassiveId].name)));
  }
  return parts.join(', ');
}
