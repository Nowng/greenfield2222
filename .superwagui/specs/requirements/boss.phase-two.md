---
id: boss.phase-two
type: requirement
ears: state
status: generated
nature: business
origin: explicit
confidence: 0.9
title: Boss has at least two attack phases
sources:
  - path: src/systems/BossController.ts
    startLine: 41
    endLine: 44
    digest: sha256:a05d949c00fe02d71ce8fc63b5e254750fb902f39f0f737b485d2ccb3859f83c
    certainty: static
  - path: src/systems/BossController.ts
    startLine: 46
    endLine: 48
    digest: sha256:3c0c287b4fe8249b1709b4fd7cd0cee085ead04b5144c2055ff1aba16711c55a
    certainty: static
  - path: src/systems/BossController.ts
    startLine: 54
    endLine: 61
    digest: sha256:4d463ef25f4abb21e886be9cac81366178830d11a717953622b433359ee8dbb9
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

WHEN the boss's HP falls below a phase threshold THEN the boss controller shall switch to the next attack pattern (at least two distinct phases), and the phase change shall be telegraphed to the player.