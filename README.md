# tidewardens

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/valen-build/tidewardens/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/valen-build/tidewardens/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Tidewardens is an isometric turn-based tactics game for the desktop browser, where the sea rises and falls one level every round. Lead four lighthouse Wardens across three maps against the Brackish Host. High tide drowns the low ground, so you hold the heights, then shove and tether the Host into the surf.

![Tidewardens mid-battle: move range, turn order, tide gauge and an attack forecast](screenshots/1-cover.jpg)

## How it plays

- **A grid with height.** It is a 12x12 isometric board. Units climb one level a step (the Reefrunner climbs two). Striking down from higher ground gives +10 hit and +1 damage, and striking uphill costs 10 hit.
- **Turn order.** Every unit acts once a round, fastest first. The timeline across the top shows the rest of this round and the next one.
- **The tide.** The water goes Low, Mid, High, Mid and repeats. Shallows slow units and make them easier to hit. Deep water sweeps a unit ashore for 3 damage. Tiles that flood next round are marked with dashed lines, and the gauge forecasts four rounds ahead.
- **Facing and cover.** Flank attacks get +10 hit and rear attacks get +20. A Shellback's carapace turns blows aimed at its front. Salt reeds cost 20 hit to shots and 10 to blows.
- **Combos.** The Lamplighter's Flare marks a foe for +25 hit and +2 damage. The Harpooner's Tether Line reels a foe off a ledge. The Bulwark's Shove dunks it in deep water. The Reefrunner hamstrings it so the tide catches it.
- **Every action is previewed** before you commit: hit chance, damage, crit, the HP the target will have left, every modifier, and where a shove or pull will land. When a shot misses, the game says why (for example "Reed cover -20").
- **Three battles:** Gullwrack Strand, The Drowned Causeway, and Lantern Reef, where you face Mother Brine, the Tidecaller. Each battle ends in a victory or defeat report.

All art is drawn on the canvas with vector paths, and all sound is synthesised with Web Audio. There are no image or audio files and no network requests.

### Controls

| Input | Action |
| --- | --- |
| Left click | Move to a blue tile, or attack a ringed foe |
| 1 - 3 | Choose an ability, then click its target |
| Space / Enter | End the unit's turn |
| Z | Undo the move (before acting) |
| T | Show the Host's danger zone |
| Arrows / WASD, C | Pan and recentre the camera |
| H | Help, M sound, Esc cancel |

## Code layout

- `game/src/core/` holds the rules: `grid.js`, `tide.js`, `pathfinding.js`, `lineOfSight.js`, `combat.js` (forecasts and rolls), `abilities.js`, `forcedMovement.js`, `turnOrder.js`, `battle.js` (the state machine) and `ai.js` (the Host's planner).
- `game/src/render/` draws the board: `iso.js`, `boardRenderer.js`, `props.js`, `unitSprites.js`, `overlays.js`, `effects.js` and `animator.js`.
- `game/src/ui/` holds the screens: `battleScreen.js`, `hud.js`, `forecast.js`, `screens.js` and `widgets.js`.
- `game/src/audio/` holds `sfx.js` and `music.js`. `game/src/data/` holds the maps and unit classes.
- `tools/simulate.mjs` plays every map AI against AI as a balance check. `tools/take-shots.mjs` takes the screenshots in headless Chrome.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
```

To build the hand-in folder: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r8ja31m7&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
