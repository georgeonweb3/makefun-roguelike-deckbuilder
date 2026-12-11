// relics.js — 14 relics: run-long artifacts won from elites, bosses,
// shops and events. Combat and run code ask `hasRelic` at the moment a
// hook fires, so each relic is one small, readable rule.

export const RELICS = {
  emberCore: { name: "Ember Core", glyph: "◆", text: "Start each combat with +1 Strength.", hook: "combatStartStrength" },
  tidePearl: { name: "Tide Pearl", glyph: "●", text: "Draw 1 extra card on turn 1 of each combat.", hook: "firstTurnDraw" },
  stoneHeart: { name: "Stone Heart", glyph: "■", text: "+12 Max HP. Heal 12 now.", hook: "maxHp" },
  kindleFlint: { name: "Kindle Flint", glyph: "✦", text: "Kindle chains grant +3 per link instead of +2.", hook: "kindlePlus" },
  minersLamp: { name: "Miner's Lamp", glyph: "✧", text: "Gain 1 Energy on turn 1 of each combat.", hook: "firstTurnEnergy" },
  slagShield: { name: "Slag Shield", glyph: "⬢", text: "Gain 6 Block at the start of each combat.", hook: "combatStartBlock" },
  gildedPick: { name: "Gilded Pick", glyph: "✚", text: "Earn 25% more gold from fights.", hook: "goldBonus" },
  ashCloak: { name: "Ash Cloak", glyph: "☾", text: "Burn you apply lasts: enemies take +1 Burn damage.", hook: "burnPlus" },
  deepPocket: { name: "Deep Pocket", glyph: "≈", text: "Shop prices are 20% lower.", hook: "shopDiscount" },
  secondLantern: { name: "Second Lantern", glyph: "♨", text: "Start each combat with a Kindle chain of 1 (Ember).", hook: "startChain" },
  ironRations: { name: "Iron Rations", glyph: "✿", text: "Heal 3 HP after each combat.", hook: "postCombatHeal" },
  echoChamber: { name: "Echo Chamber", glyph: "∿", text: "Every 3rd card you play each turn draws 1.", hook: "echoDraw" },
  furnaceBellows: { name: "Furnace Bellows", glyph: "☠", text: "+1 Max Energy.", hook: "maxEnergy" },
  heartwood: { name: "Heartwood Charm", glyph: "✂", text: "Rest sites heal 40% instead of 30%.", hook: "restHeal" },
};

export function hasRelic(run, relicId) {
  return run.relics.includes(relicId);
}

export function relicOffers(rng, run, count = 1) {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  const offers = [];
  const shuffled = rng.shuffle(pool);
  for (let i = 0; i < Math.min(count, shuffled.length); i += 1) offers.push(shuffled[i]);
  return offers;
}

export function applyRelicPickup(run, relicId) {
  if (run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === "stoneHeart") {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  if (relicId === "furnaceBellows") run.maxEnergy += 1;
}
