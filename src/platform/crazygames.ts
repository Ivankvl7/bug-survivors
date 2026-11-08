import { AdHooks, PlatformImpl, loadScript, local } from './types';

// CrazyGames SDK v3: https://docs.crazygames.com/sdk/

type AdCallbacks = { adStarted?: () => void; adFinished?: () => void; adError?: (e: unknown) => void };
type CrazySDK = {
  init(): Promise<void>;
  environment: 'local' | 'crazygames' | 'disabled';
  game: { gameplayStart(): void; gameplayStop(): void; loadingStart(): void; loadingStop(): void; happytime(): void };
  ad: { requestAd(type: 'midgame' | 'rewarded', cb: AdCallbacks): void };
  data: { getItem(key: string): string | null; setItem(key: string, value: string): void };
};

const SDK_URL = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';

let sdk: CrazySDK | null = null;

const impl: PlatformImpl = {
  async init() {
    try {
      await loadScript(SDK_URL, 4000);
      const s = (window as unknown as { CrazyGames?: { SDK: CrazySDK } }).CrazyGames?.SDK;
      if (!s) return false;
      await s.init();
      if (s.environment === 'disabled') return false; // открыто не на CrazyGames и не на localhost
      sdk = s;
      s.game.loadingStart();
      return true;
    } catch (e) {
      console.info('[platform] CrazyGames SDK недоступен, играем без него', e);
      return false;
    }
  },

  lang: () => null,
  loadingStop: () => sdk?.game.loadingStop(),
  gameplayStart: () => sdk?.game.gameplayStart(),
  gameplayStop: () => sdk?.game.gameplayStop(),
  happytime: () => sdk?.game.happytime(),

  midgame(h: AdHooks) {
    if (!sdk) return Promise.resolve();
    return new Promise((resolve) => {
      sdk!.ad.requestAd('midgame', {
        adStarted: h.onStart,
        adFinished: () => (h.onEnd(), resolve()),
        adError: () => (h.onEnd(), resolve()),
      });
    });
  },

  rewarded(h: AdHooks) {
    if (!sdk) return Promise.resolve(true);
    return new Promise((resolve) => {
      sdk!.ad.requestAd('rewarded', {
        adStarted: h.onStart,
        adFinished: () => (h.onEnd(), resolve(true)),
        // Нет рекламы (базовый запуск, блокировщик): воскрешаем всё равно, игрок не виноват
        adError: (e) => {
          console.info('[platform] rewarded ad error', e);
          h.onEnd();
          resolve(true);
        },
      });
    });
  },

  // На CrazyGames данные привязаны к аккаунту игрока, иначе localStorage
  getItem(key) {
    try {
      if (sdk) return sdk.data.getItem(key);
    } catch {
      // модуль данных выключен
    }
    return local.get(key);
  },

  setItem(key, value) {
    try {
      if (sdk) return sdk.data.setItem(key, value);
    } catch {
      // см. выше
    }
    local.set(key, value);
  },
};

export default impl;
