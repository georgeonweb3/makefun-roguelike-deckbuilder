// tests.mjs — EMBERFALL headless proof (Node, no dependencies).
// Run: node tests.mjs
// Proves: seeded determinism, map reachability, combat rules (Block,
// Weak/Vulnerable math, Burn ticks, Kindle chains, honest intents),
// the full run loop (map → combat → draft → shop/rest/event → boss),
// and the balance claim: 1,000 autopilot runs across three difficulties
// with zero soft-locks and measured win rates. Exits non-zero on failure.

import { makeRng, hashString } from "./game/src/rng.js";
import { CARDS, STARTER_DECK } from "./game/src/cards.js";
import { ENEMIES } from "./game/src/enemies.js";
import { RELICS } from "./game/src/relics.js";
import { generateMap, bossReachable, TOTAL_FLOORS } from "./game/src/mapgen.js";
import { startCombat, playCard, endTurn, canPlay, hitDamage, kindleBonus, effectiveIntentDamage, livingEnemies } from "./game/src/combat.js";
import { createRun, enterNode, afterCombat, chooseDraft, runFingerprint } from "./game/src/run.js";
import { playFullRun, botCombatTurn } from "./game/src/bot.js";

let passed = 0;
let failed = 0;
function check(name, condition, detail = "") {
  if (condition) { passed += 1; console.log(`ok   ${name}`); }
  else { failed += 1; console.log(`FAIL ${name} ${detail}`); }
}

// --- Content counts (the adversary numbers) ---
const draftable = Object.values(CARDS).filter((c) => c.rarity !== "starter").length;
check("42 draftable cards in 3 suits", draftable === 42, `got ${draftable}`);
check("18 enemy types (13 normal, 3 elite, 2 boss)", Object.keys(ENEMIES).length === 18);
check("14 relics", Object.keys(RELICS).length === 14);
check("starter deck has 10 cards", STARTER_DECK.length === 10);

// --- RNG determinism ---
{
  const a = makeRng(42);
  const b = makeRng(42);
  const seqA = Array.from({ length: 20 }, () => a.int(1, 1000));
  const seqB = Array.from({ length: 20 }, () => b.int(1, 1000));
  check("same seed, same RNG stream", seqA.join() === seqB.join());
  check("hashString is stable", hashString("emberfall") === hashString("emberfall"));
}

// --- Map generation: boss always reachable, floors well-formed ---
{
  let allReachable = true;
  let shapesOk = true;
  for (let seed = 1; seed <= 300; seed += 1) {
    const map = generateMap(makeRng(seed));
    if (!bossReachable(map)) allReachable = false;
    if (map.floors.length !== TOTAL_FLOORS) shapesOk = false;
    if (map.floors[0].some((n) => n.type !== "battle")) shapesOk = false;
    if (map.floors[TOTAL_FLOORS - 1][0].type !== "boss") shapesOk = false;
    if (map.floors[TOTAL_FLOORS - 2].some((n) => n.type !== "rest")) shapesOk = false;
    for (const row of map.floors) for (const node of row) {
      if (node.floor < TOTAL_FLOORS && node.next.length === 0) shapesOk = false;
    }
  }
  check("boss reachable on 300/300 seeded maps", allReachable);
  check("map shape invariants hold on 300 seeds", shapesOk);
}

// --- Combat rules ---
function freshCombat(enemyIds = ["slagBrute"], seed = 99) {
  const run = createRun(seed, "flame");
  run.floor = 3;
  return { run, combat: startCombat(run, enemyIds) };
}
{
  const { combat } = freshCombat();
  check("combat starts with 5-card hand, 3 energy", combat.hand.length === 5 && combat.energy === 3);
  check("every enemy shows an intent", combat.enemies.every((e) => e.intent && e.intent.kind));
  // Block absorbs damage.
  const enemy = combat.enemies[0];
  enemy.block = 4;
  const before = enemy.hp;
  combat.hand = [{ id: "pickSwing", up: false }];
  combat.energy = 3;
  playCard(combat, 0, 0);
  check("block absorbs first 4 damage of a 6-damage hit", enemy.hp === before - 2 && enemy.block === 0, `hp ${before}->${enemy.hp} block ${enemy.block}`);
}
{
  const { combat } = freshCombat();
  const enemy = combat.enemies[0];
  enemy.vuln = 1;
  check("vulnerable multiplies damage by 1.5", hitDamage(combat, enemy, 10) === 15);
  combat.playerWeak = 1;
  check("weak cuts player damage to 75% (before vuln)", hitDamage(combat, enemy, 10) === 10, `got ${hitDamage(combat, enemy, 10)}`);
  combat.playerWeak = 0;
  enemy.vuln = 0;
  combat.playerStrength = 3;
  check("strength adds flat damage", hitDamage(combat, enemy, 10) === 13);
}
{
  // Kindle chain: two Ember cards in a row grant +2 to the second.
  const { combat } = freshCombat();
  combat.hand = [{ id: "emberJab", up: false }, { id: "pickSwing", up: false }, { id: "brace", up: false }];
  combat.energy = 3;
  const enemy = combat.enemies[0];
  const before = enemy.hp;
  playCard(combat, 0, 0); // Ember Jab 4
  check("first card starts chain at 1, no bonus", combat.chainCount === 1 && kindleBonus(combat) === 0);
  playCard(combat, 0, 0); // Pick Swing 6 + 2 kindle
  check("second same-suit card kindles (+2)", enemy.hp === before - 4 - 8, `hp ${before}->${enemy.hp}`);
  playCard(combat, 0, 0); // Brace (Stone) breaks chain
  check("off-suit card restarts the chain", combat.chainSuit === "stone" && combat.chainCount === 1);
}
{
  // Burn ticks at the enemy phase and decays.
  const { combat } = freshCombat(["cinderMite"]);
  const enemy = combat.enemies[0];
  enemy.burn = 3;
  const before = enemy.hp;
  endTurn(combat);
  check("burn deals its stacks then decays by 1", enemy.hp === before - 3 && enemy.burn === 2, `hp ${before}->${enemy.hp} burn ${enemy.burn}`);
}
{
  // Intent honesty: weakening an enemy lowers its telegraphed damage.
  const { combat } = freshCombat(["slagBrute"]);
  const enemy = combat.enemies[0];
  enemy.intent = { kind: "attack", baseDmg: 12, hits: 1 };
  const strong = effectiveIntentDamage(enemy);
  enemy.weak = 1;
  const weak = effectiveIntentDamage(enemy);
  check("intent badge reflects Weak immediately", strong === 12 && weak === 9, `${strong} -> ${weak}`);
}
{
  // Energy gate + reshuffle.
  const { combat } = freshCombat();
  combat.hand = [{ id: "heartFurnaceCard", up: false }];
  combat.energy = 2;
  check("unaffordable card cannot be played", canPlay(combat, 0) === false);
  combat.energy = 3;
  check("affordable card can be played", canPlay(combat, 0) === true);
}

// --- Full run loop on one seed, driven manually through the screens ---
{
  const run = createRun(1234, "flame");
  check("run starts on the map with 78 HP and 50 gold", run.screen === "map" && run.hp === 78 && run.gold === 50);
  const first = run.map.floors[0][0];
  enterNode(run, first.id);
  check("entering floor 1 starts combat", run.screen === "combat" && run.floor === 1);
  let guard = 0;
  while (!run.combat.over && guard < 60) { botCombatTurn(run.combat); guard += 1; }
  check("first combat resolves", run.combat.over === true);
  afterCombat(run);
  if (run.combat.won) {
    check("victory opens the draft with 3 offers", run.screen === "draft" && run.draftOffers.length === 3);
    const deckBefore = run.deck.length;
    chooseDraft(run, 0);
    check("drafting adds the card and returns to the map", run.deck.length === deckBefore + 1 && run.screen === "map");
  } else {
    check("defeat ends the run", run.screen === "lost");
  }
}

// --- Determinism: same seed, same fingerprint, twice ---
{
  const a = playFullRun(777, "flame");
  const b = playFullRun(777, "flame");
  check("full-run replay is deterministic", runFingerprint(a) === runFingerprint(b), `${runFingerprint(a)} vs ${runFingerprint(b)}`);
}

// --- The 1,000-seed balance sim ---
{
  const started = Date.now();
  const bands = [
    { difficulty: "spark", seeds: 400 },
    { difficulty: "flame", seeds: 400 },
    { difficulty: "inferno", seeds: 200 },
  ];
  let softLocks = 0;
  let nanRuns = 0;
  const results = {};
  for (const band of bands) {
    let wins = 0;
    let floors = 0;
    let maxSteps = 0;
    for (let seed = 1; seed <= band.seeds; seed += 1) {
      const run = playFullRun(seed * 31 + 7, band.difficulty);
      if (run.screen !== "won" && run.screen !== "lost") softLocks += 1;
      if (!Number.isFinite(run.hp) || !Number.isFinite(run.gold) || !Number.isFinite(run.score)) nanRuns += 1;
      if (run.screen === "won") wins += 1;
      floors += run.floor;
      maxSteps = Math.max(maxSteps, run.steps);
    }
    results[band.difficulty] = { wins, total: band.seeds, winRate: wins / band.seeds, avgFloor: floors / band.seeds, maxSteps };
  }
  const elapsed = Date.now() - started;
  console.log(`sim: 1000 runs in ${elapsed}ms`);
  for (const [name, r] of Object.entries(results)) {
    console.log(`sim ${name}: wins ${r.wins}/${r.total} (${(r.winRate * 100).toFixed(1)}%), avg floor ${r.avgFloor.toFixed(1)}, max steps ${r.maxSteps}`);
  }
  check("zero soft-locks in 1,000 seeded runs", softLocks === 0, `softLocks=${softLocks}`);
  check("no NaN state in 1,000 runs", nanRuns === 0);
  check("Spark is winnable (win rate > 25%)", results.spark.winRate > 0.25, `${(results.spark.winRate * 100).toFixed(1)}%`);
  check("Flame is challenging but fair (10% < win rate < 75%)", results.flame.winRate > 0.1 && results.flame.winRate < 0.75, `${(results.flame.winRate * 100).toFixed(1)}%`);
  check("Inferno is harder than Spark", results.inferno.winRate < results.spark.winRate);
  check("every run reaches at least floor 3 on average", results.flame.avgFloor > 3);
  check("1,000 runs complete inside the perf budget (<30s)", elapsed < 30000, `${elapsed}ms`);
}

// --- Extra-mile fuzz: a chaotic random player must never crash or wedge ---
{
  const { availableNodes } = await import("./game/src/mapgen.js");
  const { chooseDraft: cd, shopBuyCard: sbc, leaveShop: ls, restHeal: rh, chooseEvent: ce, leaveEvent: le } = await import("./game/src/run.js");
  let crashes = 0;
  let wedged = 0;
  for (let seed = 1; seed <= 200; seed += 1) {
    try {
      const rng = makeRng(seed * 7919);
      const run = createRun(seed * 104729, ["spark", "flame", "inferno"][seed % 3]);
      let steps = 0;
      while (run.screen !== "won" && run.screen !== "lost" && steps < 3000) {
        steps += 1;
        if (run.screen === "map") {
          const opts = availableNodes(run.map, run.currentNodeId);
          if (!opts.length) { wedged += 1; break; }
          enterNode(run, rng.pick(opts).id);
        } else if (run.screen === "combat") {
          const combat = run.combat;
          let guard = 0;
          while (!combat.over && guard < 30) {
            guard += 1;
            const playable = combat.hand.map((c, i) => i).filter((i) => canPlay(combat, i));
            if (!playable.length || rng.chance(0.35)) break;
            playCard(combat, rng.pick(playable), rng.int(0, 3));
          }
          if (!combat.over) endTurn(combat);
          if (combat.over) afterCombat(run);
        } else if (run.screen === "draft") cd(run, rng.chance(0.2) ? null : rng.int(0, 2));
        else if (run.screen === "shop") { if (rng.chance(0.5)) sbc(run, rng.int(0, 2)); ls(run); }
        else if (run.screen === "rest") rh(run);
        else if (run.screen === "event") ce(run, rng.int(0, 1));
        else if (run.screen === "eventResult") le(run);
        else break;
        if (!Number.isFinite(run.hp) || run.hp < 0 || run.hp > run.maxHp) { crashes += 1; break; }
      }
      if (steps >= 3000) wedged += 1;
    } catch (err) {
      crashes += 1;
      console.log(`fuzz seed ${seed}: ${err.message}`);
    }
  }
  check("200 chaotic-player fuzz runs: no crashes", crashes === 0, `crashes=${crashes}`);
  check("200 chaotic-player fuzz runs: no wedged states", wedged === 0, `wedged=${wedged}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
