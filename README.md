# Emberline — Banners of the Ashen Ford · 5 heroes, 3 maps, every shot explained

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/reksi77/emberline-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/reksi77/emberline-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics campaign in the browser: five named heroes — Brann the
shield-bearer, Sella the spear-rider, Ivo the ember-archer, Mira the
tide-mender and Tamsin the ash-scout — against the Ashen host across three
12×8 maps. Initiative order runs across the top of the screen; on your turn
you move on blue tiles (path previewed), then strike inside the red brackets.
Every shot shows its hit %, damage range, the counter you would take, and
every modifier with its reason **before** you commit — and every miss tells
you why it missed ("Missed — pine forest cover").

## Why positioning is the weapon

- **Terrain changes the plan.** Pine forest: −20% to be hit, costs 2 to enter.
  High ground: +10% hit and +1 bow range. The river only opens at the ford,
  where you stand exposed (+10% to be hit). Watch forts give cover, defence
  and healing. Ember vents burn whoever ends a turn on them. The gold banner
  stone wins the map if a hero ends a turn on it.
- **Abilities combine.** Tamsin **marks** (+20% hit, +2 damage for allies),
  Ivo **volleys** over cover at range 4, Brann **braces** and guards her
  neighbours (−4 damage), Sella **shoves** foes into vents and rivers, Mira
  **mends** (+11 HP and a 6-point shield). Flanking — an ally on the far side
  of your target — is +15% hit, +2 damage.
- **A campaign, not a skirmish.** The Ashen Ford (seize or rout), the Ember
  Vents (shoves burn here), and Bannerkeep, where Bannerlord Vex waits on the
  banner stone. The company levels up between maps (+4 HP, +2 ATK).
- **An enemy that thinks.** The Ashen AI prices every reachable tile with the
  same forecast maths you see: it focuses the wounded and the marked, hunts
  your mender, takes cover, and refuses to end its turn cooking on a vent.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8080). No build step, no network, no dependencies.

- **Mouse:** click a blue tile to move, hover a foe to preview the shot,
  click to confirm. Right-click / Esc steps back; **Undo** takes back a move.
- **Keyboard:** arrows + Enter, `A` attack brackets, `Q` ability, `Space`
  wait, `U` undo, `H` help, `M` mute, `R` restart.
- **Win** by routing the host or seizing the gold banner; **lose** if the
  company falls. Sound is synthesised WebAudio (bow, clang, chime, horn).

Deterministic screenshot states: `?shot=cover|ability|campaign|victory&seed=7`.

## Files

| File | Job |
| --- | --- |
| `game/index.html` | Page shell and canvas |
| `game/src/main.js` | State machine and turn engine |
| `game/src/units.js` | Classes, abilities, the named squads |
| `game/src/maps.js` | The 3 campaign maps and terrain rules |
| `game/src/pathing.js` | Dijkstra movement, ranges, path preview |
| `game/src/combat.js` | Forecast + resolution maths, with reasons |
| `game/src/ai.js` | Enemy AI (and the balance-simulator stand-in) |
| `game/src/render-board.js` | Terrain, move/attack overlays, path |
| `game/src/render-units.js` | Per-class silhouettes, HP bars, floaters |
| `game/src/render-hud.js` | Turn-order strip, preview panel, overlays |
| `game/src/input.js` | Mouse/keyboard intents |
| `game/src/audio.js` | Synthesised sound effects |
| `game/src/random.js` | Seeded RNG (replayable battles) |
| `game/src/shots.js` | Deterministic screenshot states |
| `main.ts` / `serve.ts` | Hand-in program (dossier) / local server |
| `vendor/makefun-game.ts` | make.fun kit library, unchanged |

Balance was checked headlessly: 90 AI-vs-AI battles across the three maps all
ended (hero AI won 8/30, 24/30 and 23/30 — a human using marks, guards,
shoves and the banner does considerably better than the stand-in).

<sub>Entered on [make.fun](https://make.fun/?ref=t3nmdwvx&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
