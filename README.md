# Greenfield 2222

> 西元 2122 年，被人類控制了百年的 AI 突然有一小批失控（稱為 **RedEye**）與人類為敵。
> 浩劫之後，生還的人類與另一批守序 AI（**GreenEye**，简称 geye）組成合作戰隊。西元
> 2222 年玩家扮演一位剛成年的戰士，與 geye 機甲合體， 為人類的生存而奮戰，奪回最後
> **Greenfield**，重建文明社會。

A playable vertical-scrolling danmaku shooter prototype (Inspired by《雷霆戰機：集結》),
built with **Phaser 3 + TypeScript + Vite**. 1 level (4 waves + 2-phase boss), endless mode,
3 main weapons × 5 levels, sub-weapons, wingman, armor, bombs, shields, combo & graze systems —
all art and audio **procedurally generated at runtime** (zero external assets).

![menu](screenshots/01-menu.png) ![battle](screenshots/02-battle-level.png)

---

## 執行方式 (How to run)

```bash
npm install
npm run dev        # 開發模式 → http://localhost:5173
npm run build      #  production build → dist/（tsc --noEmit + vite build）
npx vite preview   #  預覽 production build → http://localhost:4173
npm test           #  80 個單元測試（vitest，node 環境、無 DOM 依賴）
node scripts/smoke.mjs   # 無頭 Chromium CDP 冒煙測試（需系統 chromium + vite preview 已啟動）
```

No asset downloads, no API keys — the whole game boots from code-generated textures
(CanvasTexture) and synthesized audio (WebAudio).

## 控制說明 (Controls)

| 輸入 | 動作 |
|---|---|
| 滑鼠拖曳 / 觸控拖曳 | 移動戰機（touch 時戰機浮在手指上方 72px，不遮判定點） |
| WASD / 方向鍵 | 鍵盤微調移動 |
| SPACE | 炸彈（清屏 + 高傷） |
| P / ESC | 暫停選單（RESUME / RESTART / QUIT） |
| 自動射擊 | 主武器、僚機、副武器皆自動開火 |

玩家命中判定半徑僅 **5px**（彈幕遊戲公平性設計），敵人判定 14–64px。

## 已實作功能 (Implemented features)

**核心循環**
- 多層 parallax 背景（星雲 → 行星 → 遠/近星場，持續向下捲動）
- 關卡模式：4 波小怪/精英（line / v / random 陣形）→ WARNING → Boss 戰
- 無盡模式：生成節奏、敵機血量/速度隨時間 Ramp，每 38s 一個精英
- 碰撞：玩家子彈↔敵機（貫穿彈可穿透）、敵彈↔玩家（1.0s 無敵幀+閃爍）、機體碰撞、道具拾取（半徑 34）
- 敵機死亡掉落：武器升級 / 護盾 / 炸彈 / 金幣（加權掉落表，資料驅動）

**武器與裝備（簡化四大模組）**
- 主武器 ×3：**集中雷射**（laser，平行光束+貫穿）、**範圍散射**（spread，扇形彈幕）、**貫穿軌砲**（pierce，高傷軌道彈）
- 每種 5 級升级：彈道數量 / 傷害 / 視覺變化；戰機外觀隨等級切換（1-2 / 3-4 / 5 三階段）
- 副武器 ×2：飛彈莢艙（missile）/ 无人机艙（drone）
- 僚機：Twin 僚機（左右跟隨、自動射擊）
- 裝甲 ×3：標準 / 重裝（+40 HP）/ 相位（+15 HP）
- 選單内裝備切換介面（◀ ▶ 循环，localStorage 持久化）

**Boss（2 階段）**
- 母舰「天罚」900 HP；Phase 1：三個瞄射 + 扇形掃描；Phase 2（HP ≤ 50%）：環形彈幕 + 加速瞄射 + **螺旋針彈**（紫）
- 階段切換：WARNING banner + 音效 + 彈速 ×1.25

**進階機制**
- 炸彈：清屏敵彈（轉化為火花）+ 全場 60 傷害（Boss 减半 30）+ 閃光/震屏
- 護盾：優先吸收傷害，環形光暈視覺
- 連擊 Combo：2.5s 擊殺窗，倍率每 5 連 +1，上限 ×8，過窗重置
- 擦彈 Graze：敵彈進入判定點 18px .band 記「完美閃避」+10 分（每 15 次浮字提示）
- 血量/戰力：HP 條、分數、最佳成績（關卡/無盡分開計）持久化

**視覺特效**
- 霓虹未來科技调色盤（geye 綠 / redeye 紅 / 紫 / 琥珀 / 青）
- 粒子系統：爆炸、火花、衝擊波環、炸彈閃光、浮動文字、無敵閃爍、尾焰
- 螢幕震動、Boss 血條、WARNING 横幅、暫停面板、行動版炸彈按鈕

**音效與音樂**
- WebAudio 即時合成：menu / level / boss 三首不同調性+節率的循環 BGM
- 10 種 SFX：射擊、爆炸、拾取、護盾、升級、警告、Boss 技能、炸彈、階段切換
- 主音量 / 音樂 / 音效三組滑條，即時生效並持久化

**技術架構**
- 物件池：Bullet / Enemy / Pickup 三池，場景層只做 sprite 綁定，避免 GC 抖動
- 純邏輯與渲染分離：entities/systems 多為無 Phaser 依賴的純 TS 類別 → 80 個測試在 node 直接跑
- 資料驅動：WEAPONS / ARMORS / SUB_WEAPONS / WINGMEN / ENEMIES / LEVEL_1_WAVES 皆為可擴充資料結構
- 狀態機：Menu → Battle → Result（→ Menu / Retry），SaveState + EventBus
- 驗證：tsc 零錯誤、vitest 80/80、vite build OK、CDP 冒煙測試零 exception（真實點擊 START → 戰鬥 → 炸彈 → 暫停 → Boss Phase2 → 無盡 → 中途退出 → 重開）

## 專案結構

```
src/
  main.ts               # 入口：建 game + window.game 除錯鉤子
  config.ts             # 540×960、FIT+CENTER、場景註冊
  core/                 # SaveState / EventBus / AudioEngine / TextureFactory
  data/                 # palette / weapons / enemies / level1（純資料）
  entities/             # Player / Enemy / Bullet / Pickup / Wingman / Ballistics（純邏輯）
  systems/              # Pool / BulletPool / EnemyPool / WaveManager / BossController
                        # PowerSystem(combo+drops) / CollisionSystem / InputController / EffectsSystem
  ui/Hud.ts             # HUD + 暫停面板 + 行動版按鈕
  scenes/               # MenuScene / BattleScene / ResultScene
scripts/smoke.mjs       # 無頭 Chromium CDP 冒煙測試 + 截圖
tests/                  # core / weapons / pool / combat / enemies（80 tests）
screenshots/            # 冒煙測試產出（01-menu … 07-endless）
```

## 關鍵設計決策 (Key design decisions)

1. **全程式生成美術/音效**：CanvasTexture 繪製所有精靈、WebAudio 合成所有聲音。
   權衡：美術是 placeholder 級別，但換來零資產依賴、確定性建置、風格統一（霓虹幾何）。
2. **純邏輯 / Phaser 層分離**：彈道計算（Ballistics）、碰撞（CollisionSystem）、波次（WaveManager）、
   Boss 攻击表（BossController）都是無 Phaser import 的純類別，场景只做 orchestration。
   这让 80 個測試不需要 DOM/Canvas，回归成本低。
3. **物件池 + sprite 再綁定**：池物件自帶 sprite reference，spawn 時綁 texture、despawn 時 hide。
   数百發子彈零实例化开销。
4. **判定半徑分离**：玩家 5px（彈幕公平性）、敵機 14–64px、敵彈 5px、拾取 34px——
   不同角色不同判定，而非單一物理圓。
5. **Boss = 資料驅動的 AttackCommand 流**：BossController 每回傳指令陣列，场景負責生成子彈；
   階段切換只換攻击表，不改控制流。日後加階段/ variante 只加資料。
6. **暫停用 flag 而非 scene.pause**：避免 tween/timer 與场景生命週期交織的不一致；
   暂停面板同時擋住輸入。
7. **無盡模式复用整條管線**：同一組池/碰撞/掉落，換一個程序化 spawner（時間函數調整節奏與強度）。

## 已知限制 (Known limitations)

- 碰撞為 brute-force O(bullets × enemies)：~300 發內流暢；再大需 spatial hash / quadtree。
- 美術皆幾何占位風格；無動畫骨架（無 sprite sheet / 骨骼）。
- 音樂為合成循環，非完整曲子；無無盡模式專屬 BGM 變化。
- 無多點觸控、無手把支援；行動版僅單指拖曳 + 炸彈按鈕。
- 存檔僅 localStorage（無雲端的同步）；最高分無排行榜。
- Boss 僅 2 階段（符合規格下限）；無子彈時間/裝置切換等進階系統。
- 冒煙測試依賴系統 chromium（`--no-sandbox` headless）。

## 建議後續擴展 (Future work)

- 完整四大模組合成樹（主武器×裝甲×副武器×僚機 → 套裝效果 / 戰神合成）
- 駕駛員技能系統（主動/被動技、連擊加成觸發）
- 更多關卡 + 分支路線 + 關卡機制的 Boss 變體（同一 BossController 加資料即可）
- Spatial hash 碰撞 + shader 後處理（bloom / 拖尾）迎接子彈海
- PVP /  asynchronously 排行榜、每日挑戰(seed 無盡模式)
- 多語系、無障礙（色盲调色盤、閃光抑制）、PWA 離線封裝

---

*Prototype for the Greenfield 2222 project — 2122 A.D. For humanity and the GreenEye alliance.*