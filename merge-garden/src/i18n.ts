import { PLANTS } from './data/plants.ts';
import { bagCapacity, bagRechargeMs, CELLS, unlockedCount, type State, type UpgradeId } from './systems/economy.ts';

// Два языка: английский для CrazyGames, русский для русскоязычных игроков (и Яндекс Игр позже).
// Язык берётся из браузера, для проверки можно открыть игру с ?lang=ru или ?lang=en
function detect(): 'ru' | 'en' {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'ru' || q === 'en') return q;
    return (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
  } catch {
    return 'en';
  }
}
export const LANG = detect();
const RU = LANG === 'ru';

const ru = {
  perSec: (x: string) => `${x} в сек`,
  boost: '📺 x2 доход на 5 минут',
  boostActive: (t: string) => `x2 доход: ${t}`,
  compost: 'Компост',
  compostHint: 'Перетащи сюда растение, чтобы продать',
  upgrades: 'Улучшения',
  bagEmpty: 'Мешок пуст, семена скоро появятся',
  noRoom: 'Нет места: сливай растения или продай в компост',
  adUnavailable: 'Реклама сейчас недоступна, попробуй позже',
  newPlant: 'Новое растение!',
  book: (n: number, of: number) => `Книга огорода ${n}/${of}`,
  perTick: (x: string) => `🪙 ${x} / 3 с`,
  lvl: 'ур.',
  max: 'Максимум',
  growFirst: (name: string) => `Сначала вырасти: ${name}`,
  upTitle: { seed: 'Семена получше', field: 'Больше грядок', income: 'Удобрения', bag: 'Быстрый мешок' } as Record<UpgradeId, string>,
  upEffect: {
    seed: (s: State) => `Из мешка: ${PLANTS[s.seedLvl].ru}`,
    field: (s: State) => `Грядок: ${unlockedCount(s)} из ${CELLS}`,
    income: (s: State) => `Доход +${s.incomeLvl * 20}%`,
    bag: (s: State) => `Семечко раз в ${(bagRechargeMs(s) / 1000).toFixed(1)} с, в мешке до ${bagCapacity(s)}`,
  },
  prestige: 'Перерождение',
  prestigeInfo: (golden: number, gain: number, next: string, run: string) =>
    `Золотых семян: ${golden} (доход +${golden * 10}%). Огород начнётся заново, книга растений останется. ` +
    (gain > 0 ? `Сейчас получишь +${gain}. Следующее семечко на ${next} монет за круг.` : `Первое семечко за ${next} монет за круг (сейчас ${run}).`),
  prestigeBtn: (gain: number) => `Переродиться: +${gain}`,
  prestigeEarly: 'Пока рано',
  prestigeSure: 'Точно? Нажми ещё раз',
  welcome: 'С возвращением!',
  away: (t: string) => `Пока тебя не было ${t},\nогород вырастил:`,
  cap: 'Копится максимум 8 часов',
  takeX2: (x: string) => `📺 Забрать x2: ${x}`,
  take: 'Забрать',
  adUnavailableShort: 'Реклама сейчас недоступна',
  time: (h: number, m: number, s: number) => (h > 0 ? `${h} ч ${m} мин` : m > 0 ? `${m} мин` : `${s} с`),
};

const en: typeof ru = {
  perSec: (x) => `${x}/sec`,
  boost: '📺 x2 income for 5 min',
  boostActive: (t) => `x2 income: ${t}`,
  compost: 'Compost',
  compostHint: 'Drag a plant here to sell it',
  upgrades: 'Upgrades',
  bagEmpty: 'The bag is empty, new seeds are coming',
  noRoom: 'No room: merge plants or sell one to the compost',
  adUnavailable: 'No ad available right now, try later',
  newPlant: 'New plant!',
  book: (n, of) => `Garden Book ${n}/${of}`,
  perTick: (x) => `🪙 ${x} / 3s`,
  lvl: 'lvl',
  max: 'Max',
  growFirst: (name) => `Grow a ${name} first`,
  upTitle: { seed: 'Better Seeds', field: 'More Beds', income: 'Fertilizer', bag: 'Faster Bag' },
  upEffect: {
    seed: (s) => `The bag gives ${PLANTS[s.seedLvl].en}`,
    field: (s) => `Beds: ${unlockedCount(s)} of ${CELLS}`,
    income: (s) => `Income +${s.incomeLvl * 20}%`,
    bag: (s) => `A seed every ${(bagRechargeMs(s) / 1000).toFixed(1)}s, holds ${bagCapacity(s)}`,
  },
  prestige: 'Rebirth',
  prestigeInfo: (golden, gain, next, run) =>
    `Golden seeds: ${golden} (income +${golden * 10}%). The garden starts over, the Garden Book stays. ` +
    (gain > 0 ? `You will get +${gain} now. Next seed at ${next} coins this round.` : `First seed at ${next} coins this round (now ${run}).`),
  prestigeBtn: (gain) => `Rebirth: +${gain}`,
  prestigeEarly: 'Not yet',
  prestigeSure: 'Sure? Tap again',
  welcome: 'Welcome back!',
  away: (t) => `While you were away for ${t},\nyour garden made:`,
  cap: 'Collects for up to 8 hours',
  takeX2: (x) => `📺 Collect x2: ${x}`,
  take: 'Collect',
  adUnavailableShort: 'No ad available right now',
  time: (h, m, s) => (h > 0 ? `${h}h ${m}m` : m > 0 ? `${m} min` : `${s}s`),
};

export const T = RU ? ru : en;
export const plantName = (tier: number) => (RU ? PLANTS[tier].ru : PLANTS[tier].en);
export function fmtTime(secs: number) {
  return T.time(Math.floor(secs / 3600), Math.floor((secs % 3600) / 60), Math.floor(secs));
}
