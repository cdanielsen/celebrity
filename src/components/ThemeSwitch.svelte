<script lang="ts">
  import { chooseTheme, currentThemeChoice, THEME_CHOICES, type ThemeChoice } from '../lib/theme'

  const LABELS: Record<ThemeChoice, string> = { system: 'Auto', light: 'Light', dark: 'Dark' }
  const TITLES: Record<ThemeChoice, string> = {
    system: 'Auto (match the phone)',
    light: 'Light',
    dark: 'Dark',
  }

  let choice = $state(currentThemeChoice())
  const group = `theme-${Math.random().toString(36).slice(2, 8)}`

  function pick(option: ThemeChoice) {
    chooseTheme(option)
    choice = option
  }
</script>

<!-- Auto, Light or Dark: applies at once and is remembered on this phone. -->
<fieldset class="switch">
  <legend class="sr-only">Theme</legend>
  {#each THEME_CHOICES as option (option)}
    <label class:on={choice === option} title={TITLES[option]}>
      <input
        type="radio"
        name={group}
        value={option}
        checked={choice === option}
        onchange={() => pick(option)}
      />
      {#if option === 'system'}
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />
        </svg>
      {:else if option === 'light'}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
          />
        </svg>
      {:else}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linejoin="round"
        >
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </svg>
      {/if}
      {LABELS[option]}
    </label>
  {/each}
</fieldset>

<style>
  .switch {
    border: 0;
    margin: 0;
    padding: 4px;
    display: flex;
    gap: 2px;
    min-width: 0;
    background: var(--surface-2);
    border-radius: 999px;
  }
  label {
    position: relative;
    flex: 1;
    min-width: 0;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border-radius: 999px;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--muted);
    cursor: pointer;
    user-select: none;
    -webkit-user-select: none;
  }
  label.on {
    background: light-dark(#ffffff, #4a3f86);
    color: var(--text);
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.18);
  }
  label:has(:focus-visible) {
    outline: 3px solid var(--cyan);
    outline-offset: 2px;
  }
  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  svg {
    width: 18px;
    height: 18px;
    flex: none;
  }
</style>
