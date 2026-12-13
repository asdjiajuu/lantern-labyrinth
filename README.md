# lantern-labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/asdjiajuu/lantern-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/asdjiajuu/lantern-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

🏮 **Lantern Labyrinth** — a lantern-lit maze game. Collect every gem to unlock
the portal, slip past the patrolling sentry wisps, and escape before your
flame burns out.

## Play

- **12 hand-tuned labyrinths**, from an 11×11 garden hedge to the 25×25
  Midnight Heart — bigger mazes, more gems, more sentries, deeper darkness.
- Every maze is procedurally generated from a fixed seed (recursive
  backtracker + braided loops), with the portal placed at the farthest cell
  and gems tucked into distant dead ends.
- **3 hearts, a countdown flame, star ratings** for fast feet and few steps.
- Sentry wisps patrol the corridors and drift toward you — get caught and
  you are sent back to the entrance.
- A flickering **lantern light pool**, fading footprints, particles, screen
  shake and fully synthesized WebAudio sound. No assets, no network.
- Hint trail (3 per level), pause, restart, level select, saved progress
  and best score.
- Controls: arrow keys / WASD (hold to keep walking), swipe, or the
  on-screen D-pad. `H` hint · `P` pause · `R` restart · `M` sound.

![Menu](screenshots/shot-1-menu.png)
![Gameplay with hint trail](screenshots/shot-2-play.png)
![A dark late level](screenshots/shot-3-dark.png)
![Escaped with three stars](screenshots/shot-4-win.png)

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
# then open out/index.html in a browser
```

`main.ts` (Node 22, no dependencies) writes a self-contained `index.html`
plus a deterministic `dossier.json` into `$MAKEFUN_OUTPUT_DIR`.

## Test it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
node tests/logic-test.mjs   # 20 checks: connectivity, placement, movement, hints
node scripts/shoot.mjs      # headless-Chrome screenshots + smoke play
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=613rv53a&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
