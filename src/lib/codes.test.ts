import { describe, expect, it } from 'vitest'
import { applyEntry, encodeEntry, joinUrl, parseEntry, parseJoin } from './codes'
import { newGame, startEntry } from './game'

const game = () =>
  startEntry(
    newGame(
      [
        { name: 'Red Hots', players: ['Ann', 'Bo'] },
        { name: 'Blue', players: ['Cy', 'Zoë'] },
      ],
      { namesPerPlayer: 5, turnSeconds: 60 },
    ),
    'abc123',
  )

const five = ['Beyoncé', 'Batman', 'Dolly Parton', '大谷翔平', 'Gandalf']

describe('join link', () => {
  it('round-trips the game details through the URL fragment', () => {
    const url = joinUrl(game(), 'https://celebrity.example/')
    expect(url.startsWith('https://celebrity.example/#join=')).toBe(true)
    expect(url).not.toContain('Ann') // encoded, not plain text
    expect(parseJoin(url.slice(url.indexOf('#')))).toEqual({
      gameId: 'abc123',
      namesPerPlayer: 5,
      teams: [
        { name: 'Red Hots', players: ['Ann', 'Bo'] },
        { name: 'Blue', players: ['Cy', 'Zoë'] },
      ],
    })
  })

  it('rejects anything else', () => {
    expect(parseJoin('')).toBeNull()
    expect(parseJoin('#join=garbage!!')).toBeNull()
    expect(parseJoin('#other=1')).toBeNull()
  })
})

describe('names code', () => {
  it('round-trips names, including non-Latin text, without showing them in plain text', () => {
    const code = encodeEntry({ gameId: 'abc123', player: 'Zoë', names: five })
    expect(code).not.toContain('Batman')
    expect(parseEntry(code)).toEqual({ gameId: 'abc123', player: 'Zoë', names: five })
  })

  it('reads codes pasted in lower case, and the older base64 format', () => {
    const code = encodeEntry({ gameId: 'abc123', player: 'Zoë', names: five })
    expect(parseEntry(code.toLowerCase())).toEqual({ gameId: 'abc123', player: 'Zoë', names: five })
    const bytes = new TextEncoder().encode(JSON.stringify({ g: 'abc123', p: 'Ann', n: five }))
    const v1 =
      'CELEB1:' +
      btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
    expect(parseEntry(v1)).toEqual({ gameId: 'abc123', player: 'Ann', names: five })
    expect(parseEntry('CELEB2:not!base32')).toBeNull()
  })

  it('uses only QR alphanumeric characters, for a compact code', () => {
    const code = encodeEntry({ gameId: 'abc123', player: 'Zoë', names: five })
    expect(code).toMatch(/^[0-9A-Z $%*+\-./:]+$/)
  })

  it('stays small enough for an easy-to-scan QR with 10 names at the length limit', () => {
    const names = Array.from({ length: 10 }, (_, i) => `Longest Name Here ${i}0`.slice(0, 20))
    expect(encodeEntry({ gameId: 'abc123', player: 'Bartholomew Fitzwill', names }).length).toBeLessThan(400)
  })

  it('adds a scanned player’s names to the host game', () => {
    const r = applyEntry(game(), encodeEntry({ gameId: 'abc123', player: 'Zoë', names: five }))
    expect(r.ok && r.player).toBe('Zoë')
    expect(r.ok && r.state.slips).toHaveLength(5)
    expect(r.ok && r.replaced).toBe(false)
  })

  it('notices when a player re-sends their names', () => {
    const code = encodeEntry({ gameId: 'abc123', player: 'Ann', names: five })
    const first = applyEntry(game(), code)
    if (!first.ok) throw new Error(first.error)
    const again = applyEntry(first.state, code)
    expect(again.ok && again.replaced).toBe(true)
    expect(again.ok && again.state.slips).toHaveLength(5)
  })

  it('explains bad codes', () => {
    const s = game()
    const err = (text: string) => {
      const r = applyEntry(s, text)
      return r.ok ? null : r.error
    }
    expect(err('hello')).toMatch(/isn’t a Celebrity/)
    expect(err(encodeEntry({ gameId: 'old', player: 'Ann', names: five }))).toMatch(/different game/)
    expect(err(encodeEntry({ gameId: 'abc123', player: 'Zed', names: five }))).toMatch(/isn’t a player/)
    expect(err(encodeEntry({ gameId: 'abc123', player: 'Ann', names: ['One'] }))).toMatch(/exactly 5/)
  })
})
