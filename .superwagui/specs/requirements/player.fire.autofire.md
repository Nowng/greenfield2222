---
id: player.fire.autofire
type: requirement
ears: ubiquitous
status: generated
nature: business
origin: explicit
confidence: 0.95
title: Player auto-fires on schedule
sources:
  - path: src/entities/Player.ts
    startLine: 90
    endLine: 108
    digest: sha256:34dcd69e80bccb312961f779dfc8d1a02e70c71237f50b88bab1500739679790
    certainty: static
  - path: src/entities/Player.ts
    startLine: 111
    endLine: 115
    digest: sha256:cb1d410428b6db206a9a738b480f48107ef3f3da2699057290e05307f758e67d
    certainty: static
  - path: src/entities/Player.ts
    startLine: 118
    endLine: 120
    digest: sha256:003554c3c333361ae87ebdf7c0917ec36d85212e74589e402587d69eccb4f1f2
    certainty: static
  - path: src/entities/Player.ts
    startLine: 123
    endLine: 125
    digest: sha256:995cbbb9c7fcb425b6392228132b5a34cab7103e2d225294fad8c6652f81b397
    certainty: static
  - path: src/scenes/BattleScene.ts
    startLine: 276
    endLine: 282
    digest: sha256:047fd781049b25abf466b30eae8ed589aeea19f3192de71f97fc98bf9367c06b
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
    note: rebound 5 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 5 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN the battle is active and the player is alive THEN the player shall automatically fire its equipped weapon at the weapon's defined fire rate, without requiring any fire button.