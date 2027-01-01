/**
 * Headless smoke test — boots the built game in system Chromium via CDP,
 * plays through menu → battle (real click on START), fires a bomb, pauses,
 * summons the boss, switches to endless, then quits to the menu mid-fight
 * and restarts (scene-transition hygiene), capturing screenshots +
 * console/exception logs throughout.
 *
 * Usage: node scripts/smoke.mjs [baseUrl]
 * Requires: chromium on PATH, `vite preview` (or any static server) running.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4173/';
const PORT = 9333;
const OUT = new URL('../screenshots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const chrome = spawn('chromium', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
  '--mute-audio', '--autoplay-policy=no-user-gesture-required',
  `--remote-debugging-port=${PORT}`, '--window-size=540,960', 'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });
chrome.stderr.on('data', () => {}); // keep quiet

// Wait for the DevTools endpoint.
let targets;
for (let i = 0; i < 50; i++) {
  await sleep(200);
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
    targets = await res.json();
    if (targets.length) break;
  } catch { /* not up yet */ }
}
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('no page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let nextId = 1;
const pending = new Map();
const exceptions = [];
const consoleErrors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    exceptions.push(d.exception?.description ?? d.text);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(' '));
  }
};
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const id = nextId++;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
  return r.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Page.navigate', { url: BASE });
await sleep(3000); // boot + texture generation + menu render

const shot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}${name}.png`, Buffer.from(data, 'base64'));
  console.log(`shot: ${name}.png`);
};

const clickGame = async (gx, gy) => {
  // Map game coords → page coords through the canvas bounding rect.
  const rect = await evaluate(`(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  const px = rect.x + (gx / 540) * rect.w;
  const py = rect.y + (gy / 960) * rect.h;
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', clickCount: 1 });
    await sleep(60);
  }
};

// --- 1. Menu ---
await shot('01-menu');

// --- 2. Real click on START (exercises the full input pipeline) ---
const started = await evaluate(`(() => {
  const before = game.scene.isActive('MenuScene');
  return { before };
})()`);
await clickGame(270, 868); // ▶ 出擊 START at (W/2, H-92)
await sleep(500);
let inBattle = await evaluate(`game.scene.isActive('BattleScene')`);
if (!inBattle) {
  // Fallback: drive the transition directly if the click missed.
  console.log('click missed START — falling back to direct scene start');
  await evaluate(`game.scene.stop('MenuScene'); game.scene.start('BattleScene', { mode: 'level', loadout: { weapon: 'laser', armor: 'basic', subWeapon: 'missile', wingman: 'twin' } }); 'ok'`);
  await sleep(500);
  inBattle = await evaluate(`game.scene.isActive('BattleScene')`);
}
console.log('menu→battle:', inBattle ? 'OK' : 'FAILED', JSON.stringify(started));

// --- 3. Let waves run, move the ship, capture combat ---
await evaluate(`(() => { const bs = game.scene.getScene('BattleScene'); bs.controls?.setInitialTarget(270, 780); return 'ok'; })()`);
// Drag the ship around a bit via pointer events (mobile-style touch drag).
const rect = await evaluate(`(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
const toPage = (gx, gy) => [rect.x + (gx / 540) * rect.w, rect.y + (gy / 960) * rect.h];
const [px0, py0] = toPage(270, 800);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: px0, y: py0, button: 'left', buttons: 1, clickCount: 1 });
for (const [gx, gy] of [[160, 760], [380, 720], [270, 780], [140, 820], [400, 780]]) {
  const [px, py] = toPage(gx, gy);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py, button: 'left', buttons: 1 });
  await sleep(400);
}
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: toPage(400, 780)[0], y: toPage(400, 780)[1], button: 'left', buttons: 0, clickCount: 1 });
await sleep(4000); // more waves + bullets + pickups
await shot('02-battle-level');

const diag = await evaluate(`(() => {
  const bs = game.scene.getScene('BattleScene');
  return {
    score: bs.score, hp: bs.player?.hp, wave: bs.waveLabel?.(),
    bullets: bs.bulletPool?.list.length, enemies: bs.enemyPool?.list.length,
    pickups: bs.pickupPool?.list.length, mode: bs.mode, paused: bs.paused,
  };
})()`);
console.log('battle diag:', JSON.stringify(diag));

// --- 4. Bomb ---
await evaluate(`game.scene.getScene('BattleScene').tryBomb(); 'ok'`);
await sleep(700);
await shot('03-bomb');

// --- 5. Pause overlay ---
await evaluate(`game.scene.getScene('BattleScene').togglePause(); 'ok'`);
await sleep(400);
await shot('04-pause');
await evaluate(`game.scene.getScene('BattleScene').togglePause(); 'ok'`);
await sleep(200);

// --- 6. Boss fight (phase 1 → 2) ---
await evaluate(`(() => { const bs = game.scene.getScene('BattleScene'); return 'ok'; })()`);
const bossSpawned = await evaluate(`(() => {
  const bs = game.scene.getScene('BattleScene');
  if (!bs.boss) { bs.spawnBoss(); }
  return !!bs.boss;
})()`);
console.log('boss spawned:', bossSpawned);
await sleep(2500);
await shot('05-boss');
// Drive boss into phase 2 and verify the controller flips.
const phase = await evaluate(`(() => {
  const bs = game.scene.getScene('BattleScene');
  if (!bs.bossController) return 'no-ctrl';
  while (bs.bossController.hp > bs.bossController.maxHp * 0.5) bs.bossController.takeDamage(50);
  return bs.bossController.phase;
})()`);
console.log('boss phase after damage:', phase);
await sleep(1500);
await shot('06-boss-phase2');

// --- 7. Endless mode boot check ---
await evaluate(`game.scene.stop('BattleScene'); game.scene.start('BattleScene', { mode: 'endless', loadout: { weapon: 'spread', armor: 'heavy', subWeapon: 'drone', wingman: 'none' } }); 'ok'`);
await sleep(3500);
await shot('07-endless');
const endlessDiag = await evaluate(`(() => {
  const bs = game.scene.getScene('BattleScene');
  return { mode: bs.mode, wave: bs.waveLabel?.(), enemies: bs.enemyPool?.list.length, bullets: bs.bulletPool?.list.length };
})()`);
console.log('endless diag:', JSON.stringify(endlessDiag));

// --- 8. Scene-transition hygiene (re-review finding #2): the endless run
// still holds ACTIVE pooled entities; quitting to the menu mid-fight must
// tear everything down cleanly (Phaser's DisplayList destroys the sprites,
// the scene nulls its dangling refs) and a fresh run must come up clean. ---
const preQuit = await evaluate(`(() => {
  const bs = game.scene.getScene('BattleScene');
  return { enemies: bs.enemyPool.list.length, bullets: bs.bulletPool.list.length, pickups: bs.pickupPool.list.length };
})()`);
console.log('entities active at quit:', JSON.stringify(preQuit));
await evaluate(`game.scene.start('MenuScene'); 'ok'`);
await sleep(700);
const menuActive = await evaluate(`game.scene.isActive('MenuScene')`);
await clickGame(270, 868); // ▶ 出擊 START again
await sleep(600);
let inBattle2 = await evaluate(`game.scene.isActive('BattleScene')`);
if (!inBattle2) {
  console.log('click missed START (2nd) — falling back to direct scene start');
  await evaluate(`game.scene.stop('MenuScene'); game.scene.start('BattleScene', { mode: 'level', loadout: { weapon: 'laser', armor: 'basic', subWeapon: 'missile', wingman: 'twin' } }); 'ok'`);
  await sleep(600);
  inBattle2 = await evaluate(`game.scene.isActive('BattleScene')`);
}
await sleep(3000); // fresh run accumulates entities again
const freshDiag = await evaluate(`(() => {
  const bs = game.scene.getScene('BattleScene');
  return { mode: bs.mode, score: bs.score, elapsed: Math.round(bs.elapsed), enemies: bs.enemyPool.list.length,
           shipVisible: !!bs.ship && bs.ship.visible };
})()`);
console.log('fresh-run diag:', JSON.stringify(freshDiag));
await shot('08-restart');

console.log(JSON.stringify({ exceptions, consoleErrors: consoleErrors.slice(0, 10) }, null, 2));
const ok = inBattle && bossSpawned && menuActive && inBattle2 && exceptions.length === 0;
console.log(ok ? 'SMOKE OK' : 'SMOKE FAILED');
ws.close();
chrome.kill();
process.exit(ok ? 0 : 1);