---
id: player.damage.invuln
type: requirement
ears: unwanted
status: generated
nature: business
origin: explicit
confidence: 0.95
title: Player hit removes HP and grants brief invulnerability
sources:
  - path: src/entities/Player.ts
    startLine: 38
    endLine: 40
    digest: sha256:e6ae885096a44abefd880a91a2b9a4a85214b479968bbc530116a1b03f911b5b
    certainty: static
  - path: src/entities/Player.ts
    startLine: 130
    endLine: 152
    digest: sha256:4d2a697bb99f28def2f7310a8d18bdb7a8f59c43ddc63b37f748bfca25e3364b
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
---

WHEN an enemy bullet or enemy body touches the player's hitbox THEN the player shall lose HP (unless a shield absorbs it) and shall become briefly invulnerable with a visible blink, and the game shall end when HP reaches zero without a shield.