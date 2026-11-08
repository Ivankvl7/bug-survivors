# Merge Garden

Idle/merge browser game for CrazyGames (EN) and later Yandex Games (RU). A separate game from The Last Gardener, reusing its stack (Phaser 3 + TypeScript + Vite), the CrazyGames SDK wrapper, synth sounds and wooden UI.

Playable prototype: all plants are drawn in code, no external art yet. The goal is to check that merging is fun.

## Run

```bash
cd merge-garden
npm install
npm run dev      # http://localhost:5173  (?lang=ru or ?lang=en to force a language)
npm test         # rules + a bot that plays 3 hours and prints the unlock pace
npm run build    # production build into dist/
```

## Gameplay

- 5x5 garden. Starts with the centre 3x3 open, the outer ring is bought with "More Beds".
- The seed bag plants a sprout on a free bed. It holds a few seeds and refills over time.
- Drag two equal plants together to grow the next one. 15 plants: Sprout, Clover, Carrot, Radish, Tomato, Cabbage, Pumpkin, Sunflower, Rose, Lotus, Cactus, Apple Tree, Crystal Flower, Magic Oak, Star Flower.
- Every plant makes coins every 3 seconds. A tier-t plant costs 2^t seeds and makes ~2.4^t, so merging always pays.
- Drag a plant to the compost to sell it if the garden gets stuck.
- Upgrades for coins: Better Seeds (bag gives a higher plant), More Beds, Fertilizer (+20% income), Faster Bag.
- Garden Book with every plant; undiscovered ones are silhouettes.
- Offline income: half rate, up to 8 hours, shown in a "Welcome back" window.
- Rebirth: start over for golden seeds (+10% income each). First seed at 1M coins per round, cube-root scaling.
- Ads only by the player's choice: x2 income for 5 minutes, x2 offline income. No forced midgame ads.

## Structure

```
src/
  data/plants.ts         the plant chain (RU + EN names)
  systems/economy.ts     all rules and balance, no Phaser (tested by economy.test.ts)
  systems/store.ts       save/load via CrazyGames Data Module, localStorage fallback
  systems/Platform.ts    CrazyGames SDK v3 wrapper (from The Last Gardener)
  systems/Sfx.ts         WebAudio synth sounds and a calm music loop
  art/plantArt.ts        plants and icons drawn into textures at startup
  i18n.ts                RU/EN strings, language from the browser
  scenes/                Boot, Garden (main screen), Upgrades, Book, Offline
  ui/                    wooden buttons, panels, overlay window
```

Fonts: Lilita One for English, Rubik ExtraBold for Russian (Lilita has no Cyrillic). Both OFL.
