import { sfx } from './Sfx';

// Обёртка над SDK площадки (сейчас CrazyGames SDK v3).
// Вся игра обращается только сюда, поэтому для Яндекс Игр позже хватит заменить этот файл.
// Если SDK не загрузился (нет сети, другая площадка), игра работает как обычно, а реклама просто пропускается.

type AdCallbacks = { adStarted?: () => void; adFinished?: () => void; adError?: (e: unknown) => void };
type CrazySDK = {
  init(): Promise<void>;
  environment: 'local' | 'crazygames' | 'disabled';
  game: { gameplayStart(): void; gameplayStop(): void; loadingStart(): void; loadingStop(): void; happytime(): void };
  ad: { requestAd(type: 'midgame' | 'rewarded', cb: AdCallbacks): void };
  data: { getItem(key: string): string | null; setItem(key: string, value: string): void };
};

const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

class PlatformApi {
  private sdk: CrazySDK | null = null;
  private inGameplay = false;
  private lastMidgameAt = 0;

  get ready() {
    return this.sdk !== null;
  }

  private initPromise: Promise<void> | null = null;

  // Можно вызывать сколько угодно раз: SDK грузится один раз
  init(): Promise<void> {
    this.initPromise ??= this.doInit();
    return this.initPromise;
  }

  private async doInit() {
    try {
      await loadScript(SDK_URL, 4000);
      const sdk = (window as unknown as { CrazyGames?: { SDK: CrazySDK } }).CrazyGames?.SDK;
      if (!sdk) return;
      await sdk.init();
      if (sdk.environment === 'disabled') return; // открыто не на CrazyGames и не на localhost
      this.sdk = sdk;
      sdk.game.loadingStart();
    } catch (e) {
      console.info('[platform] SDK недоступен, играем без него', e);
    }
  }

  loadingStart() {
    this.safe(() => this.sdk?.game.loadingStart());
  }

  loadingStop() {
    this.safe(() => this.sdk?.game.loadingStop());
  }

  // Площадка должна знать, когда игрок реально играет, а когда стоит на паузе или в меню
  gameplayStart() {
    if (this.inGameplay) return;
    this.inGameplay = true;
    this.safe(() => this.sdk?.game.gameplayStart());
  }

  gameplayStop() {
    if (!this.inGameplay) return;
    this.inGameplay = false;
    this.safe(() => this.sdk?.game.gameplayStop());
  }

  // Момент радости: победа, убитый босс
  happytime() {
    this.safe(() => this.sdk?.game.happytime());
  }

  // Межстраничная реклама в естественной паузе (между забегами). Не чаще раза в 3 минуты.
  midgame(): Promise<void> {
    const now = Date.now();
    if (!this.sdk || now - this.lastMidgameAt < 180_000) return Promise.resolve();
    this.lastMidgameAt = now;
    return new Promise((resolve) => {
      this.sdk!.ad.requestAd('midgame', {
        adStarted: () => sfx.setAdPause(true),
        adFinished: () => {
          sfx.setAdPause(false);
          resolve();
        },
        adError: () => {
          sfx.setAdPause(false);
          resolve();
        },
      });
    });
  }

  // Реклама за награду. true = досмотрел, награду выдаём.
  // Без SDK (локальная разработка без сети) награда выдаётся сразу, чтобы можно было тестировать.
  rewarded(): Promise<boolean> {
    if (!this.sdk) return Promise.resolve(true);
    return new Promise((resolve) => {
      this.sdk!.ad.requestAd('rewarded', {
        adStarted: () => sfx.setAdPause(true),
        adFinished: () => {
          sfx.setAdPause(false);
          resolve(true);
        },
        // Нет рекламы (базовый запуск, блокировщик, нечего показать): воскрешаем всё равно,
        // игрок не виноват, а воскрешение и так одно на забег
        adError: (e) => {
          console.info('[platform] rewarded ad error', e);
          sfx.setAdPause(false);
          resolve(true);
        },
      });
    });
  }

  // Облачные сохранения: на CrazyGames данные привязаны к аккаунту игрока, иначе localStorage
  getItem(key: string): string | null {
    try {
      if (this.sdk) return this.sdk.data.getItem(key);
    } catch {
      // модуль данных выключен: падаем на localStorage
    }
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string) {
    try {
      if (this.sdk) return this.sdk.data.setItem(key, value);
    } catch {
      // см. выше
    }
    try {
      localStorage.setItem(key, value);
    } catch {
      // без сохранения игра всё равно работает
    }
  }

  private safe(fn: () => void) {
    try {
      fn();
    } catch (e) {
      console.info('[platform]', e);
    }
  }
}

function loadScript(src: string, timeoutMs: number): Promise<void> {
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

export const platform = new PlatformApi();
