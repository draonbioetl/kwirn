# What the rules do

Every number here comes from the engine in `kwirn.html`, loaded by `load.js`. Nothing is reimplemented except the exact solver, and `test/engine.test.js` checks that against plain minimax on the engine itself.

## Small boards, solved exactly

Open paper has endless positions, so it can't be solved outright. A **pin board** keeps every rule but only lets dots go on a few fixed pins, and the game ends when they run out. Up to 11 pins can be searched to the end in about a second.

| Pins | Random boards solved | First player wins | Draws | Second player wins |
|---:|---:|---:|---:|---:|
| 5 | 2,803 | 0 | 2,803 | 0 |
| 6 | 4,555 | 0 | 4,555 | 0 |
| 7 | 6,834 | 0 | 6,834 | 0 |
| 8 | 10,018 | 0 | 10,018 | 0 |
| 9 | 2,003 | 0 | 2,003 | 0 |
| 10 | 478 | 0 | 478 | 0 |
| 11 | 105 | 0 | 105 | 0 |

**Every one is a draw with perfect play**, nearly always 0–0. That does not make them dull: on 10 pins, only 58% of legal fifth moves and 56% of seventh moves hold the draw, and the worst cost about two points. (`node study/solve.js 9 1 30`, `node study/rich.js 10`)

This says nothing certain about open paper, which has far more room.

## Does moving first help?

Not that we can measure. With equal bots on open paper, first to 20:

| Bot against itself | Games | First player won |
|---|---:|---:|
| Marlow | 505 | 53.5% |
| Vesper, 0.1 s a move | 97 | 47.4% |
| Oracle, 0.1 s a move | 132 | 46.2% |
| All | 734 | 51.4% (± 3.6) |

No handicap is needed. The "second player needs extra" option stays for players who want one.

## One strategy breaks the game

Closing a loop clears everything inside it and nobody may place there again. Nothing limits its size, and lines along the edge of the sheet can't be crossed. So **a dot in each corner, joined up, takes the whole sheet on your fifth turn**, and the opponent can't stop it.

- As the game stood, this left no legal move and no result. The bots threw an error and the game hung.
- Played as early as possible it gave a 0–0 draw in 200 games out of 200, against Pip and against Marlow. Anyone who would rather not lose can use it.
- Held back until ahead (fence set 1% in from the edge), it beat Marlow 72–31.

Two changes, kept apart:

1. **A missing rule, now filled in.** If there is no room left for a dot, the game ends and the higher score wins; level scores draw. This can only happen where the game used to hang.
2. **An option, off by default:** Custom rules → *Biggest loop: ¼ of the sheet*. With it, "fence when ahead" falls from 72–31 to **5–427** against Marlow. Normal play hardly notices: in 55 Marlow games the largest of 2,491 loops was 24.6% of the sheet.

Turning the option on by default is a decision for the game's owner. It is what this study recommends.

Another idea, drawing nothing but tiny safe triangles, is not a problem: it lost 50–0 to Marlow.

(`node study/arena.js kwirn.html leadfence:0.01 marlow 400 0 0 1`, then add `'{"maxLoop":0.25}'`. `fence:0` and `sliver` are the other two. `node study/loops.js 1 40` measures loop sizes. `CAP=60` sets a time limit in seconds.)

## Faster engine, same moves

The crossing test now looks at blocking lines first and stops early, and the search for the best reply counts crossings before checking legality. Marlow thinks about seven times faster and played exactly the same 549 moves as before in nine seeded games under four rule sets.

## How strong are the bots?

Open paper, first to 20, swapping who starts each game. Vesper and Oracle had 0.1 s a move on a busy machine; the page gives them 0.5 s by default, so they should do at least as well there.

| Match | Games | Result | Stronger side wins |
|---|---:|---:|---:|
| Juno – Pip | 2,000 | 1,892–108 | 95% |
| Marlow – Juno | 1,000 | 908–92 | 91% |
| Vesper – Marlow | 80 | 53–27 | 66% |
| Oracle – Vesper | 55 | 42–13 | 76% |

An earlier run at 0.15 s a move gave Vesper 38–9 over Marlow and Oracle 20–5 over Vesper.

### Against perfect play

On 10-pin boards the solver knows the value of every position, so it can referee. 1,547 games, everyone against everyone. A *mistake* is a move that gives away part of the best possible result. Cells are wins–draws–losses for the bot on the left.

| | Pip | Juno | Marlow | Vesper | Oracle | Mistakes | Points given away per game |
|---|---|---|---|---|---|---:|---:|
| Random | 20–38–47 | 8–57–40 | 0–33–71 | 0–45–59 | 0–21–82 | 23.7% | 1.98 |
| Pip | | 28–44–32 | 0–29–74 | 7–47–49 | 0–20–83 | 22.5% | 1.81 |
| Juno | 32–44–28 | | 0–57–46 | 1–60–41 | 0–39–63 | 17.3% | 1.36 |
| Marlow | 74–29–0 | 46–57–0 | | 2–95–5 | 0–100–2 | 7.2% | 0.47 |
| Vesper | 49–47–7 | 41–60–1 | 5–95–2 | | 0–80–22 | 4.1% | 0.23 |
| Oracle | 83–20–0 | 63–39–0 | 2–100–0 | 22–80–0 | | **0.0%** | **0.00** |

On pins, Oracle is the solver, so it can't be beaten; among its perfect moves it picks the one that leaves you the fewest safe replies. Vesper looks exactly three moves ahead.

On such small boards some neighbours are close. Pip and Juno are nearly level, and Vesper makes fewer mistakes than Marlow but doesn't beat it more often. The five levels are only cleanly spaced on open paper.

(`node study/pin-ladder.js SEED SECONDS`, `node study/arena.js kwirn.html oracle vesper 100 100 100 1`)

## The daily puzzles

`node study/puzzles.js` finds, builds and checks them. You start level or behind, and at each of your two or three turns exactly one legal move still wins. All 364 are proved again by `test/puzzles.test.js`. As a separate check, brute force on the plain engine, without the solver, confirmed that the first move is unique in every one.
