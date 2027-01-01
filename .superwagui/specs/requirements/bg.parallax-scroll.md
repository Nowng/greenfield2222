---
id: bg.parallax-scroll
type: requirement
ears: ubiquitous
status: generated
nature: presentation
origin: explicit
confidence: 0.9
title: Multi-layer parallax scrolling background
sources:
  - path: src/systems/EffectsSystem.ts
    startLine: 14
    endLine: 45
    digest: sha256:eba8932d44ae303fd202e0aa5f1b2e28b02bb63e0038a20f8e0e7ac98b5ea49b
    certainty: static
  - path: src/systems/EffectsSystem.ts
    startLine: 47
    endLine: 55
    digest: sha256:dbb9486f8512e27a520dfcb10282bbcca47def5039683572f4ff636a6e97a2cc
    certainty: static
  - path: src/systems/EffectsSystem.ts
    startLine: 57
    endLine: 60
    digest: sha256:c5b4ac1aec754dfe2bd3cedcb3844e468274e82a45b85222ce56bd48a23ba65c
    certainty: static
  - path: src/systems/EffectsSystem.ts
    startLine: 68
    endLine: 91
    digest: sha256:fca72485aa545bd47799ac601dad1ac12b43fbb79ff0fa01dfa0cf083496f441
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

WHEN the battle is active THEN the background shall scroll upward continuously with at least two parallax layers (starfield plus nebula/planet/meteor layer) at different speeds.