// cards.js — the EMBERFALL card pool: 42 cards in three suits.
// Ember burns and hits hard, Tide draws and weakens, Stone blocks and
// grows stronger. Playing cards of one suit in a row builds a Kindle
// chain (see combat.js), so suit density is a real drafting decision.
// Each card lists its upgraded form (`up`) used by rest-site upgrades.

export const SUITS = {
  ember: { name: "Ember", glyph: "◆", color: "#ff7a3c" },
  tide: { name: "Tide", glyph: "●", color: "#3cc8ff" },
  stone: { name: "Stone", glyph: "■", color: "#c9b458" },
};

// fx fields: dmg, hits, aoe, block, draw, energy, burn, weak, vuln,
// strength, heal, gold, exhaust (card leaves the fight), retain (stays
// in hand at end of turn), kindle (extra chain links), selfDmg.
export const CARDS = {
  pickSwing: { name: "Pick Swing", suit: "ember", cost: 1, rarity: "starter", type: "attack", fx: { dmg: 6 }, up: { dmg: 9 } },
  brace: { name: "Brace", suit: "stone", cost: 1, rarity: "starter", type: "skill", fx: { block: 5 }, up: { block: 8 } },
  lanternFlare: { name: "Lantern Flare", suit: "ember", cost: 1, rarity: "starter", type: "attack", fx: { dmg: 4, burn: 2 }, up: { dmg: 6, burn: 3 } },
  dowsingRod: { name: "Dowsing Rod", suit: "tide", cost: 0, rarity: "starter", type: "skill", fx: { draw: 1 }, up: { draw: 2 } },

  emberJab: { name: "Ember Jab", suit: "ember", cost: 0, rarity: "common", type: "attack", fx: { dmg: 4 }, up: { dmg: 6 } },
  cinderArc: { name: "Cinder Arc", suit: "ember", cost: 1, rarity: "common", type: "attack", fx: { dmg: 5, hits: 2 }, up: { dmg: 7, hits: 2 } },
  coalToss: { name: "Coal Toss", suit: "ember", cost: 1, rarity: "common", type: "attack", fx: { dmg: 7, burn: 1 }, up: { dmg: 9, burn: 2 } },
  bellowsBreath: { name: "Bellows Breath", suit: "ember", cost: 1, rarity: "common", type: "skill", fx: { burn: 3 }, up: { burn: 5 } },
  sparkShower: { name: "Spark Shower", suit: "ember", cost: 1, rarity: "common", type: "attack", fx: { dmg: 4, aoe: true }, up: { dmg: 6, aoe: true } },
  slagHammer: { name: "Slag Hammer", suit: "ember", cost: 2, rarity: "common", type: "attack", fx: { dmg: 13 }, up: { dmg: 17 } },
  fuseLine: { name: "Fuse Line", suit: "ember", cost: 0, rarity: "common", type: "skill", fx: { kindle: 1 }, up: { kindle: 2 } },
  furnaceHeart: { name: "Furnace Heart", suit: "ember", cost: 1, rarity: "uncommon", type: "power", fx: { strength: 2 }, up: { strength: 3 } },
  pyreLeap: { name: "Pyre Leap", suit: "ember", cost: 1, rarity: "uncommon", type: "attack", fx: { dmg: 10, selfDmg: 2 }, up: { dmg: 14, selfDmg: 2 } },
  immolation: { name: "Immolation", suit: "ember", cost: 2, rarity: "uncommon", type: "attack", fx: { dmg: 9, burn: 4, aoe: true }, up: { dmg: 12, burn: 5, aoe: true } },
  whiteHeat: { name: "White Heat", suit: "ember", cost: 1, rarity: "uncommon", type: "attack", fx: { dmg: 8, vuln: 2 }, up: { dmg: 11, vuln: 2 } },
  kindlingStorm: { name: "Kindling Storm", suit: "ember", cost: 2, rarity: "rare", type: "attack", fx: { dmg: 6, hits: 3, burn: 2 }, up: { dmg: 8, hits: 3, burn: 3 } },
  heartFurnaceCard: { name: "Heart Furnace", suit: "ember", cost: 3, rarity: "rare", type: "attack", fx: { dmg: 24, burn: 3 }, up: { dmg: 32, burn: 4 } },
  emberRenewal: { name: "Ember Renewal", suit: "ember", cost: 1, rarity: "rare", type: "skill", fx: { heal: 6, exhaust: true }, up: { heal: 9, exhaust: true } },

  tideSip: { name: "Tide Sip", suit: "tide", cost: 0, rarity: "common", type: "skill", fx: { block: 3, draw: 1 }, up: { block: 5, draw: 1 } },
  undertow: { name: "Undertow", suit: "tide", cost: 1, rarity: "common", type: "attack", fx: { dmg: 6, weak: 1 }, up: { dmg: 8, weak: 2 } },
  sluiceGate: { name: "Sluice Gate", suit: "tide", cost: 1, rarity: "common", type: "skill", fx: { block: 7 }, up: { block: 10 } },
  deepBreath: { name: "Deep Breath", suit: "tide", cost: 1, rarity: "common", type: "skill", fx: { draw: 2 }, up: { draw: 3 } },
  riptide: { name: "Riptide", suit: "tide", cost: 1, rarity: "common", type: "attack", fx: { dmg: 5, draw: 1 }, up: { dmg: 7, draw: 1 } },
  coldSnap: { name: "Cold Snap", suit: "tide", cost: 1, rarity: "common", type: "skill", fx: { weak: 2 }, up: { weak: 3 } },
  secondWind: { name: "Second Wind", suit: "tide", cost: 0, rarity: "common", type: "skill", fx: { energy: 1, exhaust: true }, up: { energy: 1, draw: 1, exhaust: true } },
  floodSurge: { name: "Flood Surge", suit: "tide", cost: 2, rarity: "uncommon", type: "attack", fx: { dmg: 9, aoe: true, weak: 1 }, up: { dmg: 12, aoe: true, weak: 1 } },
  undertowChain: { name: "Undertow Chain", suit: "tide", cost: 1, rarity: "uncommon", type: "attack", fx: { dmg: 7, vuln: 1, draw: 1 }, up: { dmg: 9, vuln: 2, draw: 1 } },
  moonwell: { name: "Moonwell", suit: "tide", cost: 1, rarity: "uncommon", type: "power", fx: { drawPerTurn: 1 }, up: { drawPerTurn: 1, block: 4 } },
  pressureWave: { name: "Pressure Wave", suit: "tide", cost: 2, rarity: "uncommon", type: "attack", fx: { dmg: 14, weak: 2 }, up: { dmg: 18, weak: 2 } },
  tidalMemory: { name: "Tidal Memory", suit: "tide", cost: 1, rarity: "rare", type: "skill", fx: { draw: 3, retain: true }, up: { draw: 4, retain: true } },
  drowningDeep: { name: "Drowning Deep", suit: "tide", cost: 2, rarity: "rare", type: "attack", fx: { dmg: 11, weak: 3, vuln: 2 }, up: { dmg: 15, weak: 3, vuln: 2 } },
  springTide: { name: "Spring Tide", suit: "tide", cost: 1, rarity: "rare", type: "skill", fx: { energy: 2, exhaust: true }, up: { energy: 2, draw: 1, exhaust: true } },

  stoneSkin: { name: "Stone Skin", suit: "stone", cost: 1, rarity: "common", type: "skill", fx: { block: 8 }, up: { block: 11 } },
  rubbleToss: { name: "Rubble Toss", suit: "stone", cost: 1, rarity: "common", type: "attack", fx: { dmg: 5, block: 3 }, up: { dmg: 7, block: 5 } },
  quarryStance: { name: "Quarry Stance", suit: "stone", cost: 1, rarity: "common", type: "skill", fx: { block: 5, strength: 1 }, up: { block: 7, strength: 1 } },
  pitProp: { name: "Pit Prop", suit: "stone", cost: 0, rarity: "common", type: "skill", fx: { block: 4 }, up: { block: 6 } },
  landslide: { name: "Landslide", suit: "stone", cost: 2, rarity: "common", type: "attack", fx: { dmg: 11, aoe: true }, up: { dmg: 15, aoe: true } },
  bedrockGuard: { name: "Bedrock Guard", suit: "stone", cost: 2, rarity: "common", type: "skill", fx: { block: 14 }, up: { block: 18 } },
  chiselPoint: { name: "Chisel Point", suit: "stone", cost: 1, rarity: "common", type: "attack", fx: { dmg: 7, vuln: 1 }, up: { dmg: 9, vuln: 2 } },
  graniteForm: { name: "Granite Form", suit: "stone", cost: 1, rarity: "uncommon", type: "power", fx: { blockPerTurn: 3 }, up: { blockPerTurn: 4 } },
  counterweight: { name: "Counterweight", suit: "stone", cost: 1, rarity: "uncommon", type: "attack", fx: { dmg: 4, block: 6, draw: 1 }, up: { dmg: 6, block: 8, draw: 1 } },
  faultLine: { name: "Fault Line", suit: "stone", cost: 2, rarity: "uncommon", type: "attack", fx: { dmg: 16, vuln: 1 }, up: { dmg: 21, vuln: 1 } },
  minersResolve: { name: "Miner's Resolve", suit: "stone", cost: 1, rarity: "uncommon", type: "skill", fx: { heal: 4, block: 4 }, up: { heal: 6, block: 6 } },
  mountainStands: { name: "Mountain Stands", suit: "stone", cost: 2, rarity: "rare", type: "skill", fx: { block: 20, strength: 1 }, up: { block: 26, strength: 2 } },
  seismicSlam: { name: "Seismic Slam", suit: "stone", cost: 3, rarity: "rare", type: "attack", fx: { dmg: 20, aoe: true, vuln: 1 }, up: { dmg: 26, aoe: true, vuln: 2 } },
  adamantCore: { name: "Adamant Core", suit: "stone", cost: 1, rarity: "rare", type: "power", fx: { strength: 2, blockPerTurn: 2 }, up: { strength: 3, blockPerTurn: 3 } },
};

export const STARTER_DECK = [
  "pickSwing", "pickSwing", "pickSwing", "pickSwing",
  "brace", "brace", "brace", "brace",
  "lanternFlare", "dowsingRod",
];

export function cardFx(cardId, upgraded) {
  const card = CARDS[cardId];
  return upgraded ? { ...card.fx, ...card.up } : card.fx;
}

export function cardText(cardId, upgraded) {
  const fx = cardFx(cardId, upgraded);
  const parts = [];
  if (fx.dmg) parts.push(`Deal ${fx.dmg}${fx.hits > 1 ? ` ×${fx.hits}` : ""}${fx.aoe ? " to ALL" : ""} damage.`);
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.burn) parts.push(`Apply ${fx.burn} Burn.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak.`);
  if (fx.vuln) parts.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.strength) parts.push(`Gain ${fx.strength} Strength.`);
  if (fx.draw) parts.push(`Draw ${fx.draw}.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.heal) parts.push(`Heal ${fx.heal}.`);
  if (fx.kindle) parts.push(`Kindle +${fx.kindle} (grow your chain).`);
  if (fx.drawPerTurn) parts.push(`Draw ${fx.drawPerTurn} extra each turn.`);
  if (fx.blockPerTurn) parts.push(`Gain ${fx.blockPerTurn} Block each turn.`);
  if (fx.selfDmg) parts.push(`Lose ${fx.selfDmg} HP.`);
  if (fx.retain) parts.push("Retain.");
  if (fx.exhaust) parts.push("Exhaust.");
  return parts.join(" ");
}

// Draft weights by rarity; elites and bosses shift weight toward rares.
export function draftPool(rng, tier) {
  const rareW = tier === "boss" ? 32 : tier === "elite" ? 20 : 11;
  const uncommonW = tier === "boss" ? 40 : tier === "elite" ? 36 : 31;
  const byRarity = { common: [], uncommon: [], rare: [] };
  for (const [id, card] of Object.entries(CARDS)) {
    if (card.rarity !== "starter") byRarity[card.rarity].push(id);
  }
  const offers = [];
  for (let i = 0; i < 3; i += 1) {
    const rarity = rng.weighted([[100 - rareW - uncommonW, "common"], [uncommonW, "uncommon"], [rareW, "rare"]]);
    let id = rng.pick(byRarity[rarity]);
    let guard = 0;
    while (offers.includes(id) && guard < 10) { id = rng.pick(byRarity[rarity]); guard += 1; }
    offers.push(id);
  }
  return offers;
}
