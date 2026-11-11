import { AdHooks, PlatformImpl, local } from './types';

// Playgama Bridge: https://wiki.playgama.com/playgama/bridge-sdk/getting-started
// Скрипт bridge подключается первым в <head> плагином @playgama/bridge/vite (см. vite.config.ts),
// рядом с index.html кладётся playgama-bridge-config.json.
// Сохранения только через bridge.storage: Playgama сам решает, где их хранить (облако площадки или браузер).

type State = string;
type Bridge = {
  initialize(): Promise<void>;
  EVENT_NAME: Record<string, string>;
  platform: {
    language: string;
    isAudioEnabled: boolean;
    sendMessage(m: string): void;
    on(ev: string, cb: (v: boolean) => void): void;
  };
  advertisement: {
    showInterstitial(): void;
    showRewarded(): void;
    on(ev: string, cb: (s: State) => void): void;
  };
  storage: { get(keys: string[]): Promise<(string | null)[]>; set(keys: string[], values: string[]): Promise<void> };
};

const KEYS = ['last-gardener-save'];
let b: Bridge | null = null;
const cache = new Map<string, string>();
// Обработчик текущего показа рекламы: получает состояния opened / closed / rewarded / failed
let onAdState: ((s: State) => void) | null = null;

// Показ рекламы. Итог: 'rewarded' (досмотрел), 'closed' (закрыл), 'failed' (не загрузилась),
// 'skipped' (bridge решил рекламу не показывать: так бывает из-за паузы между показами, и тогда событий нет).
function showAd(h: AdHooks, show: () => void): Promise<'rewarded' | 'closed' | 'failed' | 'skipped'> {
  return new Promise((resolve) => {
    let rewarded = false;
    let opened = false;
    let timer = 0;
    const finish = (r: 'rewarded' | 'closed' | 'failed' | 'skipped') => {
      window.clearTimeout(timer);
      onAdState = null;
      if (opened) h.onEnd();
      resolve(r);
    };
    const wait = (ms: number) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => finish('skipped'), ms);
    };
    onAdState = (s) => {
      if (s === 'loading') wait(10_000);
      if (s === 'opened') {
        window.clearTimeout(timer);
        opened = true;
        h.onStart();
      }
      if (s === 'rewarded') rewarded = true;
      if (s === 'closed') finish(rewarded ? 'rewarded' : 'closed');
      if (s === 'failed') finish('failed');
    };
    wait(3000);
    show();
  });
}

const impl: PlatformImpl = {
  async init() {
    b = (window as unknown as { bridge?: Bridge }).bridge ?? null;
    if (!b) return false;
    try {
      await b.initialize();
      const values = await b.storage.get(KEYS).catch(() => [] as (string | null)[]);
      KEYS.forEach((k, i) => {
        const v = values[i];
        if (typeof v === 'string' && v) cache.set(k, v);
      });
      b.advertisement.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, (s) => onAdState?.(s));
      b.advertisement.on(b.EVENT_NAME.REWARDED_STATE_CHANGED, (s) => onAdState?.(s));
      return true;
    } catch (e) {
      console.info('[platform] Playgama Bridge не запустился, играем без него', e);
      b = null;
      return false;
    }
  },

  lang: () => b?.platform.language ?? null,
  loadingStop: () => b?.platform.sendMessage('game_ready'),
  gameplayStart: () => undefined,
  gameplayStop: () => undefined,
  happytime: () => undefined,

  midgame(h: AdHooks) {
    if (!b) return Promise.resolve();
    return showAd(h, () => b!.advertisement.showInterstitial()).then(() => undefined);
  },

  rewarded(h: AdHooks) {
    if (!b) return Promise.resolve(true);
    // failed: реклама не загрузилась, игрок не виноват, воскрешаем
    return showAd(h, () => b!.advertisement.showRewarded()).then((r) => r !== 'closed');
  },

  // Без bridge (локальный запуск) сохраняем в localStorage
  getItem: (key) => cache.get(key) ?? (b ? null : local.get(key)),

  setItem(key, value) {
    cache.set(key, value);
    if (!b) return local.set(key, value);
    void b.storage.set([key], [value]).catch((e) => console.info('[platform] storage set', e));
  },
};

export default impl;
