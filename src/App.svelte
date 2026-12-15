<script lang="ts">
  import { game } from './lib/store.svelte'
  import * as G from './lib/game'
  import { keepAwake } from './lib/device'
  import Home from './screens/Home.svelte'
  import Setup from './screens/Setup.svelte'
  import Collect from './screens/Collect.svelte'
  import Guest from './screens/Guest.svelte'
  import { parseJoin } from './lib/codes'
  import RoundIntro from './screens/RoundIntro.svelte'
  import Handoff from './screens/Handoff.svelte'
  import Turn from './screens/Turn.svelte'
  import Summary from './screens/Summary.svelte'
  import GameOver from './screens/GameOver.svelte'

  // A guest phone that opened the host's join link sees only the guest screens.
  let join = $state(parseJoin(location.hash))
  window.addEventListener('hashchange', () => (join = parseJoin(location.hash)))
  function leaveGuest() {
    history.replaceState(null, '', location.pathname)
    join = null
  }

  const phase = $derived(game.state.phase)
  // Home is a UI-only screen shown before setup; a game in progress skips it.
  let showHome = $state(game.state.phase === 'setup')
  let menuOpen = $state(false)
  let confirmQuit = $state(false)
  function closeMenu() {
    menuOpen = false
    confirmQuit = false
  }

  // Every change of screen starts at the top, not wherever the last one was scrolled.
  $effect(() => {
    void [phase, showHome, join?.gameId]
    scrollTo(0, 0)
  })

  $effect(() => {
    keepAwake(!join && phase !== 'setup' && phase !== 'gameOver')
  })

  function quit() {
    closeMenu()
    game.apply((s) => G.newGame(undefined, s.settings))
    showHome = true
  }
</script>

<main>
  {#if join}
    {#key join.gameId}
      <Guest {join} onleave={leaveGuest} />
    {/key}
  {:else if phase === 'setup' && showHome}
    <Home
      onstart={() => {
        // A fresh game starts from default teams; only the settings carry over.
        game.apply((s) => G.newGame(undefined, s.settings))
        showHome = false
      }}
    />
  {:else if phase === 'setup'}
    <Setup onback={() => (showHome = true)} />
  {:else}
    {#if phase !== 'turn' && phase !== 'gameOver'}
      <button class="menu-btn" aria-label="Game menu" onclick={() => (menuOpen = true)}>⋯</button>
    {/if}
    {#if phase === 'entry'}
      <Collect />
    {:else if phase === 'roundIntro'}
      <RoundIntro />
    {:else if phase === 'handoff'}
      <Handoff />
    {:else if phase === 'turn'}
      <Turn />
    {:else if phase === 'summary'}
      <Summary />
    {:else if phase === 'gameOver'}
      <GameOver onnew={quit} />
    {/if}
  {/if}

  {#if menuOpen}
    <div class="overlay" role="presentation" onclick={closeMenu}>
      <div
        class="sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Game menu"
        tabindex="-1"
        onclick={(e) => e.stopPropagation()}
        onkeydown={(e) => e.key === 'Escape' && closeMenu()}
      >
        {#if confirmQuit}
          <h2>Quit this game?</h2>
          <p class="muted">The scores and names will be lost.</p>
          <button onclick={closeMenu}>Keep playing</button>
          <button class="ghost quit" onclick={quit}>Yes, quit</button>
        {:else}
          <h2>Game menu</h2>
          <button onclick={closeMenu}>Keep playing</button>
          <button class="ghost quit" onclick={() => (confirmQuit = true)}>Quit this game</button>
        {/if}
      </div>
    </div>
  {/if}
</main>

<style>
  .menu-btn {
    position: fixed;
    top: calc(env(safe-area-inset-top) + 16px);
    right: 8px;
    width: 44px;
    height: 44px;
    min-height: 0;
    padding: 0;
    font-size: 1.6rem;
    line-height: 1;
    background: transparent;
    box-shadow: none;
    font-family: var(--body);
    color: var(--muted);
    z-index: 5;
  }
  .overlay {
    position: fixed;
    inset: 0;
    background: rgb(0 0 0 / 0.6);
    display: flex;
    align-items: flex-end;
    justify-content: center;
    z-index: 10;
  }
  .sheet {
    width: 100%;
    max-width: 480px;
    background: var(--surface);
    border-radius: var(--radius) var(--radius) 0 0;
    padding: 24px 20px calc(24px + env(safe-area-inset-bottom));
    display: grid;
    gap: 12px;
  }
  .sheet h2 {
    margin: 0 0 4px;
    font-size: 2.2rem;
  }
  .sheet p {
    margin: -8px 0 4px;
  }
  .quit {
    color: var(--pink);
    border-color: color-mix(in srgb, var(--pink) 55%, transparent);
  }
</style>
