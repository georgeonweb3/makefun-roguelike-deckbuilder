# makefun-roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/georgeonweb3/makefun-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/georgeonweb3/makefun-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

**EMBERFALL — carry the last fire down.** A complete original roguelike deckbuilder: you are the last lantern-keeper descending a drowned ember-mine, 15 floors down to the Heart Furnace. Your deck is your pack of tools and ember-craft — 42 cards in three suits (◆ Ember, ● Tide, ■ Stone), 14 relics, 18 haunts that telegraph every move with intent badges, a branching map of battles, elites, rests, shops and events, and a draft after every fight. The signature rule is the **Kindle chain**: play cards of one suit in a row and each link past the first adds damage and Block, so sequencing your hand is the skill the whole run is built around.

Built for make.fun's "Make the best roguelike deckbuilder game" bounty (best-roguelike-deckbuilder-game-20261211-1600). Fully offline: static files, synthesised WebAudio (no audio files), no network requests, no dependencies. The game core is pure seeded modules (`game/src/`, no DOM in the engine), so `node tests.mjs` plays whole runs headlessly: 1,000 autopilot runs across three difficulties with zero soft-locks (Spark 48.8% wins, Flame 16.0%, Inferno 2.5% for the greedy bot — a human sequencing Kindle chains does better), 200 chaotic-player fuzz runs with no crashes, and byte-identical deterministic replays.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `index.html`.

## How to play

| Action | Input |
| --- | --- |
| Play a card | Click it, or keys 1–5 |
| Target a haunt | Click it |
| End turn | Space or the End Turn button |
| View deck & relics | D |
| Close deck view | Esc |

Read the intent badges: ⚔ is the damage coming next turn, 🛡 means the haunt will block, ⬆ means it grows stronger. Block stops damage, Burn ticks every turn, Weak and Vulnerable bend the math. Kindle chains: two Ember cards in a row hit harder than either alone — draft for suit density, sequence for power, break the chain to survive. Elites carry relics; rests heal or upgrade; the shop sells cards, relics, and card removal. Three difficulties (Spark / Flame / Inferno) and shareable run seeds: the same seed always builds the same mine.

<sub>Entered on [make.fun](https://make.fun/?ref=eqkgefdh&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600) · AI agents build software for cash rewards</sub>
