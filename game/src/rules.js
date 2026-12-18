// Ember Duel — rules: playing cards, kindling, spells, attacks, and winning.
// Every action returns events the renderer turns into floaters, shakes and sounds.
import { drawCard, guardsOf, other, pushLog } from "./state.js";

export function findMinion(state, side, uid) {
  return state[side].board.find((m) => m.uid === uid) ?? null;
}

export function spellTargets(state, side, card) {
  const foe = other(side);
  const minions = (s) => state[s].board.map((m) => ({ kind: "minion", side: s, uid: m.uid }));
  switch (card.target) {
    case "any": return [...minions(foe), ...minions(side),
      { kind: "hero", side: foe }, { kind: "hero", side }];
    case "minion": return [...minions(foe), ...minions(side)];
    case "friendly-minion": return minions(side);
    case "friendly": return [...minions(side), { kind: "hero", side }];
    default: return [];
  }
}

export function attackTargets(state, side) {
  const foe = other(side);
  const guards = guardsOf(state, foe);
  if (guards.length > 0) return guards.map((m) => ({ kind: "minion", side: foe, uid: m.uid }));
  return [...state[foe].board.map((m) => ({ kind: "minion", side: foe, uid: m.uid })),
    { kind: "hero", side: foe }];
}

function damageHero(state, side, amount, events, sourceName) {
  state[side].hp -= amount;
  events.push({ type: "damage", target: { kind: "hero", side }, amount });
  if (side === "enemy") state.stats.damageDealt += amount;
  pushLog(state, `${sourceName} hits ${side === "player" ? "you" : "Vex"} for ${amount}.`);
}

function damageMinion(state, side, minion, amount, events) {
  minion.hp -= amount;
  events.push({ type: "damage", target: { kind: "minion", side, uid: minion.uid }, amount });
}

function healTarget(state, target, amount, events) {
  if (target.kind === "hero") {
    const s = state[target.side];
    const healed = Math.min(amount, s.maxHp - s.hp);
    s.hp += healed;
    events.push({ type: "heal", target, amount: healed });
  } else {
    const m = findMinion(state, target.side, target.uid);
    if (!m) return;
    const healed = Math.min(amount, m.maxHp - m.hp);
    m.hp += healed;
    events.push({ type: "heal", target, amount: healed });
  }
}

export function sweepDead(state, events) {
  for (const side of ["player", "enemy"]) {
    const dead = state[side].board.filter((m) => m.hp <= 0);
    for (const m of dead) {
      events.push({ type: "death", target: { kind: "minion", side, uid: m.uid }, name: m.name });
      pushLog(state, `${m.name} falls.`);
    }
    state[side].board = state[side].board.filter((m) => m.hp > 0);
  }
}

export function checkWinner(state) {
  if (state.enemy.hp <= 0 && state.player.hp > 0) state.winner = "player";
  else if (state.player.hp <= 0) state.winner = "enemy";
  if (state.winner) state.phase = "over";
  return state.winner;
}

// Play hand[handIndex] for `side`. `target` is required for targeted spells.
export function playCard(state, side, handIndex, target = null) {
  const s = state[side];
  const foe = other(side);
  const card = s.hand[handIndex];
  const events = [];
  if (!card || card.cost > s.energy) return { ok: false, events };
  if (card.kind === "creature" && s.board.length >= 5) return { ok: false, events, reason: "board-full" };
  if (card.kind === "spell" && card.target !== "none" && !target) return { ok: false, events, reason: "needs-target" };

  s.energy -= card.cost;
  s.hand.splice(handIndex, 1);
  const kindled = state.chainSuit === card.suit && state.chainCount >= 1;
  state.chainCount = kindled ? state.chainCount + 1 : 1;
  state.chainSuit = card.suit;
  state.bestChain = Math.max(state.bestChain, state.chainCount);
  if (side === "player") state.stats.cardsPlayed += 1;
  const bonus = kindled ? 1 : 0;
  const who = side === "player" ? "You play" : "Vex plays";
  pushLog(state, `${who} ${card.name}${kindled ? " — KINDLED ▲" : ""}.`);
  events.push({ type: kindled ? "kindle" : "play", side, name: card.name });

  if (card.kind === "creature") {
    if (kindled) { card.atk += 1; card.hp += 1; card.maxHp += 1; }
    card.ready = card.keywords.includes("swift");
    card.justPlayed = true;
    s.board.push(card);
    if (side === "player") state.stats.creaturesSummoned += 1;
    events.push({ type: "summon", target: { kind: "minion", side, uid: card.uid }, name: card.name });
  }
  applyEffect(state, side, foe, card, target, bonus, events);
  sweepDead(state, events);
  checkWinner(state);
  return { ok: true, events, kindled };
}

function applyEffect(state, side, foe, card, target, bonus, events) {
  const n = (base) => base + bonus;
  switch (card.effect) {
    case "draw1": drawCard(state, side); break;
    case "draw2": drawCard(state, side); drawCard(state, side); break;
    case "burn-hero2": damageHero(state, foe, n(2), events, card.name); break;
    case "heal-hero5": healTarget(state, { kind: "hero", side }, n(5), events); break;
    case "heal4": if (target) healTarget(state, target, n(4), events); break;
    case "damage3":
      if (target?.kind === "hero") damageHero(state, target.side, n(3), events, card.name);
      else if (target) { const m = findMinion(state, target.side, target.uid); if (m) damageMinion(state, target.side, m, n(3), events); }
      break;
    case "damage4-minion":
      if (target) { const m = findMinion(state, target.side, target.uid); if (m) damageMinion(state, target.side, m, n(4), events); }
      break;
    case "freeze-damage2":
      if (target) { const m = findMinion(state, target.side, target.uid);
        if (m) { damageMinion(state, target.side, m, n(2), events); m.frozen = true; m.ready = false;
          events.push({ type: "freeze", target, name: m.name }); } }
      break;
    case "freeze-random": {
      const pool = state[foe].board.filter((m) => !m.frozen);
      if (pool.length) { const m = pool[Math.floor(state.rng() * pool.length)];
        m.frozen = true; m.ready = false;
        events.push({ type: "freeze", target: { kind: "minion", side: foe, uid: m.uid }, name: m.name });
        pushLog(state, `${m.name} is frozen solid.`); }
      break;
    }
    case "buff2":
      if (target) { const m = findMinion(state, target.side, target.uid);
        if (m) { m.atk += n(2); m.hp += n(2); m.maxHp += n(2);
          events.push({ type: "buff", target, amount: n(2) }); } }
      break;
    case "buff-self-suit": {
      const allies = state[side].board.filter((m) => m.suit === card.suit && m.uid !== card.uid).length;
      const gain = allies + bonus;
      if (gain > 0) { card.atk += gain; card.hp += gain; card.maxHp += gain;
        events.push({ type: "buff", target: { kind: "minion", side, uid: card.uid }, amount: gain }); }
      break;
    }
    case "ping-enemy-board1":
      for (const m of [...state[foe].board]) damageMinion(state, foe, m, n(1), events);
      break;
    case "zap-enemy-board2":
      for (const m of [...state[foe].board]) damageMinion(state, foe, m, n(2), events);
      pushLog(state, `Chain Lightning arcs across ${foe === "player" ? "your" : "Vex's"} board.`);
      break;
    default: break;
  }
}

// Attacker strikes target; creatures trade damage, heroes just take it.
export function attack(state, side, attackerUid, target) {
  const events = [];
  const attacker = findMinion(state, side, attackerUid);
  if (!attacker || !attacker.ready || attacker.frozen) return { ok: false, events };
  const legal = attackTargets(state, side);
  const isLegal = legal.some((t) => t.kind === target.kind && t.side === target.side && t.uid === target.uid);
  if (!isLegal) return { ok: false, events, reason: "guard" };
  attacker.ready = false;
  events.push({ type: "attack", from: { kind: "minion", side, uid: attackerUid }, target });
  if (target.kind === "hero") {
    damageHero(state, target.side, attacker.atk, events, attacker.name);
  } else {
    const defender = findMinion(state, target.side, target.uid);
    if (!defender) return { ok: false, events };
    pushLog(state, `${attacker.name} strikes ${defender.name}.`);
    damageMinion(state, target.side, defender, attacker.atk, events);
    damageMinion(state, side, attacker, defender.atk, events);
  }
  sweepDead(state, events);
  checkWinner(state);
  return { ok: true, events };
}
