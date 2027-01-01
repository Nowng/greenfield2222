---
id: hud.display
type: requirement
ears: ubiquitous
status: generated
nature: presentation
origin: explicit
confidence: 0.9
title: HUD shows HP, score, weapon level, bombs, pause menu
sources:
  - path: src/ui/Hud.ts
    startLine: 47
    endLine: 77
    digest: sha256:e71980d7ba65da45ec3867aba8c22c0fa5915813d4c3d1bef77a943581fb0a0d
    certainty: static
  - path: src/ui/Hud.ts
    startLine: 79
    endLine: 115
    digest: sha256:a11a13d02174b19a32c9120b7472501731dee46d526214ee90fe535b8c4eac4a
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

WHEN the battle is active THEN the HUD shall display player HP, score, weapon level, bomb count, and a pause control that opens the pause menu with resume, loadout, and volume options.