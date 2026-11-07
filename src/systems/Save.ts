import { platform } from './Platform';

// Сохранение: на CrazyGames через облачный модуль данных SDK, иначе в localStorage
export type SaveData = {
  coins: number;
  best: number; // лучший результат в секундах
  meta: Record<string, number>; // уровни постоянных улучшений
  awards: string[]; // id открытых достижений
};

const KEY = 'last-gardener-save';

export function loadSave(): SaveData {
  try {
    const raw = platform.getItem(KEY);
    if (raw) return { coins: 0, best: 0, meta: {}, awards: [], ...JSON.parse(raw) };
  } catch {
    // битые данные: начинаем с нуля
  }
  return { coins: 0, best: 0, meta: {}, awards: [] };
}

export function writeSave(data: SaveData) {
  platform.setItem(KEY, JSON.stringify(data));
}
