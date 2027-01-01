---
id: state.scene-flow
type: requirement
ears: ubiquitous
status: generated
nature: technical
origin: explicit
confidence: 0.9
title: Menu, battle, and result scenes form the state machine
sources:
  - path: src/config.ts
    startLine: 16
    endLine: 21
    digest: sha256:3878899367dcafe6b415b7a760e2a53e23cc3da37c601201c49bd49185a2dbce
    certainty: static
  - path: src/scenes/MenuScene.ts
    startLine: 185
    endLine: 190
    digest: sha256:d252338752035c07c149e5fe85d43582366d5867b647c7aad589b7a18758b1b1
    certainty: static
  - path: src/scenes/ResultScene.ts
    startLine: 31
    endLine: 77
    digest: sha256:819198a77cefa2f34bc41f4ed09eb26decb5406815030c8c4952fdbb76cd0313
    certainty: static
  - path: src/scenes/BattleScene.ts
    startLine: 665
    endLine: 678
    digest: sha256:4ede6f8e1b25cf6049bce4e6a0dd4230b7fee3a0a82b3afce34a60e98e61b04b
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
    note: bound 4 implementation citation(s) from src/ during VERIFYING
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

WHEN the player selects a mode THEN the game shall transition menu → battle → result, and from the result screen shall allow retry or return to menu, with battle scene carrying the level/endless mode flag.