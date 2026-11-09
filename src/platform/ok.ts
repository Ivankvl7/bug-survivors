import { AdHooks, PlatformImpl, loadScript, local } from './types';

// Одноклассники (OK Игры), JS SDK FAPI: https://apiok.ru/dev/sdk/js
// OK открывает игру с параметрами в адресе (api_server, apiconnection...). Без них мы не внутри OK.
// Ответы рекламы приходят в глобальную функцию API_callback(method, result, data).
// Облака и языка в SDK нет: сохраняем в localStorage, язык берём из браузера.

type Fapi = {
  Util: { getRequestParameters(): Record<string, string> };
  init(apiServer: string, apiConnection: string, ok: () => void, fail: (e: unknown) => void): void;
  UI: { showAd(): void; loadAd(): void; showLoadedAd(): void };
};
type Callback = (method: string, result: string, data: string) => void;

const params = new URLSearchParams(location.search);
const insideOk = params.has('api_server') && params.has('apiconnection');
const w = window as unknown as { FAPI?: Fapi; API_callback?: Callback };

let fapi: Fapi | null = null;
let rewardedLoaded = false;
// Ждущие ответа вызовы: method → обработчик
const waiting = new Map<string, (result: string, data: string) => void>();

function call(method: 'showAd' | 'loadAd' | 'showLoadedAd', timeoutMs: number): Promise<{ result: string; data: string }> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      waiting.delete(method);
      resolve({ result: 'error', data: 'timeout' });
    }, timeoutMs);
    waiting.set(method, (result, data) => {
      // showAd присылает сначала ad_prepared, ждём итог: ad_shown или ошибку
      if (method === 'showAd' && data === 'ad_prepared') return;
      window.clearTimeout(timer);
      waiting.delete(method);
      resolve({ result, data });
    });
    fapi!.UI[method]();
  });
}

function preloadRewarded() {
  if (!fapi) return;
  void call('loadAd', 15_000).then((r) => (rewardedLoaded = r.result === 'ok' && r.data === 'ready'));
}

const impl: PlatformImpl = {
  async init() {
    if (!insideOk) return false;
    try {
      await loadScript('https://api.ok.ru/js/fapi5.js', 6000);
      const F = w.FAPI;
      if (!F) return false;
      w.API_callback = (method, result, data) => waiting.get(method)?.(result, data);
      const p = F.Util.getRequestParameters();
      await new Promise<void>((resolve, reject) => F.init(p.api_server, p.apiconnection, resolve, reject));
      fapi = F;
      preloadRewarded();
      return true;
    } catch (e) {
      console.info('[platform] OK SDK недоступен, играем без него', e);
      return false;
    }
  },

  lang: () => null,
  loadingStop: () => undefined,
  gameplayStart: () => undefined,
  gameplayStop: () => undefined,
  happytime: () => undefined,

  async midgame(h: AdHooks) {
    if (!fapi) return;
    h.onStart();
    await call('showAd', 60_000);
    h.onEnd();
  },

  async rewarded(h: AdHooks) {
    if (!fapi) return true;
    // рекламы нет (не загрузилась, блокировщик): игрок не виноват, воскрешаем
    if (!rewardedLoaded) {
      preloadRewarded();
      return true;
    }
    rewardedLoaded = false;
    h.onStart();
    const r = await call('showLoadedAd', 120_000);
    h.onEnd();
    // OK просит выдерживать 10–15 секунд между вызовами рекламы
    window.setTimeout(preloadRewarded, 15_000);
    // ok + complete (веб) или ok + ad_shown (Android): досмотрел
    if (r.result === 'ok') return r.data === 'complete' || r.data === 'ad_shown';
    return r.result !== 'cancel'; // закрыл раньше времени: без награды, ошибка рекламы: воскрешаем
  },

  getItem: (key) => local.get(key),
  setItem: (key, value) => local.set(key, value),
};

export default impl;
