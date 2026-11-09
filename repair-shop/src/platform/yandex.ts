import { AdHooks, PlatformImpl, loadScript, local } from './types';

// Yandex Games SDK v2: https://yandex.ru/dev/games/doc/ru/sdk/sdk-about
// На Яндексе SDK лежит по адресу /sdk.js рядом с игрой. Локально грузим его с CDN,
// там YaGames.init() работает в тестовом режиме.

type Player = { getData(keys?: string[]): Promise<Record<string, unknown>>; setData(data: Record<string, unknown>, flush?: boolean): Promise<void> };
type YSDK = {
  environment: { i18n: { lang: string } };
  features: {
    LoadingAPI?: { ready(): void };
    GameplayAPI?: { start(): void; stop(): void };
  };
  adv: {
    showFullscreenAdv(o: { callbacks: { onOpen?: () => void; onClose?: (wasShown: boolean) => void; onError?: (e: unknown) => void; onOffline?: () => void } }): void;
    showRewardedVideo(o: { callbacks: { onOpen?: () => void; onRewarded?: () => void; onClose?: () => void; onError?: (e: unknown) => void } }): void;
  };
  getPlayer(o?: { scopes?: boolean }): Promise<Player>;
};

let ysdk: YSDK | null = null;
let player: Player | null = null;
const cache = new Map<string, string>();

async function loadSdk() {
  try {
    await loadScript('/sdk.js', 4000);
  } catch {
    await loadScript('https://sdk.games.s3.yandex.net/sdk.js', 4000);
  }
}

const impl: PlatformImpl = {
  async init() {
    try {
      await loadSdk();
      const YaGames = (window as unknown as { YaGames?: { init(): Promise<YSDK> } }).YaGames;
      if (!YaGames) return false;
      ysdk = await YaGames.init();
      // Облачные сохранения игрока. Без авторизации Яндекс тоже их хранит (для этого браузера).
      try {
        player = await ysdk.getPlayer({ scopes: false });
        const data = await player.getData();
        for (const [k, v] of Object.entries(data)) if (typeof v === 'string') cache.set(k, v);
      } catch (e) {
        console.info('[platform] Yandex player недоступен, сохраняем в localStorage', e);
      }
      return true;
    } catch (e) {
      console.info('[platform] Yandex SDK недоступен, играем без него', e);
      return false;
    }
  },

  lang: () => ysdk?.environment.i18n.lang ?? null,
  // Яндекс требует сообщить, когда игра готова к игре: по этому сигналу снимается их экран загрузки
  loadingStop: () => ysdk?.features.LoadingAPI?.ready(),
  gameplayStart: () => ysdk?.features.GameplayAPI?.start(),
  gameplayStop: () => ysdk?.features.GameplayAPI?.stop(),
  happytime: () => undefined,

  // Частоту межстраничной рекламы Яндекс ограничивает сам (не чаще раза в минуту)
  midgame(h: AdHooks) {
    if (!ysdk) return Promise.resolve();
    return new Promise((resolve) => {
      ysdk!.adv.showFullscreenAdv({
        callbacks: {
          onOpen: h.onStart,
          onClose: () => (h.onEnd(), resolve()),
          onError: () => (h.onEnd(), resolve()),
          onOffline: () => (h.onEnd(), resolve()),
        },
      });
    });
  },

  rewarded(h: AdHooks) {
    if (!ysdk) return Promise.resolve(true);
    return new Promise((resolve) => {
      let rewarded = false;
      ysdk!.adv.showRewardedVideo({
        callbacks: {
          onOpen: h.onStart,
          onRewarded: () => (rewarded = true),
          onClose: () => (h.onEnd(), resolve(rewarded)),
          // реклама не загрузилась: как и на CrazyGames, игрок не виноват, воскрешаем
          onError: (e) => {
            console.info('[platform] rewarded ad error', e);
            h.onEnd();
            resolve(true);
          },
        },
      });
    });
  },

  getItem(key) {
    return cache.get(key) ?? local.get(key);
  },

  setItem(key, value) {
    cache.set(key, value);
    local.set(key, value);
    if (player) void player.setData(Object.fromEntries(cache)).catch((e) => console.info('[platform] setData', e));
  },
};

export default impl;
