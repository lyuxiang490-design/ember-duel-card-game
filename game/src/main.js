// Ember Duel — input, turn flow, screens, ember particles, screenshot states.
import { createDuel, makeInstance, pushLog, startTurn } from "./state.js";
import { attack, attackTargets, playCard, spellTargets } from "./rules.js";
import { vexTurn } from "./ai.js";
import { elementForTarget, render, shakeTarget, showFloater } from "./render.js";
import { setSound, sfx, soundOn } from "./audio.js";

const $ = (id) => document.getElementById(id);
let state = createDuel("ember", 20261218);
let busy = false;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function playEvents(events) {
  for (const ev of events) {
    if (ev.type === "damage") {
      showFloater(`-${ev.amount}`, elementForTarget(ev.target), "damage");
      shakeTarget(ev.target);
      sfx.hit();
    } else if (ev.type === "heal" && ev.amount > 0) {
      showFloater(`+${ev.amount}`, elementForTarget(ev.target), "heal");
      sfx.heal();
    } else if (ev.type === "buff") {
      showFloater(`+${ev.amount}/+${ev.amount}`, elementForTarget(ev.target), "buff");
      sfx.kindle();
    } else if (ev.type === "attack") sfx.attack();
    else if (ev.type === "death") sfx.death();
    else if (ev.type === "freeze") { showFloater("FROZEN", elementForTarget(ev.target), "buff"); sfx.freeze(); }
    else if (ev.type === "kindle") sfx.kindle();
    else if (ev.type === "summon") sfx.summon();
    else if (ev.type === "play") sfx.play();
  }
}

function clearSelection() {
  state.selectedHand = -1;
  state.selectedAttacker = null;
  state.pendingSpell = -1;
}

function maybeEnd() {
  if (!state.winner) return false;
  const won = state.winner === "player";
  $("end-screen").classList.remove("hidden");
  $("end-screen").classList.toggle("defeat", !won);
  $("end-glyph").textContent = won ? "▲" : "◆";
  $("end-title").textContent = won ? "VICTORY" : "DEFEAT";
  $("end-line").textContent = won
    ? "The Ashen Court burns bright — and falls. Vex bows to the flame."
    : "The embers gutter out… but every duel teaches the next kindling.";
  $("end-stats").innerHTML = [
    [state.turn, "TURNS"], [state.stats.cardsPlayed, "CARDS PLAYED"],
    [state.stats.damageDealt, "DAMAGE TO VEX"], [`×${Math.max(1, state.bestChain)}`, "BEST KINDLE CHAIN"],
    [Math.max(0, state.player.hp), "YOUR HP LEFT"],
  ].map(([num, label]) => `<div class="stat-box"><div class="stat-num">${num}</div><div class="stat-label">${label}</div></div>`).join("");
  if (won) sfx.win(); else sfx.lose();
  render(state, won ? "Victory — the court is yours." : "Defeat — duel again?");
  return true;
}

function beginDuel(difficulty) {
  state = createDuel(difficulty);
  state.phase = "play";
  startTurn(state, "player");
  pushLog(state, `The duel begins — ${difficulty} difficulty.`);
  pushLog(state, "Kindle: play same-suit cards in a row for bonuses.");
  $("title-screen").classList.add("hidden");
  $("end-screen").classList.add("hidden");
  busy = false;
  sfx.turn();
  render(state, "Your move — play a card, then strike with ready creatures.");
}

async function endPlayerTurn() {
  if (state.phase !== "play" || busy) return;
  clearSelection();
  state.phase = "enemy";
  render(state, "Vex considers the table…");
  await wait(650);
  startTurn(state, "enemy");
  render(state);
  for (const events of vexTurn(state)) {
    playEvents(events);
    render(state);
    if (maybeEnd()) return;
    await wait(780);
  }
  if (maybeEnd()) return;
  state.turn += 1;
  state.phase = "play";
  startTurn(state, "player");
  sfx.turn();
  render(state, `Turn ${state.turn} — energy refilled. Kindle a chain!`);
}

function tryPlayHand(index) {
  if (state.phase !== "play" || busy) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.energy) {
    render(state, `${card.name} costs ${card.cost} — you have ${state.player.energy} energy.`);
    return;
  }
  if (card.kind === "creature" && state.player.board.length >= 5) {
    render(state, "Your board is full (5 creatures). Strike first!");
    return;
  }
  if (card.kind === "spell" && card.target !== "none") {
    const targets = spellTargets(state, "player", card);
    if (targets.length === 0) { render(state, `${card.name} has no valid target.`); return; }
    clearSelection();
    state.pendingSpell = index;
    render(state, `Choose a target for ${card.name} (Esc cancels).`);
    return;
  }
  clearSelection();
  const result = playCard(state, "player", index, null);
  playEvents(result.events);
  if (!maybeEnd()) {
    render(state, result.kindled ? "Kindled! Same suit again for a bigger chain."
      : `${card.name} played. ${state.player.energy} energy left.`);
  }
}

function tryTarget(target) {
  if (state.phase !== "play" || busy) return;
  if (state.pendingSpell >= 0) {
    const index = state.pendingSpell;
    const card = state.player.hand[index];
    const legal = spellTargets(state, "player", card)
      .some((t) => t.kind === target.kind && t.side === target.side && t.uid === target.uid);
    if (!legal) { render(state, "That is not a valid target for this spell."); return; }
    clearSelection();
    const result = playCard(state, "player", index, target);
    playEvents(result.events);
    if (!maybeEnd()) render(state, result.kindled ? "Kindled spell — extra power!" : "Spell cast.");
    return;
  }
  if (state.selectedAttacker != null) {
    const legal = attackTargets(state, "player")
      .some((t) => t.kind === target.kind && t.side === target.side && t.uid === target.uid);
    if (!legal) { render(state, "A Guard blocks that path — break the Guard first."); return; }
    const attacker = state.selectedAttacker;
    clearSelection();
    const result = attack(state, "player", attacker, target);
    playEvents(result.events);
    if (!maybeEnd()) render(state, "Strike landed. Anything else ready?");
  }
}

function onStageClick(event) {
  const handEl = event.target.closest("[data-hand-index]");
  if (handEl) { tryPlayHand(Number(handEl.dataset.handIndex)); return; }
  const minionEl = event.target.closest("[data-minion-uid]");
  if (minionEl) {
    const uid = Number(minionEl.dataset.minionUid);
    const side = minionEl.dataset.side;
    if (state.pendingSpell >= 0 || state.selectedAttacker != null) {
      // Clicking your own ready creature while attacking reselects it instead.
      if (state.selectedAttacker != null && side === "player" && uid !== state.selectedAttacker) {
        const m = state.player.board.find((x) => x.uid === uid);
        if (m?.ready && !m.frozen) {
          state.selectedAttacker = uid;
          render(state, `${m.name} ready — choose its target.`);
          return;
        }
      }
      tryTarget({ kind: "minion", side, uid });
      return;
    }
    if (side === "player" && state.phase === "play") {
      const m = state.player.board.find((x) => x.uid === uid);
      if (m?.frozen) render(state, `${m.name} is frozen this turn.`);
      else if (m?.ready) {
        state.selectedAttacker = uid;
        render(state, `${m.name} (${m.atk} ATK) — click an enemy creature or Vex herself.`);
      } else if (m) render(state, `${m.name} cannot strike yet — it readies next turn.`);
    }
    return;
  }
  if (event.target.closest("#enemy-portrait")) tryTarget({ kind: "hero", side: "enemy" });
  else if (event.target.closest("#player-portrait")) tryTarget({ kind: "hero", side: "player" });
}

function onKey(event) {
  if (!$("title-screen").classList.contains("hidden")) {
    if (event.key === "Enter") beginDuel(document.querySelector("[data-difficulty].chosen")?.dataset.difficulty ?? "ember");
    return;
  }
  if (event.key === "Escape") { clearSelection(); render(state, "Selection cancelled."); }
  else if (event.key === "Enter") endPlayerTurn();
  else if (/^[1-8]$/.test(event.key)) tryPlayHand(Number(event.key) - 1);
}

// ---- ember particle backdrop ----
function startEmbers() {
  const canvas = $("embers");
  const ctx = canvas.getContext("2d");
  let motes = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    motes = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2, vy: 0.25 + Math.random() * 0.7,
      sway: Math.random() * Math.PI * 2, hue: 18 + Math.random() * 26,
    }));
  }
  resize();
  window.addEventListener("resize", resize);
  (function frame(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y -= m.vy;
      m.x += Math.sin(t / 900 + m.sway) * 0.35;
      if (m.y < -6) { m.y = canvas.height + 6; m.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${m.hue}, 95%, 62%, 0.55)`;
      ctx.shadowColor = "rgba(255,140,50,0.8)";
      ctx.shadowBlur = 8;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

// ---- deterministic states for screenshots (?shot=table|title|victory|defeat) ----
function place(side, cardId, patch = {}) {
  const m = makeInstance(cardId);
  Object.assign(m, patch);
  state[side].board.push(m);
  return m;
}
function setupShot(kind) {
  state = createDuel("ember", 20261218);
  state.phase = "play";
  state.turn = 6;
  state.player.hp = 24; state.enemy.hp = 19;
  state.player.maxEnergy = 6; state.player.energy = 5;
  state.enemy.maxEnergy = 6; state.enemy.energy = 0;
  state.player.hand = ["ember-bolt", "gale-dancer", "wild-growth", "phoenix-herald", "second-wind"].map(makeInstance);
  state.enemy.hand = ["ash-hound", "shatter", "elder-treant", "bloom"].map(makeInstance);
  state.player.deck = state.player.deck.slice(0, 13);
  state.enemy.deck = state.enemy.deck.slice(0, 14);
  place("enemy", "elder-treant", { hp: 6, maxHp: 8 });
  place("enemy", "ash-hound", {});
  place("enemy", "frost-archer", { frozen: true });
  place("player", "magma-brute", { atk: 6, hp: 5, maxHp: 5, ready: true });
  place("player", "glacier-knight", { hp: 4, maxHp: 6, ready: false });
  const dancer = place("player", "gale-dancer", { ready: true });
  state.chainSuit = "ember"; state.chainCount = 2; state.bestChain = 3;
  state.stats = { cardsPlayed: 11, damageDealt: 17, creaturesSummoned: 7 };
  state.log = [
    "Vex plays Elder Treant.", "You play Ash Hound — KINDLED ▲.",
    "Magma Brute strikes Elder Treant.", "Frost Archer is frozen solid.",
    "You play Kindling Sprite — KINDLED ▲.",
  ];
  if (kind === "table") {
    state.selectedAttacker = dancer.uid;
    $("title-screen").classList.add("hidden");
    render(state, "Gale Dancer (4 ATK) — the Guard must fall first. Kindle chain ×2!");
  } else if (kind === "title") {
    render(state, "Play a card, then strike.");
  } else {
    $("title-screen").classList.add("hidden");
    state.winner = kind === "victory" ? "player" : "enemy";
    state.phase = "over";
    if (kind === "victory") { state.enemy.hp = 0; state.turn = 9; state.stats.damageDealt = 30; }
    else { state.player.hp = 0; state.turn = 11; }
    maybeEnd();
  }
}

// ---- wire up ----
$("stage").addEventListener("click", onStageClick);
document.addEventListener("keydown", onKey);
$("end-turn").addEventListener("click", endPlayerTurn);
$("restart").addEventListener("click", () => beginDuel(state.difficulty));
$("play-again").addEventListener("click", () => beginDuel(state.difficulty));
$("back-title").addEventListener("click", () => {
  $("end-screen").classList.add("hidden");
  $("title-screen").classList.remove("hidden");
});
$("sound-toggle").addEventListener("click", (event) => {
  setSound(!soundOn());
  event.currentTarget.textContent = soundOn() ? "♪ ON" : "♪ OFF";
});
for (const btn of document.querySelectorAll("[data-difficulty]")) {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-difficulty]").forEach((b) => b.classList.remove("chosen"));
    btn.classList.add("chosen");
    beginDuel(btn.dataset.difficulty);
  });
}

startEmbers();
const shot = new URLSearchParams(location.search).get("shot");
if (shot) document.body.classList.add("shot-mode");
if (shot) setupShot(shot);
else render(state, "Choose a difficulty to begin the duel.");
