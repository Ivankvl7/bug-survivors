import impl from '@platform-impl';
import { setLang } from './i18n';
import { sfx } from './sfx';

// Обёртка над SDK площадки (то же поведение, что в «Последнем садовнике»):
// межстраничная реклама не чаще раза в 3 минуты, звук глушится на время рекламы.
class PlatformApi {
  private inGameplay = false;
  private lastMidgameAt = 0;
  private sdkReady = false;
  private initPromise: Promise<void> | null = null;
  private hooks = { onStart: () => sfx.setPaused(true), onEnd: () => sfx.setPaused(false) };

  init(): Promise<void> {
    this.initPromise ??= impl.init().then((ok) => {
      this.sdkReady = ok;
      setLang(impl.lang() ?? navigator.language);
    });
    return this.initPromise;
  }
  loadingStop() { this.safe(() => impl.loadingStop()); }
  gameplayStart() {
    if (this.inGameplay) return;
    this.inGameplay = true;
    this.safe(() => impl.gameplayStart());
  }
  gameplayStop() {
    if (!this.inGameplay) return;
    this.inGameplay = false;
    this.safe(() => impl.gameplayStop());
  }
  happytime() { this.safe(() => impl.happytime()); }
  midgame(): Promise<void> {
    const now = Date.now();
    if (!this.sdkReady || now - this.lastMidgameAt < 180_000) return Promise.resolve();
    this.lastMidgameAt = now;
    return impl.midgame(this.hooks).catch(() => this.hooks.onEnd());
  }
  rewarded(): Promise<boolean> {
    if (!this.sdkReady) return Promise.resolve(true); // без SDK награду выдаём сразу (локальная разработка)
    return impl.rewarded(this.hooks).catch(() => (this.hooks.onEnd(), true));
  }
  getItem(key: string) {
    try { return impl.getItem(key); } catch { return null; }
  }
  setItem(key: string, value: string) { this.safe(() => impl.setItem(key, value)); }
  private safe(fn: () => void) {
    try { fn(); } catch (e) { console.info('[platform]', e); }
  }
}
export const platform = new PlatformApi();
