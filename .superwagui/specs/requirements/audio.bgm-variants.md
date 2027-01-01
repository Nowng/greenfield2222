---
id: audio.bgm-variants
type: requirement
ears: event
status: generated
nature: presentation
origin: explicit
confidence: 0.85
title: Level and boss BGM variants with volume control
sources:
  - path: src/core/AudioEngine.ts
    startLine: 155
    endLine: 165
    digest: sha256:3abda1274bc1c7fab3badc769a7efe494bc215d4d065b082e5e38e515a87aa37
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 167
    endLine: 173
    digest: sha256:92096085c99c07b9d9c6a2f657fe918f583a2630f036d5455bb062b581f5fa71
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 175
    endLine: 197
    digest: sha256:3710985ca4fa730c8bfee61e84aea15959c22d25eb0945cc1c96dd83cb60c604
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

WHEN the battle starts or the boss appears THEN the audio engine shall play the corresponding procedurally-generated BGM (level track vs boss track), and the player shall be able to adjust master/music/sfx volume.