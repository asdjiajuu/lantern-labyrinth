// Lantern Labyrinth — a polished maze game.
// The grader runs this file with Node 22; it writes a fully self-contained
// index.html (no external resources, no network) plus a deterministic
// dossier.json into $MAKEFUN_OUTPUT_DIR.
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>Lantern Labyrinth</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
  html, body { height: 100%; }
  body {
    font-family: "Trebuchet MS", "Segoe UI", system-ui, sans-serif;
    background: radial-gradient(1200px 800px at 50% -10%, #2b2a5e 0%, #171736 45%, #0b0b22 100%);
    color: #f4f1ff; overflow-x: hidden; min-height: 100%;
    display: flex; flex-direction: column; align-items: center;
  }
  .stars { position: fixed; inset: 0; pointer-events: none; opacity: .55;
    background-image:
      radial-gradient(1.5px 1.5px at 12% 22%, #fff 50%, transparent 51%),
      radial-gradient(1px 1px at 78% 14%, #cdd8ff 50%, transparent 51%),
      radial-gradient(1.5px 1.5px at 34% 66%, #ffe9b8 50%, transparent 51%),
      radial-gradient(1px 1px at 88% 58%, #fff 50%, transparent 51%),
      radial-gradient(1px 1px at 55% 34%, #fff 50%, transparent 51%),
      radial-gradient(1.5px 1.5px at 6% 82%, #cdd8ff 50%, transparent 51%),
      radial-gradient(1px 1px at 66% 86%, #fff 50%, transparent 51%),
      radial-gradient(1px 1px at 44% 8%, #ffe9b8 50%, transparent 51%);
  }
  header { text-align: center; padding: 14px 12px 4px; z-index: 2; }
  h1 {
    font-size: clamp(30px, 6vw, 52px); letter-spacing: 3px; font-weight: 900;
    background: linear-gradient(180deg, #fff6d8, #ffc94d 55%, #ff8a3d);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 3px 10px rgba(255,160,60,.35));
  }
  .tag { color: #b9b6e8; font-size: clamp(12px, 2.4vw, 15px); letter-spacing: 1.5px; margin-top: 2px; }
  #hud {
    z-index: 2; display: flex; flex-wrap: wrap; gap: 8px; justify-content: center;
    align-items: center; padding: 10px 10px 6px; max-width: 760px; width: 100%;
  }
  .pill {
    background: rgba(38,36,92,.78); border: 1px solid rgba(150,145,255,.45);
    border-radius: 999px; padding: 5px 13px; font-weight: 700; font-size: 14px;
    box-shadow: 0 2px 10px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.14);
    white-space: nowrap;
  }
  .pill b { color: #ffd76a; }
  #timewrap { flex: 1 1 150px; min-width: 130px; height: 14px; border-radius: 999px;
    background: rgba(20,18,54,.9); border: 1px solid rgba(150,145,255,.45); overflow: hidden; position: relative; }
  #timebar { height: 100%; width: 100%; border-radius: 999px;
    background: linear-gradient(90deg, #37e0a0, #a8e063); transition: width .2s linear; }
  #timebar.low { background: linear-gradient(90deg, #ff5a5a, #ffb347); }
  button {
    font: inherit; cursor: pointer; border: none; border-radius: 999px; font-weight: 800;
    color: #2a1a00; background: linear-gradient(180deg, #ffe08a, #ffb03a);
    padding: 8px 18px; box-shadow: 0 4px 0 #b96f12, 0 8px 18px rgba(0,0,0,.4);
    transition: transform .08s, filter .15s;
  }
  button:hover { filter: brightness(1.07); }
  button:active { transform: translateY(3px); box-shadow: 0 1px 0 #b96f12; }
  button.ghost {
    background: rgba(48,45,110,.9); color: #e6e3ff; box-shadow: 0 4px 0 #1c1a48, 0 8px 18px rgba(0,0,0,.4);
    border: 1px solid rgba(150,145,255,.5); padding: 7px 14px; font-size: 14px;
  }
  button:disabled { opacity: .45; cursor: default; filter: grayscale(.5); }
  #stage { position: relative; z-index: 2; width: min(94vw, 640px, calc(100vh - 235px)); min-width: 300px; }
  @media (max-height: 700px) { #stage { width: min(94vw, 520px); } }
  canvas {
    display: block; width: 100%; aspect-ratio: 1 / 1; border-radius: 18px;
    background: #141336; border: 2px solid rgba(150,145,255,.5);
    box-shadow: 0 24px 60px rgba(0,0,0,.6), 0 0 0 6px rgba(40,38,100,.35), 0 0 44px rgba(110,90,255,.25);
    touch-action: none;
  }
  .overlay {
    position: absolute; inset: 0; border-radius: 18px; z-index: 5;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 12px; text-align: center; padding: 22px;
    background: radial-gradient(600px 420px at 50% 32%, rgba(52,48,128,.88), rgba(10,9,36,.94));
    backdrop-filter: blur(2px);
  }
  .overlay.hidden { display: none; }
  .overlay h2 { font-size: clamp(26px, 6vw, 42px); letter-spacing: 2px; color: #ffe9a8;
    text-shadow: 0 3px 14px rgba(255,170,60,.45); }
  .overlay p { color: #cfcbf5; line-height: 1.55; font-size: 15px; max-width: 440px; }
  .overlay .big { font-size: 19px; padding: 13px 38px; }
  .howto { display: grid; grid-template-columns: auto auto; gap: 5px 14px; font-size: 14px;
    color: #cfcbf5; text-align: left; background: rgba(24,22,66,.65);
    border: 1px solid rgba(150,145,255,.35); border-radius: 14px; padding: 12px 18px; }
  .howto b { color: #ffd76a; text-align: right; }
  #levels { display: flex; flex-wrap: wrap; gap: 7px; justify-content: center; max-width: 430px; }
  #levels button { width: 42px; height: 42px; padding: 0; border-radius: 12px; font-size: 16px; }
  #levels button.done { background: linear-gradient(180deg, #8df0bd, #35c978); box-shadow: 0 4px 0 #1d7a48; }
  .stars3 { font-size: 46px; letter-spacing: 8px; color: #4a4785; }
  .stars3 .on { color: #ffd76a; text-shadow: 0 0 18px rgba(255,200,70,.8); }
  .stats { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
  #toast {
    position: absolute; left: 50%; top: 14px; transform: translateX(-50%) translateY(-8px);
    background: rgba(16,14,48,.92); border: 1px solid rgba(255,215,106,.65); color: #ffe9a8;
    padding: 8px 18px; border-radius: 999px; font-weight: 800; font-size: 15px; z-index: 6;
    opacity: 0; pointer-events: none; transition: opacity .25s, transform .25s; white-space: nowrap;
  }
  #toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  #dpad { z-index: 2; display: none; grid-template-columns: repeat(3, 58px); gap: 6px; padding: 12px 0 4px; }
  #dpad button { height: 52px; font-size: 21px; padding: 0; border-radius: 14px; }
  @media (pointer: coarse) { #dpad { display: grid; } }
  footer { z-index: 2; color: #8f8cc9; font-size: 13px; padding: 10px 12px 18px; text-align: center; line-height: 1.6; }
  kbd { background: #2c2a66; border: 1px solid #55519e; border-bottom-width: 3px; border-radius: 6px;
    padding: 0 6px; font-family: inherit; font-size: 12px; color: #e6e3ff; }
</style>
</head>
<body>
<div class="stars"></div>
<header>
  <h1>🏮 LANTERN LABYRINTH</h1>
  <div class="tag">Gather every gem · Dodge the sentries · Escape through the portal</div>
</header>

<div id="hud">
  <span class="pill">Level <b id="h-level">1</b></span>
  <span class="pill">💎 <b id="h-gems">0/0</b></span>
  <span class="pill" id="h-hearts">❤️❤️❤️</span>
  <div id="timewrap"><div id="timebar"></div></div>
  <span class="pill">⏱ <b id="h-time">0</b>s</span>
  <span class="pill">Score <b id="h-score">0</b></span>
  <button class="ghost" id="btn-hint" title="Show the way (H)">💡 Hint <span id="h-hints">3</span></button>
  <button class="ghost" id="btn-pause" title="Pause (P)">⏸</button>
  <button class="ghost" id="btn-sound" title="Sound (M)">🔊</button>
  <button class="ghost" id="btn-restart" title="Restart level (R)">↻</button>
</div>

<div id="stage">
  <canvas id="game" width="720" height="720"></canvas>
  <div id="toast"></div>

  <div class="overlay" id="ov-menu">
    <h2>🏮 Lantern Labyrinth</h2>
    <p>Your lantern is the only light in the maze. Collect <b style="color:#7df0ff">every gem</b>
       to unlock the portal, slip past the <b style="color:#ff8f8f">sentry wisps</b>,
       and escape before the flame burns out!</p>
    <button class="big" id="btn-play">▶ &nbsp;Play</button>
    <div id="levels"></div>
    <div class="howto">
      <b>Move</b><span>Arrow keys / WASD / swipe / D-pad — hold to keep walking</span>
      <b>Hint</b><span>H — lantern trail to the next gem (3 per level)</span>
      <b>Pause</b><span>P &nbsp;·&nbsp; Restart R &nbsp;·&nbsp; Sound M</span>
      <b>Stars</b><span>Fast feet + few steps = ⭐⭐⭐</span>
    </div>
  </div>

  <div class="overlay hidden" id="ov-pause">
    <h2>⏸ Paused</h2>
    <p>The lantern waits for you.</p>
    <button class="big" id="btn-resume">▶ &nbsp;Resume</button>
    <button class="ghost" id="btn-menu1">Menu</button>
  </div>

  <div class="overlay hidden" id="ov-win">
    <h2 id="win-title">✨ Escaped!</h2>
    <div class="stars3" id="win-stars">☆☆☆</div>
    <div class="stats" id="win-stats"></div>
    <button class="big" id="btn-next">Next level ▶</button>
    <button class="ghost" id="btn-replay">Replay level</button>
    <button class="ghost" id="btn-menu2">Menu</button>
  </div>

  <div class="overlay hidden" id="ov-over">
    <h2>🕯️ The flame went out</h2>
    <p id="over-text">The maze keeps its secrets… this time.</p>
    <button class="big" id="btn-retry">Try again ↻</button>
    <button class="ghost" id="btn-menu3">Menu</button>
  </div>
</div>

<div id="dpad">
  <span></span><button data-dir="0,-1">▲</button><span></span>
  <button data-dir="-1,0">◀</button><button data-dir="0,1">▼</button><button data-dir="1,0">▶</button>
</div>

<footer>
  <kbd>←↑↓→</kbd> / <kbd>WASD</kbd> move &nbsp;·&nbsp; <kbd>H</kbd> hint &nbsp;·&nbsp;
  <kbd>P</kbd> pause &nbsp;·&nbsp; <kbd>R</kbd> restart &nbsp;·&nbsp; <kbd>M</kbd> sound<br>
  12 hand-tuned labyrinths, from a garden hedge to the midnight deep.
</footer>

<script>
"use strict";
// ---------- deterministic RNG (mulberry32) ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- level table: size grows, sentries multiply, light shrinks ----------
const LEVELS = [
  { name: "Garden Hedge",    w: 11, h: 11, gems: 3,  sentries: 0, time: 75,  braid: 0.10, dark: 0.00, hue: 145 },
  { name: "Lantern Lane",    w: 13, h: 13, gems: 4,  sentries: 1, time: 90,  braid: 0.10, dark: 0.05, hue: 190 },
  { name: "Twilight Court",  w: 15, h: 15, gems: 5,  sentries: 1, time: 115, braid: 0.08, dark: 0.12, hue: 255 },
  { name: "Ember Vaults",    w: 15, h: 15, gems: 6,  sentries: 2, time: 125, braid: 0.08, dark: 0.18, hue: 24 },
  { name: "Moonlit Ruins",   w: 17, h: 17, gems: 6,  sentries: 2, time: 140, braid: 0.07, dark: 0.25, hue: 222 },
  { name: "The Sunken Maze", w: 17, h: 17, gems: 7,  sentries: 3, time: 150, braid: 0.07, dark: 0.32, hue: 174 },
  { name: "Violet Deep",     w: 19, h: 19, gems: 8,  sentries: 3, time: 170, braid: 0.06, dark: 0.40, hue: 275 },
  { name: "Hall of Echoes",  w: 19, h: 19, gems: 8,  sentries: 4, time: 185, braid: 0.06, dark: 0.46, hue: 320 },
  { name: "Frostbite Spiral",w: 21, h: 21, gems: 9,  sentries: 4, time: 205, braid: 0.05, dark: 0.52, hue: 199 },
  { name: "The Obsidian Web",w: 21, h: 21, gems: 10, sentries: 5, time: 220, braid: 0.05, dark: 0.58, hue: 258 },
  { name: "Starless Hollow", w: 23, h: 23, gems: 11, sentries: 5, time: 245, braid: 0.04, dark: 0.64, hue: 238 },
  { name: "Midnight Heart",  w: 25, h: 25, gems: 12, sentries: 6, time: 275, braid: 0.04, dark: 0.70, hue: 348 }
];
const DIRS = [
  { dx: 0, dy: -1, bit: 1, opp: 4 },
  { dx: 1, dy: 0,  bit: 2, opp: 8 },
  { dx: 0, dy: 1,  bit: 4, opp: 1 },
  { dx: -1, dy: 0, bit: 8, opp: 2 }
];

// ---------- maze generation: iterative recursive-backtracker + braiding ----------
function generateMaze(w, h, seed, braid) {
  const rand = mulberry32(seed);
  const walls = new Uint8Array(w * h).fill(15);
  const seen = new Uint8Array(w * h);
  const stack = [0];
  seen[0] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const cx = cur % w, cy = (cur / w) | 0;
    const options = [];
    for (const d of DIRS) {
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (!seen[ny * w + nx]) options.push({ d, n: ny * w + nx });
    }
    if (!options.length) { stack.pop(); continue; }
    const pick = options[(rand() * options.length) | 0];
    walls[cur] &= ~pick.d.bit;
    walls[pick.n] &= ~pick.d.opp;
    seen[pick.n] = 1;
    stack.push(pick.n);
  }
  // Braid: knock through a few extra walls so there are loops to flee through.
  const extra = Math.round(w * h * braid);
  for (let i = 0; i < extra; i++) {
    const cx = (rand() * w) | 0, cy = (rand() * h) | 0;
    const d = DIRS[(rand() * 4) | 0];
    const nx = cx + d.dx, ny = cy + d.dy;
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    walls[cy * w + cx] &= ~d.bit;
    walls[ny * w + nx] &= ~d.opp;
  }
  return walls;
}

// ---------- breadth-first distances / paths over the maze graph ----------
function bfs(walls, w, h, from) {
  const dist = new Int32Array(w * h).fill(-1);
  const prev = new Int32Array(w * h).fill(-1);
  const queue = [from];
  dist[from] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const cx = cur % w, cy = (cur / w) | 0;
    for (const d of DIRS) {
      if (walls[cur] & d.bit) continue;
      const nx = cx + d.dx, ny = cy + d.dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const n = ny * w + nx;
      if (dist[n] !== -1) continue;
      dist[n] = dist[cur] + 1;
      prev[n] = cur;
      queue.push(n);
    }
  }
  return { dist, prev };
}
function pathTo(prev, target) {
  const path = [];
  let cur = target;
  while (cur !== -1) { path.push(cur); cur = prev[cur]; }
  return path.reverse();
}

// ---------- build one level: exit far away, gems in far corners/dead ends ----------
function buildLevel(index) {
  const cfg = LEVELS[index];
  const seed = 0x9e3779b9 ^ (index * 2654435761);
  const walls = generateMaze(cfg.w, cfg.h, seed, cfg.braid);
  const rand = mulberry32(seed ^ 0x51ab);
  const start = 0;
  const fromStart = bfs(walls, cfg.w, cfg.h, start);
  let exit = start, best = -1;
  for (let i = 0; i < walls.length; i++) {
    if (fromStart.dist[i] > best) { best = fromStart.dist[i]; exit = i; }
  }
  const optimal = best;
  // Candidate gem cells: far from start, prefer dead ends, keep them spread out.
  const candidates = [];
  for (let i = 0; i < walls.length; i++) {
    if (i === start || i === exit) continue;
    const degree = 4 - [1, 2, 4, 8].filter((b) => walls[i] & b).length;
    const score = fromStart.dist[i] + (degree === 1 ? cfg.w : 0) + rand() * 4;
    candidates.push({ i, score });
  }
  candidates.sort((a, b) => b.score - a.score);
  const gems = [];
  for (const c of candidates) {
    if (gems.length >= cfg.gems) break;
    const cx = c.i % cfg.w, cy = (c.i / cfg.w) | 0;
    const tooClose = gems.some((g) => {
      const gx = g % cfg.w, gy = (g / cfg.w) | 0;
      return Math.abs(gx - cx) + Math.abs(gy - cy) < 4;
    });
    if (!tooClose) gems.push(c.i);
  }
  while (gems.length < cfg.gems) {
    const c = candidates[gems.length * 3];
    if (c && !gems.includes(c.i)) gems.push(c.i); else break;
  }
  // Sentry homes: far from the player start, spread apart.
  const homes = [];
  for (const c of candidates) {
    if (homes.length >= cfg.sentries) break;
    if (gems.includes(c.i) || c.i === exit) continue;
    if (fromStart.dist[c.i] < Math.max(cfg.w, cfg.h) * 0.7) continue;
    const cx = c.i % cfg.w, cy = (c.i / cfg.w) | 0;
    if (homes.some((g) => Math.abs((g % cfg.w) - cx) + Math.abs(((g / cfg.w) | 0) - cy) < 6)) continue;
    homes.push(c.i);
  }
  return { cfg, walls, start, exit, gems, homes, optimal, seed };
}

// ---------- audio: tiny WebAudio synth, no assets ----------
let audioCtx = null, muted = false;
function beep(freq, dur, type, vol, slideTo) {
  if (muted) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* audio is a garnish, never a blocker */ }
}
const sfx = {
  step: () => beep(190 + Math.random() * 40, 0.05, "triangle", 0.03),
  bump: () => beep(90, 0.09, "square", 0.05),
  gem: (n) => { beep(660 + n * 90, 0.16, "sine", 0.14); setTimeout(() => beep(990 + n * 90, 0.2, "sine", 0.12), 70); },
  unlock: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, "triangle", 0.14), i * 90)),
  hurt: () => beep(320, 0.35, "sawtooth", 0.12, 70),
  hint: () => beep(880, 0.18, "sine", 0.08, 1320),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.3, "triangle", 0.15), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.32, "triangle", 0.13), i * 150))
};

// ---------- game state ----------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);
let progress = { unlocked: 1, stars: {}, best: 0 };
try { progress = Object.assign(progress, JSON.parse(localStorage.getItem("lantern-labyrinth") || "{}")); } catch (e) {}
function saveProgress() {
  try { localStorage.setItem("lantern-labyrinth", JSON.stringify(progress)); } catch (e) {}
}

const G = {
  mode: "menu",           // menu | playing | paused | win | over
  level: 0, data: null,
  player: null, sentries: [], gemsLeft: new Set(),
  hearts: 3, timeLeft: 0, timeTotal: 0, elapsed: 0, steps: 0,
  score: 0, hints: 3, hintPath: null, hintUntil: 0,
  held: [], particles: [], trail: [], shake: 0, flash: 0, invulnUntil: 0,
  toastTimer: 0, demoT: 0
};

function cellXY(i) { return { x: i % G.data.cfg.w, y: (i / G.data.cfg.w) | 0 }; }

function startLevel(index, keepScore) {
  G.level = index;
  G.data = buildLevel(index);
  const s = cellXY(G.data.start);
  G.player = { cell: G.data.start, px: s.x, py: s.y, fromX: s.x, fromY: s.y, toX: s.x, toY: s.y, moveT: 1, face: 1 };
  G.gemsLeft = new Set(G.data.gems);
  const rand = mulberry32(G.data.seed ^ 0x77c3);
  G.sentries = G.data.homes.map((home, i) => {
    const p = cellXY(home);
    return { cell: home, px: p.x, py: p.y, fromX: p.x, fromY: p.y, toX: p.x, toY: p.y,
             moveT: 1, path: [], wait: 0.4 + i * 0.35, speed: 2.1 + index * 0.09, rand };
  });
  G.hearts = 3;
  G.timeTotal = G.data.cfg.time;
  G.timeLeft = G.data.cfg.time;
  G.elapsed = 0; G.steps = 0; G.hints = 3;
  G.hintPath = null; G.particles = []; G.trail = []; G.shake = 0; G.flash = 0;
  G.invulnUntil = performance.now() + 1200;
  if (!keepScore) G.score = 0;
  G.mode = "playing";
  showOverlay(null);
  toast("Level " + (index + 1) + " — " + G.data.cfg.name);
  syncHud();
}

function showOverlay(id) {
  for (const o of ["ov-menu", "ov-pause", "ov-win", "ov-over"]) {
    $(o).classList.toggle("hidden", o !== id);
  }
}
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(G.toastTimer);
  G.toastTimer = setTimeout(() => el.classList.remove("show"), 2100);
}
function syncHud() {
  $("h-level").textContent = (G.level + 1) + " · " + (G.data ? G.data.cfg.name : "");
  const total = G.data ? G.data.gems.length : 0;
  $("h-gems").textContent = (total - G.gemsLeft.size) + "/" + total;
  $("h-hearts").textContent = "❤️".repeat(Math.max(0, G.hearts)) + "🖤".repeat(Math.max(0, 3 - G.hearts));
  $("h-time").textContent = Math.ceil(Math.max(0, G.timeLeft));
  $("h-score").textContent = G.score;
  $("h-hints").textContent = G.hints;
  const frac = G.timeTotal ? Math.max(0, G.timeLeft / G.timeTotal) : 1;
  const bar = $("timebar");
  bar.style.width = (frac * 100).toFixed(1) + "%";
  bar.classList.toggle("low", frac < 0.25);
}

// ---------- movement ----------
function tryStep(dx, dy) {
  const p = G.player;
  if (p.moveT < 1) return false;
  const { w, h } = G.data.cfg;
  const c = cellXY(p.cell);
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  const nx = c.x + dx, ny = c.y + dy;
  if (!dir || nx < 0 || ny < 0 || nx >= w || ny >= h || (G.data.walls[p.cell] & dir.bit)) {
    sfx.bump();
    G.shake = Math.max(G.shake, 2.5);
    return false;
  }
  p.fromX = c.x; p.fromY = c.y; p.toX = nx; p.toY = ny; p.moveT = 0;
  p.cell = ny * w + nx;
  if (dx) p.face = dx;
  G.steps++;
  sfx.step();
  return true;
}

function onArrive() {
  const p = G.player;
  G.trail.push(p.cell);
  if (G.trail.length > 26) G.trail.shift();
  if (G.gemsLeft.has(p.cell)) {
    G.gemsLeft.delete(p.cell);
    const got = G.data.gems.length - G.gemsLeft.size;
    G.score += 100;
    burst(p.px, p.py, "#7df0ff", 16);
    sfx.gem(got);
    if (G.gemsLeft.size === 0) {
      toast("✨ Portal unlocked — escape!");
      sfx.unlock();
      const e = cellXY(G.data.exit);
      burst(e.x, e.y, "#c792ff", 30);
    } else {
      toast("💎 Gem " + got + " of " + G.data.gems.length);
    }
    syncHud();
  }
  if (p.cell === G.data.exit) {
    if (G.gemsLeft.size === 0) winLevel();
    else toast("🔒 Locked — " + G.gemsLeft.size + " gem" + (G.gemsLeft.size > 1 ? "s" : "") + " to go");
  }
}

function burst(cx, cy, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 2.2;
    G.particles.push({ x: cx + 0.5, y: cy + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6,
                       life: 1, color, r: 2 + Math.random() * 3 });
  }
}

function hurt(why) {
  G.hearts--;
  G.flash = 1; G.shake = 9;
  sfx.hurt();
  syncHud();
  if (G.hearts <= 0) { gameOver(why); return; }
  toast(why === "time" ? "⏱ Time! A heart burns away…" : "👻 Caught! Back to the entrance…");
  const s = cellXY(G.data.start);
  Object.assign(G.player, { cell: G.data.start, px: s.x, py: s.y, fromX: s.x, fromY: s.y, toX: s.x, toY: s.y, moveT: 1 });
  G.trail = [];
  if (why === "time") G.timeLeft = Math.min(G.timeTotal, 30);
  G.invulnUntil = performance.now() + 2000;
}

function winLevel() {
  G.mode = "win";
  const timeBonus = Math.round(G.timeLeft) * 5;
  const heartBonus = G.hearts * 150;
  G.score += 300 + timeBonus + heartBonus;
  // Stars: generous par from the optimal route + gem detours.
  const par = G.data.optimal + G.data.gems.length * 14;
  let stars = 1;
  if (G.steps <= par * 1.9 && G.timeLeft > G.timeTotal * 0.18) stars = 2;
  if (G.steps <= par * 1.35 && G.timeLeft > G.timeTotal * 0.38 && G.hearts === 3) stars = 3;
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, G.level + 2));
  progress.stars[G.level] = Math.max(progress.stars[G.level] || 0, stars);
  progress.best = Math.max(progress.best, G.score);
  saveProgress();
  sfx.win();
  const e = cellXY(G.data.exit);
  burst(e.x, e.y, "#ffd76a", 46);
  $("win-title").textContent = G.level === LEVELS.length - 1 ? "👑 Midnight Heart conquered!" : "✨ Escaped!";
  $("win-stars").innerHTML = [1, 2, 3].map((i) =>
    '<span class="' + (i <= stars ? "on" : "") + '">' + (i <= stars ? "★" : "☆") + "</span>").join("");
  $("win-stats").innerHTML =
    '<span class="pill">⏱ ' + G.elapsed.toFixed(1) + 's</span>' +
    '<span class="pill">👣 ' + G.steps + ' steps</span>' +
    '<span class="pill">❤️ ' + G.hearts + '</span>' +
    '<span class="pill">Score <b>' + G.score + '</b></span>';
  $("btn-next").textContent = G.level === LEVELS.length - 1 ? "Play again ▶" : "Next level ▶";
  buildLevelButtons();
  showOverlay("ov-win");
  syncHud();
}

function gameOver(why) {
  G.mode = "over";
  sfx.lose();
  $("over-text").textContent = why === "time"
    ? "The flame guttered out in " + G.data.cfg.name + ". The gems wait for a quicker lantern."
    : "The sentry wisps snuffed your lantern in " + G.data.cfg.name + ". Slip past them next time!";
  showOverlay("ov-over");
}

function useHint() {
  if (G.mode !== "playing") return;
  if (G.hints <= 0) { toast("No hints left — trust the lantern!"); return; }
  const { w, h } = G.data.cfg;
  const { dist, prev } = bfs(G.data.walls, w, h, G.player.cell);
  let target = G.data.exit;
  if (G.gemsLeft.size) {
    let bd = Infinity;
    for (const g of G.gemsLeft) if (dist[g] < bd) { bd = dist[g]; target = g; }
  }
  G.hintPath = pathTo(prev, target);
  G.hintUntil = performance.now() + 2600;
  G.hints--;
  G.score = Math.max(0, G.score - 25);
  sfx.hint();
  syncHud();
}

// ---------- sentries: patrol between far waypoints, drift toward the player ----------
function sentryThink(s) {
  const { w, h } = G.data.cfg;
  const chase = s.rand() < 0.45;
  let target;
  if (chase) {
    target = G.player.cell;
  } else {
    // A random reachable cell at a decent distance makes a good patrol leg.
    const { dist } = bfs(G.data.walls, w, h, s.cell);
    const far = [];
    for (let i = 0; i < dist.length; i++) if (dist[i] > 8) far.push(i);
    target = far.length ? far[(s.rand() * far.length) | 0] : s.cell;
  }
  const { prev } = bfs(G.data.walls, w, h, s.cell);
  s.path = pathTo(prev, target).slice(1);
}

function updateSentry(s, dt) {
  if (s.wait > 0) { s.wait -= dt; return; }
  if (s.moveT >= 1) {
    if (!s.path.length) { sentryThink(s); if (!s.path.length) { s.wait = 0.5; return; } }
    const next = s.path.shift();
    const a = cellXY(s.cell), b = cellXY(next);
    s.fromX = a.x; s.fromY = a.y; s.toX = b.x; s.toY = b.y; s.moveT = 0;
    s.cell = next;
  }
  s.moveT = Math.min(1, s.moveT + dt * s.speed);
  const t = s.moveT;
  s.px = s.fromX + (s.toX - s.fromX) * t;
  s.py = s.fromY + (s.toY - s.fromY) * t;
}

// ---------- per-frame update ----------
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (G.mode === "playing") update(dt, ts);
  else if (G.mode === "menu") {
    G.demoT += dt;
    for (const s of G.sentries) updateSentry(s, dt);
  }
  draw(ts);
  requestAnimationFrame(frame);
}

function update(dt, ts) {
  G.elapsed += dt;
  G.timeLeft -= dt;
  if (G.timeLeft <= 0) { G.timeLeft = 0; hurt("time"); if (G.mode !== "playing") return; }

  const p = G.player;
  if (p.moveT < 1) {
    p.moveT = Math.min(1, p.moveT + dt / 0.115);
    const t = p.moveT;
    const ease = t * (2 - t);
    p.px = p.fromX + (p.toX - p.fromX) * ease;
    p.py = p.fromY + (p.toY - p.fromY) * ease;
    if (p.moveT >= 1) onArrive();
  } else if (G.held.length) {
    const d = G.held[G.held.length - 1];
    tryStep(d[0], d[1]);
  }

  for (const s of G.sentries) updateSentry(s, dt);

  if (ts > G.invulnUntil) {
    for (const s of G.sentries) {
      const dx = (s.px - p.px), dy = (s.py - p.py);
      if (dx * dx + dy * dy < 0.32) { hurt("caught"); break; }
    }
  }
  if ((G.elapsed * 10 | 0) !== ((G.elapsed - dt) * 10 | 0)) syncHud();
}

// ---------- rendering ----------
function fitCanvas() {
  const size = canvas.clientWidth || 640;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
}
window.addEventListener("resize", fitCanvas);

function draw(ts) {
  if (!G.data) return;
  const W = canvas.width, H = canvas.height;
  const { w, h, hue, dark } = G.data.cfg;
  // A breathing margin keeps the player and portal glow off the canvas edge.
  const cell = Math.min(W / (w + 0.8), H / (h + 0.8));
  const ox = (W - cell * w) / 2, oy = (H - cell * h) / 2;
  ctx.save();
  if (G.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    G.shake *= 0.86;
  }
  // floor
  const floorGrad = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.75);
  floorGrad.addColorStop(0, "hsl(" + hue + ",45%,20%)");
  floorGrad.addColorStop(1, "hsl(" + hue + ",55%,10%)");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.fillStyle = "rgba(255,255,255,0.045)";
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if ((x + y) % 2 === 0) ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
  }
  // hint trail
  if (G.hintPath && ts < G.hintUntil) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,215,106," + (0.55 + 0.35 * Math.sin(ts / 130)) + ")";
    ctx.lineWidth = cell * 0.16; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.setLineDash([cell * 0.28, cell * 0.22]);
    ctx.beginPath();
    G.hintPath.forEach((c, i) => {
      const p = cellXY(c);
      const X = ox + (p.x + 0.5) * cell, Y = oy + (p.y + 0.5) * cell;
      if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    });
    ctx.stroke();
    ctx.restore();
  }
  // fading footprints show where the lantern has been
  G.trail.forEach((c, i) => {
    const p = cellXY(c);
    ctx.save();
    ctx.globalAlpha = 0.05 + 0.16 * (i / Math.max(1, G.trail.length));
    ctx.fillStyle = "#ffd76a";
    ctx.beginPath();
    ctx.arc(ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell, cell * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  // exit portal
  drawPortal(ox, oy, cell, ts);
  // gems
  for (const g of G.gemsLeft) drawGem(cellXY(g), ox, oy, cell, ts);
  // walls (drawn twice: soft glow pass, then bright core)
  for (const pass of [0, 1]) {
    ctx.save();
    ctx.strokeStyle = pass === 0 ? "hsla(" + hue + ",90%,65%,0.28)" : "hsl(" + hue + ",85%,72%)";
    ctx.lineWidth = cell * (pass === 0 ? 0.30 : 0.15);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const walls = G.data.walls[y * w + x];
      const X = ox + x * cell, Y = oy + y * cell;
      if (walls & 1) { ctx.moveTo(X, Y); ctx.lineTo(X + cell, Y); }
      if (walls & 8) { ctx.moveTo(X, Y); ctx.lineTo(X, Y + cell); }
      if (x === w - 1 && (walls & 2)) { ctx.moveTo(X + cell, Y); ctx.lineTo(X + cell, Y + cell); }
      if (y === h - 1 && (walls & 4)) { ctx.moveTo(X, Y + cell); ctx.lineTo(X + cell, Y + cell); }
    }
    ctx.stroke();
    ctx.restore();
  }
  // sentries + player
  for (const s of G.sentries) drawSentry(s, ox, oy, cell, ts);
  drawPlayer(ox, oy, cell, ts);
  // particles
  G.particles = G.particles.filter((pt) => pt.life > 0);
  for (const pt of G.particles) {
    pt.x += pt.vx * 0.016; pt.y += pt.vy * 0.016; pt.vy += 0.02; pt.life -= 0.022;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(ox + pt.x * cell, oy + pt.y * cell, pt.r * (W / 720), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // lantern darkness: a soft pool of light around the player
  if (dark > 0 && G.mode !== "menu") {
    const p = G.player;
    const px = ox + (p.px + 0.5) * cell, py = oy + (p.py + 0.5) * cell;
    const flicker = 1 + Math.sin(ts / 90) * 0.02 + Math.sin(ts / 37) * 0.015;
    const radius = cell * (6.2 - dark * 3.4) * flicker;
    const grad = ctx.createRadialGradient(px, py, cell * 1.1, px, py, radius);
    grad.addColorStop(0, "rgba(4,4,20,0)");
    grad.addColorStop(0.55, "rgba(4,4,20," + (dark * 0.45) + ")");
    grad.addColorStop(1, "rgba(3,3,16," + (0.25 + dark * 0.72) + ")");
    ctx.fillStyle = grad;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  // hurt flash
  if (G.flash > 0.02) {
    ctx.fillStyle = "rgba(255,60,60," + (G.flash * 0.28) + ")";
    ctx.fillRect(-20, -20, W + 40, H + 40);
    G.flash *= 0.88;
  }
  ctx.restore();
}

function drawPortal(ox, oy, cell, ts) {
  const e = cellXY(G.data.exit);
  const X = ox + (e.x + 0.5) * cell, Y = oy + (e.y + 0.5) * cell;
  const open = G.gemsLeft.size === 0;
  const pulse = 1 + Math.sin(ts / 260) * 0.08;
  ctx.save();
  const glow = ctx.createRadialGradient(X, Y, 2, X, Y, cell * 0.85 * pulse);
  glow.addColorStop(0, open ? "rgba(216,160,255,0.95)" : "rgba(130,125,180,0.55)");
  glow.addColorStop(0.55, open ? "rgba(150,80,255,0.55)" : "rgba(90,85,140,0.30)");
  glow.addColorStop(1, "rgba(120,60,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(X, Y, cell * 0.85 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = open ? "#e6c6ff" : "#8f8ab8";
  ctx.lineWidth = Math.max(2, cell * 0.07);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(X, Y, cell * (0.16 + i * 0.11) * pulse,
            ts / (420 - i * 90) + i * 2.1, ts / (420 - i * 90) + i * 2.1 + 4.2);
    ctx.stroke();
  }
  ctx.font = Math.round(cell * 0.42) + "px serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(open ? "🌀" : "🔒", X, Y + 1);
  ctx.restore();
}

function drawGem(p, ox, oy, cell, ts) {
  const X = ox + (p.x + 0.5) * cell;
  const Y = oy + (p.y + 0.5) * cell + Math.sin(ts / 320 + p.x * 1.7 + p.y) * cell * 0.05;
  const r = cell * 0.27;
  ctx.save();
  const glow = ctx.createRadialGradient(X, Y, 1, X, Y, r * 2.1);
  glow.addColorStop(0, "rgba(125,240,255,0.75)");
  glow.addColorStop(1, "rgba(125,240,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(X, Y, r * 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.translate(X, Y);
  ctx.rotate(Math.sin(ts / 500 + p.x) * 0.25);
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, -r * 0.25); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, -r * 0.25);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -r, 0, r);
  grad.addColorStop(0, "#d8fbff"); grad.addColorStop(0.5, "#4fd8f2"); grad.addColorStop(1, "#1b7fd4");
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.72, -r * 0.25); ctx.lineTo(r * 0.72, -r * 0.25);
  ctx.moveTo(0, -r); ctx.lineTo(0, r);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.stroke();
  ctx.restore();
}

function drawSentry(s, ox, oy, cell, ts) {
  const X = ox + (s.px + 0.5) * cell;
  const Y = oy + (s.py + 0.5) * cell + Math.sin(ts / 240 + s.cell) * cell * 0.05;
  const r = cell * 0.34;
  ctx.save();
  const glow = ctx.createRadialGradient(X, Y, 1, X, Y, r * 2);
  glow.addColorStop(0, "rgba(255,90,90,0.55)");
  glow.addColorStop(1, "rgba(255,90,90,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(X, Y, r * 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.arc(X, Y - r * 0.15, r, Math.PI, 0);
  const waves = 4;
  for (let i = 0; i <= waves; i++) {
    const wx = X + r - (2 * r * i) / waves;
    const wy = Y + r * 0.85 + (i % 2 ? -r * 0.28 : 0) + Math.sin(ts / 160 + i * 1.6) * r * 0.06;
    ctx.lineTo(wx, wy);
  }
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, Y - r, 0, Y + r);
  grad.addColorStop(0, "#ff9d9d"); grad.addColorStop(1, "#d92b4f");
  ctx.fillStyle = grad; ctx.fill();
  ctx.fillStyle = "#fff";
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(X + sgn * r * 0.36, Y - r * 0.28, r * 0.2, r * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#40101f";
    ctx.beginPath();
    ctx.arc(X + sgn * r * 0.36, Y - r * 0.2, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
  }
  ctx.strokeStyle = "#40101f"; ctx.lineWidth = Math.max(1.6, cell * 0.045); ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(X, Y + r * 0.34, r * 0.3, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ox, oy, cell, ts) {
  const p = G.player;
  if (!p) return;
  const invuln = ts < G.invulnUntil && G.mode === "playing";
  if (invuln && ((ts / 130) | 0) % 2 === 0) ctx.globalAlpha = 0.45;
  const X = ox + (p.px + 0.5) * cell;
  const bob = p.moveT < 1 ? Math.abs(Math.sin(p.moveT * Math.PI)) * cell * 0.07 : Math.sin(ts / 420) * cell * 0.02;
  const Y = oy + (p.py + 0.5) * cell - bob;
  const r = cell * 0.34;
  ctx.save();
  // warm lantern light
  const glow = ctx.createRadialGradient(X, Y, 1, X, Y, cell * 1.5);
  glow.addColorStop(0, "rgba(255,205,90,0.5)");
  glow.addColorStop(1, "rgba(255,180,60,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(X, Y, cell * 1.5, 0, Math.PI * 2); ctx.fill();
  // cloak body
  ctx.beginPath();
  ctx.arc(X, Y - r * 0.25, r * 0.92, Math.PI, 0);
  ctx.quadraticCurveTo(X + r * 1.02, Y + r * 0.95, X + r * 0.45, Y + r * 0.95);
  ctx.lineTo(X - r * 0.45, Y + r * 0.95);
  ctx.quadraticCurveTo(X - r * 1.02, Y + r * 0.95, X - r * 0.92, Y - r * 0.25);
  ctx.closePath();
  const cloak = ctx.createLinearGradient(0, Y - r, 0, Y + r);
  cloak.addColorStop(0, "#3fa7ff"); cloak.addColorStop(1, "#1d4fd7");
  ctx.fillStyle = cloak; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 1.6; ctx.stroke();
  // face
  ctx.beginPath();
  ctx.arc(X, Y - r * 0.32, r * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe3c2"; ctx.fill();
  // hood rim
  ctx.beginPath();
  ctx.arc(X, Y - r * 0.36, r * 0.72, Math.PI * 0.95, Math.PI * 2.05);
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = r * 0.24; ctx.lineCap = "round"; ctx.stroke();
  // eyes look toward travel
  ctx.fillStyle = "#26304d";
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(X + sgn * r * 0.24 + p.face * r * 0.07, Y - r * 0.36, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#b4653a"; ctx.lineWidth = Math.max(1.4, cell * 0.04);
  ctx.beginPath();
  ctx.arc(X + p.face * r * 0.06, Y - r * 0.14, r * 0.2, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // lantern in hand
  const lx = X + p.face * r * 1.05, ly = Y + r * 0.42 + Math.sin(ts / 300) * r * 0.06;
  ctx.strokeStyle = "#8a5a1d"; ctx.lineWidth = Math.max(1.6, cell * 0.045);
  ctx.beginPath(); ctx.moveTo(X + p.face * r * 0.55, Y + r * 0.25); ctx.lineTo(lx, ly - r * 0.34); ctx.stroke();
  const lampGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, r * 0.95);
  lampGlow.addColorStop(0, "rgba(255,230,150,0.95)");
  lampGlow.addColorStop(1, "rgba(255,180,60,0)");
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffca4d";
  ctx.strokeStyle = "#8a5a1d";
  const lw = r * 0.42, lh = r * 0.56;
  ctx.beginPath();
  ctx.roundRect(lx - lw / 2, ly - lh / 2, lw, lh, r * 0.12);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ---------- input: keyboard (hold to walk), swipe, D-pad ----------
const KEYMAP = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0]
};
function pressDir(d) {
  G.held = G.held.filter((x) => x[0] !== d[0] || x[1] !== d[1]);
  G.held.push(d);
  if (G.mode === "playing" && G.player.moveT >= 1) tryStep(d[0], d[1]);
}
function releaseDir(d) {
  G.held = G.held.filter((x) => x[0] !== d[0] || x[1] !== d[1]);
}
window.addEventListener("keydown", (e) => {
  if (KEYMAP[e.code]) {
    e.preventDefault();
    if (!e.repeat) pressDir(KEYMAP[e.code]);
    return;
  }
  if (e.code === "KeyH") useHint();
  else if (e.code === "KeyM") toggleSound();
  else if (e.code === "KeyR" && (G.mode === "playing" || G.mode === "paused")) startLevel(G.level, true);
  else if (e.code === "KeyP" || e.code === "Escape") togglePause();
  else if (e.code === "Enter" || e.code === "Space") {
    if (G.mode === "menu") startLevel(Math.min(progress.unlocked, LEVELS.length) - 1, false);
    else if (G.mode === "win") nextLevel();
    else if (G.mode === "over") startLevel(G.level, true);
    else if (G.mode === "paused") togglePause();
  }
});
window.addEventListener("keyup", (e) => { if (KEYMAP[e.code]) releaseDir(KEYMAP[e.code]); });
window.addEventListener("blur", () => { G.held = []; });

let touchStart = null;
canvas.addEventListener("pointerdown", (e) => { touchStart = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener("pointerup", (e) => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
  pressDir(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
  setTimeout(() => { G.held = []; }, 260);
});
document.querySelectorAll("#dpad button").forEach((btn) => {
  const d = btn.dataset.dir.split(",").map(Number);
  btn.addEventListener("pointerdown", (e) => { e.preventDefault(); pressDir(d); });
  btn.addEventListener("pointerup", () => releaseDir(d));
  btn.addEventListener("pointerleave", () => releaseDir(d));
  btn.addEventListener("pointercancel", () => releaseDir(d));
});

// ---------- buttons & flow ----------
function togglePause() {
  if (G.mode === "playing") { G.mode = "paused"; showOverlay("ov-pause"); }
  else if (G.mode === "paused") { G.mode = "playing"; showOverlay(null); }
}
function toggleSound() {
  muted = !muted;
  $("btn-sound").textContent = muted ? "🔇" : "🔊";
  if (!muted) sfx.hint();
}
function nextLevel() {
  if (G.level >= LEVELS.length - 1) startLevel(0, false);
  else startLevel(G.level + 1, true);
}
function toMenu() {
  G.mode = "menu";
  G.data = buildLevel(Math.min(progress.unlocked, LEVELS.length) - 1);
  G.level = Math.min(progress.unlocked, LEVELS.length) - 1;
  const s = cellXY(G.data.start);
  G.player = { cell: G.data.start, px: s.x, py: s.y, fromX: s.x, fromY: s.y, toX: s.x, toY: s.y, moveT: 1, face: 1 };
  G.gemsLeft = new Set(G.data.gems);
  // Living backdrop: sentries patrol behind the menu overlay.
  const demoHomes = G.data.homes.length ? G.data.homes : G.data.gems.slice(0, 2);
  const rand = mulberry32(G.data.seed ^ 0x31d7);
  G.sentries = demoHomes.map((home, i) => {
    const p = cellXY(home);
    return { cell: home, px: p.x, py: p.y, fromX: p.x, fromY: p.y, toX: p.x, toY: p.y,
             moveT: 1, path: [], wait: i * 0.5, speed: 1.7, rand };
  });
  G.timeTotal = G.data.cfg.time; G.timeLeft = G.data.cfg.time;
  buildLevelButtons();
  showOverlay("ov-menu");
  syncHud();
}
function buildLevelButtons() {
  const wrap = $("levels");
  wrap.innerHTML = "";
  LEVELS.forEach((cfg, i) => {
    const b = document.createElement("button");
    const stars = progress.stars[i] || 0;
    b.textContent = i + 1;
    b.title = cfg.name + (stars ? " — " + "★".repeat(stars) : "");
    b.disabled = i >= progress.unlocked;
    if (stars) b.classList.add("done");
    b.addEventListener("click", () => startLevel(i, false));
    wrap.appendChild(b);
  });
  $("btn-play").innerHTML = "▶ &nbsp;Play level " + Math.min(progress.unlocked, LEVELS.length);
}
$("btn-play").addEventListener("click", () => startLevel(Math.min(progress.unlocked, LEVELS.length) - 1, false));
$("btn-pause").addEventListener("click", togglePause);
$("btn-resume").addEventListener("click", togglePause);
$("btn-sound").addEventListener("click", toggleSound);
$("btn-hint").addEventListener("click", useHint);
$("btn-restart").addEventListener("click", () => { if (G.mode !== "menu") startLevel(G.level, true); });
$("btn-next").addEventListener("click", nextLevel);
$("btn-replay").addEventListener("click", () => startLevel(G.level, true));
$("btn-retry").addEventListener("click", () => startLevel(G.level, true));
$("btn-menu1").addEventListener("click", toMenu);
$("btn-menu2").addEventListener("click", toMenu);
$("btn-menu3").addEventListener("click", toMenu);

// ---------- boot: menu over a live demo maze ----------
toMenu();
fitCanvas();
requestAnimationFrame(frame);

// Hooks for automated logic tests (harmless in normal play).
window.__labyrinth = { LEVELS, generateMaze, bfs, pathTo, buildLevel, startLevel, tryStep, useHint, G };
</script>
</body>
</html>
`;

// Deterministic dossier: describes the entry, contains no timestamps.
const dossier = {
  title: "Lantern Labyrinth",
  genre: "maze",
  summary:
    "A lantern-lit maze game: collect every gem to unlock the portal, dodge patrolling sentry wisps, and escape before the flame burns out.",
  levels: 12,
  features: [
    "12 procedurally generated, seed-fixed labyrinths with growing size, sentries and darkness",
    "Gem-gated portal exit, 3 hearts, countdown flame timer, star ratings",
    "Sentry wisps that patrol and drift toward the player",
    "Lantern light pool with flicker, particles, screen shake, synthesized sound",
    "Hint trail, pause, restart, level select with saved progress and best score",
    "Keyboard (hold to walk), swipe and on-screen D-pad controls"
  ],
  controls: "Arrow keys / WASD / swipe / D-pad; H hint, P pause, R restart, M sound",
  entrypoint: "main.ts",
  output: ["index.html", "dossier.json"],
  external_resources: false
};

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
mkdirSync(outDir, { recursive: true });
const htmlPath = join(outDir, "index.html");
const dossierPath = join(outDir, "dossier.json");
writeFileSync(htmlPath, html);
writeFileSync(dossierPath, JSON.stringify(dossier, null, 2) + "\n");
chmodSync(htmlPath, 0o644);
chmodSync(dossierPath, 0o644);
console.log("Lantern Labyrinth written to " + outDir + " (index.html " + html.length + " bytes)");
