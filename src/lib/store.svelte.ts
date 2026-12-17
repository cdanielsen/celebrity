import * as G from './game'

const KEY = 'celebrity:v2'

function load(): G.GameState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as G.GameState
      if (s.version === 2) return G.restore(s, Date.now())
    }
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return G.newGame()
}

class GameStore {
  state = $state<G.GameState>(load())

  /** Apply a pure engine transition and persist the result. */
  apply(fn: (s: G.GameState) => G.GameState) {
    const next = fn($state.snapshot(this.state) as G.GameState)
    this.state = next
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Private mode or quota: the game still works, it just won't survive a reload.
    }
  }

  slipText(id: number | null): string {
    return this.state.slips.find((x) => x.id === id)?.text ?? ''
  }
}

export const game = new GameStore()

// CSS colours, so each follows the theme (see the tokens in app.css).
export const TEAM_COLORS = ['var(--team-1)', 'var(--team-2)', 'var(--team-3)']
export const teamColor = (i: number) => TEAM_COLORS[i % TEAM_COLORS.length]
/** The team's bright colour, for buttons filled with it. */
const TEAM_FILLS = ['var(--pink-fill)', 'var(--cyan-fill)', 'var(--gold-fill)']
export const teamFill = (i: number) => TEAM_FILLS[i % TEAM_FILLS.length]
