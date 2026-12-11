// combat.js — the EMBERFALL turn engine.
// One combat: the player draws a hand, spends Energy on cards, then the
// haunts act on the intents they telegraphed. The signature rule is the
// Kindle chain: playing cards of one suit in a row grows a chain, and
// each link past the first adds damage and Block to the card played.
// Sequencing a hand — kindle for damage, break the chain to block — is
// the skill the whole deck is built around. Pure logic, no DOM: the
// browser UI and the Node autopilot drive the same functions.

import { CARDS, cardFx } from "./cards.js";
import { makeEnemy, rollIntent } from "./enemies.js";
import { hasRelic } from "./relics.js";

export const HAND_SIZE = 5;
export const KINDLE_CAP = 10;

export function kindlePerLink(run) {
  return hasRelic(run, "kindleFlint") ? 3 : 2;
}

export function kindleBonus(combat) {
  if (combat.chainCount <= 1) return 0;
  return Math.min(KINDLE_CAP, (combat.chainCount - 1) * kindlePerLink(combat.run));
}

export function startCombat(run, enemyIds) {
  const enemies = enemyIds.map((id) => makeEnemy(run.rng, id, run.floor, run.difficulty));
  const combat = {
    run,
    enemies,
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [],
    discard: [],
    exhaustPile: [],
    energy: run.maxEnergy,
    turn: 1,
    chainSuit: null,
    chainCount: 0,
    cardsPlayedThisTurn: 0,
    playerBlock: 0,
    playerStrength: 0,
    playerWeak: 0,
    playerVuln: 0,
    drawPerTurn: 0,
    blockPerTurn: 0,
    over: false,
    won: false,
    log: [],
    events: [],
  };
  if (hasRelic(run, "emberCore")) combat.playerStrength += 1;
  if (hasRelic(run, "slagShield")) combat.playerBlock += 6;
  if (hasRelic(run, "secondLantern")) { combat.chainSuit = "ember"; combat.chainCount = 1; }
  if (hasRelic(run, "minersLamp")) combat.energy += 1;
  for (const enemy of enemies) rollIntent(enemy, run.floor, run.difficulty);
  const openingDraw = HAND_SIZE + (hasRelic(run, "tidePearl") ? 1 : 0);
  drawCards(combat, openingDraw);
  pushLog(combat, `Floor ${run.floor}: ${enemies.map((e) => e.name).join(", ")}!`);
  return combat;
}

function pushLog(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 7) combat.log.shift();
}

export function drawCards(combat, count) {
  for (let i = 0; i < count; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = combat.run.rng.shuffle(combat.discard);
      combat.discard = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

// Damage one enemy will take from a single hit of `base`, after the
// player's Weak and the enemy's Vulnerable. Block is applied separately.
export function hitDamage(combat, enemy, base) {
  let dmg = base + combat.playerStrength;
  if (combat.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function damageEnemy(combat, enemy, base, events) {
  const dmg = hitDamage(combat, enemy, base);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  events.push({ kind: "enemyHit", enemy, amount: dealt, blocked });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    events.push({ kind: "enemyDown", enemy });
    pushLog(combat, `${enemy.name} is extinguished.`);
  }
  return dealt;
}

function damagePlayer(combat, base, events, sourceName) {
  let dmg = base;
  if (combat.playerVuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  combat.run.hp -= dealt;
  events.push({ kind: "playerHit", amount: dealt, blocked, sourceName });
  if (combat.run.hp <= 0) {
    combat.run.hp = 0;
    combat.over = true;
    combat.won = false;
  }
  return dealt;
}

function checkCombatOver(combat) {
  if (combat.over) return;
  if (livingEnemies(combat).length === 0) {
    combat.over = true;
    combat.won = true;
  }
}

export function canPlay(combat, handIndex) {
  if (combat.over) return false;
  const card = combat.hand[handIndex];
  if (!card) return false;
  return CARDS[card.id].cost <= combat.energy;
}

// Play the card at handIndex. targetIndex picks the enemy for single-
// target effects (defaults to the first living enemy). Returns the list
// of feedback events the UI animates.
export function playCard(combat, handIndex, targetIndex = 0) {
  const events = [];
  if (!canPlay(combat, handIndex)) return events;
  const [card] = combat.hand.splice(handIndex, 1);
  const def = CARDS[card.id];
  const fx = cardFx(card.id, card.up);
  combat.energy -= def.cost;
  combat.cardsPlayedThisTurn += 1;

  // Kindle chain: same suit grows it, a new suit restarts it.
  if (combat.chainSuit === def.suit) combat.chainCount += 1;
  else { combat.chainSuit = def.suit; combat.chainCount = 1; }
  if (fx.kindle) combat.chainCount += fx.kindle;
  const bonus = kindleBonus(combat);
  if (combat.chainCount >= 2) events.push({ kind: "kindle", chain: combat.chainCount, bonus });

  const living = livingEnemies(combat);
  const target = living[Math.min(targetIndex, living.length - 1)] || living[0];
  const targets = fx.aoe ? living : target ? [target] : [];

  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits && enemy.hp > 0; h += 1) {
        damageEnemy(combat, enemy, fx.dmg + bonus, events);
      }
    }
    pushLog(combat, `${def.name}${card.up ? "+" : ""} hits for ${fx.dmg + bonus}${fx.hits > 1 ? ` ×${fx.hits}` : ""}.`);
  }
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (fx.burn) enemy.burn += fx.burn;
    if (fx.weak) enemy.weak += fx.weak;
    if (fx.vuln) enemy.vuln += fx.vuln;
  }
  if (fx.block) {
    combat.playerBlock += fx.block + bonus;
    events.push({ kind: "block", amount: fx.block + bonus });
  }
  if (fx.strength) combat.playerStrength += fx.strength;
  if (fx.drawPerTurn) combat.drawPerTurn += fx.drawPerTurn;
  if (fx.blockPerTurn) combat.blockPerTurn += fx.blockPerTurn;
  if (fx.energy) combat.energy += fx.energy;
  if (fx.heal) {
    combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + fx.heal);
    events.push({ kind: "heal", amount: fx.heal });
  }
  if (fx.selfDmg) damagePlayer(combat, fx.selfDmg, events, def.name);
  if (fx.draw) drawCards(combat, fx.draw);
  if (hasRelic(combat.run, "echoChamber") && combat.cardsPlayedThisTurn % 3 === 0) {
    drawCards(combat, 1);
    events.push({ kind: "echo", amount: 1 });
  }

  if (def.type === "power" || fx.exhaust) combat.exhaustPile.push(card);
  else combat.discard.push(card);

  checkCombatOver(combat);
  combat.events = events;
  return events;
}

// The damage an enemy's telegraphed attack will deal right now, with its
// current Strength and Weak applied. The badge always tells the truth.
export function effectiveIntentDamage(enemy) {
  const intent = enemy.intent;
  if (!intent || intent.kind !== "attack") return 0;
  let dmg = intent.baseDmg + enemy.strength;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(1, dmg) * (intent.hits || 1);
}

// End the player's turn: haunts burn, then act on their intents, then a
// fresh turn begins (Block resets, Energy refills, new hand, new intents).
export function endTurn(combat) {
  const events = [];
  if (combat.over) return events;
  const run = combat.run;

  // Discard the hand, keeping Retain cards.
  const kept = [];
  for (const card of combat.hand) {
    if (cardFx(card.id, card.up).retain) kept.push(card);
    else combat.discard.push(card);
  }
  combat.hand = kept;

  // Enemy phase.
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || combat.over) continue;
    enemy.block = 0;
    if (enemy.burn > 0) {
      const burnDmg = enemy.burn + (hasRelic(run, "ashCloak") ? 1 : 0);
      enemy.hp -= burnDmg;
      events.push({ kind: "burn", enemy, amount: burnDmg });
      pushLog(combat, `${enemy.name} burns for ${burnDmg}.`);
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0) {
        enemy.hp = 0;
        events.push({ kind: "enemyDown", enemy });
        continue;
      }
    }
    const intent = enemy.intent;
    if (!intent) continue;
    if (intent.kind === "attack") {
      const perHit = Math.max(1, Math.floor((intent.baseDmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
      for (let h = 0; h < (intent.hits || 1) && !combat.over; h += 1) {
        damagePlayer(combat, perHit, events, enemy.name);
      }
      pushLog(combat, `${enemy.name} strikes for ${perHit}${intent.hits > 1 ? ` ×${intent.hits}` : ""}.`);
    } else if (intent.kind === "block") {
      enemy.block += intent.block;
    } else if (intent.kind === "buff") {
      enemy.strength += intent.strength;
      pushLog(combat, `${enemy.name} grows stronger.`);
    } else if (intent.kind === "debuff") {
      if (intent.weak) combat.playerWeak += intent.weak;
      if (intent.vuln) combat.playerVuln += intent.vuln;
      pushLog(combat, `${enemy.name} hexes you.`);
    } else if (intent.kind === "summon") {
      if (livingEnemies(combat).length < 4) {
        const minion = makeEnemy(run.rng, "cinderMite", run.floor, run.difficulty);
        rollIntent(minion, run.floor, run.difficulty);
        combat.enemies.push(minion);
        events.push({ kind: "summon", enemy: minion });
        pushLog(combat, `${enemy.name} calls a Cinder Mite!`);
      }
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
  }
  checkCombatOver(combat);
  if (combat.over) { combat.events = events; return events; }

  // New player turn.
  if (combat.playerWeak > 0) combat.playerWeak -= 1;
  if (combat.playerVuln > 0) combat.playerVuln -= 1;
  combat.turn += 1;
  combat.energy = run.maxEnergy;
  combat.playerBlock = combat.blockPerTurn;
  combat.chainSuit = null;
  combat.chainCount = 0;
  combat.cardsPlayedThisTurn = 0;
  for (const enemy of livingEnemies(combat)) rollIntent(enemy, run.floor, run.difficulty);
  drawCards(combat, HAND_SIZE + combat.drawPerTurn);
  combat.events = events;
  return events;
}

// Total telegraphed damage heading at the player this turn (before Block
// and Vulnerable). The autopilot and the UI's danger readout share it.
export function incomingDamage(combat) {
  let total = 0;
  for (const enemy of livingEnemies(combat)) total += effectiveIntentDamage(enemy);
  if (combat.playerVuln > 0) total = Math.floor(total * 1.5);
  return total;
}
