# Greenfield 2222 — Design Doc (vertical-scrolling danmaku STG prototype)

**Date**: 2027-01-01 · **Author**: agent (on behalf of user request m00002) · **Status**: proposed → approved by user instruction "開始規劃並實作" (start planning and implementing)

## 1. Intent & why

Build a playable vertical-scrolling shooter (danmaku STG) prototype inspired by《雷霆戰機：集結》using **Phaser 3 + TypeScript**, as a coding-agent capability test: game loop stability under bullet load, entity management (object pooling), danmaku system, visual effects, audio integration, and modular/extensible architecture.

Story (from user): 2122 AD, a rogue subset of AI ("redeye") turns on humanity; survivors ally with lawful AI ("greeneye"/geye) to retake the last Greenfield and rebuild civilization. Player flies a geye fighter; enemies are redeye machines; the level's boss is a redeye dreadnought.

## 2. Scope

**In scope** (user's headline scope line: 核心戰鬥 + 1 關 + 基本特效 — core combat + 1 level + basic effects — plus the detailed spec below):
- Drag/touch/mouse player movement (tiny hitbox), auto-fire.
- Multi-layer parallax scrolling starfield + nebula/planet/meteor layers.
- Wave spawner: small enemies + 1–2 elite types; collision damage both ways; brief player invulnerability after hit.
- Enemy death drops: weapon upgrade, shield, bomb, coin.
- Boss with ≥2 attack phases after waves complete.
- Weapons: ≥3 main-weapon types (focused laser, spread, piercing), upgradeable (ballistics/damage/visuals), wingman (僚機) that follows and auto-fires, simple equipment swap UI (pre-battle + pause).
- Modes: 1 full level (waves + boss → result) + endless mode (score accumulation, ramping difficulty).
- Bombs (screen-clear/high damage), shield, kill-combo bonus / perfect-dodge hint, HP system.
- Neon future-tech visuals: green/yellow/purple/red/blue; explosions, particles, laser beams, shield auras; readable danmaku.
- UI: HP, score, weapon level, bomb count, pause menu, result screen.
- Audio: procedural BGM (level + boss variants) + SFX (shoot, explode, pickup, shield, upgrade, warning, boss skill); volume control + basic mixing.
- Architecture: object pooling for bullets/enemies/pickups; clear module separation (Player, Enemy, Bullet, Spawner, WaveManager, BossController…); state machine (menu → battle → result → endless); extensible equipment/weapon data structures.

**Non-goals / anti-goals**:
- Not a full game: no multiplayer/PVP, no meta-progression/currency shop, no localization beyond zh/en strings, no mobile app packaging.
- No external asset downloads (see approach A2): everything generated at runtime → the project must stay self-contained and offline-runnable.
- Anti-goal: unreadable bullet soup — danmaku must stay readable (bright bullets on dark bg, fixed palette rules).
- Anti-goal: performance cliffs — pooling mandatory; no per-frame allocation in hot paths.

## 3. Constraints

- Stack fixed by user: Phaser 3 + TypeScript, web (browser), runnable via `npm run dev`.
- Node 22 / npm available; registry reachable. Vite as dev server/bundler.
- Must be a complete playable prototype, not a half-finished scaffold.
- Repo root: `/mnt/md0/raid0_home/sensei/works/greenfield2222` (git initialized).
- superwagui pipeline applies: design → spec binding → plan → TDD → verify → review → finish.

## 4. Approaches considered

**A1. Engine**: Phaser 3 (user-specified) vs raw canvas vs PixiJS. → Phaser 3: user-mandated, has physics, particles, input, scenes, camera — the fastest path to a complete prototype. Rejected: others (would rebuild wheel).

**A2. Art & audio**: (a) download free asset packs; (b) procedural generation at runtime (Graphics → RenderTexture for sprites; Web Audio API synthesis for BGM/SFX). → **(b)**: zero licensing risk, offline-runnable, deterministic, and explicitly sanctioned by the spec ("placeholder 美術與音效（或使用免費資產 / 程式生成）"). Neon vector-style sprites actually suit the aesthetic better than generic packs. Rejected (a): adds external dependency + licensing checks, and pack quality varies.

**A3. Physics**: Phaser Arcade Physics vs custom circle-overlap. → **Arcade Physics** with per-entity `hitboxRadius` (visual sprite larger than collision radius) — satisfies "命中判定點盡量小" and is fast + well-tested. Rejected custom: unnecessary.

**A4. State management**: scene-based state machine (MenuScene → BattleScene → ResultScene; BattleScene carries mode flag `level|endless`) vs global FSM object. → Scene-based: idiomatic Phaser, each screen isolated. Rejected: global FSM (reinvents scenes).

## 5. Architecture (builder's decisions)

```
src/
  main.ts               # Phaser.Game bootstrap
  config.ts             # game constants (canvas size, palette, tuning)
  core/
    EventBus.ts         # tiny pub/sub for cross-module signals
    TextureFactory.ts   # procedural sprite/particle texture generation (neon vector style)
    AudioEngine.ts      # Web Audio synth: BGM sequencer + SFX + buses (master/music/sfx) + volume
    SaveState.ts        # (optional) localStorage for settings — keep minimal
  scenes/
    MenuScene.ts        # title + story intro + mode select + equipment loadout
    BattleScene.ts      # main gameplay (level | endless), pause overlay, HUD
    ResultScene.ts      # win/lose summary, score, retry/menu
  entities/
    Player.ts           # movement, hitbox, hp/shield/invuln, weapon firing, wingman attach
    Bullet.ts           # pooled bullet (player/enemy), types: pellet/laser/piercing/spread
    Enemy.ts            # pooled enemy (small/elite variants), movement patterns, fire patterns
    Boss.ts             # large boss entity, 2+ phase attack patterns, hp bar
    Wingman.ts          # follows player, auto-fires
    Pickup.ts           # pooled drops: power/shield/bomb/coin
  systems/
    BulletPool.ts       # generic object pool for bullets (and enemies/pickups via Pool<T>)
    Spawner.ts          # spawn scheduling, edge positions, difficulty curve (endless)
    WaveManager.ts      # level wave definitions → spawner calls; wave-complete events
    BossController.ts   # phase state machine driving Boss attacks
    CollisionSystem.ts  # physics overlap wiring + damage rules + drop rolls
    EffectsSystem.ts    # explosions, particles, laser beams, shield aura, screen shake
    PowerSystem.ts      # weapon/enemy/wave/boss data + upgrade rules + combo scoring
    InputController.ts  # pointer drag + keyboard, bounds clamp
  data/
    weapons.ts          # weapon definitions (3 types × levels), extensible table
    enemies.ts          # enemy type defs (hp, speed, pattern, drops)
    waves.ts            # level 1 wave script
    boss.ts             # boss phases config
    palette.ts          # neon color tokens
tests/                  # vitest unit tests for pure logic (pools, wave script, weapons, scoring)
```

Key decisions:
- **Pooling**: one generic `Pool<T>` (free-list + reset hook) instantiated for bullets, enemies, pickups, particles. Enemies/bullets are recycled sprites, never destroyed per-frame.
- **Data-driven**: weapons/enemies/waves/boss live in `data/*.ts` tables → adding a weapon type = adding a row, no engine changes (satisfies "可擴充的裝備/武器資料結構").
- **Rendering**: additive-blend glow textures; `Phaser.FX`/post-FX where cheap; particle emitters for explosions/thrusters; laser beams as scaled additive rectangles + glow.
- **Audio**: single `AudioEngine` with lazily-created Web Audio graph; BGM = step-sequenced oscillator patterns (level: driving minor arpeggio; boss: faster + darker); SFX synthesized (noise burst = explosion, square blip = shoot…). Volume sliders in pause menu + master toggle.
- **Input**: pointer drag (relative delta, clamped to bounds) + WASD/arrows for desktop; touch-friendly.
- **Hitbox**: player collision radius ~4px (visual ~48px); enemy bullets ~6px; player hitbox shown as a small core dot (classic STG readability).
- **Tests**: pure-logic modules (pool behavior, wave script ordering, weapon level curves, combo scoring, endless difficulty ramp) unit-tested with vitest; game-loop integration verified manually + `spwg verify`.

## 6. What's left to the builder

- Exact enemy/boss bullet patterns, wave script contents, tuning numbers (playtest-driven).
- Final texture shapes (vector neon geometry) and BGM note sequences.
- Screenshot/demo capture if environment allows (deliverable 3).

## 7. Deliverables

1. Runnable project source (this repo).
2. README: run instructions, controls, feature list, known limits.
3. Demo screenshot(s) if environment allows.
4. Future-extension notes (四大模組合成、駕駛員技能、更多關卡、PVP…).