import { defineConfig } from 'vite';

// base: './' — чтобы билд работал из любой папки (CrazyGames, itch.io, GitHub Pages)
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 },
});
