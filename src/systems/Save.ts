// Сохранение в localStorage. На неделе 3 заменить на data-модуль SDK CrazyGames.
export type SaveData = {
  coins: number;
  best: number; // лучший результат в секундах
  meta: Record<string, number>; // уровни постоянных улучшений
};

const KEY = 'garden-survivors-save';

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { coins: 0, best: 0, meta: {}, ...JSON.parse(raw) };
  } catch {
    // приватный режим или битые данные: начинаем с нуля
  }
  return { coins: 0, best: 0, meta: {} };
}

export function writeSave(data: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // без сохранения игра всё равно работает
  }
}
