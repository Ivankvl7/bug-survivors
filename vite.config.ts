import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import playgamaBridge from '@playgama/bridge/vite';

// Под какую площадку собираем: PLATFORM=crazygames (по умолчанию), yandex, vk, gamedistribution, playgama, ok или poki.
// Отличается только модуль src/platform/<площадка>.ts и папка сборки.
const PLATFORMS = ['crazygames', 'yandex', 'vk', 'gamedistribution', 'playgama', 'ok', 'poki'];
const target = process.env.PLATFORM ?? 'crazygames';
if (!PLATFORMS.includes(target)) throw new Error(`Unknown PLATFORM=${target}, expected one of ${PLATFORMS.join(', ')}`);

// base: './' — чтобы билд работал из любой папки (CrazyGames, Яндекс, itch.io)
// Playgama: скрипт bridge первым в <head> и конфиг рядом с index.html (без него не пройти автопроверку)
const playgama = [
  playgamaBridge(),
  {
    name: 'playgama-config',
    generateBundle() {
      this.emitFile({
        type: 'asset' as const,
        fileName: 'playgama-bridge-config.json',
        source: JSON.stringify({ advertisement: { minimumDelayBetweenInterstitial: 180 } }, null, 2),
      });
    },
  },
];

export default defineConfig({
  base: './',
  plugins: target === 'playgama' ? playgama : [],
  resolve: {
    alias: { '@platform-impl': fileURLToPath(new URL(`./src/platform/${target}.ts`, import.meta.url)) },
  },
  build: {
    outDir: target === 'crazygames' ? 'dist' : `dist-${target}`,
    chunkSizeWarningLimit: 2000,
  },
});
