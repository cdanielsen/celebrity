# Celebrity

The party game of names (also known as Fishbowl or Salad Bowl). The game runs on **one phone passed around the room**, while everyone adds their names at the same time from their own phones by QR code. No accounts, no backend. Installable as an offline PWA.

## How it plays

1. **Setup:** 2 or 3 teams, at least 2 players each. Names per player from 5 to 10 (default 5), turn length from 1 to 3 minutes (default 1 minute).
2. **Fill the bowl:** the host phone shows a join QR. Players scan it with their camera, pick their name, add their names in the browser, and get a QR of their own for the host to scan. Anyone without a phone types on the host phone instead. Duplicate names across players are kept, like paper slips.
3. **Three rounds** with the same names: **Describe** → **One Word** → **Charades**.
4. On a turn the clue-giver taps **Got it!** or **Skip**, with Undo and Pause. Afterwards a summary lets you take back a mistaken "got it".
5. If the bowl empties mid-turn, the clue-giver keeps their leftover time (5s or more) for the next round.
6. Most names over all three rounds wins.

The game survives a refresh or a locked phone: state is saved to `localStorage`, and a running turn comes back paused. The screen stays awake during a game, and the last 5 seconds tick with sound and vibration where the device supports it.

## How names get from phone to phone without a server

- **Host → guests:** the join QR is a link with the game details (game ID, players, names per player) after the `#`. Browsers never send that part to the server, so the static host never sees it.
- **Guest → host:** each guest's names are encoded (base64 JSON, so not readable at a glance) into a QR that the host scans with the camera, or pasted as text. Codes carry the game ID, so a code from an older game is refused.
- Scanning uses the browser's `BarcodeDetector` where available and falls back to [jsQR](https://github.com/cozmo/jsQR) (iPhone included). QR codes are drawn with [uqr](https://github.com/unjs/uqr).

The camera needs HTTPS (or `localhost`).

## Development

```sh
npm install
npm run dev      # dev server
npm test         # engine unit tests (Vitest)
npm run check    # svelte-check + TypeScript
npm run lint     # ESLint + Prettier check (npm run format fixes most issues)
npm run build    # production build + service worker in dist/
```

Every pull request and push to `main` runs lint, type check, tests and build in
GitHub Actions (`.github/workflows/ci.yml`). Netlify also runs the type check and
tests before each deploy, so a failing build never goes live.

## Structure

- `src/lib/game.ts`: the whole game as a pure state machine (no DOM, no timers). Covered by `game.test.ts`.
- `src/lib/codes.ts`: join links and names codes (`codes.test.ts`).
- `src/lib/scanner.ts`: camera QR scanning.
- `src/lib/store.svelte.ts`: Svelte 5 rune store that applies engine transitions and persists them.
- `src/lib/device.ts`: sound, vibration and screen wake lock, all optional.
- `src/screens/`: one component per game phase, plus `Guest.svelte` for guest phones and `Scanner.svelte`.
- `src/components/`: QR display, names form and scoreboard.
- PWA via `vite-plugin-pwa` (config in `vite.config.ts`); icons in `public/`.
