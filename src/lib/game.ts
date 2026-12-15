// Pure game engine for Celebrity. No DOM, no timers: every function takes the
// current state (plus "now" where time matters) and returns a new state.
// The UI layer owns the clock and persistence.

export const ROUNDS = [
  {
    title: 'Describe',
    rule: 'Say anything except the name itself. No spelling, no "rhymes with".',
  },
  {
    title: 'One Word',
    rule: 'Exactly one word per name. Choose it wisely.',
  },
  {
    title: 'Charades',
    rule: 'No words, no sounds. Act it out.',
  },
] as const

export const MIN_TEAMS = 2
export const MAX_TEAMS = 3
export const MIN_PLAYERS_PER_TEAM = 2
/** Leftover time shorter than this is not carried into the next round. */
export const MIN_CARRY_MS = 5_000

/** Turn lengths offered in setup: 1 to 3 minutes in 30-second steps. */
export const TURN_SECONDS = [30, 45, 60, 75, 90] as const

/** Names each player adds to the bowl: 5 to 10. */
export const NAMES_PER_PLAYER = [5, 6, 7, 8, 9, 10] as const

export interface Settings {
  namesPerPlayer: number
  turnSeconds: number
}

export interface Team {
  name: string
  players: string[]
}

export interface Slip {
  id: number
  text: string
  author: string
}

export interface Turn {
  team: number
  giver: string
  /** Slip currently shown to the clue-giver, or null if none left. */
  current: number | null
  /** Epoch ms when the timer hits zero; null while paused. */
  endsAt: number | null
  /** Remaining ms, authoritative while paused. */
  remainingMs: number
  got: number[]
  /** Slips skipped this turn; avoided when drawing until nothing else is left. */
  skipped: number[]
  history: TurnAction[]
}

type TurnAction = { type: 'got'; slip: number } | { type: 'skip'; slip: number; next: number | null }

export type Phase =
  | 'setup'
  | 'entry' // passing the phone around to collect names
  | 'roundIntro'
  | 'handoff' // "pass to <giver>"
  | 'turn'
  | 'summary' // after a turn: review what was guessed
  | 'gameOver'

export interface GameState {
  version: 2
  /** Random ID for this game, so codes from guest phones can't land in the wrong game. */
  gameId: string
  phase: Phase
  settings: Settings
  teams: Team[]
  /** Names in the bowl. Duplicates across players are allowed, like paper slips. */
  slips: Slip[]
  round: number
  bowl: number[]
  /** scores[round][team] */
  scores: number[][]
  /** Team whose turn is next (or current). */
  turnTeam: number
  /** Per team: index of the next clue-giver in team.players. */
  nextGiver: number[]
  /** Leftover ms when the bowl emptied mid-turn; that giver continues next round. */
  carryMs: number | null
  turn: Turn | null
  /** How the last turn ended, for the summary screen. */
  endedBy: 'time' | 'bowl' | null
}

export type Rng = () => number

export function defaultSettings(): Settings {
  return { namesPerPlayer: 5, turnSeconds: 60 }
}

export function newGame(teams?: Team[], settings?: Settings): GameState {
  return {
    version: 2,
    gameId: '',
    phase: 'setup',
    settings: settings ?? defaultSettings(),
    teams: teams ?? [
      { name: 'Team 1', players: [] },
      { name: 'Team 2', players: [] },
    ],
    slips: [],
    round: 0,
    bowl: [],
    scores: [],
    turnTeam: 0,
    nextGiver: [],
    carryMs: null,
    turn: null,
    endedBy: null,
  }
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const normalize = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase()

// ---------------------------------------------------------------- setup ----

export const MAX_PLAYER_NAME = 20
export const MAX_TEAM_NAME = 20
/** Longest name a player can put in the bowl. Length only: "AC/DC" and "P!nk" are fine. */
export const MAX_SLIP_NAME = 20
// Letters from any language (with their accents), digits, and the punctuation real
// names use. Must start with a letter or digit. Blocks emoji and symbols.
const PLAYER_NAME = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} '’.-]*$/u

export const cleanPlayerName = (name: string) => name.trim().replace(/\s+/g, ' ')

/** Why a player name isn't allowed, or null if it's fine. */
export function playerNameProblem(name: string): string | null {
  const n = cleanPlayerName(name)
  if (!n) return 'Enter a name.'
  if ([...n].length > MAX_PLAYER_NAME) return `Keep names to ${MAX_PLAYER_NAME} characters.`
  if (!PLAYER_NAME.test(n)) return 'Use letters, numbers, spaces, hyphens, apostrophes or periods.'
  return null
}

export function setupProblems(s: GameState): string[] {
  const problems: string[] = []
  if (s.teams.length < MIN_TEAMS) problems.push(`Need at least ${MIN_TEAMS} teams.`)
  s.teams.forEach((t, i) => {
    const label = t.name.trim() || `Team ${i + 1}`
    if ([...t.name.trim()].length > MAX_TEAM_NAME)
      problems.push(`Keep team names to ${MAX_TEAM_NAME} characters.`)
    if (t.players.length < MIN_PLAYERS_PER_TEAM)
      problems.push(`${label} needs at least ${MIN_PLAYERS_PER_TEAM} players.`)
  })
  const all = s.teams.flatMap((t) => t.players.map(normalize))
  if (new Set(all).size !== all.length) problems.push('Player names must be unique.')
  const bad = s.teams.flatMap((t) => t.players).filter((p) => playerNameProblem(p))
  if (bad.length) problems.push(`Fix ${bad.length === 1 ? 'this name' : 'these names'}: ${bad.join(', ')}.`)
  return problems
}

/** Every player, team by team. */
export function allPlayers(s: GameState): string[] {
  return s.teams.flatMap((t) => t.players)
}

/** A short random game ID (letters and digits). */
export function newGameId(rng: Rng): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length: 8 }, () => chars[Math.floor(rng() * chars.length)]).join('')
}

export function startEntry(s: GameState, gameId: string): GameState {
  if (setupProblems(s).length) throw new Error('Setup is incomplete')
  const n = clone(s)
  n.teams = n.teams.map((t, i) => ({
    name: t.name.trim() || `Team ${i + 1}`,
    players: t.players.map((p) => p.trim()),
  }))
  // Coming back from setup keeps the same game, so join links and codes guests
  // already made still work, and keeps names from players who are still in it
  // (as long as the names-per-player setting didn't change).
  n.gameId = s.gameId || gameId
  n.phase = 'entry'
  const players = allPlayers(n)
  const kept = n.slips.filter((x) => players.includes(x.author))
  n.slips = kept.filter((x) => kept.filter((y) => y.author === x.author).length === n.settings.namesPerPlayer)
  return n
}

/** Leave name entry to change teams or settings; names entered so far are kept. */
export function backToSetup(s: GameState): GameState {
  if (s.phase !== 'entry') return s
  return { ...clone(s), phase: 'setup' }
}

/** Trim, collapse spaces and drop one player's repeated names. */
export function cleanNames(names: string[]): string[] {
  const cleaned: string[] = []
  for (const raw of names) {
    const text = raw.trim().replace(/\s+/g, ' ')
    if (text && !cleaned.some((c) => normalize(c) === normalize(text))) cleaned.push(text)
  }
  return cleaned
}

/** Names a player has put in the bowl so far. */
export function namesBy(s: GameState, player: string): Slip[] {
  return s.slips.filter((x) => x.author === player)
}

/** Players who haven't added their names yet. */
export function waitingFor(s: GameState): string[] {
  return allPlayers(s).filter((p) => namesBy(s, p).length === 0)
}

/**
 * Record a player's names, from this phone or scanned from theirs. Doing it again
 * replaces that player's earlier names.
 */
export function setPlayerNames(s: GameState, player: string, names: string[]): GameState {
  if (s.phase !== 'entry') throw new Error('Not collecting names right now')
  if (!allPlayers(s).includes(player)) throw new Error(`${player} isn't in this game`)
  const cleaned = cleanNames(names)
  if (cleaned.length !== s.settings.namesPerPlayer)
    throw new Error(`Enter exactly ${s.settings.namesPerPlayer} different names`)
  if (cleaned.some((x) => [...x].length > MAX_SLIP_NAME))
    throw new Error(`Keep names to ${MAX_SLIP_NAME} characters`)
  const n = clone(s)
  n.slips = n.slips.filter((x) => x.author !== player)
  let id = n.slips.reduce((m, x) => Math.max(m, x.id), -1) + 1
  for (const text of cleaned) n.slips.push({ id: id++, text, author: player })
  return n
}

/** Once everyone has added names, start round 1. */
export function startRounds(s: GameState, rng: Rng): GameState {
  if (s.phase !== 'entry' || waitingFor(s).length) return s
  return startGame(clone(s), rng)
}

function startGame(s: GameState, rng: Rng): GameState {
  s.round = 0
  s.scores = ROUNDS.map(() => s.teams.map(() => 0))
  s.bowl = shuffle(
    s.slips.map((x) => x.id),
    rng,
  )
  s.turnTeam = Math.floor(rng() * s.teams.length)
  s.nextGiver = s.teams.map(() => 0)
  s.carryMs = null
  s.turn = null
  s.endedBy = null
  s.phase = 'roundIntro'
  return s
}

// ----------------------------------------------------------------- turns ---

export function currentGiver(s: GameState): string {
  const team = s.teams[s.turnTeam]
  return team.players[s.nextGiver[s.turnTeam] % team.players.length]
}

/** Time the next turn starts with, in ms. */
export function nextTurnMs(s: GameState): number {
  return s.carryMs ?? s.settings.turnSeconds * 1000
}

export function toHandoff(s: GameState): GameState {
  if (s.phase !== 'roundIntro') return s
  return { ...clone(s), phase: 'handoff' }
}

function draw(bowl: number[], avoid: number[], rng: Rng): number | null {
  const preferred = bowl.filter((id) => !avoid.includes(id))
  const pool = preferred.length ? preferred : bowl
  if (!pool.length) return null
  return pool[Math.floor(rng() * pool.length)]
}

const remove = (list: number[], id: number) => {
  const i = list.indexOf(id)
  if (i >= 0) list.splice(i, 1)
}

export function startTurn(s: GameState, now: number, rng: Rng): GameState {
  if (s.phase !== 'handoff') return s
  const n = clone(s)
  const ms = nextTurnMs(n)
  const current = draw(n.bowl, [], rng)
  if (current !== null) remove(n.bowl, current)
  n.carryMs = null
  n.turn = {
    team: n.turnTeam,
    giver: currentGiver(n),
    current,
    endsAt: now + ms,
    remainingMs: ms,
    got: [],
    skipped: [],
    history: [],
  }
  n.phase = 'turn'
  return n
}

export function remainingMs(turn: Turn, now: number): number {
  return Math.max(0, turn.endsAt === null ? turn.remainingMs : turn.endsAt - now)
}

const running = (s: GameState): s is GameState & { turn: Turn } =>
  s.phase === 'turn' && s.turn !== null && s.turn.endsAt !== null

export function gotIt(s: GameState, now: number, rng: Rng): GameState {
  if (!running(s) || s.turn.current === null) return s
  if (remainingMs(s.turn, now) <= 0) return timeUp(s)
  const n = clone(s) as GameState & { turn: Turn }
  const t = n.turn
  const slip = t.current!
  t.got.push(slip)
  t.history.push({ type: 'got', slip })
  n.scores[n.round][t.team] += 1
  t.current = draw(n.bowl, t.skipped, rng)
  if (t.current !== null) {
    remove(n.bowl, t.current)
    return n
  }
  // Bowl is empty: the round is over. Freeze the clock.
  t.remainingMs = remainingMs(t, now)
  t.endsAt = null
  n.endedBy = 'bowl'
  n.phase = 'summary'
  return n
}

export function skip(s: GameState, now: number, rng: Rng): GameState {
  if (!running(s) || s.turn.current === null || s.bowl.length === 0) return s
  if (remainingMs(s.turn, now) <= 0) return timeUp(s)
  const n = clone(s) as GameState & { turn: Turn }
  const t = n.turn
  const slip = t.current!
  if (!t.skipped.includes(slip)) t.skipped.push(slip)
  const next = draw(n.bowl, t.skipped, rng)!
  remove(n.bowl, next)
  n.bowl.push(slip)
  t.current = next
  t.history.push({ type: 'skip', slip, next })
  return n
}

export function canUndo(s: GameState): boolean {
  return running(s) && s.turn.history.length > 0
}

export function undo(s: GameState): GameState {
  if (!canUndo(s)) return s
  const n = clone(s) as GameState & { turn: Turn }
  const t = n.turn
  const last = t.history.pop()!
  if (t.current !== null) n.bowl.push(t.current)
  if (last.type === 'got') {
    remove(t.got, last.slip)
    n.scores[n.round][t.team] -= 1
  } else {
    // A slip can be skipped more than once in a turn; keep it marked if so.
    if (!t.history.some((h) => h.type === 'skip' && h.slip === last.slip)) remove(t.skipped, last.slip)
  }
  remove(n.bowl, last.slip)
  t.current = last.slip
  return n
}

export function pause(s: GameState, now: number): GameState {
  if (!running(s)) return s
  const n = clone(s) as GameState & { turn: Turn }
  n.turn.remainingMs = remainingMs(n.turn, now)
  n.turn.endsAt = null
  return n
}

export function resume(s: GameState, now: number): GameState {
  if (s.phase !== 'turn' || !s.turn || s.turn.endsAt !== null) return s
  const n = clone(s) as GameState & { turn: Turn }
  n.turn.endsAt = now + n.turn.remainingMs
  return n
}

export function timeUp(s: GameState): GameState {
  if (s.phase !== 'turn' || !s.turn) return s
  const n = clone(s) as GameState & { turn: Turn }
  const t = n.turn
  if (t.current !== null) n.bowl.push(t.current)
  t.current = null
  t.remainingMs = 0
  t.endsAt = null
  n.endedBy = 'time'
  n.phase = 'summary'
  return n
}

/** On the summary screen, flip a slip between guessed and not guessed. */
export function toggleGot(s: GameState, slip: number): GameState {
  if (s.phase !== 'summary' || !s.turn) return s
  const n = clone(s) as GameState & { turn: Turn }
  const t = n.turn
  const wasGot = t.got.includes(slip)
  const guessedThisTurn = t.history.some((h) => h.type === 'got' && h.slip === slip)
  if (!guessedThisTurn) return s
  if (wasGot) {
    remove(t.got, slip)
    n.bowl.push(slip)
    n.scores[n.round][t.team] -= 1
  } else {
    t.got.push(slip)
    remove(n.bowl, slip)
    n.scores[n.round][t.team] += 1
  }
  return n
}

/** Slips that were guessed at some point this turn (for the summary list). */
export function summarySlips(turn: Turn): number[] {
  const seen: number[] = []
  for (const h of turn.history) if (h.type === 'got' && !seen.includes(h.slip)) seen.push(h.slip)
  return seen
}

export function finishSummary(s: GameState, rng: Rng): GameState {
  if (s.phase !== 'summary' || !s.turn) return s
  const n = clone(s)
  const t = n.turn!
  const advance = () => {
    n.nextGiver[t.team] += 1
    n.turnTeam = (t.team + 1) % n.teams.length
  }

  if (n.bowl.length > 0) {
    // Round continues (the turn ran out, or a guess was undone on the summary).
    advance()
    n.carryMs = null
    n.phase = 'handoff'
  } else if (n.round + 1 >= ROUNDS.length) {
    n.phase = 'gameOver'
  } else {
    // Round over. Same giver keeps going with leftover time, if worthwhile.
    const left = t.remainingMs
    if (left >= MIN_CARRY_MS) {
      n.carryMs = left
      n.turnTeam = t.team
    } else {
      n.carryMs = null
      advance()
    }
    n.round += 1
    n.bowl = shuffle(
      n.slips.map((x) => x.id),
      rng,
    )
    n.phase = 'roundIntro'
  }
  n.turn = null
  n.endedBy = null
  return n
}

// --------------------------------------------------------------- scoring ---

export function totals(s: GameState): number[] {
  return s.teams.map((_, i) => s.scores.reduce((sum, r) => sum + (r[i] ?? 0), 0))
}

/** Indices of the leading team(s); more than one means a tie. */
export function leaders(s: GameState): number[] {
  const t = totals(s)
  const best = Math.max(...t)
  return t.flatMap((v, i) => (v === best ? [i] : []))
}

/** Restart with the same teams and settings: new names, fresh scores. */
export function rematch(s: GameState, gameId: string): GameState {
  return startEntry(newGame(clone(s.teams), clone(s.settings)), gameId)
}

/** Bring a restored game to a safe state: a running turn comes back paused. */
export function restore(s: GameState, now: number): GameState {
  if (s.phase === 'setup' && !(TURN_SECONDS as readonly number[]).includes(s.settings.turnSeconds)) {
    // Set up in an older version with longer turns: snap to the nearest allowed length.
    // A game already under way keeps the length it started with.
    const nearest = TURN_SECONDS.reduce((a, b) =>
      Math.abs(b - s.settings.turnSeconds) < Math.abs(a - s.settings.turnSeconds) ? b : a,
    )
    s = { ...s, settings: { ...s.settings, turnSeconds: nearest } }
  }
  if (s.phase === 'turn' && s.turn && s.turn.endsAt !== null) {
    const p = pause(s, now)
    return remainingMs(p.turn!, now) <= 0 ? timeUp(p) : p
  }
  return s
}
