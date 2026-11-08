import { platform } from './Platform';
import { newState, parseState, type State } from './economy.ts';

// Одно состояние на всю игру. Сохраняется через CrazyGames Data Module (облако), иначе в localStorage.
const KEY = 'merge-garden-save';

export const store = { s: newState() as State };

export function loadState() {
  store.s = parseState(platform.getItem(KEY)) ?? newState();
  return store.s;
}

export function saveState() {
  store.s.lastSeen = Date.now();
  platform.setItem(KEY, JSON.stringify(store.s));
}
