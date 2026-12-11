# Sudoku OLED PWA

A static Sudoku app for GitHub Pages with a single pure black theme. It adapts the desktop game's layout for touch and keyboard play. Four levels, 48 puzzles, hints, pencil notes, mistake and matching-digit highlights, restart, undo/redo and automatic local saves all work offline after the first successful online load.

The app runs without a framework, backend, account, external fonts or runtime dependencies. It updates the board on input and runs one clock callback per second during active play. Hiding the page pauses and saves the game. The service worker caches the app and puzzles on first load and serves them locally thereafter.

## Publish on GitHub Pages

1. Upload the contents of this folder to the root of your GitHub repository. Put `index.html` and `.nojekyll` alongside the other files.
2. Under **Settings → Pages**, select **Deploy from a branch**, then choose **main** and **/ (root)**. Save.
3. Open the HTTPS project URL shown in Pages settings. Use the browser's install command or **Add to Home Screen**.

All assets and service worker scope are relative, so project URLs such as `https://username.github.io/sudoku/` work as-is.

## Play

Choose a level when you first open the app. Use the number pad or keys **1–9** to enter digits, arrows to move, **N** for notes, **H** for a hint, and **Delete**, **Backspace** or **0** to erase. **Ctrl/Cmd+Z** undoes a move and **Ctrl/Cmd+Shift+Z** or **Ctrl/Cmd+Y** redoes it.

Use **Pause** or **P** to open the pause menu. Space also pauses while the board has focus. **Resume** preserves your entries and time. **Start new** replaces the current game using the selected level. Restart resets the same puzzle after confirmation. A completed puzzle shows elapsed time and hints used.

Progress is stored in the current browser's site data. Clearing that data clears the save and offline cache.

## Local development

From this folder, run `python -m http.server 8080` and open `http://localhost:8080/`. Use localhost or HTTPS to test offline caching. Node.js is only used for project checks and preparing puzzle data.

```sh
npm test
npm run pack-puzzles
```

Run the packer after editing `puzzles.txt`. It checks uniqueness and includes the solved boards in the static bundle. Update the cache version in `sw.js` whenever published assets change. On update, existing tabs finish using the previous version until they are closed.

The puzzles come from the [Sudoku Exchange Puzzle Bank](https://github.com/grantm/sudoku-exchange-puzzle-bank). See `LICENSE.sudoku-exchange.txt` and `puzzles.provenance.json` for the public-domain dedication and source revision.
