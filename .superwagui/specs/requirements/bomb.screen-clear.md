---
id: bomb.screen-clear
type: requirement
ears: event
status: generated
nature: business
origin: explicit
confidence: 0.9
title: Bomb clears bullets and damages enemies
sources:
  - path: src/scenes/BattleScene.ts
    startLine: 682
    endLine: 705
    digest: sha256:80621fc64465c5a956df91d87c5aa81c4fc4b0047d2540525c8aa82cd0a5745b
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 19
    endLine: 20
    digest: sha256:2418462127793df5eef07da0ee1195064d6186f8d1c709c1cafd4dad155f5b8c
    certainty: static
edges: []
review:
  - at: 2027-01-01
    by: agent (design binding)
    action: create
    note: bound from design doc 2027-01-01-greenfield-2222-design.md
  - at: 2027-01-01
    by: agent (design binding)
    action: create
    note: bound from design doc 2027-01-01-greenfield-2222-design.md
  - at: 2027-01-01
    by: agent (citation binding)
    action: link
    note: bound 2 implementation citation(s) from src/ during VERIFYING
  - at: 2027-01-01
    by: agent (citation binding)
    action: edit
    note: bind code citations for verify gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 2 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 2 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN the player activates a bomb (key or button) THEN all enemy bullets on screen shall be cleared and all on-screen enemies shall take heavy damage, with a full-screen visual effect.