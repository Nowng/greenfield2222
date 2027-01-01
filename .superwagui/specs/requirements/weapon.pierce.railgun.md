---
id: weapon.pierce.railgun
type: requirement
ears: state
status: generated
nature: technical
origin: explicit
confidence: 0.9
title: Piercing railgun weapon type
sources:
  - path: src/data/weapons.ts
    startLine: 72
    endLine: 86
    digest: sha256:2378ac49640a49b90b038931b0ab2e334af2ac01a2ebad0160e17ed846071949
    certainty: static
  - path: src/entities/Bullet.ts
    startLine: 38
    endLine: 40
    digest: sha256:254350bd996f613d99922703ab4b89aa33f8f8422667e860704d78aed9de4ffe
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

WHEN the equipped main weapon is the piercing railgun THEN its projectiles shall pass through multiple enemies, dealing damage per enemy hit, and upgrading shall add parallel rails and damage.