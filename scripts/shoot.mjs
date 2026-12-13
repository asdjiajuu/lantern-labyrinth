// Headless-Chrome screenshot + smoke-play script (CDP over WebSocket).
// Usage: node scripts/shoot.mjs   (expects out/index.html to exist)
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 9333;
const chrome = spawn("/opt/meta-chromium/chrome", [
  "--headless=new", "--no-sandbox", "--disable-gpu",
  "--hatch-webgl-allowed-domains-file=/tmp/webgl-policy.txt",
  "--hatch-webgl-allowed-domains-sha256=c5c85869591ff8b3491450f49cfd62912c6dd41e5cecada4e831191d3185035e",
  "--remote-debugging-port=" + PORT,
  "--window-size=900,1150", "about:blank"
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitForDebugger() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch("http://127.0.0.1:" + PORT + "/json/list");
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error("chrome debugger never came up");
}

const wsUrl = await waitForDebugger();
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let nextId = 1;
const pending = new Map();
const pageErrors = [];
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === "Runtime.exceptionThrown") {
    pageErrors.push(msg.params.exceptionDetails.text || "exception");
  } else if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    pageErrors.push(msg.params.entry.text);
  }
});
function send(method, params) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params: params || {} }));
  return new Promise((r) => pending.set(id, r));
}
async function evaluate(expression) {
  const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (res.result && res.result.exceptionDetails) {
    throw new Error("evaluate failed: " + JSON.stringify(res.result.exceptionDetails).slice(0, 400));
  }
  return res.result.result.value;
}
async function shot(name) {
  const res = await send("Page.captureScreenshot", { format: "png" });
  mkdirSync(join(root, "screenshots"), { recursive: true });
  writeFileSync(join(root, "screenshots", name), Buffer.from(res.result.data, "base64"));
  console.log("shot", name);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 1150, deviceScaleFactor: 1, mobile: false });
await send("Page.navigate", { url: "file://" + join(root, "out/index.html") });
await sleep(1400);
await shot("shot-1-menu.png");

// Start level 3 (has a sentry + a little darkness) and walk a few BFS steps.
await evaluate("window.__labyrinth.startLevel(2, false)");
await sleep(500);
await evaluate(`(function () {
  const L = window.__labyrinth, G = L.G, d = G.data;
  const route = L.pathTo(L.bfs(d.walls, d.cfg.w, d.cfg.h, d.start).prev, d.gems[0]);
  window.__route = route.slice(1, 9);
  return route.length;
})()`);
for (let i = 0; i < 8; i++) {
  await evaluate(`(function () {
    const L = window.__labyrinth, G = L.G, d = G.data;
    const target = window.__route.shift();
    if (target === undefined) return "done";
    const dx = (target % d.cfg.w) - (G.player.cell % d.cfg.w);
    const dy = ((target / d.cfg.w) | 0) - ((G.player.cell / d.cfg.w) | 0);
    G.player.moveT = 1;
    return L.tryStep(dx, dy);
  })()`);
  await sleep(170);
}
await evaluate("window.__labyrinth.useHint()");
await sleep(350);
await shot("shot-2-play.png");
const midState = await evaluate(`JSON.stringify({
  mode: window.__labyrinth.G.mode,
  steps: window.__labyrinth.G.steps,
  gemsLeft: window.__labyrinth.G.gemsLeft.size,
  hearts: window.__labyrinth.G.hearts,
  sentries: window.__labyrinth.G.sentries.length
})`);
console.log("mid-state", midState);

// Jump to a late, dark level for the lantern-pool look.
await evaluate("window.__labyrinth.startLevel(9, false)");
await sleep(700);
await shot("shot-3-dark.png");

// Force a win to capture the results screen.
await evaluate(`(function () {
  const L = window.__labyrinth, G = L.G;
  G.gemsLeft.clear();
  G.player.cell = G.data.exit;
  const e = { x: G.data.exit % G.data.cfg.w, y: (G.data.exit / G.data.cfg.w) | 0 };
  G.player.px = e.x; G.player.py = e.y; G.player.moveT = 1;
  G.steps = 40; G.elapsed = 33.5;
})()`);
// Nudge through a real step cycle so onArrive fires: step away and back is
// maze-dependent, so instead dispatch the win via a synthetic arrive check.
await evaluate(`(function () {
  const L = window.__labyrinth, G = L.G;
  // Re-enter the exit cell through the movement system if a neighbour is open.
  const d = G.data, w = d.cfg.w;
  const ex = d.exit % w, ey = (d.exit / w) | 0;
  const dirs = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
  for (const [dx, dy, bit] of dirs) {
    if (!(d.walls[d.exit] & bit)) {
      G.player.cell = (ey + dy) * w + (ex + dx);
      G.player.px = ex + dx; G.player.py = ey + dy;
      G.player.fromX = ex + dx; G.player.fromY = ey + dy;
      G.player.toX = ex + dx; G.player.toY = ey + dy;
      G.player.moveT = 1;
      L.tryStep(-dx, -dy);
      return "stepped";
    }
  }
  return "boxed";
})()`);
await sleep(600);
const endMode = await evaluate("window.__labyrinth.G.mode");
console.log("end mode", endMode);
await shot("shot-4-win.png");

console.log("page errors:", pageErrors.length ? pageErrors : "none");
ws.close();
chrome.kill("SIGKILL");
if (pageErrors.length) process.exit(1);
