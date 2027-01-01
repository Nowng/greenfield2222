---
id: pooling.recycle
type: constraint
ears: ubiquitous
status: generated
nature: technical
origin: explicit
confidence: 0.95
title: Bullets, enemies, and pickups are pooled
sources:
  - path: src/systems/Pool.ts
    startLine: 13
    endLine: 19
    digest: sha256:56dcf225462ee514c0a2ae808381ccf162f39c7c9a721a7d150f7ceac1eaffcb
    certainty: static
  - path: src/systems/Pool.ts
    startLine: 21
    endLine: 26
    digest: sha256:8e35d88d552321a65314887e220c642743f3075b15d377fc49e21a6a7111e3cc
    certainty: static
  - path: src/systems/Pool.ts
    startLine: 28
    endLine: 32
    digest: sha256:3e684d7b6c7c40ff89c15f61ce2dbf4976cf7d6533cddee0d1c610f3a2b17676
    certainty: static
  - path: src/systems/Pool.ts
    startLine: 34
    endLine: 36
    digest: sha256:d344effeecf18f344672e230d6bf0cff856ca924f90749e875002c2b33046c44
    certainty: static
  - path: src/systems/Pool.ts
    startLine: 38
    endLine: 40
    digest: sha256:4e4098278f4ec4ffa80f997a2da38cabea284135414dd17a6d5beb1ff85c81df
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 9
    endLine: 9
    digest: sha256:bd73b6579de5eece39188fe6e235fd009de2dcac785cbdc67c283da43c7c33e2
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 12
    endLine: 17
    digest: sha256:1eb7acb7f27f2955f5e7a01bcf3c0b7dc6986ca023b5c5b825c42c849dd7bd62
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 19
    endLine: 25
    digest: sha256:f1b05acc4c72ea79a087a71b0d373683acfce1d627789281ea6b3dd51ee4ef6e
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 27
    endLine: 29
    digest: sha256:9ab8e756694124df25527292ef27a606a2902a72a0659dab74f43559f6210c60
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 31
    endLine: 33
    digest: sha256:ccbbe740990e9627627b6400bace0be28f6139e93a3cd8fdfb7b61d1ae889e9b
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 37
    endLine: 37
    digest: sha256:8e8e5fdc71ed0d4ec2d1bcec08660538a478d814bdd60c91a96b176bce298d96
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 40
    endLine: 45
    digest: sha256:94ec8a8a82702a186c63b808a2c6d1615ce23c050661f732905003a52f18968e
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 47
    endLine: 53
    digest: sha256:25a351f191ad9e6986a4713ab0463dc177a6b3ee5b846b92f708aa08e3263aac
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 55
    endLine: 57
    digest: sha256:a65238a709dc820ca09995850aea09556b1626351ac795fbd065fb9eece06d41
    certainty: static
  - path: src/systems/EnemyPool.ts
    startLine: 59
    endLine: 61
    digest: sha256:ccbbe740990e9627627b6400bace0be28f6139e93a3cd8fdfb7b61d1ae889e9b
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
    note: rebound 15 citation(s) to fact-aligned ranges for drift gate
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: link
    note: rebound 15 citation(s) to fact-aligned ranges after re-review fixes
      (cd66bee)
  - at: 2027-01-01
    by: agent (citation rebinding)
    action: edit
    note: align citations with scan facts (drift gate)
  - at: 2027-01-01
    by: agent
    action: edit
---

WHEN bullets, enemies, or pickups are no longer needed THEN they shall be returned to their object pool and reused for future spawns, so that steady-state gameplay performs no per-frame sprite instantiation.