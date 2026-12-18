# ember-duel-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lyuxiang490-design/ember-duel-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lyuxiang490-design/ember-duel-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Ember Duel** — an original offline card duel against Vex, the Ashen Duelist.
Four suits (Ember ▲, Frost ◆, Thorn ♣, Storm ★), a kindle-chain combo system
(play same-suit cards in a row for +1/+1 creatures and stronger spells),
Guard / Swift / Frozen keywords, a readable opponent whose intent is announced
every turn, three difficulties, synthesized sound, and keyboard + mouse play.
No network, no libraries: plain HTML, CSS and ES modules under `game/`.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# or simply open game/index.html in a desktop browser
```

Hand-in check (writes `out/dossier.json` like the grader):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

1. **Play** — spend energy (grows 3 → 8) on creatures and spells. Same-suit
   plays in a row *kindle*: creatures enter +1/+1, spells hit for +1.
2. **Strike** — click a ready creature, then a target. **Guard** creatures
   must be broken first; **Swift** creatures strike the turn they land;
   **Frozen** creatures miss a turn.
3. **Read Vex** — her intent line warns of lethal, Guard breaks and held
   spells. Reduce Vex from 30 HP to 0 before she does the same to you.
   Empty deck? Fatigue bites harder every draw.

Keys: `1`–`8` play a hand card, `Enter` ends the turn, `Esc` cancels.

## Layout

- `game/index.html` — the table, title screen, victory / defeat screens
- `game/src/cards.js` — the 25-card pool and both 24-card decks
- `game/src/state.js` — duel state, energy curve, kindle chain
- `game/src/rules.js` — playing, kindling, spells, attacks, winning
- `game/src/ai.js` — Vex's intent line and turn planner
- `game/src/render.js` — DOM rendering, floaters, target highlighting
- `game/src/audio.js` — synthesized sound effects (no audio files)
- `game/src/main.js` — input, turn flow, ember particles
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
