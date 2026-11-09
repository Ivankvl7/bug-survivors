import ids from '../data/platform-ids.json';
import { AdHooks, PlatformImpl, loadScript, local } from './types';

// GameDistribution HTML5 SDK: https://gamedistribution.com/sdk/html5
// gameId выдаёт кабинет GameDistribution, он вписывается в src/data/platform-ids.json.
// Облачных сохранений и языка у GD нет: сохраняем в localStorage, язык берём из браузера.

type GdSdk = { showAd(type?: 'rewarded'): Promise<unknown>; preloadAd(type: 'rewarded'): Promise<unknown> };
const w = window as unknown as { GD_OPTIONS?: unknown; gdsdk?: GdSdk };

// GD сам ставит игру на паузу и снимает с неё событиями. Хуки текущего показа рекламы:
let current: AdHooks | null = null;
let rewardEarned = false;
let adSkipped = false;
let ready = false;

const impl: PlatformImpl = {
  async init() {
    if (!ids.gamedistributionGameId) {
      console.info('[platform] не задан gamedistributionGameId в src/data/platform-ids.json, играем без GD');
      return false;
    }
    w.GD_OPTIONS = {
      gameId: ids.gamedistributionGameId,
      advertisementSettings: { autoplay: false },
      onEvent(event: { name: string }) {
        console.info('[platform] GD event', event.name);
        if (event.name === 'SDK_GAME_PAUSE') current?.onStart();
        if (event.name === 'SDK_GAME_START') current?.onEnd();
        if (event.name === 'SDK_REWARDED_WATCH_COMPLETE' || event.name === 'COMPLETE') rewardEarned = true;
        if (event.name === 'SKIPPED' || event.name === 'USER_CLOSE') adSkipped = true;
      },
    };
    try {
      await loadScript('https://html5.api.gamedistribution.com/main.min.js', 6000);
      ready = !!w.gdsdk;
      if (ready) void w.gdsdk!.preloadAd('rewarded').catch(() => undefined);
      return ready;
    } catch (e) {
      console.info('[platform] GameDistribution SDK недоступен, играем без него', e);
      return false;
    }
  },

  lang: () => null,
  loadingStop: () => undefined,
  gameplayStart: () => undefined,
  gameplayStop: () => undefined,
  happytime: () => undefined,

  async midgame(h: AdHooks) {
    if (!ready) return;
    current = h;
    try {
      await w.gdsdk!.showAd();
    } catch {
      // рекламы нет: продолжаем
    }
    h.onEnd();
    current = null;
  },

  async rewarded(h: AdHooks) {
    if (!ready) return true;
    current = h;
    rewardEarned = false;
    adSkipped = false;
    let ok: boolean;
    try {
      await w.gdsdk!.showAd('rewarded');
      // Промис завершился: реклама показана. Без награды только если игрок явно пропустил или закрыл её.
      ok = rewardEarned || !adSkipped;
    } catch (e) {
      // реклама не загрузилась: как и на других площадках, игрок не виноват, воскрешаем
      console.info('[platform] rewarded ad error', e);
      ok = true;
    }
    h.onEnd();
    current = null;
    void w.gdsdk!.preloadAd('rewarded').catch(() => undefined);
    return ok;
  },

  getItem: (key) => local.get(key),
  setItem: (key, value) => local.set(key, value),
};

export default impl;
