# Celebrity

The party game of names (also known as Fishbowl or Salad Bowl), played on **one phone passed around the room**. Installable as an offline PWA.

## How it plays

1. **Setup:** 2 or 3 teams, at least 2 players each. Names per player from 5 to 10 (default 5), turn length from 1 to 3 minutes (default 1 minute).
2. **Fill the bowl:** the phone goes round; each player privately adds their names. Duplicates are caught.
3. **Three rounds** with the same names: **Describe** → **One Word** → **Charades**.
4. On a turn the clue-giver taps **Got it!** or **Skip**, with Undo and Pause. Afterwards a summary lets you take back a mistaken "got it".
5. If the bowl empties mid-turn, the clue-giver keeps their leftover time (5s or more) for the next round.
6. Most names over all three rounds wins.

The game survives a refresh or a locked phone: state is saved to `localStorage`, and a running turn comes back paused. The screen stays awake during a game, and the last 5 seconds tick with sound and vibration where the device supports it.

## Development

```sh
npm install
npm run dev      # dev server
npm test         # engine unit tests (Vitest)
npm run check    # svelte-check + TypeScript
npm run build    # production build + service worker in dist/
```

## Structure

- `src/lib/game.ts`: the whole game as a pure state machine (no DOM, no timers). Covered by `game.test.ts`.
- `src/lib/store.svelte.ts`: Svelte 5 rune store that applies engine transitions and persists them.
- `src/lib/device.ts`: sound, vibration and screen wake lock, all optional.
- `src/screens/`: one component per game phase.
- PWA via `vite-plugin-pwa` (config in `vite.config.ts`); icons in `public/`.
