# Senja Kickoff — five-a-side soccer at dusk

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/arnoldswingtaiger/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/arnoldswingtaiger/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original five-a-side soccer game that plays offline in a desktop browser from static files. Built for the [make.fun "Make the best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

## The game

**Senja FC** (orange) vs **Purnama United** (teal) — two invented clubs, no real teams — in a 3-minute match under a dusk sky. You control the ringed Senja player; the match ends at full time or when a side reaches 3 goals.

- **Move:** WASD or arrow keys · **Sprint:** hold Shift (drains stamina, recharges when you ease off)
- **Pass:** click the mouse to pass toward your aim · **Shoot:** Space or right-click, placed by the mouse
- AI teammates make support runs, the other side presses the ball carrier, goalkeepers track the ball, and a goal sets off a crowd wave, confetti and a cheer.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request: `game/index.html` plus its ES modules under `game/src/`, all art drawn on canvas, all sound synthesised in code.

## Layout

- `game/` — the playable game (`index.html`, `src/` split by job: `config`, `input`, `audio`, `pitch`, `crowd`, `players`, `ball`, `ai`, `match`, `render`, `main`)
- `screenshots/` — four real renders of the game (kick-off, open play, a rising shot, a goal celebration)
- `main.ts` — the Node 22 entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library from the kit, unchanged

## License

MIT — see [LICENSE](LICENSE).
