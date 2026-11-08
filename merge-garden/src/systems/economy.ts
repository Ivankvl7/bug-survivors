// Вся экономика и состояние огорода. Без Phaser, чтобы баланс можно было проверять тестами.
import { MAX_TIER } from '../data/plants.ts';

export const COLS = 5;
export const CELLS = COLS * COLS;
export const TICK_MS = 3000; // каждое растение приносит монеты раз в 3 секунды
export const START_CELLS = 9;
export const OFFLINE_CAP_S = 8 * 3600; // оффлайн копится максимум 8 часов
export const OFFLINE_RATE = 0.5; // оффлайн огород растёт вполсилы, x2 за рекламу
export const BOOST_MS = 5 * 60_000;

export type State = {
  v: 1;
  coins: number;
  grid: number[]; // -1 = пусто, иначе уровень растения
  seedLvl: number;
  fieldLvl: number;
  incomeLvl: number;
  bagLvl: number;
  charges: number;
  chargeMs: number; // накоплено до следующего семечка
  discovered: number; // самый высокий открытый уровень, переживает перерождение
  golden: number;
  prestiges: number;
  runEarned: number;
  totalEarned: number;
  boostUntil: number;
  lastSeen: number;
};

export function newState(now = Date.now()): State {
  const grid = new Array(CELLS).fill(-1);
  grid[UNLOCK_ORDER[0]] = 0;
  grid[UNLOCK_ORDER[1]] = 0;
  return {
    v: 1, coins: 0, grid, seedLvl: 0, fieldLvl: 0, incomeLvl: 0, bagLvl: 0,
    charges: 5, chargeMs: 0, discovered: 0, golden: 0, prestiges: 0,
    runEarned: 0, totalEarned: 0, boostUntil: 0, lastSeen: now,
  };
}

// Порядок открытия клеток: сначала центр 3x3, потом кольцо по краю
export const UNLOCK_ORDER: number[] = (() => {
  const center: number[] = [];
  const ring: number[] = [];
  for (let r = 0; r < COLS; r++)
    for (let c = 0; c < COLS; c++) (r >= 1 && r <= 3 && c >= 1 && c <= 3 ? center : ring).push(r * COLS + c);
  // центр первым, затем кольцо от середин сторон к углам
  const dist = (i: number) => Math.abs((i % COLS) - 2) + Math.abs(Math.floor(i / COLS) - 2);
  center.sort((a, b) => dist(a) - dist(b));
  ring.sort((a, b) => dist(a) - dist(b) || a - b);
  return [...center, ...ring];
})();

export const unlockedCount = (s: State) => Math.min(CELLS, START_CELLS + s.fieldLvl);
export const unlockedSet = (s: State) => new Set(UNLOCK_ORDER.slice(0, unlockedCount(s)));

// Монеты с одного растения за один тик (без множителей)
export const plantTick = (tier: number) => Math.ceil(Math.pow(2.4, tier));

export function multiplier(s: State, now = Date.now()) {
  const income = 1 + 0.2 * s.incomeLvl;
  const golden = 1 + 0.1 * s.golden;
  const boost = now < s.boostUntil ? 2 : 1;
  return income * golden * boost;
}

export function incomePerSec(s: State, now = Date.now(), withBoost = true) {
  let base = 0;
  for (const t of s.grid) if (t >= 0) base += plantTick(t);
  const m = withBoost ? multiplier(s, now) : multiplier({ ...s, boostUntil: 0 }, now);
  return (base * m) / (TICK_MS / 1000);
}

export const bagCapacity = (s: State) => 5 + Math.floor(s.bagLvl / 3);
export const bagRechargeMs = (s: State) => Math.max(2000, 6000 * Math.pow(0.9, s.bagLvl));

// Улучшения за монеты
export type UpgradeId = 'seed' | 'field' | 'income' | 'bag';
export type UpgradeDef = { id: UpgradeId; max: number; cost: (lvl: number) => number };

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'seed', max: 6,
    cost: (l) => Math.round(500 * Math.pow(14, l)),
  },
  {
    id: 'field', max: CELLS - START_CELLS,
    cost: (l) => Math.round(30 * Math.pow(1.9, l)),
  },
  {
    id: 'income', max: 999,
    cost: (l) => Math.round(50 * Math.pow(1.6, l)),
  },
  {
    id: 'bag', max: 12,
    cost: (l) => Math.round(40 * Math.pow(2.1, l)),
  },
];

const LVL_KEY: Record<UpgradeId, 'seedLvl' | 'fieldLvl' | 'incomeLvl' | 'bagLvl'> = {
  seed: 'seedLvl', field: 'fieldLvl', income: 'incomeLvl', bag: 'bagLvl',
};

export const upgradeLevel = (s: State, id: UpgradeId) => s[LVL_KEY[id]];

export function buyUpgrade(s: State, def: UpgradeDef): boolean {
  const lvl = upgradeLevel(s, def.id);
  if (lvl >= def.max) return false;
  // семена лучше открытого уровня не продаём: сначала вырасти сам
  if (def.id === 'seed' && s.seedLvl + 1 > s.discovered) return false;
  const cost = def.cost(lvl);
  if (s.coins < cost) return false;
  s.coins -= cost;
  s[LVL_KEY[def.id]]++;
  return true;
}

export function earn(s: State, amount: number) {
  s.coins += amount;
  s.runEarned += amount;
  s.totalEarned += amount;
}

export function freeCells(s: State): number[] {
  return UNLOCK_ORDER.slice(0, unlockedCount(s)).filter((i) => s.grid[i] < 0);
}

// Посадить семечко из мешка. Возвращает клетку или -1.
export function plantSeed(s: State, rnd = Math.random): number {
  if (s.charges <= 0) return -1;
  const free = freeCells(s);
  if (free.length === 0) return -1;
  const cell = free[Math.floor(rnd() * free.length)];
  s.grid[cell] = s.seedLvl;
  s.charges--;
  return cell;
}

// Мешок наполняется со временем
export function rechargeBag(s: State, ms: number) {
  const cap = bagCapacity(s);
  if (s.charges >= cap) {
    s.chargeMs = 0;
    return;
  }
  s.chargeMs += ms;
  const every = bagRechargeMs(s);
  while (s.chargeMs >= every && s.charges < cap) {
    s.chargeMs -= every;
    s.charges++;
  }
  if (s.charges >= cap) s.chargeMs = 0;
}

export type MoveResult = { kind: 'merge'; tier: number; isNew: boolean } | { kind: 'move' } | { kind: 'swap' } | { kind: 'none' };

// Перетаскивание с клетки from на клетку to
export function moveOrMerge(s: State, from: number, to: number): MoveResult {
  if (from === to) return { kind: 'none' };
  const open = unlockedSet(s);
  if (!open.has(from) || !open.has(to)) return { kind: 'none' };
  const a = s.grid[from];
  const b = s.grid[to];
  if (a < 0) return { kind: 'none' };
  if (b < 0) {
    s.grid[to] = a;
    s.grid[from] = -1;
    return { kind: 'move' };
  }
  if (a === b && a < MAX_TIER) {
    const tier = a + 1;
    s.grid[to] = tier;
    s.grid[from] = -1;
    const isNew = tier > s.discovered;
    if (isNew) s.discovered = tier;
    return { kind: 'merge', tier, isNew };
  }
  s.grid[to] = a;
  s.grid[from] = b;
  return { kind: 'swap' };
}

// Продажа в компост: чтобы огород не застревал, если нет пар
export const sellPrice = (s: State, tier: number) => Math.ceil(plantTick(tier) * 4 * multiplier({ ...s, boostUntil: 0 }));

export function sell(s: State, cell: number): number {
  const t = s.grid[cell];
  if (t < 0) return 0;
  const price = sellPrice(s, t);
  s.grid[cell] = -1;
  earn(s, price);
  return price;
}

// Оффлайн-доход за время отсутствия
export function offlineEarnings(s: State, now = Date.now()) {
  const secs = Math.max(0, Math.min(OFFLINE_CAP_S, (now - s.lastSeen) / 1000));
  return { secs, coins: Math.floor(incomePerSec(s, now, false) * secs * OFFLINE_RATE) };
}

// Перерождение: золотые семена за всё заработанное в этом круге (первое семечко на 1M монет)
export const prestigeGain = (s: State) => Math.floor(Math.cbrt(s.runEarned / 1_000_000));

export function prestige(s: State, now = Date.now()): State {
  const gain = prestigeGain(s);
  const fresh = newState(now);
  fresh.golden = s.golden + gain;
  fresh.prestiges = s.prestiges + 1;
  fresh.discovered = s.discovered;
  fresh.totalEarned = s.totalEarned;
  return fresh;
}

// Короткая запись больших чисел: 1.2K, 3.4M, 5.6B...
const SUFFIX = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae'];
export function fmt(n: number): string {
  if (n < 10 && n % 1 !== 0) return n.toFixed(1).replace(/\.0$/, '');
  if (n < 1000) return String(Math.floor(n));
  let i = 0;
  while (n >= 1000 && i < SUFFIX.length - 1) {
    n /= 1000;
    i++;
  }
  return `${n >= 100 ? Math.floor(n) : n.toFixed(n >= 10 ? 1 : 2).replace(/\.?0+$/, '')}${SUFFIX[i]}`;
}

// Чтение старого/битого сохранения: недостающие поля берём из нового состояния
export function parseState(raw: string | null, now = Date.now()): State | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<State>;
    const s = { ...newState(now), ...d } as State;
    if (!Array.isArray(s.grid) || s.grid.length !== CELLS) s.grid = newState(now).grid;
    s.grid = s.grid.map((t) => (Number.isInteger(t) && t >= -1 && t <= MAX_TIER ? t : -1));
    for (const k of ['coins', 'runEarned', 'totalEarned', 'lastSeen', 'boostUntil'] as const) if (!Number.isFinite(s[k])) s[k] = 0;
    return s;
  } catch {
    return null;
  }
}
