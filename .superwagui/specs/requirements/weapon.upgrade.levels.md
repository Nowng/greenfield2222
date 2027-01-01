---
id: weapon.upgrade.levels
type: requirement
ears: event
status: generated
nature: technical
origin: explicit
confidence: 0.9
title: Weapon upgrade changes ballistics, damage, visuals
sources:
  - path: src/entities/Player.ts
    startLine: 156
    endLine: 159
    digest: sha256:4c4ea73aded458f8a4466b0d55308331ef86800cf3d680da953ed900909759d6
    certainty: static
  - path: src/data/weapons.ts
    startLine: 133
    endLine: 137
    digest: sha256:a206c801c25275443769ec5c995f7a86e43f8d2268f7ffdbcfa7e6602e35a129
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

WHEN the player picks up a weapon-upgrade power-up THEN the equipped weapon's level shall increase (capped at max level) and its projectile count, damage, and visual appearance shall change accordingly.