---
id: combo.score-bonus
type: requirement
ears: event
status: generated
nature: business
origin: explicit
confidence: 0.8
title: Kill combo scoring bonus
sources:
  - path: src/systems/PowerSystem.ts
    startLine: 28
    endLine: 28
    digest: sha256:dd17db02eaf417ece22efeee35b5e15ee2c7a5628f8befd81a208a448bcf2b1a
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 30
    endLine: 32
    digest: sha256:acbeb2252ee2c1c7af44dbdbf9bc77e66c6867eeee4e070e55d823d89707097b
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 34
    endLine: 36
    digest: sha256:d1805fa396085b4f6132495f84547c9ba582c29c568ab582d355c00f475611b5
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 39
    endLine: 42
    digest: sha256:379c1663f9b7f5d36e7d04ede8a7390826ea1bc4c302298629e330bed2370b08
    certainty: static
  - path: src/systems/PowerSystem.ts
    startLine: 45
    endLine: 51
    digest: sha256:ac809a5892bd6c7b57aeb9ba2a4fe27d2cfd3980f7b92f8304ffc5f52a97f572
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
    note: bound 1 implementation citation(s) from src/ during VERIFYING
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

WHEN the player destroys enemies in quick succession THEN a combo counter shall increase and the score awarded per kill shall be multiplied by the combo tier, resetting after a timeout without kills.