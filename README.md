# Cinderfall Company — Turn-Based Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/haozetw-afk/makefun-cinderfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/haozetw-afk/makefun-cinderfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete **turn-based tactics game** in plain static files — no build step,
no libraries, no network requests, no image or audio assets. Everything is
canvas drawing and synthesized WebAudio.

Four lantern-keepers cross a burning country to reopen the Ashen Gate:
Mara the Warden, Tobin the Ranger, Sable the Pyremancer and Ivo the Mender,
against ash husks, ember spitters, smoke wraiths, cinder brutes and the
Gate Tyrant itself, over three hand-built battles that each end.

![Battle: grid, move range, turn order](screenshots/1-battle.jpg)
![Damage forecast before you commit](screenshots/2-forecast.jpg)

## How to play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

- **Move, then act** — click a hero, follow the blue move range (terrain
  costs: forest and hills cost 2, the ember river 3, ruin walls block),
  then attack a red-highlighted enemy, use an ability, or wait.
- **Forecast first** — hovering an enemy shows hit chance and damage with
  every modifier spelled out: forest cover −25%, high ground +10% and +2
  damage, flanking +10% and +2, shield wall −6, river exposure.
- **Abilities combine** — Shield Wall guards neighbours, Pinning Shot roots
  a target in place, Cinder Nova blasts a cluster, Kindle restores 14 HP.
  Each recharges over 3 rounds.
- **Enemy AI** — foes score every reachable tile and target: they hunt the
  Mender, finish the wounded, take cover and high ground, and the Tyrant
  holds the shrine.
- **Keys** — `1`–`4` select a hero, `Tab` cycles ready heroes, `A` attack,
  `Q` ability, `W` wait, `Enter` ends the turn, `R` restarts the battle.

## Layout

```
game/index.html        page shell
game/style.css         page frame and backdrop
game/src/config.js     board geometry, terrain rules, palette
game/src/maps.js       the three battles
game/src/units.js      hero and enemy classes, abilities
game/src/pathfinding.js Dijkstra movement over terrain costs
game/src/combat.js     forecast, hit rolls, crits, modifiers
game/src/ai.js         enemy tile/target scoring
game/src/render.js     board, silhouettes, turn order, forecast panel
game/src/audio.js      WebAudio synth sound effects
game/src/main.js       state, input, turns, abilities, ?shot= scenes
main.ts                hands game/ + screenshots/ to /output with a dossier
serve.ts               local static server for play-testing
screenshots/           1-battle (cover), 2-forecast, 3-ability, 4-victory
```

Screenshot scenes are reproducible in a browser: `?shot=battle&seed=7`,
`?shot=forecast&seed=7`, `?shot=ability&seed=7`, `?shot=victory&seed=7`
(see `shots.json`).

## Entry

Built for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
MIT licensed — see `LICENSE`.
