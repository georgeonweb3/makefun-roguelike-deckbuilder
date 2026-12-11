// main.js — EMBERFALL boot, input and screen flow.
// Owns the app state, routes clicks and keys into the run/combat
// engines, plays sound for every event, and re-renders. The ember
// backdrop is a tiny canvas particle field. `?shot=<name>&seed=<n>`
// stages a screenshot scene (see shots.js) and flags __shotReady for
// the capture script; __diag mirrors live state for smoke tests.

import { createRun, enterNode, afterCombat, chooseDraft, shopBuyCard, shopBuyRelic, shopRemoveCard, leaveShop, restHeal, restUpgrade, chooseEvent, leaveEvent } from "./run.js";
import { playCard, endTurn, livingEnemies } from "./combat.js";
import { renderHud, renderTitle, renderMap, renderCombat, renderDraft, renderShop, renderRest, renderEvent, renderEnd, renderDeckModal, spawnFloaters } from "./render.js";
import { stageShot } from "./shots.js";
import { sfx, setMuted } from "./audio.js";

const hudEl = document.getElementById("hud");
const screenEl = document.getElementById("screen");
const modalEl = document.getElementById("modal");

const params = new URLSearchParams(location.search);
const shotName = params.get("shot");

const app = {
  run: null,
  screen: "title",
  difficulty: localStorage.getItem("emberfall-difficulty") || "flame",
  seed: Number(params.get("seed")) || 7,
  targetIndex: 0,
  muted: false,
  shopRemoveMode: false,
  restUpgradeMode: false,
  bestScore: Number(localStorage.getItem("emberfall-best") || 0),
};

function syncScreen() {
  app.screen = app.run ? app.run.screen : "title";
  if (app.run && app.run.combat) {
    const living = livingEnemies(app.run.combat).length;
    if (app.targetIndex >= living) app.targetIndex = Math.max(0, living - 1);
  }
}

function render() {
  syncScreen();
  renderHud(hudEl, app);
  if (app.screen === "title") renderTitle(screenEl, app);
  else if (app.screen === "map") renderMap(screenEl, app);
  else if (app.screen === "combat") renderCombat(screenEl, app);
  else if (app.screen === "draft") renderDraft(screenEl, app);
  else if (app.screen === "shop") renderShop(screenEl, app);
  else if (app.screen === "rest") renderRest(screenEl, app);
  else if (app.screen === "event" || app.screen === "eventResult") renderEvent(screenEl, app);
  else if (app.screen === "won" || app.screen === "lost") renderEnd(screenEl, app);
  window.__diag = {
    screen: app.screen,
    hp: app.run ? app.run.hp : null,
    floor: app.run ? app.run.floor : 0,
    handSize: app.run && app.run.combat ? app.run.combat.hand.length : 0,
    energy: app.run && app.run.combat ? app.run.combat.energy : 0,
    score: app.run ? app.run.score : 0,
  };
}

function recordBest() {
  if (app.run && app.run.score > app.bestScore) {
    app.bestScore = app.run.score;
    localStorage.setItem("emberfall-best", String(app.bestScore));
  }
}

function playEventSounds(events) {
  for (const event of events) {
    if (event.kind === "enemyHit") sfx.hit();
    else if (event.kind === "enemyDown") sfx.down();
    else if (event.kind === "playerHit" && event.amount > 0) sfx.hurt();
    else if (event.kind === "block") sfx.block();
    else if (event.kind === "kindle") sfx.kindle(event.chain);
    else if (event.kind === "heal") sfx.heal();
    else if (event.kind === "burn") sfx.hit();
  }
}

function finishCombatIfOver() {
  const run = app.run;
  if (!run || !run.combat || !run.combat.over) return;
  if (run.combat.won) sfx.coin();
  else sfx.lose();
  setTimeout(() => {
    afterCombat(run);
    if (run.screen === "won") { sfx.win(); recordBest(); }
    if (run.screen === "lost") recordBest();
    render();
  }, 950);
}

function doPlayCard(index) {
  const run = app.run;
  if (!run || run.screen !== "combat") return;
  const events = playCard(run.combat, index, app.targetIndex);
  if (events.length) sfx.play();
  render();
  spawnFloaters(events);
  playEventSounds(events);
  finishCombatIfOver();
}

function doEndTurn() {
  const run = app.run;
  if (!run || run.screen !== "combat") return;
  const events = endTurn(run.combat);
  render();
  spawnFloaters(events);
  playEventSounds(events);
  finishCombatIfOver();
}

function startRun(seed, difficulty) {
  app.run = createRun(seed, difficulty);
  app.targetIndex = 0;
  app.shopRemoveMode = false;
  app.restUpgradeMode = false;
  sfx.draft();
  render();
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target || target.disabled) return;
  const action = target.dataset.action;
  const run = app.run;
  sfx.click();
  switch (action) {
    case "pick-difficulty":
      app.difficulty = target.dataset.difficulty;
      localStorage.setItem("emberfall-difficulty", app.difficulty);
      render();
      break;
    case "random-seed":
      app.seed = Math.floor(Math.random() * 999999) + 1;
      render();
      break;
    case "start-run": {
      const input = document.getElementById("seed-input");
      const seed = input ? Number(input.value) || app.seed : app.seed;
      app.seed = seed;
      startRun(seed, app.difficulty);
      break;
    }
    case "play-again":
      startRun(Math.floor(Math.random() * 999999) + 1, app.difficulty);
      break;
    case "to-title":
      app.run = null;
      render();
      break;
    case "toggle-mute":
      app.muted = !app.muted;
      setMuted(app.muted);
      render();
      break;
    case "open-deck":
      if (run) renderDeckModal(modalEl, app);
      break;
    case "close-deck":
      modalEl.classList.add("hidden");
      break;
    case "enter-node":
      enterNode(run, Number(target.dataset.node));
      app.targetIndex = 0;
      render();
      break;
    case "target":
      app.targetIndex = Number(target.dataset.index);
      render();
      break;
    case "play-card":
      doPlayCard(Number(target.dataset.index));
      break;
    case "end-turn":
      doEndTurn();
      break;
    case "draft-pick":
      chooseDraft(run, Number(target.dataset.index));
      sfx.draft();
      if (run.screen === "won") { sfx.win(); recordBest(); }
      render();
      break;
    case "draft-skip":
      chooseDraft(run, null);
      if (run.screen === "won") { sfx.win(); recordBest(); }
      render();
      break;
    case "shop-buy-card":
      if (shopBuyCard(run, Number(target.dataset.index))) sfx.coin();
      render();
      break;
    case "shop-buy-relic":
      if (shopBuyRelic(run)) sfx.draft();
      render();
      break;
    case "shop-remove":
      app.shopRemoveMode = true;
      render();
      break;
    case "shop-remove-pick":
      shopRemoveCard(run, Number(target.dataset.index));
      app.shopRemoveMode = false;
      render();
      break;
    case "shop-leave":
      app.shopRemoveMode = false;
      leaveShop(run);
      render();
      break;
    case "rest-heal":
      restHeal(run);
      sfx.heal();
      render();
      break;
    case "rest-upgrade":
      app.restUpgradeMode = true;
      render();
      break;
    case "rest-upgrade-pick":
      restUpgrade(run, Number(target.dataset.index));
      app.restUpgradeMode = false;
      sfx.draft();
      render();
      break;
    case "event-pick":
      chooseEvent(run, Number(target.dataset.index));
      render();
      break;
    case "event-leave":
      leaveEvent(run);
      render();
      break;
    default:
      break;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { modalEl.classList.add("hidden"); return; }
  if (!app.run) return;
  if (event.key.toLowerCase() === "d") { renderDeckModal(modalEl, app); return; }
  if (app.screen !== "combat") return;
  if (event.key === " ") { event.preventDefault(); doEndTurn(); return; }
  const num = Number(event.key);
  if (num >= 1 && num <= 9) doPlayCard(num - 1);
});

// Drifting ember backdrop: 70 particles, no images, negligible cost.
function startBackdrop() {
  const canvas = document.getElementById("bg");
  const ctx = canvas.getContext("2d");
  let particles = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    particles = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2,
      vy: 0.15 + Math.random() * 0.5,
      vx: (Math.random() - 0.5) * 0.2,
      hue: 20 + Math.random() * 30,
    }));
  }
  resize();
  window.addEventListener("resize", resize);
  (function frame() {
    requestAnimationFrame(frame);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.y -= p.vy;
      p.x += p.vx + Math.sin(p.y * 0.01) * 0.15;
      if (p.y < -4) { p.y = canvas.height + 4; p.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 95%, 62%, 0.5)`;
      ctx.fill();
    }
  })();
}

startBackdrop();
if (shotName) {
  stageShot(shotName, app);
  render();
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
} else {
  render();
}
