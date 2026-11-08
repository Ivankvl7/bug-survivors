# The Last Gardener

Browser survivors-like: the plants have mutated and turned on humanity. An old gardener with a mower holds the lawn until rescue.
Target platforms: CrazyGames (EN), then Yandex Games (RU).

Second game in this repo: [`merge-garden/`](merge-garden/README.md), an idle/merge garden game.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build into dist/
```

Controls: WASD / arrows, or hold a finger/mouse to walk towards it.

## Structure

```
src/
  main.ts              Phaser config
  scenes/              Boot (textures), Menu (shop), Game (the run), LevelUp, Revive, GameOver
  entities/Enemy.ts    one class for all enemies, stats from data/enemies.json
  systems/Spawner.ts   timed waves, difficulty grows with time, boss spawn
  systems/Weapons.ts   5 auto-firing weapon kinds: projectile, orbit, aura, nova, beam
  systems/Upgrades.ts  rolls 3 level-up options from weapons and passives
  systems/Stats.ts     player stats = base + shop upgrades + passives
  systems/Save.ts      coins and shop levels (CrazyGames cloud data, falls back to localStorage)
  systems/Platform.ts  the only place that talks to the CrazyGames SDK v3: gameplay start/stop,
                       midgame and rewarded ads, happytime, data. Swap this file for Yandex Games
  systems/Sfx.ts       WebAudio synth sounds and music loop, no audio files; mutes during ads
  systems/Fx.ts        damage numbers, leaf bursts, flashes
  ui/Joystick.ts       floating touch joystick
  data/*.json          all balance: player, enemies, waves, weapons, passives, meta shop
```

## Roadmap

- [x] Week 1: movement, camera, endless background, enemies, auto-fire, XP, HP, game over, object pools
- [x] Week 2: level-up screen (1 of 3 upgrades), 5 weapons, 5 passives, boss "Ancient Oak", coins and upgrade shop
- [x] Re-theme from IT to "The Last Gardener": mutant plants vs an old gardener, the lawn overgrows with weeds as the run goes on
- [x] Week 3: juice (particles, damage numbers, shake, flashes), synth sounds and music, touch joystick, CrazyGames SDK (gameplay events, midgame ad between runs, rewarded revive once per run, cloud saves)
- [ ] Week 4: publishing assets (cover, icon, gameplay video), upload to CrazyGames, QA on phones
