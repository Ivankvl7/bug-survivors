import impl from '@platform-impl';
import { setLang } from '../i18n';
import { sfx } from './Sfx';

// Обёртка над SDK площадки. Вся игра обращается только сюда.
// Конкретная площадка (CrazyGames, Яндекс) подставляется при сборке, см. src/platform и vite.config.ts.
// Здесь общие правила: не дёргать gameplayStart дважды, глушить звук на время рекламы,
// межстраничную рекламу показывать не чаще раза в 3 минуты.

class PlatformApi {
  private inGameplay = false;
  private lastMidgameAt = 0;
  private sdkReady = false;
  private initPromise: Promise<void> | null = null;
  private adHooks = { onStart: () => sfx.setAdPause(true), onEnd: () => sfx.setAdPause(false) };

  get ready() {
    return this.sdkReady;
  }

  // Можно вызывать сколько угодно раз: SDK грузится один раз
  init(): Promise<void> {
    this.initPromise ??= impl.init().then((ok) => {
      this.sdkReady = ok;
      setLang(impl.lang() ?? navigator.language);
    });
    return this.initPromise;
  }

  loadingStop() {
    this.safe(() => impl.loadingStop());
  }

  // Площадка должна знать, когда игрок реально играет, а когда стоит на паузе или в меню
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

  // Момент радости: победа, убитый босс
  happytime() {
    this.safe(() => impl.happytime());
  }

  // Межстраничная реклама в естественной паузе (между забегами). Не чаще раза в 3 минуты.
  midgame(): Promise<void> {
    const now = Date.now();
    if (!this.sdkReady || now - this.lastMidgameAt < 180_000) return Promise.resolve();
    this.lastMidgameAt = now;
    return impl.midgame(this.adHooks).catch(() => this.adHooks.onEnd());
  }

  // Реклама за награду. true = досмотрел, награду выдаём.
  // Без SDK (локальная разработка без сети) награда выдаётся сразу, чтобы можно было тестировать.
  rewarded(): Promise<boolean> {
    if (!this.sdkReady) return Promise.resolve(true);
    return impl.rewarded(this.adHooks).catch(() => {
      this.adHooks.onEnd();
      return true;
    });
  }

  getItem(key: string): string | null {
    try {
      return impl.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string) {
    this.safe(() => impl.setItem(key, value));
  }

  private safe(fn: () => void) {
    try {
      fn();
    } catch (e) {
      console.info('[platform]', e);
    }
  }
}

export const platform = new PlatformApi();
