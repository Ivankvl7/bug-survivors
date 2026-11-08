// Перевод интерфейса. Ключ — английская строка, как она написана в коде и в json.
// Язык выбирается один раз при запуске: площадка (Яндекс сообщает язык игрока) или язык браузера.
// {0}, {1} — подстановки чисел и имён.

type Lang = 'en' | 'ru';
let lang: Lang = 'en';

export function setLang(code: string | null | undefined) {
  const c = (code ?? '').toLowerCase();
  // русский показываем и игрокам из соседних стран, где его обычно понимают
  lang = ['ru', 'be', 'uk', 'kk', 'uz', 'ky', 'tg', 'hy', 'az', 'ka'].includes(c.slice(0, 2)) ? 'ru' : 'en';
}

export function getLang(): Lang {
  return lang;
}

export function tr(en: string, ...args: (string | number)[]): string {
  const s = lang === 'ru' ? (RU[en] ?? en) : en;
  return args.length ? s.replace(/\{(\d)\}/g, (_, i) => String(args[+i])) : s;
}

const RU: Record<string, string> = {
  // меню
  'THE LAST GARDENER': 'ПОСЛЕДНИЙ САДОВНИК',
  'The plants have risen. Hold the lawn until rescue!': 'Растения восстали. Удержи газон до прихода помощи!',
  '▶  PLAY': '▶  ИГРАТЬ',
  'COINS {0}   •   BEST {1}': 'МОНЕТЫ {0}   •   РЕКОРД {1}',
  MAX: 'МАКС',
  'Move: WASD / arrows  •  Phone: drag anywhere': 'Движение: WASD / стрелки  •  Телефон: веди пальцем',
  // прокачка за монеты
  Health: 'Здоровье',
  '+10 max HP': '+10 к здоровью',
  Damage: 'Урон',
  '+5% damage': '+5% урона',
  Speed: 'Скорость',
  '+5% move speed': '+5% скорости',
  Magnet: 'Магнит',
  '+15 pickup radius': '+15 к радиусу сбора',
  'Fast Learner': 'Смекалка',
  '+10% XP': '+10% опыта',
  // забег
  'RESCUE IN': 'ПОМОЩЬ ЧЕРЕЗ',
  'LV {0}    ✂ {1}': 'УР {0}    ✂ {1}',
  'Drag anywhere to move': 'Веди пальцем, чтобы двигаться',
  'Move with WASD or arrows': 'Двигайся на WASD или стрелках',
  'Your tools attack on their own. Survive until rescue!': 'Инструменты бьют сами. Продержись до прихода помощи!',
  'SURROUNDED! BREAK OUT!': 'ОКРУЖИЛИ! ПРОРЫВАЙСЯ!',
  'A GIANT PLANT APPEARS!': 'ПОЯВИЛОСЬ ГИГАНТСКОЕ РАСТЕНИЕ!',
  'THE ANCIENT OAK AWAKENS!': 'ДРЕВНИЙ ДУБ ПРОСНУЛСЯ!',
  'THE OAK CALLS FOR HELP!': 'ДУБ ЗОВЁТ ПОДМОГУ!',
  'TREASURE CHEST!': 'СУНДУК С СОКРОВИЩЕМ!',
  // повышение уровня
  'LEVEL {0}!': 'УРОВЕНЬ {0}!',
  'EVOLUTION!': 'ЭВОЛЮЦИЯ!',
  'NEW!': 'НОВОЕ!',
  'LV {0}': 'УР {0}',
  'damage {0}→{1}': 'урон {0}→{1}',
  'count {0}→{1}': 'кол-во {0}→{1}',
  faster: 'быстрее',
  'bigger area': 'шире область',
  'pierce {0}': 'пробивает {0}',
  'MAX. Evolves with {0}': 'МАКС. Эволюция с перком «{0}»',
  // оружие
  'Pruning Shears': 'Секатор',
  'Throws shears at the nearest plant': 'Метает ножницы в ближайшее растение',
  'Mower Blades': 'Ножи косилки',
  'Spinning blades circle around you': 'Лезвия кружат вокруг тебя',
  'Weed Killer Aura': 'Аура гербицида',
  'A toxic wave around you hits every plant nearby': 'Ядовитая волна бьёт все растения рядом',
  'Poison Sprayer': 'Опрыскиватель',
  'Sprays poison drops in all directions': 'Брызгает ядом во все стороны',
  'Flying Shovel': 'Летающая лопата',
  'A heavy shovel that pierces everything in front of you': 'Тяжёлая лопата пробивает всё перед тобой',
  'Golden Shears': 'Золотые ножницы',
  'EVOLUTION: a fan of golden shears that cut through rows of plants': 'ЭВОЛЮЦИЯ: веер золотых ножниц режет растения рядами',
  'Lawn Tornado': 'Газонный торнадо',
  'EVOLUTION: a storm of blades spinning wide around you': 'ЭВОЛЮЦИЯ: вихрь лезвий кружит далеко вокруг',
  'Toxic Swamp': 'Ядовитое болото',
  'EVOLUTION: a huge poison pulse, fast and deadly': 'ЭВОЛЮЦИЯ: огромная ядовитая волна, быстрая и смертельная',
  'Acid Rain': 'Кислотный дождь',
  'EVOLUTION: a ring of acid drops bursts out again and again': 'ЭВОЛЮЦИЯ: кольцо кислотных капель снова и снова',
  Excavator: 'Экскаватор',
  'EVOLUTION: five giant shovels crush everything ahead': 'ЭВОЛЮЦИЯ: пять огромных лопат крушат всё впереди',
  // перки
  "Grandpa's Soup": 'Дедушкин суп',
  '+20 max HP and heal': '+20 к здоровью и лечение',
  'Mower Turbo': 'Турбо-косилка',
  '+10% move speed': '+10% скорости',
  Wheelbarrow: 'Тачка',
  '+30 pickup radius': '+30 к радиусу сбора',
  'Double Blades': 'Двойные лезвия',
  '+15% damage': '+15% урона',
  'Strong Tea': 'Крепкий чай',
  '-8% weapon cooldowns': '-8% перезарядки оружия',
  // смерть и итоги
  'THE GARDENER FELL...': 'САДОВНИК ПАЛ...',
  'Watch a short ad to get back up with half HP': 'Посмотри короткую рекламу и встань с половиной здоровья',
  '▶  REVIVE': '▶  ВСТАТЬ',
  'Give up': 'Сдаться',
  'THE LAWN IS SAVED!': 'ГАЗОН СПАСЁН!',
  'THE PLANTS WON': 'РАСТЕНИЯ ПОБЕДИЛИ',
  '3 MIN': '3 МИН',
  WIN: 'ПОБЕДА',
  OAK: 'ДУБ',
  'Survived {0}   •   Plants cut {1}   •   Level {2}': 'Выжил {0}   •   Срезано {1}   •   Уровень {2}',
  '+{0} coins': '+{0} монет',
  'NEW AWARD: {0}': 'НОВАЯ НАГРАДА: {0}',
  '▶  PLAY AGAIN': '▶  ЕЩЁ РАЗ',
  UPGRADES: 'ПРОКАЧКА',
  // награды
  'AWARDS  {0}/{1}': 'НАГРАДЫ  {0}/{1}',
  BACK: 'НАЗАД',
  'Weekend Gardener': 'Дачник выходного дня',
  'Cut 100 plants in one run': 'Срежь 100 растений за забег',
  'Hold the Line': 'Держать оборону',
  'Survive 5 minutes': 'Продержись 5 минут',
  'Treasure Hunter': 'Кладоискатель',
  'Open 3 chests in one run': 'Открой 3 сундука за забег',
  Evolution: 'Эволюция',
  'Evolve a weapon': 'Эволюционируй оружие',
  'Human Lawnmower': 'Человек-газонокосилка',
  'Cut 1000 plants in one run': 'Срежь 1000 растений за забег',
  'Lawn Saved': 'Газон спасён',
  'Win a run': 'Выиграй забег',
  'Oak Slayer': 'Дубоборец',
  'Cut down the Ancient Oak': 'Сруби Древний дуб',
  'No Second Chances': 'Без второго шанса',
  'Win without reviving': 'Победи без воскрешения',
};
