// bot.js — the EMBERFALL autopilot.
// A greedy, readable player: it reads intents, blocks what it must,
// kindles chains when it can, drafts for suit synergy, routes the map
// by HP and gold, and rests or upgrades by need. It plays the staged
// screenshot scenes and the 1,000-seed balance sims in tests.mjs, so
// "the game is completable and never soft-locks" is a measured fact,
// not a hope.

import { CARDS, cardFx } from "./cards.js";
import { playCard, endTurn, canPlay, incomingDamage, livingEnemies, kindleBonus } from "./combat.js";
import {
  createRun, enterNode, afterCombat, chooseDraft, shopBuyCard, shopBuyRelic,
  shopRemoveCard, leaveShop, restHeal, restUpgrade, chooseEvent, leaveEvent,
} from "./run.js";
import { availableNodes } from "./mapgen.js";

function cardValue(cardId, upgraded) {
  const fx = cardFx(cardId, upgraded);
  let value = 0;
  if (fx.dmg) value += (fx.dmg * (fx.hits || 1) * (fx.aoe ? 1.6 : 1)) / 6;
  if (fx.block) value += fx.block / 6;
  if (fx.burn) value += fx.burn * 0.55;
  if (fx.weak) value += fx.weak * 0.7;
  if (fx.vuln) value += fx.vuln * 0.8;
  if (fx.strength) value += fx.strength * 2.1;
  if (fx.draw) value += fx.draw * 1.15;
  if (fx.energy) value += fx.energy * 1.3;
  if (fx.heal) value += fx.heal * 0.35;
  if (fx.drawPerTurn) value += 2.4;
  if (fx.blockPerTurn) value += 1.9;
  if (fx.kindle) value += 0.5;
  if (fx.selfDmg) value -= fx.selfDmg * 0.2;
  return value;
}

function draftScore(run, cardId) {
  const card = CARDS[cardId];
  const rarityBonus = card.rarity === "rare" ? 1.6 : card.rarity === "uncommon" ? 0.8 : 0;
  const suitCount = run.deck.filter((c) => CARDS[c.id].suit === card.suit).length;
  const attacks = run.deck.filter((c) => CARDS[c.id].type === "attack").length;
  const attackNeed = card.type === "attack" && attacks / run.deck.length < 0.45 ? 0.7 : 0;
  const powerBonus = card.type === "power" ? 0.9 : 0;
  return cardValue(cardId, false) + rarityBonus + suitCount * 0.22 + attackNeed + powerBonus - card.cost * 0.25;
}

function bestTargetIndex(combat, cardId) {
  const fx = cardFx(cardId, false);
  const living = livingEnemies(combat);
  if (!living.length) return 0;
  if (fx.weak) {
    // Weaken the hardest hitter.
    let best = 0;
    let bestDmg = -1;
    living.forEach((enemy, i) => {
      const dmg = enemy.intent && enemy.intent.kind === "attack" ? enemy.intent.baseDmg * (enemy.intent.hits || 1) : 0;
      if (dmg > bestDmg) { bestDmg = dmg; best = i; }
    });
    return best;
  }
  // Attacks finish the weakest haunt first; debuffs go on the toughest.
  let best = 0;
  living.forEach((enemy, i) => {
    if (fx.dmg ? enemy.hp < living[best].hp : enemy.hp > living[best].hp) best = i;
  });
  return best;
}

// Play one full player turn. Returns when nothing useful is playable.
export function botCombatTurn(combat) {
  let guard = 0;
  while (!combat.over && guard < 40) {
    guard += 1;
    const playable = [];
    combat.hand.forEach((card, i) => { if (canPlay(combat, i)) playable.push(i); });
    if (!playable.length) break;
    const incoming = incomingDamage(combat);
    const blockNeeded = Math.max(0, incoming - combat.playerBlock);
    const bonusNow = kindleBonus(combat);

    const scored = playable.map((i) => {
      const card = combat.hand[i];
      const def = CARDS[card.id];
      const fx = cardFx(card.id, card.up);
      let score = cardValue(card.id, card.up);
      if (def.suit === combat.chainSuit) score += 1.3 + bonusNow * 0.12;
      // Extra-mile sequencing: an off-suit play forfeits the live chain;
      // only break it for lethal block cover or a kill.
      if (combat.chainSuit && def.suit !== combat.chainSuit && !(fx.block && blockNeeded > combat.run.hp * 0.25)) score -= 0.9;
      if (def.cost === 0 && (fx.draw || fx.energy)) score += 3;
      if (def.type === "power") score += 2.2;
      if (fx.block && blockNeeded > 0) score += 2.5 + Math.min(fx.block, blockNeeded) * 0.12;
      if (fx.block && blockNeeded === 0 && incoming === 0) score -= 1.2;
      if (fx.dmg) {
        const target = livingEnemies(combat)[bestTargetIndex(combat, card.id)];
        if (target && fx.dmg * (fx.hits || 1) + bonusNow >= target.hp + target.block) {
          // A kill before the enemy phase deletes that haunt's whole
          // telegraphed attack — worth more than blocking it.
          score += target.intent && target.intent.kind === "attack" ? 3.2 : 1.5;
        }
      }
      if (fx.heal && combat.run.hp > combat.run.maxHp * 0.75) score -= 2;
      return { i, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const pick = scored[0];
    if (pick.score < -0.5) break;
    const card = combat.hand[pick.i];
    playCard(combat, pick.i, bestTargetIndex(combat, card.id));
  }
  if (!combat.over) endTurn(combat);
}

export function botChooseNode(run) {
  const options = availableNodes(run.map, run.currentNodeId);
  const hpFrac = run.hp / run.maxHp;
  const byType = (t) => options.find((n) => n.type === t);
  if (hpFrac < 0.46 && byType("rest")) return byType("rest");
  if (run.gold >= 95 && byType("shop")) return byType("shop");
  const eliteBar = run.floor > 10 ? 0.68 : 0.52;
  if (hpFrac > eliteBar && byType("elite")) return byType("elite");
  if (byType("battle")) return byType("battle");
  if (byType("event")) return byType("event");
  return options[0];
}

export function botDraft(run) {
  let bestIndex = null;
  let bestScore = -Infinity;
  run.draftOffers.forEach((id, i) => {
    const score = draftScore(run, id);
    if (score > bestScore) { bestScore = score; bestIndex = i; }
  });
  const skip = run.deck.length >= 20 && bestScore < 1.9;
  chooseDraft(run, skip ? null : bestIndex);
}

export function botShop(run) {
  if (run.shop.relic && run.gold >= run.shop.relic.price + 15) shopBuyRelic(run);
  let bestIndex = -1;
  let bestScore = 1.6;
  run.shop.cards.forEach((item, i) => {
    if (item.sold || run.gold < item.price) return;
    const score = draftScore(run, item.id);
    if (score > bestScore) { bestScore = score; bestIndex = i; }
  });
  if (bestIndex >= 0) shopBuyCard(run, bestIndex);
  if (run.deck.length > 12 && run.gold >= run.shop.removalPrice + 30) {
    const starterIndex = run.deck.findIndex((c) => CARDS[c.id].rarity === "starter" && !c.up);
    if (starterIndex >= 0) shopRemoveCard(run, starterIndex);
  }
  leaveShop(run);
}

export function botRest(run) {
  if (run.hp < run.maxHp * 0.58) { restHeal(run); return; }
  let bestIndex = -1;
  let bestValue = -1;
  run.deck.forEach((card, i) => {
    if (card.up) return;
    const value = cardValue(card.id, true) - cardValue(card.id, false) + CARDS[card.id].cost;
    if (value > bestValue) { bestValue = value; bestIndex = i; }
  });
  if (bestIndex >= 0) restUpgrade(run, bestIndex);
  else restHeal(run);
}

export function botEvent(run) {
  const hpFrac = run.hp / run.maxHp;
  const labels = run.event.choices.map((c) => c.label.toLowerCase());
  let choice = 0;
  if (hpFrac < 0.45) {
    const healIndex = labels.findIndex((l) => l.includes("heal") || l.includes("max hp") || l.includes("light"));
    if (healIndex >= 0) choice = healIndex;
  } else {
    const richIndex = labels.findIndex((l) => l.includes("relic") || l.includes("rare") || l.includes("gold"));
    if (richIndex >= 0) choice = richIndex;
  }
  chooseEvent(run, choice);
  leaveEvent(run);
}

// Play a whole run. Returns the finished run; `steps` counts screen
// transitions so tests can prove every run terminates.
export function playFullRun(seed, difficulty = "flame", maxSteps = 4000) {
  const run = createRun(seed, difficulty);
  let steps = 0;
  while (run.screen !== "won" && run.screen !== "lost" && steps < maxSteps) {
    steps += 1;
    if (run.screen === "map") {
      const node = botChooseNode(run);
      if (!node) break;
      enterNode(run, node.id);
    } else if (run.screen === "combat") {
      botCombatTurn(run.combat);
      if (run.combat.over) afterCombat(run);
    } else if (run.screen === "draft") {
      botDraft(run);
    } else if (run.screen === "shop") {
      botShop(run);
    } else if (run.screen === "rest") {
      botRest(run);
    } else if (run.screen === "event") {
      botEvent(run);
    } else if (run.screen === "eventResult") {
      leaveEvent(run);
    } else {
      break;
    }
  }
  run.steps = steps;
  return run;
}
