---
id: player.control.drag-move
type: requirement
ears: event
status: generated
nature: business
origin: explicit
confidence: 0.95
title: Drag/touch/keyboard moves player with tiny hitbox
sources:
  - path: src/systems/InputController.ts
    startLine: 15
    endLine: 16
    digest: sha256:ffb8f5e16751de13d8c8b79ac3166b9fcf53fb31a9ba63340eca772c053e2d1d
    certainty: static
  - path: src/systems/InputController.ts
    startLine: 47
    endLine: 53
    digest: sha256:b1d676d053c7b5a42a55e3496ad4d3742c9e605ca4600e59cb74506f1fe64c14
    certainty: static
  - path: src/entities/Player.ts
    startLine: 84
    endLine: 87
    digest: sha256:94c8eba6bcaef3bbed259273d43f1e90d920d36177086d36ad9f88c3c0c8014d
    certainty: static
  - path: src/entities/Player.ts
    startLine: 90
    endLine: 108
    digest: sha256:34dcd69e80bccb312961f779dfc8d1a02e70c71237f50b88bab1500739679790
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
    note: bound 3 implementation citation(s) from src/ during VERIFYING
  - at: 2027-01-01
    by: agent (citation binding)
    action: edit
    note: bind code citations for verify gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 4 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 4 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN the player drags with pointer, touches, or presses movement keys THEN the player ship shall move smoothly toward the input position, clamped to the playfield bounds, and its collision hitbox radius shall stay smaller than its visual sprite (core-dot readability).