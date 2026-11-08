// Что игра ждёт от любой площадки. Реализация выбирается при сборке:
// npm run build:crazy → crazygames.ts, npm run build:yandex → yandex.ts (см. vite.config.ts).
// Любой метод может тихо ничего не делать: если SDK не загрузился, игра работает как обычно.

export type AdHooks = { onStart(): void; onEnd(): void };

export interface PlatformImpl {
  /** Загрузить и запустить SDK. Не должен бросать исключения. true — SDK работает. */
  init(): Promise<boolean>;
  /** Язык игрока по данным площадки ('ru', 'en'...), или null — тогда берём язык браузера. */
  lang(): string | null;
  loadingStop(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  happytime(): void;
  /** Межстраничная реклама. Промис завершается, когда игру можно продолжать. */
  midgame(hooks: AdHooks): Promise<void>;
  /** Реклама за награду. true — выдать награду. */
  rewarded(hooks: AdHooks): Promise<boolean>;
  /** Сохранения. Синхронное чтение: init() заранее подтягивает данные. */
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function loadScript(src: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    const timer = window.setTimeout(() => reject(new Error('timeout')), timeoutMs);
    s.src = src;
    s.async = true;
    s.onload = () => {
      window.clearTimeout(timer);
      resolve();
    };
    s.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('load failed'));
    };
    document.head.appendChild(s);
  });
}

export const local = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // без сохранения игра всё равно работает
    }
  },
};
