---
id: endless.difficulty-ramp
type: requirement
ears: ubiquitous
status: generated
nature: business
origin: explicit
confidence: 0.85
title: Endless mode ramps difficulty with score
sources:
  - path: src/scenes/BattleScene.ts
    startLine: 380
    endLine: 409
    digest: sha256:ec2e6706fdf455d5be5d4947e40ec3dd0a2d468984f06a73ec2fdc36e8ac1e4f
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
    note: rebound 1 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 1 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN endless mode is active THEN enemy spawn rate, enemy HP, and bullet density shall increase progressively with elapsed time or score, and the run shall end only when the player dies.