// Ember Duel — duel state: heroes, hands, boards, energy, and the kindle chain.
import { buildDeck, cardById } from "./cards.js";

export const DIFFICULTIES = {
  spark:   { label: "Spark",   vexHp: 26, vexEnergyBonus: 0, vexSmarts: 0.45 },
  ember:   { label: "Ember",   vexHp: 30, vexEnergyBonus: 0, vexSmarts: 0.85 },
  inferno: { label: "Inferno", vexHp: 34, vexEnergyBonus: 1, vexSmarts: 1.0 },
};

let nextUid = 1;
export function makeInstance(cardId) {
  const def = cardById(cardId);
  return {
    uid: nextUid++,
    id: def.id, name: def.name, suit: def.suit, kind: def.kind,
    cost: def.cost, art: def.art, text: def.text,
    keywords: [...(def.keywords ?? [])],
    effect: def.effect ?? null,
    target: def.target ?? "none",
    atk: def.atk ?? 0, hp: def.hp ?? 0, maxHp: def.hp ?? 0,
    ready: false, frozen: false, justPlayed: false,
  };
}

// Small seeded RNG so screenshot states and tests are reproducible.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeSide(name, hp, deckIds, rng) {
  return {
    name, hp, maxHp: hp,
    deck: shuffle(deckIds, rng).map(makeInstance),
    hand: [], board: [],
    energy: 0, maxEnergy: 0, fatigue: 0,
  };
}

export function createDuel(difficulty = "ember", seed = Date.now() % 2147483647) {
  const rng = seededRng(seed);
  const diff = DIFFICULTIES[difficulty] ?? DIFFICULTIES.ember;
  const state = {
    difficulty, rng, seed,
    turn: 1, active: "player", phase: "title", // title | play | enemy | over
    player: makeSide("player", 30, buildDeck("player"), rng),
    enemy: makeSide("enemy", diff.vexHp, buildDeck("enemy"), rng),
    chainSuit: null, chainCount: 0, bestChain: 0,
    selectedHand: -1, selectedAttacker: null, pendingSpell: -1,
    log: [], stats: { cardsPlayed: 0, damageDealt: 0, creaturesSummoned: 0 },
    winner: null,
  };
  for (let i = 0; i < 5; i++) drawCard(state, "player", true);
  for (let i = 0; i < 5; i++) drawCard(state, "enemy", true);
  return state;
}

export function other(side) { return side === "player" ? "enemy" : "player"; }

export function drawCard(state, side, silent = false) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.hp -= s.fatigue;
    if (!silent) pushLog(state, `${side === "player" ? "You" : "Vex"} take ${s.fatigue} fatigue.`);
    return null;
  }
  const card = s.deck.pop();
  if (s.hand.length < 8) s.hand.push(card);
  else if (!silent) pushLog(state, `${card.name} burns — hand full.`);
  return card;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

// Energy grows by one each round, 3 -> 8. Vex on Inferno starts one ahead.
export function startTurn(state, side) {
  const s = state[side];
  const bonus = side === "enemy" ? DIFFICULTIES[state.difficulty].vexEnergyBonus : 0;
  s.maxEnergy = Math.min(3 + Math.floor((state.turn - 1) / 1), 8) + bonus;
  if (side === "player" && state.turn === 1) s.maxEnergy = 3;
  s.energy = s.maxEnergy;
  state.chainSuit = null;
  state.chainCount = 0;
  for (const m of s.board) {
    if (m.frozen) { m.frozen = false; m.ready = false; m.wasFrozen = true; }
    else { m.ready = true; m.wasFrozen = false; }
    m.justPlayed = false;
  }
  if (!(side === "player" && state.turn === 1)) drawCard(state, side);
}

export function boardDamage(state, side) {
  return state[side].board.reduce((sum, m) => sum + (m.ready && !m.frozen ? m.atk : 0), 0);
}

export function guardsOf(state, side) {
  return state[side].board.filter((m) => m.keywords.includes("guard"));
}
