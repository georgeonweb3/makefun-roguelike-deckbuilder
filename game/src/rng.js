// rng.js — seeded randomness for EMBERFALL.
// Every random choice in a run flows through one mulberry32 stream, so a
// seed fully determines the map, encounters, drafts and shop stock. The
// same seed always replays the same run, in the browser and in Node tests.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    weighted(entries) {
      // entries: [[weight, value], ...]
      let total = 0;
      for (const [w] of entries) total += w;
      let roll = next() * total;
      for (const [w, value] of entries) {
        roll -= w;
        if (roll <= 0) return value;
      }
      return entries[entries.length - 1][1];
    },
    get state() {
      return state;
    },
  };
}

export function hashString(text) {
  // Small FNV-1a hash, used to fingerprint a finished run for determinism checks.
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
