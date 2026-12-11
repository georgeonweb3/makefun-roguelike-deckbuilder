// run.js — one EMBERFALL run: the state machine that walks the map.
// Screens: map → combat → draft (and relic choice after elites/bosses),
// or map → shop / rest / event → map, until the boss falls (won) or the
// lantern goes out (lost). Every transition is a pure function of the
// run's seeded RNG, so the autopilot in bot.js and the browser UI walk
// exactly the same mine.

import { makeRng, hashString } from "./rng.js";
import { CARDS, STARTER_DECK, draftPool } from "./cards.js";
import { pickEncounter, DIFFICULTIES } from "./enemies.js";
import { RELICS, hasRelic, relicOffers, applyRelicPickup } from "./relics.js";
import { generateMap, availableNodes, TOTAL_FLOORS } from "./mapgen.js";
import { startCombat } from "./combat.js";

export const START_HP = 78;
export const START_GOLD = 50;
export const REST_HEAL_FRACTION = 0.35;
export const CARD_REMOVE_PRICE = 75;

const CARD_PRICES = { common: 45, uncommon: 70, rare: 110, starter: 35 };
export const RELIC_PRICE = 150;

export const EVENTS = [
  {
    id: "emberShrine", title: "Ember Shrine",
    text: "A shrine of banked coals still glows. Offerings of old miners ring the stones.",
    choices: [
      { label: "Pray (+8 Max HP)", apply(run) { run.maxHp += 8; run.hp += 8; return "The coals flare. +8 Max HP."; } },
      { label: "Take the offerings (+40 gold)", apply(run) { run.gold += 40; return "You pocket 40 gold. The coals dim, just a little."; } },
    ],
  },
  {
    id: "floodedVault", title: "Flooded Vault",
    text: "Black water fills a vault door. Something glints below the surface.",
    choices: [
      { label: "Dive for it (lose 6 HP, gain a relic)", apply(run) { run.hp = Math.max(1, run.hp - 6); const [r] = relicOffers(run.rng, run); if (r) applyRelicPickup(run, r); return r ? `You surface clutching the ${RELICS[r].name}.` : "Only cold water and old bones."; } },
      { label: "Walk on (heal 8)", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); return "You rest by the water. +8 HP."; } },
    ],
  },
  {
    id: "wanderingSmith", title: "Wandering Smith",
    text: "A smith with a portable forge offers to temper one of your cards, free.",
    choices: [
      { label: "Temper a card (upgrade random)", apply(run) { const c = upgradeRandomCard(run); return c ? `${CARDS[c.id].name} is tempered (+).` : "Every card already gleams."; } },
      { label: "Buy coal (+30 gold of supplies sold)", apply(run) { run.gold += 30; return "The smith buys your spare coal. +30 gold."; } },
    ],
  },
  {
    id: "collapsedShaft", title: "Collapsed Shaft",
    text: "Rubble blocks the way down. A narrow gap breathes cold air.",
    choices: [
      { label: "Squeeze through (lose 5 HP, +35 gold)", apply(run) { run.hp = Math.max(1, run.hp - 5); run.gold += 35; return "Scraped but richer. +35 gold."; } },
      { label: "Dig carefully (upgrade a card)", apply(run) { const c = upgradeRandomCard(run); return c ? `Digging sharpens your craft: ${CARDS[c.id].name}+.` : "You dig, and find only quiet."; } },
    ],
  },
  {
    id: "lanternGhost", title: "Lantern Ghost",
    text: "A keeper who never left tends a cold lantern. It offers you its light.",
    choices: [
      { label: "Accept the light (heal 12)", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 12); return "Warmth returns. +12 HP."; } },
      { label: "Ask for its pack (gain a rare card)", apply(run) { const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === "rare"); const id = run.rng.pick(rares); run.deck.push({ id, up: false }); return `The ghost gives you ${CARDS[id].name}.`; } },
    ],
  },
  {
    id: "tollBridge", title: "Toll Bridge",
    text: "A troll of slag and rope guards a bridge over the sump. \"Toll,\" it rumbles.",
    choices: [
      { label: "Pay 30 gold", apply(run) { if (run.gold >= 30) { run.gold -= 30; return "The troll bows you across."; } run.hp = Math.max(1, run.hp - 8); return "No gold? The troll takes 8 HP of toll instead."; } },
      { label: "Slip past (gain 20 gold)", apply(run) { run.gold += 20; return "You slip past and find its stash. +20 gold."; } },
    ],
  },
];

function upgradeRandomCard(run) {
  const candidates = run.deck.filter((c) => !c.up);
  if (!candidates.length) return null;
  const card = run.rng.pick(candidates);
  card.up = true;
  return card;
}

export function createRun(seed, difficulty = "flame") {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    difficulty,
    hp: START_HP,
    maxHp: START_HP,
    gold: START_GOLD,
    maxEnergy: 3,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    map: generateMap(rng),
    currentNodeId: null,
    floor: 0,
    screen: "map",
    combat: null,
    combatTier: "battle",
    draftOffers: [],
    relicOffer: null,
    shop: null,
    event: null,
    eventResult: "",
    stats: { kills: 0, combats: 0, cardsDrafted: 0, goldEarned: 0, turns: 0 },
    score: 0,
  };
  return run;
}

export function enterNode(run, nodeId) {
  const node = run.map.byId.get(nodeId);
  if (!node) return run;
  const allowed = availableNodes(run.map, run.currentNodeId).some((n) => n.id === nodeId);
  if (!allowed) return run;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.floor;
  run.eventResult = "";
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    run.combatTier = node.type;
    run.combat = startCombat(run, pickEncounter(run.rng, node.floor, node.type));
    run.stats.combats += 1;
    run.screen = "combat";
  } else if (node.type === "shop") {
    run.shop = makeShop(run);
    run.screen = "shop";
  } else if (node.type === "rest") {
    run.screen = "rest";
  } else if (node.type === "event") {
    run.event = run.rng.pick(EVENTS);
    run.screen = "event";
  }
  return run;
}

// Called by the UI/bot once run.combat.over is true. Pays gold, drafts a
// card, offers a relic after elites and the boss, and ends the run on a
// boss kill or a death.
export function afterCombat(run) {
  const combat = run.combat;
  if (!combat || !combat.over) return run;
  run.stats.turns += combat.turn;
  run.stats.kills += combat.enemies.filter((e) => e.hp <= 0).length;
  if (!combat.won) {
    run.screen = "lost";
    run.score = computeScore(run);
    return run;
  }
  if (hasRelic(run, "ironRations")) run.hp = Math.min(run.maxHp, run.hp + 3);
  const baseGold = run.combatTier === "boss" ? 60 : run.combatTier === "elite" ? run.rng.int(30, 45) : run.rng.int(12, 20);
  const gold = Math.round(baseGold * (hasRelic(run, "gildedPick") ? 1.25 : 1));
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.draftOffers = draftPool(run.rng, run.combatTier);
  run.relicOffer = run.combatTier === "battle" ? null : relicOffers(run.rng, run)[0] || null;
  run.screen = "draft";
  return run;
}

export function chooseDraft(run, offerIndex) {
  if (run.screen !== "draft") return run;
  if (offerIndex !== null && run.draftOffers[offerIndex]) {
    run.deck.push({ id: run.draftOffers[offerIndex], up: false });
    run.stats.cardsDrafted += 1;
  }
  run.draftOffers = [];
  if (run.relicOffer) {
    applyRelicPickup(run, run.relicOffer);
    run.relicOffer = null;
  }
  if (run.combatTier === "boss") {
    run.screen = "won";
    run.score = computeScore(run);
  } else {
    run.screen = "map";
  }
  return run;
}

function priceFor(run, base) {
  return Math.round(base * (hasRelic(run, "deepPocket") ? 0.8 : 1));
}

export function makeShop(run) {
  const cards = draftPool(run.rng, "elite").map((id) => ({
    id, price: priceFor(run, CARD_PRICES[CARDS[id].rarity] + run.rng.int(-5, 10)), sold: false,
  }));
  const relicId = relicOffers(run.rng, run)[0] || null;
  return {
    cards,
    relic: relicId ? { id: relicId, price: priceFor(run, RELIC_PRICE), sold: false } : null,
    removalPrice: priceFor(run, CARD_REMOVE_PRICE),
    removalUsed: false,
  };
}

export function shopBuyCard(run, index) {
  const item = run.shop && run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push({ id: item.id, up: false });
  run.stats.cardsDrafted += 1;
  return true;
}

export function shopBuyRelic(run) {
  const item = run.shop && run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  applyRelicPickup(run, item.id);
  return true;
}

export function shopRemoveCard(run, deckIndex) {
  if (!run.shop || run.shop.removalUsed || run.gold < run.shop.removalPrice) return false;
  if (!run.deck[deckIndex] || run.deck.length <= 5) return false;
  run.gold -= run.shop.removalPrice;
  run.shop.removalUsed = true;
  run.deck.splice(deckIndex, 1);
  return true;
}

export function leaveShop(run) {
  run.shop = null;
  run.screen = "map";
  return run;
}

export function restHealAmount(run) {
  const fraction = hasRelic(run, "heartwood") ? 0.4 : REST_HEAL_FRACTION;
  return Math.floor(run.maxHp * fraction);
}

export function restHeal(run) {
  if (run.screen !== "rest") return run;
  run.hp = Math.min(run.maxHp, run.hp + restHealAmount(run));
  run.screen = "map";
  return run;
}

export function restUpgrade(run, deckIndex) {
  if (run.screen !== "rest") return run;
  const card = run.deck[deckIndex];
  if (card && !card.up) card.up = true;
  run.screen = "map";
  return run;
}

export function chooseEvent(run, choiceIndex) {
  if (run.screen !== "event" || !run.event) return run;
  const choice = run.event.choices[choiceIndex];
  if (!choice) return run;
  run.eventResult = choice.apply(run);
  run.screen = "eventResult";
  return run;
}

export function leaveEvent(run) {
  run.event = null;
  run.screen = "map";
  return run;
}

export function computeScore(run) {
  const base = run.floor * 100 + run.stats.kills * 25 + run.gold + run.stats.cardsDrafted * 10 + (run.screen === "won" ? 1000 : 0);
  return Math.round(base * DIFFICULTIES[run.difficulty].scoreMult);
}

// A stable fingerprint of a finished run: same seed + same choices must
// produce the same fingerprint in the browser and in Node.
export function runFingerprint(run) {
  const deck = run.deck.map((c) => `${c.id}${c.up ? "+" : ""}`).join(",");
  return hashString(`${run.seed}|${run.difficulty}|${run.screen}|${run.hp}|${run.gold}|${run.floor}|${deck}|${run.relics.join(",")}|${run.score}`);
}

export { TOTAL_FLOORS };
