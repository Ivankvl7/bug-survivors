import bridge from '@vkontakte/vk-bridge';
import { AdHooks, PlatformImpl, local } from './types';

// VK Игры (мини-приложение ВКонтакте) через VK Bridge: https://dev.vk.com/ru/bridge/overview
// VK открывает игру с параметрами запуска в адресе (vk_app_id, vk_language, sign...).
// Без них мы не внутри VK (локальный запуск): играем без Bridge.

const params = new URLSearchParams(location.search);
const insideVk = params.has('vk_app_id');

let ready = false;
const cache = new Map<string, string>();

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => window.setTimeout(() => rej(new Error('timeout')), ms))]);
}

// Прогреваем рекламу заранее, чтобы показ начинался быстрее
function preloadAds() {
  void bridge.send('VKWebAppCheckNativeAds', { ad_format: 'interstitial' }).catch(() => undefined);
  void bridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => undefined);
}

const impl: PlatformImpl = {
  async init() {
    if (!insideVk) return false;
    try {
      await withTimeout(bridge.send('VKWebAppInit'), 4000);
      ready = true;
      // Облачные сохранения VK (привязаны к игроку). Подтягиваем заранее: чтение в игре синхронное.
      try {
        const { keys } = await withTimeout(bridge.send('VKWebAppStorageGet', { keys: ['last-gardener-save'] }), 4000);
        for (const { key, value } of keys) if (value) cache.set(key, value);
      } catch (e) {
        console.info('[platform] VK storage недоступен, сохраняем в localStorage', e);
      }
      preloadAds();
      return true;
    } catch (e) {
      console.info('[platform] VK Bridge недоступен, играем без него', e);
      return false;
    }
  },

  // VK пишет украинский и казахский как ua и kz, приводим к обычным кодам
  lang: () => ({ ua: 'uk', kz: 'kk' })[params.get('vk_language') ?? ''] ?? params.get('vk_language'),
  loadingStop: () => undefined,
  gameplayStart: () => undefined,
  gameplayStop: () => undefined,
  happytime: () => undefined,

  async midgame(h: AdHooks) {
    if (!ready) return;
    h.onStart();
    try {
      await bridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' });
    } catch {
      // рекламы нет: просто продолжаем
    }
    h.onEnd();
    preloadAds();
  },

  async rewarded(h: AdHooks) {
    if (!ready) return true;
    h.onStart();
    let ok = true;
    try {
      const r = await bridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' });
      ok = r.result;
    } catch (e) {
      // реклама не загрузилась: как и на других площадках, игрок не виноват, воскрешаем
      console.info('[platform] rewarded ad error', e);
    }
    h.onEnd();
    preloadAds();
    return ok;
  },

  getItem(key) {
    return cache.get(key) ?? local.get(key);
  },

  setItem(key, value) {
    cache.set(key, value);
    local.set(key, value);
    if (ready) void bridge.send('VKWebAppStorageSet', { key, value }).catch((e) => console.info('[platform] VK storage set', e));
  },
};

export default impl;
