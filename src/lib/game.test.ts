import { describe, expect, it } from 'vitest'
import {
  type GameState,
  MAX_TEAMS,
  NAMES_PER_PLAYER,
  TURN_SECONDS,
  canUndo,
  currentGiver,
  finishSummary,
  gotIt,
  leaders,
  newGame,
  playerNameProblem,
  pause,
  rematch,
  restore,
  resume,
  setupProblems,
  skip,
  startEntry,
  backToSetup,
  startTurn,
  setPlayerNames,
  startRounds,
  waitingFor,
  summarySlips,
  timeUp,
  toHandoff,
  toggleGot,
  totals,
  undo,
} from './game'

/** Deterministic RNG: always picks index 0 (so draws take the bowl's first slip). */
const first = () => 0

// Setup offers 5–10 names each; the engine accepts any count, so tests use two to stay small.
const fresh = (namesPerPlayer = 2) =>
  newGame(
    [
      { name: 'Red', players: ['Ann', 'Bo'] },
      { name: 'Blue', players: ['Cy', 'Di'] },
    ],
    { namesPerPlayer, turnSeconds: 60 },
  )

function setup(namesPerPlayer = 2): GameState {
  let s = startEntry(fresh(namesPerPlayer), 'game1')
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
  let k = 0
  for (const player of ['Ann', 'Bo', 'Cy', 'Di']) {
    s = setPlayerNames(s, player, names.slice(k, k + namesPerPlayer))
    k += namesPerPlayer
  }
  return startRounds(s, first)
}

const entry = () => startEntry(fresh(), 'game2')

const text = (s: GameState, id: number | null) => s.slips.find((x) => x.id === id)?.text

describe('setup', () => {
  it('goes back to setup and keeps the game, its join code and names entered so far', () => {
    let s = setPlayerNames(setPlayerNames(entry(), 'Ann', ['A', 'B']), 'Cy', ['C', 'D'])
    s = backToSetup(s)
    expect(s.phase).toBe('setup')
    // Rename a team, swap Cy for Ed: Ann's names stay, Cy's go.
    s.teams[0].name = 'Reds'
    s.teams[1].players = ['Ed', 'Di']
    s = startEntry(s, 'other')
    expect(s.gameId).toBe('game2')
    expect(s.slips.map((x) => x.author)).toEqual(['Ann', 'Ann'])
    expect(waitingFor(s)).toEqual(['Bo', 'Ed', 'Di'])
  })

  it('drops names entered under a different names-per-player setting', () => {
    const s = backToSetup(setPlayerNames(entry(), 'Ann', ['A', 'B']))
    s.settings.namesPerPlayer = 3
    expect(startEntry(s, 'other').slips).toEqual([])
  })

  it('flags teams that are too small and duplicate players', () => {
    const s = newGame([
      { name: 'Red', players: ['Ann'] },
      { name: 'Blue', players: ['ann', 'Cy'] },
    ])
    expect(setupProblems(s)).toEqual(['Red needs at least 2 players.', 'Player names must be unique.'])
  })

  it('collects names from every player then starts round 1', () => {
    const s = setup()
    expect(s.phase).toBe('roundIntro')
    expect(s.slips).toHaveLength(8)
    expect(s.bowl).toHaveLength(8)
    expect(s.slips[0]).toMatchObject({ text: 'A', author: 'Ann' })
  })

  it('requires the configured number of different names', () => {
    const s = entry()
    expect(() => setPlayerNames(s, 'Ann', ['only one'])).toThrow()
    expect(() => setPlayerNames(s, 'Ann', ['Cher', ' cher '])).toThrow()
    expect(() => setPlayerNames(s, 'Zed', ['Cher', 'Prince'])).toThrow()
    expect(setPlayerNames(s, 'Ann', ['Cher', 'Prince']).slips).toHaveLength(2)
  })

  it('takes names in any order and waits for everyone before starting', () => {
    let s = entry()
    expect(s.gameId).toBe('game2')
    s = setPlayerNames(s, 'Di', ['A', 'B'])
    s = setPlayerNames(s, 'Ann', ['C', 'D'])
    expect(waitingFor(s)).toEqual(['Bo', 'Cy'])
    expect(startRounds(s, first)).toBe(s)
    s = setPlayerNames(s, 'Cy', ['E', 'F'])
    s = setPlayerNames(s, 'Bo', ['G', 'H'])
    expect(startRounds(s, first).phase).toBe('roundIntro')
  })

  it("replaces a player's names if they enter again", () => {
    let s = setPlayerNames(entry(), 'Ann', ['A', 'B'])
    s = setPlayerNames(s, 'Ann', ['C', 'D'])
    expect(s.slips.map((x) => x.text)).toEqual(['C', 'D'])
  })

  it('keeps duplicate names from different players, like paper slips', () => {
    let s = setPlayerNames(entry(), 'Ann', ['Cher', 'Prince'])
    s = setPlayerNames(s, 'Cy', ['cher', 'Madonna'])
    expect(s.slips).toHaveLength(4)
  })

  it('allows real names but not emoji, symbols or very long names', () => {
    for (const ok of [
      'Ann',
      'Zoë',
      'José',
      'Mary-Kate',
      "O'Brien",
      'O’Brien',
      'Ana María',
      'J.R.',
      'Player 2',
      '李雷',
      'Łukasz',
    ])
      expect(playerNameProblem(ok), ok).toBeNull()
    expect(playerNameProblem('A'.repeat(20))).toBeNull()
    expect(playerNameProblem('A'.repeat(21))).toMatch(/20 characters/)
    expect(playerNameProblem('   ')).toMatch(/Enter a name/)
    for (const bad of ['Ann 🎉', '<b>Bo</b>', 'Cy!', '---', "'Di", 'a@b'])
      expect(playerNameProblem(bad), bad).toMatch(/Use letters/)
  })

  it('limits team names and bowl names to 20 characters', () => {
    const s = newGame([
      { name: 'The Unbelievable Dream Team', players: ['Ann', 'Bo'] },
      { name: 'Blue', players: ['Cy', 'Di'] },
    ])
    expect(setupProblems(s)).toEqual(['Keep team names to 20 characters.'])
    const e = entry()
    expect(() => setPlayerNames(e, 'Ann', ['Arnold Schwarzenegger', 'Cher'])).toThrow(/20 characters/)
    expect(setPlayerNames(e, 'Ann', ['Ruth Bader Ginsburg', 'AC/DC']).slips).toHaveLength(2)
  })

  it('flags bad player names in setup', () => {
    const s = newGame([
      { name: 'Red', players: ['Ann', 'Bo 🎉'] },
      { name: 'Blue', players: ['Cy', 'Di'] },
    ])
    expect(setupProblems(s)).toEqual(['Fix this name: Bo 🎉.'])
  })

  it('offers 2–3 teams, 5–10 names each and 1–3 minute turns', () => {
    expect(MAX_TEAMS).toBe(3)
    expect([NAMES_PER_PLAYER[0], NAMES_PER_PLAYER.at(-1)]).toEqual([5, 10])
    expect([TURN_SECONDS[0], TURN_SECONDS.at(-1)]).toEqual([30, 90])
    expect(newGame().settings).toEqual({ namesPerPlayer: 5, turnSeconds: 60 })
  })
})

describe('turns', () => {
  const ready = () => toHandoff(setup())

  it('starts a turn with a drawn slip and the full timer', () => {
    const s = startTurn(ready(), 1000, first)
    expect(s.phase).toBe('turn')
    expect(s.turn!.endsAt).toBe(61_000)
    expect(s.turn!.current).not.toBeNull()
    expect(s.bowl).toHaveLength(7)
  })

  it('scores a guess and draws the next slip', () => {
    let s = startTurn(ready(), 0, first)
    const firstSlip = s.turn!.current
    s = gotIt(s, 1000, first)
    expect(s.turn!.got).toEqual([firstSlip])
    expect(totals(s)[s.turn!.team]).toBe(1)
    expect(s.bowl).toHaveLength(6)
  })

  it('skips without repeating a skipped slip while others remain', () => {
    let s = startTurn(ready(), 0, first)
    const a = s.turn!.current!
    s = skip(s, 1, first)
    expect(s.turn!.current).not.toBe(a)
    expect(s.bowl).toContain(a)
    // Skip everything else; the draw only falls back to skipped slips at the end.
    const seen = new Set([a, s.turn!.current!])
    for (let i = 0; i < 6; i++) {
      s = skip(s, 2, first)
      seen.add(s.turn!.current!)
    }
    expect(seen.size).toBe(8)
  })

  it('cannot skip the last slip', () => {
    let s = startTurn(ready(), 0, first)
    for (let i = 0; i < 7; i++) s = gotIt(s, 1, first)
    expect(s.bowl).toHaveLength(0)
    expect(skip(s, 2, first)).toBe(s)
  })

  it('undoes a guess and a skip', () => {
    let s = startTurn(ready(), 0, first)
    const a = s.turn!.current!
    s = gotIt(s, 1, first)
    const b = s.turn!.current!
    s = skip(s, 2, first)
    s = undo(s)
    expect(s.turn!.current).toBe(b)
    expect(s.turn!.skipped).toEqual([])
    s = undo(s)
    expect(s.turn!.current).toBe(a)
    expect(s.turn!.got).toEqual([])
    expect(totals(s)).toEqual([0, 0])
    expect(s.bowl).toHaveLength(7)
    expect(canUndo(s)).toBe(false)
  })

  it('pauses and resumes the clock', () => {
    let s = startTurn(ready(), 0, first)
    s = pause(s, 20_000)
    expect(s.turn!.endsAt).toBeNull()
    expect(s.turn!.remainingMs).toBe(40_000)
    expect(gotIt(s, 30_000, first)).toBe(s) // no scoring while paused
    s = resume(s, 100_000)
    expect(s.turn!.endsAt).toBe(140_000)
  })

  it('returns the current slip to the bowl when time is up', () => {
    let s = startTurn(ready(), 0, first)
    s = gotIt(s, 1, first)
    s = timeUp(s)
    expect(s.phase).toBe('summary')
    expect(s.endedBy).toBe('time')
    expect(s.bowl).toHaveLength(7)
  })

  it('treats a late tap after the timer as time up', () => {
    let s = startTurn(ready(), 0, first)
    s = gotIt(s, 60_001, first)
    expect(s.phase).toBe('summary')
    expect(totals(s)).toEqual([0, 0])
  })

  it('passes to the other team and rotates givers', () => {
    let s = ready()
    const team = s.turnTeam
    const giver = currentGiver(s)
    s = finishSummary(timeUp(startTurn(s, 0, first)), first)
    expect(s.phase).toBe('handoff')
    expect(s.turnTeam).toBe(1 - team)
    s = finishSummary(timeUp(startTurn(s, 0, first)), first)
    expect(s.turnTeam).toBe(team)
    expect(currentGiver(s)).not.toBe(giver)
  })
})

describe('summary and rounds', () => {
  const emptyBowl = (at = 10_000) => {
    let s = startTurn(toHandoff(setup()), 0, first)
    for (let i = 0; i < 8; i++) s = gotIt(s, at, first)
    return s
  }

  it('ends the round when the bowl empties and carries leftover time', () => {
    let s = emptyBowl()
    expect(s.phase).toBe('summary')
    expect(s.endedBy).toBe('bowl')
    const team = s.turn!.team
    const giver = s.turn!.giver
    s = finishSummary(s, first)
    expect(s.phase).toBe('roundIntro')
    expect(s.round).toBe(1)
    expect(s.bowl).toHaveLength(8)
    expect(s.carryMs).toBe(50_000)
    expect(s.turnTeam).toBe(team)
    expect(currentGiver(s)).toBe(giver)
    s = startTurn(toHandoff(s), 0, first)
    expect(s.turn!.endsAt).toBe(50_000)
  })

  it('does not carry a sliver of time', () => {
    let s = emptyBowl(58_000)
    const team = s.turn!.team
    s = finishSummary(s, first)
    expect(s.carryMs).toBeNull()
    expect(s.turnTeam).toBe(1 - team)
  })

  it('lets you correct a mistaken guess on the summary', () => {
    let s = emptyBowl()
    const slip = summarySlips(s.turn!)[0]
    s = toggleGot(s, slip)
    expect(totals(s)[s.turn!.team]).toBe(7)
    expect(s.bowl).toEqual([slip])
    // The round is no longer over: play passes to the other team.
    const team = s.turn!.team
    s = finishSummary(s, first)
    expect(s.phase).toBe('handoff')
    expect(s.round).toBe(0)
    expect(s.turnTeam).toBe(1 - team)
    // Toggle back works too.
    let t = emptyBowl()
    t = toggleGot(toggleGot(t, slip), slip)
    expect(totals(t)[t.turn!.team]).toBe(8)
    expect(t.bowl).toEqual([])
  })

  it('plays all three rounds to game over', () => {
    let s = toHandoff(setup())
    for (let round = 0; round < 3; round++) {
      if (s.phase === 'roundIntro') s = toHandoff(s)
      s = startTurn(s, 0, first)
      for (let i = 0; i < 8; i++) s = gotIt(s, 59_000, first)
      s = finishSummary(s, first)
    }
    expect(s.phase).toBe('gameOver')
    expect(totals(s).reduce((a, b) => a + b)).toBe(24)
    expect(leaders(s)).toHaveLength(1)
    expect(text(s, s.slips[0].id)).toBe('A')
  })
})

describe('persistence helpers', () => {
  it('restores a running turn as paused', () => {
    const s = startTurn(toHandoff(setup()), 0, first)
    const r = restore(s, 15_000)
    expect(r.turn!.endsAt).toBeNull()
    expect(r.turn!.remainingMs).toBe(45_000)
  })

  it('snaps an old turn length during setup to the allowed range', () => {
    const old = newGame(undefined, { namesPerPlayer: 5, turnSeconds: 180 })
    expect(restore(old, 0).settings.turnSeconds).toBe(90)
  })

  it('restores an expired turn as time up', () => {
    const s = startTurn(toHandoff(setup()), 0, first)
    expect(restore(s, 120_000).phase).toBe('summary')
  })

  it('rematch keeps teams and settings but clears names', () => {
    const r = rematch(setup(), 'game3')
    expect(r.phase).toBe('entry')
    expect(r.gameId).toBe('game3')
    expect(r.slips).toEqual([])
    expect(r.teams[0].players).toEqual(['Ann', 'Bo'])
  })
})
