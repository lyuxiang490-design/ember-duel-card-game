// Ember Duel — DOM rendering: heroes, boards, hand, chain meter, log, floaters.
import { SUITS } from "./cards.js";
import { vexIntent } from "./ai.js";
import { attackTargets, spellTargets } from "./rules.js";

const $ = (id) => document.getElementById(id);

export function suitBadge(suit) {
  return `<span class="suit-badge suit-${suit}" title="${SUITS[suit].name}">${SUITS[suit].glyph}</span>`;
}

function statsHtml(card) {
  if (card.kind !== "creature") return `<div class="card-stats"><span class="card-kind">SPELL</span><span class="suit-${card.suit}">${SUITS[card.suit].glyph} ${SUITS[card.suit].name.toUpperCase()}</span></div>`;
  const hurt = card.hp < card.maxHp ? ' style="color:#ff5252"' : "";
  return `<div class="card-stats"><span class="stat-atk">${card.atk}<small> ATK</small></span><span class="card-kind">${SUITS[card.suit].name.toUpperCase()}</span><span class="stat-hp"${hurt}>♥ ${card.hp}</span></div>`;
}

function handCardHtml(state, card, index) {
  const affordable = card.cost <= state.player.energy && state.phase === "play";
  const kindleNext = state.chainSuit === card.suit && state.chainCount >= 1;
  const classes = ["hand-card",
    affordable ? "" : "unaffordable",
    state.selectedHand === index || state.pendingSpell === index ? "selected" : "",
    kindleNext && affordable ? "kindle-next" : ""].join(" ");
  return `<article class="${classes}" data-suit="${card.suit}" data-hand-index="${index}"
      style="animation-delay:${index * 70}ms" title="${card.name} — ${SUITS[card.suit].name}">
    <div class="cost-badge"><span>${card.cost}</span></div>${suitBadge(card.suit)}
    <div class="card-name">${card.name}</div>
    <div class="card-art">${card.art}</div>
    <div class="card-text">${card.text}</div>
    ${statsHtml(card)}
    <div class="key-badge">${index + 1}</div>
  </article>`;
}

function minionHtml(state, side, m) {
  const isPlayer = side === "player";
  const ready = isPlayer && state.phase === "play" && m.ready && !m.frozen;
  const classes = ["minion",
    ready ? "ready" : "",
    state.selectedAttacker === m.uid ? "attacker" : "",
    !m.ready && !m.justPlayed ? "spent" : "",
    m.frozen ? "frozen" : "",
    m.keywords.includes("guard") ? "guard" : ""].join(" ");
  return `<article class="${classes}" data-suit="${m.suit}" data-minion-uid="${m.uid}" data-side="${side}"
      title="${m.name} — ${SUITS[m.suit].name}${m.keywords.length ? " · " + m.keywords.join(", ") : ""}">
    ${suitBadge(m.suit)}
    <div class="card-name">${m.name}</div>
    <div class="card-art">${m.art}</div>
    <div class="card-text">${m.text}</div>
    ${statsHtml(m)}
  </article>`;
}

function markTargets(state) {
  // Highlight legal targets for a pending spell or a chosen attacker.
  let targets = [];
  if (state.pendingSpell >= 0) {
    const card = state.player.hand[state.pendingSpell];
    if (card) targets = spellTargets(state, "player", card);
  } else if (state.selectedAttacker != null) {
    targets = attackTargets(state, "player");
  }
  for (const t of targets) {
    if (t.kind === "hero") {
      $(t.side === "enemy" ? "enemy-portrait" : "player-portrait")?.classList.add("targetable");
    } else {
      document.querySelector(`[data-minion-uid="${t.uid}"]`)?.classList.add("targetable");
    }
  }
  return targets.length;
}

export function render(state, message) {
  // Heroes
  $("enemy-hp").textContent = Math.max(0, state.enemy.hp);
  $("player-hp").textContent = Math.max(0, state.player.hp);
  $("enemy-hp-fill").style.width = `${Math.max(0, state.enemy.hp / state.enemy.maxHp * 100)}%`;
  $("player-hp-fill").style.width = `${Math.max(0, state.player.hp / state.player.maxHp * 100)}%`;
  $("enemy-intent").textContent = vexIntent(state);
  $("enemy-deck-count").textContent = state.enemy.deck.length;
  $("player-deck-label").textContent = `DECK ${state.player.deck.length} · TURN ${state.turn}`;
  // Energy pips
  const pips = Array.from({ length: state.player.maxEnergy }, (_, i) =>
    `<span class="pip${i < state.player.energy ? "" : " spent"}"></span>`).join("");
  $("energy").innerHTML = `${pips}<span class="energy-num">${state.player.energy}/${state.player.maxEnergy} ENERGY</span>`;
  // Hands and boards
  $("enemy-hand").innerHTML = state.enemy.hand.map((c, i) =>
    `<div class="card-back" style="animation-delay:${i * 60}ms">♞</div>`).join("");
  $("hand").innerHTML = state.player.hand.map((c, i) => handCardHtml(state, c, i)).join("");
  $("enemy-board").innerHTML = state.enemy.board.length
    ? state.enemy.board.map((m) => minionHtml(state, "enemy", m)).join("")
    : `<div class="row-empty">— Vex's side of the table is empty —</div>`;
  $("player-board").innerHTML = state.player.board.length
    ? state.player.board.map((m) => minionHtml(state, "player", m)).join("")
    : `<div class="row-empty">— summon a creature to hold the line —</div>`;
  // Midline
  const banner = $("turn-banner");
  banner.textContent = state.phase === "over" ? "DUEL OVER"
    : state.phase === "enemy" ? "VEX'S TURN" : `YOUR TURN · ${state.turn}`;
  banner.classList.toggle("enemy-turn", state.phase === "enemy");
  const meter = $("chain-meter");
  meter.classList.toggle("lit", state.chainCount >= 2);
  $("chain-text").textContent = state.chainSuit
    ? `Kindle chain ×${state.chainCount} ${SUITS[state.chainSuit].glyph} ${SUITS[state.chainSuit].name}`
    : "Kindle chain ×0 — match suits to kindle";
  if (message != null) $("message").textContent = message;
  $("end-turn").disabled = state.phase !== "play";
  // Log (last lines, newest at the bottom)
  $("log").innerHTML = state.log.slice(-7).map((line) => `<div>${line}</div>`).join("");
  markTargets(state);
}

export function showFloater(text, anchorEl, kind = "damage") {
  if (!anchorEl) return;
  const stage = $("stage").getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${r.left - stage.left + r.width / 2}px`;
  el.style.top = `${r.top - stage.top + r.height / 2}px`;
  $("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function elementForTarget(target) {
  if (!target) return null;
  if (target.kind === "hero") return $(target.side === "enemy" ? "enemy-portrait" : "player-portrait");
  return document.querySelector(`[data-minion-uid="${target.uid}"]`);
}

export function shakeTarget(target) {
  const el = elementForTarget(target);
  if (!el) return;
  el.classList.remove("hit");
  void el.offsetWidth; // restart the animation
  el.classList.add("hit");
  setTimeout(() => el.classList.remove("hit"), 500);
}
