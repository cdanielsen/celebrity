// What travels between phones, with no server involved:
//
//  host → guests: a join link. Game details sit after the "#", which browsers never
//                 send to the server, so the static host never sees them.
//  guest → host:  a code holding that player's names, shown as a QR for the host to scan
//                 (or copied as text). It's Base32, so names can't be read at a glance, and
//                 being only capitals and digits it fits QR's compact alphanumeric mode:
//                 a smaller, easier-to-scan code than base64 would give.

import { type GameState, allPlayers, setPlayerNames } from './game'

export interface JoinInfo {
  gameId: string
  namesPerPlayer: number
  teams: { name: string; players: string[] }[]
}

export interface EntryCode {
  gameId: string
  player: string
  names: string[]
}

const JOIN_PREFIX = '#join='
const ENTRY_PREFIX = 'CELEB2:'
/** Earlier format (base64 JSON), still accepted from a guest on a not-yet-updated page. */
const ENTRY_PREFIX_V1 = 'CELEB1:'
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(data: string): string {
  const b64 = data.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

function toBase32(text: string): string {
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of new TextEncoder().encode(text)) {
    value = ((value << 8) | byte) & 0xffff
    bits += 8
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits) out += BASE32[(value << (5 - bits)) & 31]
  return out
}

function fromBase32(data: string): string {
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const ch of data.toUpperCase()) {
    const v = BASE32.indexOf(ch)
    if (v < 0) throw new Error('Not Base32')
    value = ((value << 5) | v) & 0xffff
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes))
}

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')

// ------------------------------------------------------------------ join ---

export function joinUrl(s: GameState, base: string): string {
  const payload = {
    g: s.gameId,
    n: s.settings.namesPerPlayer,
    t: s.teams.map((t) => [t.name, ...t.players]),
  }
  return base + JOIN_PREFIX + toBase64Url(JSON.stringify(payload))
}

export function parseJoin(hash: string): JoinInfo | null {
  if (!hash.startsWith(JOIN_PREFIX)) return null
  try {
    const p = JSON.parse(fromBase64Url(hash.slice(JOIN_PREFIX.length)))
    if (typeof p.g !== 'string' || typeof p.n !== 'number' || !Array.isArray(p.t)) return null
    if (!p.t.every(isStringArray)) return null
    return {
      gameId: p.g,
      namesPerPlayer: p.n,
      teams: p.t.map(([name, ...players]: string[]) => ({ name, players })),
    }
  } catch {
    return null
  }
}

// ----------------------------------------------------------------- entry ---

export function encodeEntry(e: EntryCode): string {
  // One field per line; names and player names can't contain line breaks.
  return ENTRY_PREFIX + toBase32([e.gameId, e.player, ...e.names].join('\n'))
}

export function parseEntry(text: string): EntryCode | null {
  const t = text.trim()
  const prefix = t.slice(0, ENTRY_PREFIX.length).toUpperCase()
  try {
    if (prefix === ENTRY_PREFIX) {
      const [gameId, player, ...names] = fromBase32(t.slice(ENTRY_PREFIX.length)).split('\n')
      if (!gameId || !player) return null
      return { gameId, player, names }
    }
    if (prefix === ENTRY_PREFIX_V1) {
      const p = JSON.parse(fromBase64Url(t.slice(ENTRY_PREFIX_V1.length)))
      if (typeof p.g !== 'string' || typeof p.p !== 'string' || !isStringArray(p.n)) return null
      return { gameId: p.g, player: p.p, names: p.n }
    }
  } catch {
    // Not decodable: fall through.
  }
  return null
}

export type ScanResult =
  | { ok: true; state: GameState; player: string; count: number; replaced: boolean }
  | { ok: false; error: string }

/** Apply a scanned or pasted guest code to the host's game. */
export function applyEntry(s: GameState, text: string): ScanResult {
  const code = parseEntry(text)
  if (!code) return { ok: false, error: 'That isn’t a Celebrity names code.' }
  if (code.gameId !== s.gameId)
    return { ok: false, error: 'That code is from a different game. Scan the new join code and try again.' }
  if (!allPlayers(s).includes(code.player))
    return { ok: false, error: `${code.player} isn’t a player in this game.` }
  const replaced = s.slips.some((x) => x.author === code.player)
  try {
    const state = setPlayerNames(s, code.player, code.names)
    return { ok: true, state, player: code.player, count: code.names.length, replaced }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}
