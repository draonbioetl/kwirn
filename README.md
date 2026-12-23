# Kwirn

A two-player game of dots, lines and crossings. Place a dot, draw a line, and score for every enemy line you cross. Close a loop to armour your lines and net the dots inside.

![The home sheet](docs/home.png)

- `kwirn.html` is the whole game: engine, bots, lessons, a year of daily puzzles and the interface, in one file. It makes no outside requests, so you can open it straight from disk or put it on any static host.
- `kwirn_server.py` serves the page and relays moves for online games against a friend. It uses only Python's standard library.

Run locally: `python kwirn_server.py`, then open http://localhost:8765.

## What's in it

- **Learn by playing**: six short lessons on the real board.
- **Daily puzzle**: at each of your turns exactly one move wins, proved by the exact solver.
- **Five opponents**, on open paper or on 11 pins. On pins, Oracle plays perfectly.
- **Sharing**: replay links that hold the whole game in the address, puzzle results as text, and the finished board as a picture.
- **Keyboard and screen readers**: Tab to the board, arrows and Enter to play, B to hear the position, H for a hint, M to mute.

## Links

`#learn` opens the lessons, `#puzzle` today's puzzle, `#puzzle=12` a particular one, `#g=...` a replay.

## Checks

`node --test test/*.test.js` needs only Node for the rules and puzzles; the tests that click through the page also need Playwright (`npm i playwright`) and are skipped without it. `python3 test/server_test.py` checks the server. What was learned about the rules, and how strong the bots are, is in [study/README.md](study/README.md).

IBM Plex Sans and Bricolage Grotesque are embedded under the SIL Open Font License.
