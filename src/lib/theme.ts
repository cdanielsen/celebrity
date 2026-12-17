/**
 * Light/dark theme. With nothing stored the app follows the phone's setting;
 * an explicit choice is saved and applied as <html data-theme>, which pins
 * color-scheme and so every light-dark() colour in src/app.css.
 *
 * index.html applies the stored theme with an inline script before first
 * paint, using the same storage key and theme colours: keep them in step.
 */
export const THEMES = ['light', 'dark'] as const
export type Theme = (typeof THEMES)[number]

/** What the switch offers: a fixed theme, or the system's. */
export const THEME_CHOICES = ['system', 'light', 'dark'] as const
export type ThemeChoice = (typeof THEME_CHOICES)[number]

export const THEME_STORAGE_KEY = 'celebrity:theme'

/** The page background per theme, for the browser's own UI (theme-color). */
export const THEME_COLORS: Record<Theme, string> = {
  light: '#fbf4e4',
  dark: '#120c2c',
}

const isTheme = (value: unknown): value is Theme => THEMES.includes(value as Theme)

/** The saved theme, or null if none is saved or storage is blocked. */
export function readStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : null
  } catch {
    return null
  }
}

/** The saved choice, or "system" when nothing is saved. */
export const currentThemeChoice = (): ThemeChoice => readStoredTheme() ?? 'system'

/**
 * index.html has a theme-color meta per system scheme. Following the system,
 * each keeps its own scheme's colour; a fixed theme gives both its colour, so
 * the browser's UI matches the page whatever the system says.
 */
function syncThemeColor(choice: ThemeChoice) {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const own: Theme = meta.getAttribute('media')?.includes('dark') ? 'dark' : 'light'
    meta.content = THEME_COLORS[choice === 'system' ? own : choice]
  })
}

/** Shows and saves a theme, or forgets it to follow the system again. */
export function chooseTheme(choice: ThemeChoice) {
  const root = document.documentElement
  syncThemeColor(choice)
  try {
    if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    // Private mode or blocked storage: the choice lasts for this visit only.
  }
  if (choice === 'system') delete root.dataset.theme
  else root.dataset.theme = choice
}
