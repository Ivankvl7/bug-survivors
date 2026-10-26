# Bug Survivors

Browser survivors-like: a developer survives waves of bugs until the release.
Target platforms: CrazyGames (EN), then Yandex Games (RU).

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
  scenes/              Boot (textures), Game (the run), GameOver
  entities/Enemy.ts    one class for all enemies, stats from data/enemies.json
  systems/Spawner.ts   timed waves, difficulty grows with time
  systems/Weapons.ts   auto-fire at the nearest enemy
  data/*.json          balance: player, enemies, weapons
```

## Roadmap

- [x] Week 1: movement, camera, endless background, enemies, auto-fire, XP, HP, game over, object pools
- [ ] Week 2: level-up screen (1 of 3 upgrades), 5 weapons, 5 passives, boss "Deadline", meta-progression
- [ ] Week 3: juice, touch joystick, CrazyGames SDK (ads, saves), release
