import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// Под какую площадку собираем: PLATFORM=crazygames (по умолчанию) или PLATFORM=yandex.
// Отличается только модуль src/platform/<площадка>.ts и папка сборки.
const PLATFORMS = ['crazygames', 'yandex'];
const target = process.env.PLATFORM ?? 'crazygames';
if (!PLATFORMS.includes(target)) throw new Error(`Unknown PLATFORM=${target}, expected one of ${PLATFORMS.join(', ')}`);

// base: './' — чтобы билд работал из любой папки (CrazyGames, Яндекс, itch.io)
export default defineConfig({
  base: './',
  resolve: {
    alias: { '@platform-impl': fileURLToPath(new URL(`./src/platform/${target}.ts`, import.meta.url)) },
  },
  build: {
    outDir: target === 'crazygames' ? 'dist' : `dist-${target}`,
    chunkSizeWarningLimit: 2000,
  },
});
