// Цепочка растений: два одинаковых сливаются в следующее.
// Растение уровня t стоит 2^t семечек, а приносит ~2.4^t, поэтому сливать всегда выгоднее, чем держать пару.
export type PlantDef = { ru: string; en: string; color: number };

export const PLANTS: PlantDef[] = [
  { ru: 'Росток', en: 'Sprout', color: 0x8bc34a },
  { ru: 'Клевер', en: 'Clover', color: 0x4caf50 },
  { ru: 'Морковка', en: 'Carrot', color: 0xff8f00 },
  { ru: 'Редиска', en: 'Radish', color: 0xe91e63 },
  { ru: 'Помидор', en: 'Tomato', color: 0xe53935 },
  { ru: 'Капуста', en: 'Cabbage', color: 0x9ccc65 },
  { ru: 'Тыква', en: 'Pumpkin', color: 0xfb8c00 },
  { ru: 'Подсолнух', en: 'Sunflower', color: 0xfdd835 },
  { ru: 'Роза', en: 'Rose', color: 0xd81b60 },
  { ru: 'Лотос', en: 'Lotus', color: 0xf48fb1 },
  { ru: 'Кактус', en: 'Cactus', color: 0x43a047 },
  { ru: 'Яблоня', en: 'Apple Tree', color: 0x2e7d32 },
  { ru: 'Хрустальный цветок', en: 'Crystal Flower', color: 0x4dd0e1 },
  { ru: 'Волшебный дуб', en: 'Magic Oak', color: 0x6d4c41 },
  { ru: 'Звёздный цветок', en: 'Star Flower', color: 0xffd54f },
];

export const MAX_TIER = PLANTS.length - 1;
