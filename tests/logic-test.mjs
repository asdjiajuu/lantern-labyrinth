// Logic tests: load the real game script out of out/index.html with DOM stubs
// and exercise maze generation, level building and movement rules.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert";

const html = readFileSync(new URL("../out/index.html", import.meta.url), "utf8");
const script = html.split("<script>")[1].split("</script>")[0];

function elementStub() {
  return {
    textContent: "", innerHTML: "", title: "", disabled: false,
    style: {}, dataset: {}, clientWidth: 640, width: 720, height: 720,
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, appendChild() {},
    getContext() {
      return new Proxy({}, {
        get: (t, k) => {
          if (k === "createRadialGradient" || k === "createLinearGradient") {
            return () => ({ addColorStop() {} });
          }
          return typeof k === "string" ? () => {} : undefined;
        },
        set: () => true
      });
    }
  };
}
const elements = {};
const sandbox = {
  console, setTimeout, clearTimeout, Math, JSON, Set, Map, Uint8Array, Int32Array,
  performance: { now: () => 1000 },
  localStorage: { getItem: () => null, setItem() {} },
  requestAnimationFrame: () => {},
  document: {
    getElementById: (id) => (elements[id] ||= elementStub()),
    querySelectorAll: () => [],
    createElement: () => elementStub()
  }
};
sandbox.window = sandbox;
sandbox.window.addEventListener = () => {};
sandbox.window.devicePixelRatio = 1;
vm.createContext(sandbox);
vm.runInContext(script, sandbox);

const L = sandbox.window.__labyrinth;
assert(L, "test hooks exposed");
let passed = 0;
function check(name, fn) { fn(); passed++; console.log("ok -", name); }

check("12 levels defined with growing size", () => {
  assert.equal(L.LEVELS.length, 12);
  assert(L.LEVELS[11].w > L.LEVELS[0].w);
  assert(L.LEVELS[11].sentries > L.LEVELS[0].sentries);
});

for (let i = 0; i < 12; i++) {
  check("level " + (i + 1) + " maze fully connected, gems/exit/sentries placed", () => {
    const d = L.buildLevel(i);
    const { dist } = L.bfs(d.walls, d.cfg.w, d.cfg.h, d.start);
    assert(dist.every((v) => v >= 0), "every cell reachable");
    assert.equal(d.gems.length, d.cfg.gems);
    assert.equal(new Set(d.gems).size, d.gems.length, "gems unique");
    assert(!d.gems.includes(d.start) && !d.gems.includes(d.exit));
    assert(dist[d.exit] >= Math.max(d.cfg.w, d.cfg.h), "exit is far");
    assert.equal(d.optimal, dist[d.exit]);
    for (const home of d.homes) assert(dist[home] > 5, "sentry not on top of player");
  });
}

check("level generation is deterministic", () => {
  const a = L.buildLevel(5), b = L.buildLevel(5);
  assert.deepEqual([...a.walls], [...b.walls]);
  assert.deepEqual(a.gems, b.gems);
  assert.equal(a.exit, b.exit);
});

check("walls are symmetric between neighbours", () => {
  const d = L.buildLevel(7);
  const { w, h } = d.cfg;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = y * w + x;
    if (x + 1 < w) assert.equal(!!(d.walls[c] & 2), !!(d.walls[c + 1] & 8));
    if (y + 1 < h) assert.equal(!!(d.walls[c] & 4), !!(d.walls[c + w] & 1));
  }
});

check("startLevel sets up a playable state", () => {
  L.startLevel(0, false);
  assert.equal(L.G.mode, "playing");
  assert.equal(L.G.gemsLeft.size, L.LEVELS[0].gems);
  assert.equal(L.G.hearts, 3);
  assert(L.G.timeLeft > 0);
});

check("player walks the BFS route and walls block movement", () => {
  L.startLevel(1, false);
  const d = L.G.data;
  const { prev } = L.bfs(d.walls, d.cfg.w, d.cfg.h, d.start);
  const route = L.pathTo(prev, d.exit);
  assert(route.length > 5);
  let blocked = 0;
  for (const [dx, dy] of [[0, -1], [-1, 0]]) { // north/west of corner are outer walls
    L.G.player.moveT = 1;
    if (!L.tryStep(dx, dy)) blocked++;
  }
  assert.equal(blocked, 2);
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const dx = (b % d.cfg.w) - (a % d.cfg.w);
    const dy = ((b / d.cfg.w) | 0) - ((a / d.cfg.w) | 0);
    L.G.player.moveT = 1;
    assert(L.tryStep(dx, dy), "step " + i + " along route succeeds");
    L.G.player.moveT = 1;
    L.G.player.px = L.G.player.toX; L.G.player.py = L.G.player.toY;
  }
  assert.equal(L.G.player.cell, d.exit);
  assert.equal(L.G.steps, route.length - 1);
});

check("hint consumes a charge and points somewhere real", () => {
  L.startLevel(2, false);
  const before = L.G.hints;
  L.useHint();
  assert.equal(L.G.hints, before - 1);
  assert(Array.isArray(L.G.hintPath) && L.G.hintPath.length > 1);
  assert.equal(L.G.hintPath[0], L.G.player.cell);
});

check("no external resources in the page", () => {
  assert(!/https?:\/\//.test(html), "no http(s) URLs");
  assert(!/<link|<img|src=/.test(html), "no external tags");
});

const dossier = JSON.parse(readFileSync(new URL("../out/dossier.json", import.meta.url), "utf8"));
check("dossier is valid and timestamp-free", () => {
  assert.equal(dossier.title, "Lantern Labyrinth");
  assert.equal(dossier.levels, 12);
  assert(!JSON.stringify(dossier).match(/2026-|T\d\d:/));
});

console.log("\n" + passed + "/" + passed + " tests passed");
