---
id: shield.absorb
type: requirement
ears: state
status: generated
nature: business
origin: explicit
confidence: 0.9
title: Shield absorbs damage before HP
sources:
  - path: src/entities/Player.ts
    startLine: 131
    endLine: 153
    digest: sha256:4d2a697bb99f28def2f7310a8d18bdb7a8f59c43ddc63b37f748bfca25e3364b
    certainty: static
  - path: src/entities/Player.ts
    startLine: 156
    endLine: 159
    digest: sha256:4c4ea73aded458f8a4466b0d55308331ef86800cf3d680da953ed900909759d6
    certainty: static
  - path: src/entities/Player.ts
    startLine: 162
    endLine: 166
    digest: sha256:9373e166b48b3cc382dd5ca011f49b7c637b795cc7cc4a03fd248516b369f75d
    certainty: static
  - path: src/entities/Player.ts
    startLine: 169
    endLine: 171
    digest: sha256:c21d77178446e8f40f562ecd683d8508dd270109fa1066523ea813fba87e09e0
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

WHEN the player has an active shield THEN incoming damage shall be absorbed by the shield first (showing a shield-hit effect) and HP shall only decrease when the shield is depleted.