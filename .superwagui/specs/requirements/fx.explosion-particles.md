---
id: fx.explosion-particles
type: requirement
ears: event
status: generated
nature: presentation
origin: explicit
confidence: 0.85
title: Explosions, particles, laser beams, and shield auras
sources:
  - path: src/systems/EffectsSystem.ts
    startLine: 94
    endLine: 103
    digest: sha256:b30722dbfca891a3b2baac2e676a6cf5747af15304fc9fe771f4f74069030fbc
    certainty: static
  - path: src/systems/EffectsSystem.ts
    startLine: 105
    endLine: 107
    digest: sha256:cb822f6ea50c793e1e932f259589ff628dfbecea778fd1e44633a8ac4e69bdea
    certainty: static
  - path: src/systems/EffectsSystem.ts
    startLine: 110
    endLine: 124
    digest: sha256:94a236fe99f1cdc43471fd30f510e45326f378ce7af394255b67b8ae1768cfba
    certainty: static
  - path: src/systems/EffectsSystem.ts
    startLine: 127
    endLine: 140
    digest: sha256:c3eb0554a0341396154a749a7f839e230201290cfbf8a439cdbecd62b6191e00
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

WHEN an explosion, laser beam, shield activation, or enemy death occurs THEN the effects system shall render the corresponding particle/beam/aura effect with neon glow styling, keeping bullets readable against the background.