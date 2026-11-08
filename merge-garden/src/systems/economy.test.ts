// Быстрые проверки правил и симуляция бота, который играет жадно: показывает темп открытия растений.
// Запуск: npm test
import assert from 'node:assert/strict';
import { MAX_TIER, PLANTS } from '../data/plants.ts';
import * as E from './economy.ts';

const t0 = 1_000_000;
// слияние, перемещение, обмен
{
  const s = E.newState(t0);
  const [a, b, c] = E.UNLOCK_ORDER;
  assert.equal(s.grid[a], 0);
  assert.deepEqual(E.moveOrMerge(s, a, b), { kind: 'merge', tier: 1, isNew: true });
  assert.equal(s.grid[b], 1);
  assert.equal(s.grid[a], -1);
  assert.deepEqual(E.moveOrMerge(s, b, c), { kind: 'move' });
  s.grid[a] = 0;
  assert.deepEqual(E.moveOrMerge(s, a, c), { kind: 'swap' });
  assert.equal(s.grid[a], 1);
  // запертая клетка
  assert.deepEqual(E.moveOrMerge(s, a, E.UNLOCK_ORDER[24]), { kind: 'none' });
  s.grid[a] = MAX_TIER;
  s.grid[c] = MAX_TIER;
  assert.deepEqual(E.moveOrMerge(s, a, c), { kind: 'swap' });
}
// мешок и оффлайн
{
  const s = E.newState(t0);
  s.charges = 0;
  E.rechargeBag(s, 6000);
  assert.equal(s.charges, 1);
  E.rechargeBag(s, 1e9);
  assert.equal(s.charges, E.bagCapacity(s));
  const off = E.offlineEarnings({ ...s, lastSeen: t0 }, t0 + 100 * 3600_000);
  assert.equal(off.secs, E.OFFLINE_CAP_S);
  assert.ok(E.parseState('garbage') === null);
  assert.equal(E.parseState(JSON.stringify({ coins: 5 }))!.coins, 5);
  assert.equal(E.fmt(1234), '1.23K');
  assert.equal(E.fmt(999), '999');
}
// перерождение сохраняет книгу и золото
{
  const s = E.newState(t0);
  s.runEarned = 8_000_000;
  s.discovered = 7;
  const p = E.prestige(s, t0);
  assert.equal(p.golden, 2);
  assert.equal(p.discovered, 7);
  assert.equal(p.coins, 0);
}

// Симуляция: бот раз в секунду сажает, сливает любые пары и покупает самое дешёвое улучшение
{
  const s = E.newState(0);
  const firstSeen: Record<number, number> = {};
  for (let sec = 0; sec < 3 * 3600; sec++) {
    const now = sec * 1000;
    E.rechargeBag(s, 1000);
    while (E.plantSeed(s) >= 0);
    let merged = true;
    while (merged) {
      merged = false;
      const open = E.UNLOCK_ORDER.slice(0, E.unlockedCount(s));
      outer: for (const i of open)
        for (const j of open)
          if (i !== j && s.grid[i] >= 0 && s.grid[i] === s.grid[j] && s.grid[i] < MAX_TIER) {
            E.moveOrMerge(s, i, j);
            merged = true;
            break outer;
          }
    }
    if (E.freeCells(s).length === 0 && s.charges > 0) {
      // поле забито без пар: продаём самое слабое
      const open = E.UNLOCK_ORDER.slice(0, E.unlockedCount(s));
      const weakest = open.reduce((m, i) => (s.grid[i] < s.grid[m] ? i : m), open[0]);
      E.sell(s, weakest);
    }
    E.earn(s, E.incomePerSec(s, now));
    const affordable = E.UPGRADES.filter((u) => E.upgradeLevel(s, u.id) < u.max).sort((a, b) => a.cost(E.upgradeLevel(s, a.id)) - b.cost(E.upgradeLevel(s, b.id)));
    for (const u of affordable) if (E.buyUpgrade(s, u)) break;
    if (!(s.discovered in firstSeen)) firstSeen[s.discovered] = sec;
  }
  console.log('Бот: когда открыто растение (мин:сек)');
  for (const [t, sec] of Object.entries(firstSeen)) console.log(`  ${t.padStart(2)} ${PLANTS[+t].ru.padEnd(20)} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`);
  console.log(`  за 3 часа заработано ${E.fmt(s.runEarned)}, золотых семян за перерождение: ${E.prestigeGain(s)}`);
  console.log(`  улучшения: семена ${s.seedLvl}, поле ${s.fieldLvl}, удобрения ${s.incomeLvl}, мешок ${s.bagLvl}`);
}
console.log('ok');
