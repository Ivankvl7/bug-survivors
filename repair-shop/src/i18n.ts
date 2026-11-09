// Двуязычный текст: в данных пишем { en, ru }, в интерфейсе tr('English') с переводом из RU.
export type Lang = 'en' | 'ru';
export type L10n = { en: string; ru: string };
let lang: Lang = 'en';

export function setLang(code: string | null | undefined) {
  const c = (code ?? '').toLowerCase().slice(0, 2);
  lang = ['ru', 'be', 'uk', 'kk', 'uz', 'ky', 'tg', 'hy', 'az', 'ka'].includes(c) ? 'ru' : 'en';
  document.documentElement.lang = lang;
}
export const getLang = () => lang;
export const t = (o: L10n) => o[lang];

const RU: Record<string, string> = {
  'REPAIR SHOP': 'МАСТЕРСКАЯ',
  'Fix phones and laptops. Pick the right tool, return it working!': 'Чини телефоны и ноутбуки. Выбери правильный инструмент и верни устройство рабочим!',
  '▶ PLAY': '▶ ИГРАТЬ',
  'Day {0}': 'День {0}',
  'New order': 'Новый заказ',
  'Customer says:': 'Клиент говорит:',
  'Take the job': 'Взять заказ',
  'Skip': 'Пропустить',
  'Toolbox': 'Инструменты',
  'Parts bin (costs money)': 'Запчасти (платные)',
  'Mistakes: {0}': 'Ошибок: {0}',
  'Hint (ad)': 'Подсказка (реклама)',
  'Power on': 'Включить',
  'It works!': 'Работает!',
  'Still broken…': 'Всё ещё сломано…',
  'Wrong tool!': 'Не тот инструмент!',
  'Wrong part! −${0}': 'Не та запчасть! −${0}',
  'Return the device': 'Отдать владельцу',
  'Job done': 'Заказ выполнен',
  'Job failed': 'Заказ провален',
  'Payout': 'Оплата',
  'Parts': 'Запчасти',
  'Tip': 'Чаевые',
  'Total': 'Итого',
  'x2 payout (ad)': 'x2 оплата (реклама)',
  'Next order': 'Следующий заказ',
  'Upgrades': 'Улучшения',
  'Back': 'Назад',
  'Bought': 'Куплено',
  'Money': 'Деньги',
  'Reputation': 'Репутация',
  'Customer left unhappy. Device was damaged.': 'Клиент ушёл недовольным. Устройство повреждено.',
  'Step {0}/{1}': 'Шаг {0}/{1}',
  'Diagnosis': 'Диагноз',
  'Laptops unlock after 4 jobs': 'Ноутбуки откроются после 4 заказов',
  'Fix it': 'Чиним',
  'Jobs done: {0}': 'Заказов: {0}',
};
export const tr = (en: string, ...a: (string | number)[]) => {
  const s = lang === 'ru' ? (RU[en] ?? en) : en;
  return a.length ? s.replace(/\{(\d)\}/g, (_, i) => String(a[+i])) : s;
};
