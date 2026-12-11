// shots.js — staged screenshot scenes for the judge sheet.
// Each scene plays the real game forward with the autopilot from a fixed
// seed, so every screenshot is an honest frame of actual play and the
// same seed always stages the same frame:
//   combat  — mid-fight: intents up, Kindle chain lit, hand in view
//   title   — the start screen with difficulties and how-to-play
//   map     — mid-run branching map with visited rooms
//   victory — a genuinely won run's results screen

import { createRun, enterNode, afterCombat } from "./run.js";
import { botChooseNode, botCombatTurn, botDraft, botShop, botRest, botEvent, playFullRun } from "./bot.js";
import { playCard, canPlay, livingEnemies } from "./combat.js";
import { CARDS } from "./cards.js";

function walkTo(run, predicate, maxSteps = 600) {
  let steps = 0;
  while (!predicate(run) && steps < maxSteps) {
    steps += 1;
    if (run.screen === "map") {
      const node = botChooseNode(run);
      if (!node) break;
      enterNode(run, node.id);
    } else if (run.screen === "combat") {
      botCombatTurn(run.combat);
      if (run.combat.over) afterCombat(run);
    } else if (run.screen === "draft") botDraft(run);
    else if (run.screen === "shop") botShop(run);
    else if (run.screen === "rest") botRest(run);
    else if (run.screen === "event") botEvent(run);
    else break;
    if (run.screen === "won" || run.screen === "lost") break;
  }
  return run;
}

// Play a partial turn that ends with a Kindle chain lit and cards still
// in hand: the cover shot should show the signature mechanic mid-flight.
function stageChainTurn(combat) {
  // Prefer two playable cards of one suit.
  const bySuit = {};
  combat.hand.forEach((card, i) => {
    if (!canPlay(combat, i)) return;
    const suit = CARDS[card.id].suit;
    (bySuit[suit] = bySuit[suit] || []).push(i);
  });
  const pairSuit = Object.keys(bySuit).find((suit) => bySuit[suit].length >= 2);
  if (pairSuit) {
    // Play the higher index first so indices stay valid.
    const [a, b] = bySuit[pairSuit].slice(0, 2).sort((x, y) => y - x);
    playCard(combat, a, 0);
    // Re-find the partner card (hand shifted after the first play).
    const partner = combat.hand.findIndex((card, i) => CARDS[card.id].suit === pairSuit && canPlay(combat, i));
    if (partner >= 0) playCard(combat, partner, 0);
    return combat.chainCount >= 2;
  }
  return false;
}

export function stageShot(name, app) {
  const seed = app.seed || 7;
  if (name === "title") {
    app.run = null;
    app.screen = "title";
    return app;
  }
  if (name === "victory") {
    for (let s = seed; s < seed + 60; s += 1) {
      const run = playFullRun(s, "spark");
      if (run.screen === "won") {
        app.run = run;
        app.screen = "won";
        app.bestScore = run.score;
        return app;
      }
    }
    app.run = playFullRun(seed, "spark");
    app.screen = app.run.screen;
    return app;
  }
  if (name === "map") {
    const run = createRun(seed, "flame");
    walkTo(run, (r) => r.screen === "map" && r.floor >= 6);
    app.run = run;
    app.screen = run.screen;
    return app;
  }
  // combat (the cover): search seeds for a rich mid-fight frame.
  for (let s = seed; s < seed + 40; s += 1) {
    const run = createRun(s, "flame");
    walkTo(run, (r) => r.screen === "combat" && r.floor >= 3 && livingEnemies(r.combat).length >= 2);
    if (run.screen !== "combat") continue;
    botCombatTurn(run.combat); // finish turn 1, arrive at a fresh hand
    if (run.combat.over) continue;
    const chained = stageChainTurn(run.combat);
    if (run.combat.over) continue;
    if (chained && run.combat.hand.length >= 2 && livingEnemies(run.combat).length >= 1) {
      app.run = run;
      app.screen = "combat";
      app.targetIndex = 0;
      return app;
    }
  }
  const fallback = createRun(seed, "flame");
  walkTo(fallback, (r) => r.screen === "combat");
  app.run = fallback;
  app.screen = fallback.screen;
  app.targetIndex = 0;
  return app;
}
