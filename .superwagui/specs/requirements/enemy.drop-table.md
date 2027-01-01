---
id: enemy.drop-table
type: requirement
ears: event
status: generated
nature: business
origin: explicit
confidence: 0.9
title: Enemy death drops power-ups
sources:
  - path: src/data/enemies.ts
    startLine: 38
    endLine: 98
    digest: sha256:737aa7ceba19fe3fad94b1263a08487fcadc937cb253f04b91ede156642c4fd8
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 88
    endLine: 94
    digest: sha256:fb74eb6ea42b5e62129f7b28cac1e63a4243e98f7c9eca309be5cf917e4c669e
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 97
    endLine: 99
    digest: sha256:7c12f44db1b807ad4653f50d4c3e1a5234d03f50259262c675e3e92e2ba2ca94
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
    note: rebound 3 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 3 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN an enemy dies THEN it shall have a chance to drop a power-up drawn from the drop table (weapon upgrade, shield, bomb, coin), and the drop shall be collectible by the player.