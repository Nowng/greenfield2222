---
id: equipment.loadout-ui
type: requirement
ears: event
status: generated
nature: presentation
origin: explicit
confidence: 0.85
title: Equipment swap UI before battle and in pause
sources:
  - path: src/scenes/MenuScene.ts
    startLine: 35
    endLine: 101
    digest: sha256:50df8a75def2343a714b444f993a877f21f8be94907b26c4de4ce94bd81ee059
    certainty: static
  - path: src/scenes/MenuScene.ts
    startLine: 132
    endLine: 160
    digest: sha256:bad24bd72d81e3158afc793962ad2e8986823085ba3caed5de4a23204c70acb9
    certainty: static
  - path: src/scenes/MenuScene.ts
    startLine: 185
    endLine: 190
    digest: sha256:d252338752035c07c149e5fe85d43582366d5867b647c7aad589b7a18758b1b1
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

WHEN the player opens the loadout screen (menu) or the pause menu THEN they shall be able to switch equipped main weapon, armor, sub-weapon, and wingman from the data-driven equipment tables.