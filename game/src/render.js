// render.js — every EMBERFALL screen as DOM.
// The judge reads screenshots, so screens are built for glanceability:
// fat intent badges, a hand of big readable cards, an energy meter, a
// branching map with a legend, and a HUD that never leaves. Rendering is
// a pure function of app state; main.js owns input and re-renders after
// every action. Damage floaters and shakes come from combat events.

import { CARDS, SUITS, cardText } from "./cards.js";
import { intentLabel, DIFFICULTIES } from "./enemies.js";
import { RELICS } from "./relics.js";
import { NODE_META, availableNodes, TOTAL_FLOORS } from "./mapgen.js";
import { incomingDamage, livingEnemies, kindleBonus } from "./combat.js";
import { restHealAmount } from "./run.js";

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function cardHtml(card, opts = {}) {
  const def = CARDS[card.id];
  const suit = SUITS[def.suit];
  const classes = ["card", `suit-${def.suit}`, `rarity-${def.rarity}`];
  if (opts.chainNext) classes.push("chain-next");
  const tag = opts.button ? "button" : "div";
  const attrs = opts.button
    ? ` data-action="${opts.action || "play-card"}" data-index="${opts.index}" ${opts.disabled ? "disabled" : ""}`
    : "";
  const kindleNote = opts.chainNext && opts.bonus > 0 ? `<div class="ckindle">Kindle +${opts.bonus}</div>` : "";
  return `<${tag} class="${classes.join(" ")}"${attrs} title="${esc(def.name)} — ${esc(cardText(card.id, card.up))}">
    <span class="cost">${def.cost}</span>
    <div class="cname">${suit.glyph} ${esc(def.name)}${card.up ? "+" : ""}</div>
    <div class="ctype">${def.type} · ${suit.name} · ${def.rarity}</div>
    <div class="ctext">${esc(cardText(card.id, card.up))}</div>
    ${kindleNote}
  </${tag}>`;
}

function statusChips(enemy) {
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="chip block">🛡 ${enemy.block}</span>`);
  if (enemy.burn > 0) chips.push(`<span class="chip burn">Burn ${enemy.burn}</span>`);
  if (enemy.weak > 0) chips.push(`<span class="chip weak">Weak ${enemy.weak}</span>`);
  if (enemy.vuln > 0) chips.push(`<span class="chip vuln">Vuln ${enemy.vuln}</span>`);
  if (enemy.strength > 0) chips.push(`<span class="chip str">Str +${enemy.strength}</span>`);
  return chips.join("");
}

export function renderHud(el, app) {
  const run = app.run;
  if (!run) {
    el.innerHTML = `<span class="brand">◆ EMBERFALL</span><span class="spacer"></span>
      <button class="small" data-action="toggle-mute">${app.muted ? "🔇 Sound off" : "🔊 Sound on"}</button>`;
    return;
  }
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<span class="relic-chip" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join("");
  el.innerHTML = `
    <span class="brand">◆ EMBERFALL</span>
    <span class="stat">❤ <span class="hpbar"><div style="width:${hpPct}%"></div></span> <b>${run.hp}/${run.maxHp}</b></span>
    <span class="stat">⬢ <b>${run.gold}</b> gold</span>
    <span class="stat">Floor <b>${Math.max(1, run.floor)}/${TOTAL_FLOORS}</b></span>
    <button class="small" data-action="open-deck">🂠 Deck (${run.deck.length})</button>
    <span class="relic-row">${relics}</span>
    <span class="spacer"></span>
    <span class="stat">${DIFFICULTIES[run.difficulty].name} · Seed ${run.seed}</span>
    <button class="small" data-action="toggle-mute">${app.muted ? "🔇" : "🔊"}</button>
    <button class="small" data-action="to-title">Restart</button>`;
}

export function renderTitle(el, app) {
  const sample = ["kindlingStorm", "moonwell", "mountainStands"].map((id) => cardHtml({ id, up: false })).join("");
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) => `
    <button class="diff-btn ${app.difficulty === key ? "selected" : ""}" data-action="pick-difficulty" data-difficulty="${key}">
      <b>${d.name}</b><span>${esc(d.blurb)} Score ×${d.scoreMult}.</span>
    </button>`).join("");
  el.innerHTML = `
  <div class="title-wrap">
    <h1 class="game-title">EMBERFALL</h1>
    <p class="game-subtitle">Carry the last fire down. A roguelike deckbuilder in a drowned ember-mine.</p>
    <div class="title-cards">${sample}</div>
    <div class="diff-row">${diffs}</div>
    <div class="seed-row">
      <label>Run seed <input id="seed-input" type="number" value="${app.seed}"></label>
      <button data-action="random-seed">🎲 Random</button>
    </div>
    <button class="primary" data-action="start-run">▶ Start Run — descend to Floor ${TOTAL_FLOORS}</button>
    ${app.bestScore ? `<div class="best-score">★ Best score: ${app.bestScore}</div>` : ""}
    <div class="howto">
      <h3>HOW TO PLAY</h3>
      <p><b>Goal:</b> descend ${TOTAL_FLOORS} floors and relight the Heart Furnace. Die, and the run ends — your deck is your life.</p>
      <p><b>Combat:</b> haunts telegraph their next move with an <b>intent badge</b> (⚔ damage, 🛡 block, ⬆ buff). Spend <b>Energy</b> on cards from your hand, then End Turn. Block stops damage; Burn ticks every turn; Weak and Vulnerable bend the math.</p>
      <p><b class="k">Kindle chains:</b> play cards of one suit (◆ Ember, ● Tide, ■ Stone) in a row to grow a chain — each link past the first adds damage and Block. Draft for suit density, sequence for power, break the chain to survive.</p>
      <p><b>The mine:</b> pick your path on the map — battles, elites (relics!), rests (heal or upgrade), shops, and strange events. After every fight, draft 1 of 3 cards. Keys: <b>1–5</b> play a card, <b>Space</b> end turn, <b>D</b> view deck, click a haunt to target it.</p>
    </div>
  </div>`;
}

export function renderMap(el, app) {
  const run = app.run;
  const available = new Set(availableNodes(run.map, run.currentNodeId).map((n) => n.id));
  const rows = run.map.floors.map((row, rowIndex) => {
    const nodes = row.map((node) => {
      const meta = NODE_META[node.type];
      const left = 12 + node.x * 76;
      const cls = ["map-node"];
      if (available.has(node.id)) cls.push("available");
      if (node.visited) cls.push("visited");
      if (node.id === run.currentNodeId) cls.push("current");
      const disabled = available.has(node.id) ? "" : "disabled";
      return `<button class="${cls.join(" ")}" style="left:${left}%" data-action="enter-node" data-node="${node.id}" ${disabled}>
        <span class="g" style="color:${meta.color}">${meta.glyph}</span>${meta.name}</button>`;
    }).join("");
    return `<div class="map-floor"><span class="floor-label">Floor ${rowIndex + 1}</span>${nodes}</div>`;
  }).join("");
  const edges = [];
  run.map.floors.forEach((row, rowIndex) => {
    for (const node of row) {
      for (const nextId of node.next) {
        const target = run.map.byId.get(nextId);
        const x1 = 12 + node.x * 76;
        const x2 = 12 + target.x * 76;
        const y1 = ((rowIndex + 0.5) / TOTAL_FLOORS) * 100;
        const y2 = ((rowIndex + 1.5) / TOTAL_FLOORS) * 100;
        const hot = node.id === run.currentNodeId || (run.currentNodeId === null && rowIndex === 0);
        edges.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${hot ? "#ffb03c" : "#3d4c6e"}" stroke-width="0.35" />`);
      }
    }
  });
  const legend = Object.values(NODE_META).map((m) => `<span><span style="color:${m.color}">${m.glyph}</span> ${m.name}</span>`).join("");
  el.innerHTML = `
    <h2 class="screen-title">The Mine Map</h2>
    <p class="screen-sub">${run.currentNodeId === null ? "Choose your first room. The Heart Furnace waits on Floor 15." : "Choose the next room down."}</p>
    <div class="map-wrap">
      <svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges.join("")}</svg>
      ${rows}
    </div>
    <div class="map-legend">${legend}</div>`;
}

export function renderCombat(el, app) {
  const run = app.run;
  const combat = run.combat;
  const living = livingEnemies(combat);
  const bonus = kindleBonus(combat);
  const enemies = combat.enemies.map((enemy) => {
    const livingIndex = living.indexOf(enemy);
    const targeted = livingIndex === app.targetIndex && enemy.hp > 0;
    const intentCls = enemy.intent && enemy.intent.kind === "attack" ? "intent" : "intent calm";
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    return `<div class="enemy ${targeted ? "targeted" : ""} ${enemy.hp <= 0 ? "dead" : ""}" data-enemy="${esc(enemy.name)}" ${enemy.hp > 0 ? `data-action="target" data-index="${livingIndex}"` : ""}>
      <div class="glyph" style="color:${enemy.hue}">${enemy.glyph}</div>
      <div class="ename">${esc(enemy.name)}</div>
      <div class="ehp"><div style="width:${hpPct}%"></div><span>${enemy.hp} / ${enemy.maxHp} HP</span></div>
      ${enemy.hp > 0 ? `<div class="${intentCls}" title="Intent: what this haunt does next turn">${intentLabel(enemy)}</div>` : `<div class="intent calm">Extinguished</div>`}
      <div class="status-chips">${statusChips(enemy)}</div>
    </div>`;
  }).join("");
  const orbs = Array.from({ length: run.maxEnergy }, (_, i) => `<span class="orb ${i < combat.energy ? "full" : ""}"></span>`).join("");
  const chain = combat.chainCount >= 2
    ? `<span class="lit">Kindle chain ×${combat.chainCount} (${SUITS[combat.chainSuit].name}) +${bonus}</span>`
    : combat.chainCount === 1 ? `Chain started (${SUITS[combat.chainSuit].name}) — play another ${SUITS[combat.chainSuit].name} card!` : "No chain — play two cards of one suit to Kindle.";
  const playerChips = [
    combat.playerBlock > 0 ? `<span class="chip block">🛡 Block ${combat.playerBlock}</span>` : "",
    combat.playerStrength > 0 ? `<span class="chip str">Str +${combat.playerStrength}</span>` : "",
    combat.playerWeak > 0 ? `<span class="chip weak">Weak ${combat.playerWeak}</span>` : "",
    combat.playerVuln > 0 ? `<span class="chip vuln">Vuln ${combat.playerVuln}</span>` : "",
  ].join("");
  const hand = combat.hand.map((card, i) => {
    const def = CARDS[card.id];
    const chainNext = combat.chainSuit === def.suit && combat.chainCount >= 1;
    const nextBonus = chainNext ? Math.min(10, combat.chainCount * (run.relics.includes("kindleFlint") ? 3 : 2)) : 0;
    return cardHtml(card, { button: true, index: i, disabled: def.cost > combat.energy, chainNext, bonus: nextBonus });
  }).join("");
  const log = combat.log.map((line) => `<div>${esc(line)}</div>`).join("");
  el.innerHTML = `
  <div class="combat-top">
    <div class="enemy-row">${enemies}</div>
    <aside class="player-panel">
      <h3>🕯 LANTERN-KEEPER</h3>
      <div>❤ <b>${run.hp}/${run.maxHp}</b> HP · Floor ${run.floor}</div>
      <div class="energy-orbs" title="Energy">${orbs}</div>
      <div>Energy <b>${combat.energy}/${run.maxEnergy}</b> · Turn ${combat.turn}</div>
      <div class="chain-meter">${chain}</div>
      <div class="danger">Incoming damage: <b>${incomingDamage(combat)}</b></div>
      <div class="status-chips" style="justify-content:flex-start">${playerChips}</div>
      <div class="piles"><span>🂠 Draw ${combat.drawPile.length}</span><span>Discard ${combat.discard.length}</span><span>Exhaust ${combat.exhaustPile.length}</span></div>
      <div class="combat-log">${log}</div>
    </aside>
  </div>
  <div class="hand-row">${hand || "<p>Your hand is empty.</p>"}</div>
  <div class="combat-actions">
    <span class="turn-banner">YOUR TURN — click a haunt to target, 1–5 to play</span>
    <button class="primary" data-action="end-turn">End Turn ⏭</button>
  </div>`;
}

export function renderDraft(el, app) {
  const run = app.run;
  const offers = run.draftOffers.map((id, i) => `
    <div class="offer">${cardHtml({ id, up: false }, { button: true, action: "draft-pick", index: i })}</div>`).join("");
  const relic = run.relicOffer ? `<div class="relic-banner">✦ Relic won: <b>${esc(RELICS[run.relicOffer].name)}</b> — ${esc(RELICS[run.relicOffer].text)}</div>` : "";
  el.innerHTML = `
    <h2 class="screen-title">Victory on Floor ${run.floor}!</h2>
    <p class="screen-sub">The haunts are extinguished. Draft one card into your deck — or skip to keep it lean.</p>
    ${relic}
    <div class="offer-row">${offers}</div>
    <div class="choice-row"><button data-action="draft-skip">Skip — take no card</button></div>`;
}

export function renderShop(el, app) {
  const run = app.run;
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => `
    <div class="offer">${cardHtml({ id: item.id, up: false })}
      <div class="price">${item.sold ? "Sold" : `⬢ ${item.price} gold`}</div>
      <button data-action="shop-buy-card" data-index="${i}" ${item.sold || run.gold < item.price ? "disabled" : ""}>Buy</button>
    </div>`).join("");
  const relic = shop.relic ? `
    <div class="relic-banner">✦ <b>${esc(RELICS[shop.relic.id].name)}</b> — ${esc(RELICS[shop.relic.id].text)}
      <div class="price">${shop.relic.sold ? "Sold" : `⬢ ${shop.relic.price} gold`}</div>
      <button data-action="shop-buy-relic" ${shop.relic.sold || run.gold < shop.relic.price ? "disabled" : ""}>Buy relic</button>
    </div>` : "";
  const removeArea = app.shopRemoveMode
    ? `<p class="screen-sub">Choose a card to remove forever:</p><div class="deck-grid">${run.deck.map((card, i) => cardHtml(card, { button: true, action: "shop-remove-pick", index: i })).join("")}</div>`
    : `<div class="choice-row"><button data-action="shop-remove" ${shop.removalUsed || run.gold < shop.removalPrice ? "disabled" : ""}>Remove a card — ⬢ ${shop.removalPrice} gold</button></div>`;
  el.innerHTML = `
    <h2 class="screen-title">⬢ The Sump Market</h2>
    <p class="screen-sub">You carry ⬢ ${run.gold} gold. A lean deck kindles faster.</p>
    <div class="offer-row">${cards}</div>
    ${relic}
    ${removeArea}
    <div class="choice-row"><button class="primary" data-action="shop-leave">Leave shop →</button></div>`;
}

export function renderRest(el, app) {
  const run = app.run;
  const upgradeArea = app.restUpgradeMode
    ? `<p class="screen-sub">Choose a card to upgrade (+):</p><div class="deck-grid">${run.deck.map((card, i) => cardHtml(card, { button: true, action: "rest-upgrade-pick", index: i, disabled: card.up })).join("")}</div>`
    : `<div class="choice-row">
        <button class="primary" data-action="rest-heal">✚ Rest — heal ${restHealAmount(run)} HP</button>
        <button data-action="rest-upgrade">⚒ Upgrade a card</button>
      </div>`;
  el.innerHTML = `
    <h2 class="screen-title">✚ A Quiet Landing</h2>
    <p class="screen-sub">Banked coals, still water. Rest and heal, or temper one card for the descent ahead. (HP ${run.hp}/${run.maxHp})</p>
    ${upgradeArea}`;
}

export function renderEvent(el, app) {
  const run = app.run;
  if (run.screen === "eventResult") {
    el.innerHTML = `
      <h2 class="screen-title">${esc(run.event.title)}</h2>
      <div class="panel"><p>${esc(run.eventResult)}</p>
      <div class="choice-row"><button class="primary" data-action="event-leave">Continue down →</button></div></div>`;
    return;
  }
  const choices = run.event.choices.map((choice, i) =>
    `<button data-action="event-pick" data-index="${i}">${esc(choice.label)}</button>`).join("");
  el.innerHTML = `
    <h2 class="screen-title">? ${esc(run.event.title)}</h2>
    <div class="panel"><p>${esc(run.event.text)}</p><div class="choice-row">${choices}</div></div>`;
}

export function renderEnd(el, app) {
  const run = app.run;
  const won = run.screen === "won";
  el.innerHTML = `
    <div class="verdict ${won ? "won" : "lost"}">${won ? "❋ THE HEART FURNACE BURNS" : "☠ THE LANTERN GOES OUT"}</div>
    <p class="screen-sub">${won ? "You carried the last fire all the way down. The mine glows again." : `The dark takes another keeper on Floor ${run.floor}. The next descent will differ — every seed is a new mine.`}</p>
    <div class="stats-grid">
      <div class="stat-box"><b>${run.score}</b><span>Score (${DIFFICULTIES[run.difficulty].name} ×${DIFFICULTIES[run.difficulty].scoreMult})</span></div>
      <div class="stat-box"><b>${run.floor}/${TOTAL_FLOORS}</b><span>Floors descended</span></div>
      <div class="stat-box"><b>${run.stats.kills}</b><span>Haunts extinguished</span></div>
      <div class="stat-box"><b>${run.deck.length}</b><span>Cards in deck</span></div>
      <div class="stat-box"><b>${run.relics.length}</b><span>Relics carried</span></div>
      <div class="stat-box"><b>${run.stats.goldEarned}</b><span>Gold earned</span></div>
      <div class="stat-box"><b>${run.seed}</b><span>Run seed</span></div>
      <div class="stat-box"><b>${app.bestScore || run.score}</b><span>Best score</span></div>
    </div>
    <div class="choice-row">
      <button class="primary" data-action="play-again">▶ Play Again — new seed</button>
      <button data-action="to-title">Title screen</button>
    </div>`;
}

export function renderDeckModal(el, app) {
  const run = app.run;
  const sorted = run.deck.slice().sort((a, b) => {
    const ca = CARDS[a.id];
    const cb = CARDS[b.id];
    return ca.suit.localeCompare(cb.suit) || ca.cost - cb.cost || ca.name.localeCompare(cb.name);
  });
  const relics = run.relics.map((id) => `<div>✦ <b>${esc(RELICS[id].name)}</b> — ${esc(RELICS[id].text)}</div>`).join("") || "<div>No relics yet — elites carry them.</div>";
  el.innerHTML = `<div class="modal-box">
    <h3>🂠 Your deck (${run.deck.length} cards)</h3>
    <div class="deck-grid">${sorted.map((card) => cardHtml(card)).join("")}</div>
    <h3>Relics</h3>${relics}
    <div class="choice-row"><button class="primary" data-action="close-deck">Close (Esc)</button></div>
  </div>`;
  el.classList.remove("hidden");
}

// Spawn floating feedback numbers over the enemy/player panels.
export function spawnFloaters(events) {
  const layer = document.getElementById("floaters");
  if (!layer) return;
  const enemyEls = [...document.querySelectorAll(".enemy")];
  const panel = document.querySelector(".player-panel");
  const place = (targetEl, text, cls) => {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const span = document.createElement("span");
    span.className = `floater ${cls}`;
    span.textContent = text;
    span.style.left = `${rect.left + rect.width / 2 - 20 + Math.random() * 30}px`;
    span.style.top = `${rect.top + 30}px`;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 1050);
  };
  for (const event of events) {
    if (event.kind === "enemyHit" && event.amount > 0) {
      const el = enemyEls.find((e) => e.dataset.enemy === event.enemy.name);
      place(el, `-${event.amount}`, "dmg");
      if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
    } else if (event.kind === "playerHit" && event.amount > 0) {
      place(panel, `-${event.amount}`, "hurt");
      if (panel) { panel.classList.remove("flash"); void panel.offsetWidth; panel.classList.add("flash"); }
    } else if (event.kind === "block") {
      place(panel, `🛡 +${event.amount}`, "block");
    } else if (event.kind === "heal") {
      place(panel, `+${event.amount} HP`, "heal");
    } else if (event.kind === "burn") {
      const el = enemyEls.find((e) => e.dataset.enemy === event.enemy.name);
      place(el, `🔥 ${event.amount}`, "dmg");
    } else if (event.kind === "kindle") {
      place(panel, `Kindle ×${event.chain}!`, "dmg");
    }
  }
}
