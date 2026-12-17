// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chooseTheme, currentThemeChoice, readStoredTheme, THEME_COLORS, THEME_STORAGE_KEY } from './theme'

const themeColors = () =>
  Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'), (meta) => meta.content)

beforeEach(() => {
  // As in index.html
  document.head.innerHTML = `
    <meta name="theme-color" content="${THEME_COLORS.light}" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="${THEME_COLORS.dark}" media="(prefers-color-scheme: dark)">`
})

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
  delete document.documentElement.dataset.theme
})

describe('theme', () => {
  it('follows the system when nothing is saved', () => {
    expect(readStoredTheme()).toBeNull()
    expect(currentThemeChoice()).toBe('system')
  })

  it('ignores unknown stored values', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia')
    expect(currentThemeChoice()).toBe('system')
  })

  it('falls back to the system when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    expect(currentThemeChoice()).toBe('system')
  })

  it('pins a chosen theme and remembers it', () => {
    chooseTheme('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(currentThemeChoice()).toBe('dark')
    expect(themeColors()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark])
  })

  it('forgets the choice to follow the system again', () => {
    chooseTheme('light')
    chooseTheme('system')
    expect(document.documentElement.dataset.theme).toBeUndefined()
    expect(currentThemeChoice()).toBe('system')
    expect(themeColors()).toEqual([THEME_COLORS.light, THEME_COLORS.dark])
  })

  it('still applies a choice when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    chooseTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
