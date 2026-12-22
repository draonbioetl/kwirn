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

**Every one is a draw with perfect play**, nearly always 0–0. That does not make them dull: from the fifth move on, only about 60% of legal moves hold the draw on 10 pins, and the worst cost about two points. (`node study/solve.js 9 1 30`, `node study/rich.js 10`)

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
- Held back until ahead (fence set 1% in from the edge), it beat Marlow 149–45 in one run and 72–31 in another.

Two changes, kept apart:

1. **A missing rule, now filled in.** If there is no room left for a dot, the game ends and the higher score wins; level scores draw. This can only happen where the game used to hang.
2. **An option, off by default:** Custom rules → *Biggest loop: ¼ of the sheet*. With it, "fence when ahead" falls from 72–31 to **5–427** against Marlow. Normal play hardly notices: in 55 Marlow games the largest of 2,491 loops was 24.6% of the sheet.

Turning the option on by default is a decision for the game's owner. It is what this study recommends.

Another idea, drawing nothing but tiny safe triangles, is not a problem: it lost 50–0 to Marlow.

(`node study/arena.js kwirn.html leadfence:0.01 marlow 400 0 0 1`, then add `'{"maxLoop":0.25}'`. `fence:0` and `sliver` are the other two. `node study/loops.js 1 40` measures loop sizes. `CAP=60` sets a time limit in seconds.)

## Faster engine, same moves

The crossing test now looks at blocking lines first and stops early, and the search for the best reply counts crossings before checking legality. Marlow thinks about seven times faster and played exactly the same 549 moves as before in nine seeded games under four rule sets.
