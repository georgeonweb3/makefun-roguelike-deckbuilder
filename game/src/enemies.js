// enemies.js — 18 mine-haunts: 13 regulars, 3 elites, 2 bosses.
// Each enemy has an intent brain: a short pattern of moves cycled with a
// little seeded jitter. The next move is always shown as an intent badge,
// so every fight is a fair puzzle: read the intent, answer with your hand.
// Move kinds: attack (dmg, hits), block, buff (strength), debuff (weak /
// vuln on the player), summon (boss only, adds a minion).

export const ENEMIES = {
  cinderMite: { name: "Cinder Mite", tier: "normal", hp: [14, 18], glyph: "✦", hue: "#ff9a5c", moves: [{ kind: "attack", dmg: 5 }, { kind: "attack", dmg: 4, hits: 2 }, { kind: "block", block: 5 }] },
  drownedLantern: { name: "Drowned Lantern", tier: "normal", hp: [20, 26], glyph: "✧", hue: "#7ad4ff", moves: [{ kind: "attack", dmg: 6 }, { kind: "debuff", weak: 1 }, { kind: "attack", dmg: 8 }] },
  slagBrute: { name: "Slag Brute", tier: "normal", hp: [28, 34], glyph: "⬢", hue: "#e07a4a", moves: [{ kind: "attack", dmg: 9 }, { kind: "buff", strength: 2 }, { kind: "attack", dmg: 7, hits: 2 }] },
  pitWraith: { name: "Pit Wraith", tier: "normal", hp: [22, 28], glyph: "☾", hue: "#b49aff", moves: [{ kind: "debuff", vuln: 1 }, { kind: "attack", dmg: 7 }, { kind: "attack", dmg: 5, hits: 2 }] },
  rustCrawler: { name: "Rust Crawler", tier: "normal", hp: [18, 24], glyph: "✚", hue: "#d8a05a", moves: [{ kind: "block", block: 7 }, { kind: "attack", dmg: 6 }, { kind: "attack", dmg: 6 }] },
  emberImp: { name: "Ember Imp", tier: "normal", hp: [16, 20], glyph: "♨", hue: "#ff6a4a", moves: [{ kind: "attack", dmg: 3, hits: 3 }, { kind: "attack", dmg: 7 }, { kind: "buff", strength: 1 }] },
  tideGhoul: { name: "Tide Ghoul", tier: "normal", hp: [26, 32], glyph: "≈", hue: "#4ac8d8", moves: [{ kind: "attack", dmg: 8 }, { kind: "debuff", weak: 1 }, { kind: "block", block: 8 }] },
  shaftBat: { name: "Shaft Bat", tier: "normal", hp: [12, 16], glyph: "🦇", hue: "#9a8aff", moves: [{ kind: "attack", dmg: 4 }, { kind: "attack", dmg: 4 }, { kind: "attack", dmg: 9 }] },
  gravelGolem: { name: "Gravel Golem", tier: "normal", hp: [32, 40], glyph: "⬣", hue: "#c9b458", moves: [{ kind: "block", block: 10 }, { kind: "attack", dmg: 11 }, { kind: "attack", dmg: 8 }] },
  smolderHexer: { name: "Smolder Hexer", tier: "normal", hp: [24, 30], glyph: "✿", hue: "#ff8ab0", moves: [{ kind: "debuff", vuln: 1 }, { kind: "attack", dmg: 6, hits: 2 }, { kind: "buff", strength: 2 }] },
  veinSerpent: { name: "Vein Serpent", tier: "normal", hp: [24, 30], glyph: "∿", hue: "#6ad88a", moves: [{ kind: "attack", dmg: 7 }, { kind: "attack", dmg: 7 }, { kind: "attack", dmg: 12 }] },
  ashRevenant: { name: "Ash Revenant", tier: "normal", hp: [26, 32], glyph: "☠", hue: "#d8d8e8", moves: [{ kind: "attack", dmg: 10 }, { kind: "debuff", weak: 2 }, { kind: "attack", dmg: 6, hits: 2 }] },
  coalWidow: { name: "Coal Widow", tier: "normal", hp: [24, 30], glyph: "✂", hue: "#8a7ad8", moves: [{ kind: "attack", dmg: 5, hits: 2 }, { kind: "block", block: 6 }, { kind: "attack", dmg: 11 }] },

  furnaceWarden: { name: "Furnace Warden", tier: "elite", hp: [74, 84], glyph: "♜", hue: "#ff5a3c", moves: [{ kind: "attack", dmg: 12 }, { kind: "buff", strength: 2 }, { kind: "attack", dmg: 8, hits: 2 }, { kind: "block", block: 12 }] },
  drownedChoir: { name: "Drowned Choir", tier: "elite", hp: [66, 76], glyph: "♫", hue: "#3cc8ff", moves: [{ kind: "debuff", weak: 2 }, { kind: "attack", dmg: 9, hits: 2 }, { kind: "attack", dmg: 14 }, { kind: "debuff", vuln: 1 }] },
  mountainEcho: { name: "Mountain Echo", tier: "elite", hp: [82, 94], glyph: "▲", hue: "#e8d88a", moves: [{ kind: "block", block: 14 }, { kind: "attack", dmg: 15 }, { kind: "attack", dmg: 9, hits: 2 }, { kind: "buff", strength: 3 }] },

  heartFurnaceBoss: { name: "The Heart Furnace", tier: "boss", hp: [140, 152], glyph: "❋", hue: "#ff4a2c", moves: [{ kind: "attack", dmg: 13 }, { kind: "summon" }, { kind: "attack", dmg: 9, hits: 3 }, { kind: "buff", strength: 2 }, { kind: "attack", dmg: 16 }] },
  drownedKing: { name: "The Drowned King", tier: "boss", hp: [136, 148], glyph: "♚", hue: "#2ca8e8", moves: [{ kind: "debuff", weak: 2 }, { kind: "attack", dmg: 12, hits: 2 }, { kind: "summon" }, { kind: "attack", dmg: 18 }, { kind: "block", block: 16 }] },
};

export const DIFFICULTIES = {
  spark: { name: "Spark", hpMult: 0.85, dmgMult: 0.85, scoreMult: 1, blurb: "A gentler descent. Learn the mine." },
  flame: { name: "Flame", hpMult: 0.94, dmgMult: 0.95, scoreMult: 2, blurb: "The intended run. Fair, and it bites." },
  inferno: { name: "Inferno", hpMult: 1.14, dmgMult: 1.12, scoreMult: 3, blurb: "Haunts hit harder and endure longer. Double glory." },
};

// Encounter table by act band (floors 1-5, 6-10, 11-14). Each encounter
// is a list of enemy ids; later bands field tougher packs.
const ENCOUNTERS = {
  early: [["cinderMite"], ["shaftBat", "shaftBat"], ["rustCrawler"], ["emberImp", "cinderMite"], ["drownedLantern"]],
  mid: [["slagBrute"], ["pitWraith", "cinderMite"], ["tideGhoul"], ["emberImp", "emberImp", "shaftBat"], ["gravelGolem"], ["smolderHexer", "rustCrawler"]],
  late: [["veinSerpent", "pitWraith"], ["ashRevenant"], ["coalWidow", "emberImp"], ["gravelGolem", "smolderHexer"], ["slagBrute", "tideGhoul"], ["ashRevenant", "cinderMite"]],
};

export function pickEncounter(rng, floor, nodeType) {
  if (nodeType === "boss") return [rng.pick(["heartFurnaceBoss", "drownedKing"])];
  if (nodeType === "elite") return [rng.pick(["furnaceWarden", "drownedChoir", "mountainEcho"])];
  const band = floor <= 5 ? ENCOUNTERS.early : floor <= 10 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return rng.pick(band).slice();
}

export function makeEnemy(rng, enemyId, floor, difficulty) {
  const def = ENEMIES[enemyId];
  const diff = DIFFICULTIES[difficulty];
  const floorScale = 1 + Math.max(0, floor - 1) * 0.03;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * diff.hpMult * floorScale);
  return {
    id: enemyId,
    name: def.name,
    glyph: def.glyph,
    hue: def.hue,
    tier: def.tier,
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    burn: 0,
    weak: 0,
    vuln: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null,
  };
}

// Roll the enemy's next intent. The stored baseDmg carries difficulty and
// floor scaling only; Strength and Weak are applied live when the badge
// is read (combat.effectiveIntentDamage), so weakening a haunt visibly
// lowers the number it threatens you with.
export function rollIntent(enemy, floor, difficulty) {
  const def = ENEMIES[enemy.id];
  const diff = DIFFICULTIES[difficulty];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex += 1;
  const intent = { ...move };
  if (intent.kind === "attack") {
    const floorScale = 1 + Math.max(0, floor - 1) * 0.02;
    intent.baseDmg = Math.max(1, Math.round(intent.dmg * diff.dmgMult * floorScale));
    intent.hits = intent.hits || 1;
  }
  enemy.intent = intent;
  return intent;
}

export function intentLabel(enemy) {
  const intent = enemy.intent;
  if (!intent) return "…";
  switch (intent.kind) {
    case "attack": {
      let dmg = intent.baseDmg + enemy.strength;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      return `⚔ ${Math.max(1, dmg)}${intent.hits > 1 ? `×${intent.hits}` : ""}`;
    }
    case "block": return `🛡 ${intent.block}`;
    case "buff": return `⬆ +${intent.strength} Str`;
    case "debuff": return intent.weak ? `⬇ Weak ${intent.weak}` : `⬇ Vuln ${intent.vuln}`;
    case "summon": return "✚ Summon";
    default: return intent.kind;
  }
}
