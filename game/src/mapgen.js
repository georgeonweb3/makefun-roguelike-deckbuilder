// mapgen.js — the 15-floor branching mine map.
// Floors 1-14 hold 2-4 rooms each; floor 15 is the boss. Edges run from
// each room to the nearest rooms on the floor below, and a repair pass
// guarantees every room is reachable and the boss can always be reached,
// so no seed can soft-lock a run. Room types: battle, elite, rest, shop,
// event, boss. Floor 1 is always a battle; floor 14 is always a rest,
// the calm before the Heart Furnace.

export const NODE_META = {
  battle: { glyph: "⚔", name: "Battle", color: "#ff7a3c" },
  elite: { glyph: "♜", name: "Elite", color: "#ff4a6a" },
  rest: { glyph: "✚", name: "Rest", color: "#6ad88a" },
  shop: { glyph: "⬢", name: "Shop", color: "#ffd75c" },
  event: { glyph: "?", name: "Event", color: "#7ad4ff" },
  boss: { glyph: "❋", name: "Boss", color: "#ff4a2c" },
};

export const TOTAL_FLOORS = 15;

function nodeTypeFor(rng, floor) {
  if (floor === 1) return "battle";
  if (floor === TOTAL_FLOORS) return "boss";
  if (floor === TOTAL_FLOORS - 1) return "rest";
  const entries = [["battle", 55], ["event", 14], ["rest", 12], ["shop", 9]];
  if (floor >= 4) entries.push(["elite", 13]);
  return rng.weighted(entries.map(([t, w]) => [w, t]));
}

export function generateMap(rng) {
  const floors = [];
  let id = 0;
  for (let floor = 1; floor <= TOTAL_FLOORS; floor += 1) {
    const count = floor === TOTAL_FLOORS ? 1 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i += 1) {
      row.push({
        id: id++,
        floor,
        x: count === 1 ? 0.5 : i / (count - 1),
        type: nodeTypeFor(rng, floor),
        next: [],
        visited: false,
      });
    }
    floors.push(row);
  }
  // Connect each room to the 1-2 nearest rooms on the next floor.
  for (let f = 0; f < floors.length - 1; f += 1) {
    const row = floors[f];
    const below = floors[f + 1];
    for (const node of row) {
      const sorted = below.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    // Repair: every room below needs at least one incoming edge.
    const reached = new Set(row.flatMap((n) => n.next));
    for (const target of below) {
      if (!reached.has(target.id)) {
        const nearest = row.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  const byId = new Map();
  for (const row of floors) for (const node of row) byId.set(node.id, node);
  return { floors, byId };
}

// Rooms the player may move to: floor 1 at run start, else the current
// room's outgoing edges.
export function availableNodes(map, currentNodeId) {
  if (currentNodeId === null) return map.floors[0].slice();
  const current = map.byId.get(currentNodeId);
  return current.next.map((id) => map.byId.get(id));
}

// Reachability proof used by tests: the boss is reachable from floor 1.
export function bossReachable(map) {
  const seen = new Set(map.floors[0].map((n) => n.id));
  const queue = [...seen];
  while (queue.length) {
    const node = map.byId.get(queue.shift());
    for (const nextId of node.next) {
      if (!seen.has(nextId)) { seen.add(nextId); queue.push(nextId); }
    }
  }
  const boss = map.floors[TOTAL_FLOORS - 1][0];
  return seen.has(boss.id);
}
