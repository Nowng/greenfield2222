---
id: enemy.waves.spawn
type: requirement
ears: event
status: generated
nature: business
origin: explicit
confidence: 0.9
title: Wave manager spawns small and elite enemies
sources:
  - path: src/systems/WaveManager.ts
    startLine: 43
    endLine: 46
    digest: sha256:dfc6ce5f6ac536ea596a0c3cca4dee9ee5767d427169a3b00d5c81fdc104b3fe
    certainty: static
  - path: src/systems/WaveManager.ts
    startLine: 48
    endLine: 50
    digest: sha256:cc3f72a819fc44865ee8ea0baa3dfe0209c52ba710794cff52352aa8fe79ed5b
    certainty: static
  - path: src/systems/WaveManager.ts
    startLine: 53
    endLine: 55
    digest: sha256:0b2bded5bd81aefb6436a9fcec7e0b6b99a4e828d4f2305f32a2eee29de22c3f
    certainty: static
  - path: src/systems/WaveManager.ts
    startLine: 57
    endLine: 59
    digest: sha256:2e86639543233df7ed389b98caf9e4e0bce21bc78742232f69bb4b74a1f5648f
    certainty: static
  - path: src/systems/WaveManager.ts
    startLine: 61
    endLine: 63
    digest: sha256:79ccd3ffc2e3c35a285cb70fe0fffd6f6794f055466bbd5b93a0741c41671e31
    certainty: static
  - path: src/systems/WaveManager.ts
    startLine: 65
    endLine: 73
    digest: sha256:e2d87cfccc3c04b4059376899612f30410890bc02592ccba3553f36e3cb69685
    certainty: static
  - path: src/systems/WaveManager.ts
    startLine: 80
    endLine: 125
    digest: sha256:5a0673cb70f458588dd36ea65ab1d6bb57cce846015aa0be105995af46032d00
    certainty: static
  - path: src/data/level1.ts
    startLine: 10
    endLine: 44
    digest: sha256:55fb4e6fcc10d3132f0dc63c7500d29dd00708d35c1f2060922042a6c248578e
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
    note: rebound 8 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 8 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN the level starts THEN the wave manager shall spawn scripted waves of small enemies and elite enemies from the top edge at scheduled times, and shall report wave completion so the next wave or the boss can start.