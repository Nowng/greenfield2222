---
id: wingman.follow-fire
type: requirement
ears: state
status: generated
nature: business
origin: explicit
confidence: 0.85
title: Wingman follows player and auto-fires
sources:
  - path: src/entities/Wingman.ts
    startLine: 21
    endLine: 24
    digest: sha256:02a6e2df74c4e7991a84e8996233a5fee7b1fa6826182d74d0f76529551f71ba
    certainty: static
  - path: src/entities/Wingman.ts
    startLine: 27
    endLine: 39
    digest: sha256:bbeb57818907b09c953a88256db4673582fbb2a5424375ee3cae609e4ca62526
    certainty: static
  - path: src/entities/Wingman.ts
    startLine: 41
    endLine: 45
    digest: sha256:cb1d410428b6db206a9a738b480f48107ef3f3da2699057290e05307f758e67d
    certainty: static
  - path: src/entities/Wingman.ts
    startLine: 48
    endLine: 52
    digest: sha256:a6dec7ec727902b52e587f10f69aa02bcde277d031bbd374a73c7bdee14a9003
    certainty: static
  - path: src/scenes/BattleScene.ts
    startLine: 284
    endLine: 293
    digest: sha256:aaf7da0d5bf73146a38221c7c4982796ba21b003a074d1f95cddd67a4e953240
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

WHEN a wingman is equipped THEN it shall follow the player ship at a fixed offset and automatically fire its own projectiles at the wingman's fire rate.