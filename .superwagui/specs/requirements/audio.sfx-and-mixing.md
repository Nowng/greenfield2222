---
id: audio.sfx-and-mixing
type: requirement
ears: event
status: generated
nature: presentation
origin: explicit
confidence: 0.85
title: SFX for shoot, explode, pickup, shield, upgrade, warning, boss skill
sources:
  - path: src/core/AudioEngine.ts
    startLine: 15
    endLine: 24
    digest: sha256:b756ee9944ca392c874f5878a23e85409c3cc3eb932777923319362fe6602ed2
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 134
    endLine: 136
    digest: sha256:4876f70943618a164d9d731b51f9bd6802ae3aaf84980147323d8a219f6dac10
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 138
    endLine: 141
    digest: sha256:4a741d6bed415bcf3e8ddbe2d52b551b9de6e86eacb5a00d53bde3e9bcdea117
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 143
    endLine: 146
    digest: sha256:6020d3a669c42a05df42173951691c6e7f30312fe7bbbcded0568683afbc5a19
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 148
    endLine: 151
    digest: sha256:d4291558eb4f763f253df092382b2642c1b7cc8c51caefe915b031c0de11f029
    certainty: static
  - path: src/core/AudioEngine.ts
    startLine: 201
    endLine: 242
    digest: sha256:d9c2314687580009a6ad408d180c1a1218365d6dfa76bc4ae10dabdf49a47910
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
    note: rebound 6 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 6 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN a game event occurs (shoot, explosion, pickup, shield hit, upgrade, warning, boss skill) THEN the audio engine shall synthesize and play the corresponding sound effect through the master/music/sfx mixing buses.