import { AdHooks, PlatformImpl, loadScript, local } from './types';

// Poki SDK: https://sdk.poki.com/html5
// Сохранения у Poki в localStorage, языка SDK не даёт: берём язык браузера.

type Poki = {
  init(): Promise<void>;
  gameLoadingFinished(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  commercialBreak(onStart?: () => void): Promise<void>;
  rewardedBreak(onStart?: () => void): Promise<boolean>;
};

let sdk: Poki | null = null;

// Poki требует, чтобы стрелки, пробел и колесо не прокручивали страницу
function blockPageScroll() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
}

const impl: PlatformImpl = {
  async init() {
    blockPageScroll();
    try {
      await loadScript('https://game-cdn.poki.com/scripts/v2/poki-sdk.js', 6000);
      const s = (window as unknown as { PokiSDK?: Poki }).PokiSDK;
      if (!s) return false;
      await s.init();
      sdk = s;
      return true;
    } catch (e) {
      console.info('[platform] Poki SDK недоступен, играем без него', e);
      return false;
    }
  },

  lang: () => null,
  loadingStop: () => sdk?.gameLoadingFinished(),
  gameplayStart: () => sdk?.gameplayStart(),
  gameplayStop: () => sdk?.gameplayStop(),
  happytime: () => undefined,

  async midgame(h: AdHooks) {
    if (!sdk) return;
    try {
      await sdk.commercialBreak(h.onStart);
    } catch {
      // продолжаем без рекламы
    }
    h.onEnd();
  },

  async rewarded(h: AdHooks) {
    if (!sdk) return true;
    try {
      // true: видео показано, выдаём награду. false: не показано (Poki просит награду не давать)
      const ok = await sdk.rewardedBreak(h.onStart);
      h.onEnd();
      return ok;
    } catch (e) {
      console.info('[platform] rewarded ad error', e);
      h.onEnd();
      return true;
    }
  },

  getItem: (key) => local.get(key),
  setItem: (key, value) => local.set(key, value),
};

export default impl;
