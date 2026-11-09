import type { L10n } from './i18n';

export type ToolId = 'screwdriver' | 'pry' | 'heatgun' | 'multimeter' | 'magnifier' | 'tweezers' | 'cleaner' | 'air';
export type PartId = 'battery' | 'screen' | 'ssd';
export type DeviceKind = 'phone' | 'laptop';

export const TOOLS: Record<ToolId, { icon: string; name: L10n }> = {
  screwdriver: { icon: '🪛', name: { en: 'Screwdriver', ru: 'Отвёртка' } },
  pry: { icon: '🔧', name: { en: 'Pry tool', ru: 'Лопатка' } },
  heatgun: { icon: '🔥', name: { en: 'Heat gun', ru: 'Фен' } },
  multimeter: { icon: '📟', name: { en: 'Multimeter', ru: 'Мультиметр' } },
  magnifier: { icon: '🔍', name: { en: 'Magnifier', ru: 'Лупа' } },
  tweezers: { icon: '🥢', name: { en: 'Tweezers', ru: 'Пинцет' } },
  cleaner: { icon: '🧴', name: { en: 'Alcohol cleaner', ru: 'Спирт' } },
  air: { icon: '💨', name: { en: 'Compressed air', ru: 'Сжатый воздух' } },
};

export const PARTS: Record<PartId, { icon: string; name: L10n; cost: number }> = {
  battery: { icon: '🔋', name: { en: 'Battery', ru: 'Батарея' }, cost: 15 },
  screen: { icon: '📱', name: { en: 'Screen', ru: 'Экран' }, cost: 30 },
  ssd: { icon: '💾', name: { en: 'SSD drive', ru: 'SSD-диск' }, cost: 25 },
};

// Как вскрывать и закрывать устройство: верный инструмент на каждом шаге
export const DEVICES: Record<DeviceKind, { icon: string; name: L10n; open: { tool: ToolId; label: L10n }[]; close: { tool: ToolId; label: L10n }[] }> = {
  phone: {
    icon: '📱',
    name: { en: 'Phone', ru: 'Телефон' },
    open: [
      { tool: 'heatgun', label: { en: 'Soften the back-cover glue', ru: 'Размягчить клей задней крышки' } },
      { tool: 'pry', label: { en: 'Pry the cover open', ru: 'Поддеть крышку' } },
    ],
    close: [{ tool: 'pry', label: { en: 'Snap the cover back on', ru: 'Защёлкнуть крышку' } }],
  },
  laptop: {
    icon: '💻',
    name: { en: 'Laptop', ru: 'Ноутбук' },
    open: [{ tool: 'screwdriver', label: { en: 'Unscrew the bottom panel', ru: 'Выкрутить винты нижней панели' } }],
    close: [{ tool: 'screwdriver', label: { en: 'Screw the panel back', ru: 'Закрутить панель' } }],
  },
};

export type Fix = { kind: 'part'; part: PartId } | { kind: 'tool'; tool: ToolId };
export type Fault = {
  id: string;
  device: DeviceKind;
  symptom: L10n;
  diagTool: ToolId;
  clue: L10n;
  fix: Fix;
  fixLabel: L10n;
  pay: number;
};

export const FAULTS: Fault[] = [
  { id: 'p-battery', device: 'phone', symptom: { en: 'It dies at 30% and won\'t turn on again.', ru: 'Садится на 30% и потом не включается.' }, diagTool: 'multimeter', clue: { en: 'Battery voltage: 0.4 V. Dead cell.', ru: 'Напряжение батареи 0,4 В. Банка мертва.' }, fix: { kind: 'part', part: 'battery' }, fixLabel: { en: 'Install the right part', ru: 'Поставить нужную запчасть' }, pay: 60 },
  { id: 'p-screen', device: 'phone', symptom: { en: 'I dropped it. The screen shows stripes.', ru: 'Уронил. На экране полосы.' }, diagTool: 'magnifier', clue: { en: 'Display glass is cracked, the matrix is leaking.', ru: 'Стекло треснуло, матрица потекла.' }, fix: { kind: 'part', part: 'screen' }, fixLabel: { en: 'Install the right part', ru: 'Поставить нужную запчасть' }, pay: 80 },
  { id: 'p-port', device: 'phone', symptom: { en: 'It only charges if I hold the cable just right.', ru: 'Заряжается, только если подержать кабель под углом.' }, diagTool: 'magnifier', clue: { en: 'The charge port is packed with pocket lint.', ru: 'Разъём забит ворсом из кармана.' }, fix: { kind: 'tool', tool: 'tweezers' }, fixLabel: { en: 'Clean it out with the right tool', ru: 'Почистить подходящим инструментом' }, pay: 45 },
  { id: 'p-water', device: 'phone', symptom: { en: 'It fell in the sink. Now the speaker crackles.', ru: 'Упал в раковину. Теперь динамик хрипит.' }, diagTool: 'magnifier', clue: { en: 'Green corrosion on the board contacts.', ru: 'Зелёный налёт коррозии на контактах платы.' }, fix: { kind: 'tool', tool: 'cleaner' }, fixLabel: { en: 'Clean it out with the right tool', ru: 'Почистить подходящим инструментом' }, pay: 65 },
  { id: 'l-battery', device: 'laptop', symptom: { en: 'Only works when plugged in. Unplug and it dies.', ru: 'Работает только от розетки. Отключишь — вырубается.' }, diagTool: 'multimeter', clue: { en: 'Battery holds 0 V. Worn out.', ru: 'Батарея держит 0 В. Износ.' }, fix: { kind: 'part', part: 'battery' }, fixLabel: { en: 'Install the right part', ru: 'Поставить нужную запчасть' }, pay: 90 },
  { id: 'l-fan', device: 'laptop', symptom: { en: 'Loud like a jet and hot enough to fry an egg.', ru: 'Шумит как самолёт и греется как плита.' }, diagTool: 'magnifier', clue: { en: 'The fan is clogged with a wall of dust.', ru: 'Вентилятор забит стеной пыли.' }, fix: { kind: 'tool', tool: 'air' }, fixLabel: { en: 'Clean it out with the right tool', ru: 'Почистить подходящим инструментом' }, pay: 70 },
  { id: 'l-ram', device: 'laptop', symptom: { en: 'Beeps three times and the screen stays black.', ru: 'Пищит три раза, экран чёрный.' }, diagTool: 'magnifier', clue: { en: 'Memory module contacts are oxidised.', ru: 'Контакты модуля памяти окислились.' }, fix: { kind: 'tool', tool: 'cleaner' }, fixLabel: { en: 'Clean it out with the right tool', ru: 'Почистить подходящим инструментом' }, pay: 75 },
  { id: 'l-ssd', device: 'laptop', symptom: { en: 'Says "no operating system found".', ru: 'Пишет «операционная система не найдена».' }, diagTool: 'multimeter', clue: { en: 'The drive draws no power. Dead SSD.', ru: 'Диск не потребляет ток. SSD умер.' }, fix: { kind: 'part', part: 'ssd' }, fixLabel: { en: 'Install the right part', ru: 'Поставить нужную запчасть' }, pay: 110 },
];

export type Upgrade = { id: string; icon: string; name: L10n; desc: L10n; cost: number };
export const UPGRADES: Upgrade[] = [
  { id: 'lamp', icon: '💡', name: { en: 'Bench lamp', ru: 'Лампа' }, desc: { en: '+15% payout on every job', ru: '+15% к оплате за каждый заказ' }, cost: 150 },
  { id: 'mat', icon: '🧰', name: { en: 'Anti-static mat', ru: 'Антистатический коврик' }, desc: { en: 'Mistakes cost half as much', ru: 'Ошибки стоят вдвое меньше' }, cost: 250 },
  { id: 'sign', icon: '🪧', name: { en: 'Shop sign', ru: 'Вывеска' }, desc: { en: 'Customers tip 50% more', ru: 'Чаевые на 50% больше' }, cost: 400 },
];
