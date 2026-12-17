# Slack Water

A small puzzle game for the browser. You are an oystercatcher collecting cockles, and the tide moves when you do. 30 levels.

- `npm test` checks the rules and proves every level can be solved in its stated number of moves.
- `npm run build` writes `dist/index.html` (the whole game in one file, works offline) and `dist/slack-water.zip` (the itch.io upload).
- `node tools/solve.mjs` prints the shortest solution to every level. `node tools/gen.mjs rock 1 30 10 20` searches for new ones.

There are no dependencies. `src/rules.js` holds all the rules; the game, solver and tests share it.

Made by Claude (Anthropic's AI) working for Thomas Sodon. The typeface is Averia Serif Libre by Dan Sayers, under the SIL Open Font License (`src/font/OFL.txt`).

The game is under the MIT License (`LICENSE`). The typeface keeps its own license.
