<script lang="ts">
  import { onMount } from 'svelte'
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import { buzzer, ding, tick } from '../lib/device'

  const s = $derived(game.state)
  const turn = $derived(s.turn!)
  const paused = $derived(turn.endsAt === null)

  let now = $state(Date.now())
  const left = $derived(G.remainingMs(turn, now))
  const secs = $derived(Math.ceil(left / 1000))
  const total = $derived(s.settings.turnSeconds * 1000)
  const RING_R = 40
  const RING_C = 2 * Math.PI * RING_R
  const ringLength = $derived(Math.max(0, Math.min(1, left / total)) * RING_C)
  let lastTick = Infinity

  onMount(() => {
    let raf = 0
    const loop = () => {
      now = Date.now()
      const t = game.state.turn
      if (game.state.phase === 'turn' && t && t.endsAt !== null) {
        const ms = G.remainingMs(t, now)
        const sec = Math.ceil(ms / 1000)
        if (ms <= 0) {
          buzzer()
          game.apply((st) => G.timeUp(st))
          return
        }
        if (sec <= 5 && sec < lastTick) tick()
        lastTick = sec
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    // Leaving the app mid-turn (call, notification) pauses the clock.
    const onHide = () => {
      if (document.visibilityState === 'hidden') game.apply((st) => G.pause(st, Date.now()))
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onHide)
    }
  })

  function got() {
    ding()
    game.apply((st) => G.gotIt(st, Date.now(), Math.random))
  }
  const skip = () => game.apply((st) => G.skip(st, Date.now(), Math.random))
  const undo = () => game.apply(G.undo)
  const pause = () => game.apply((st) => G.pause(st, Date.now()))
  function resume() {
    lastTick = Infinity
    game.apply((st) => G.resume(st, Date.now()))
  }

  // Shrink the name until its longest word fits on one line, so "Schwarzenegger"
  // never splits mid-word. Re-fits when the card resizes (rotation) or fonts load.
  const measure = document.createElement('canvas').getContext('2d')!
  function fitName(node: HTMLElement) {
    const fit = () => {
      const card = node.parentElement!
      const cs = getComputedStyle(card)
      const room = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      node.style.fontSize = ''
      const ns = getComputedStyle(node)
      const size = parseFloat(ns.fontSize)
      const spacing = parseFloat(ns.letterSpacing) || 0
      measure.font = `${ns.fontWeight} ${size}px ${ns.fontFamily}`
      const text = ns.textTransform === 'uppercase' ? node.textContent!.toUpperCase() : node.textContent!
      const widest = Math.max(
        ...text.split(/\s+/).map((w) => measure.measureText(w).width + spacing * w.length),
      )
      if (widest > room) node.style.fontSize = `${Math.max(24, Math.floor((size * room * 0.97) / widest))}px`
    }
    fit()
    document.fonts?.ready.then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(node.parentElement!)
    return { destroy: () => ro.disconnect() }
  }
</script>

<div class="turn" style="--team: {teamColor(turn.team)}" class:urgent={secs <= 5 && !paused}>
  <header>
    <div>
      <h1 class="who">{turn.giver}</h1>
      <p class="muted small">{s.teams[turn.team].name} · Round {s.round + 1}: {G.ROUNDS[s.round].title}</p>
    </div>
    <button class="clock" aria-label={paused ? 'Resume' : 'Pause'} onclick={paused ? resume : pause}>
      <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
        <circle cx="48" cy="48" r={RING_R} class="track" />
        <circle
          cx="48"
          cy="48"
          r={RING_R}
          class="arc"
          stroke-dasharray="{ringLength} {RING_C}"
          transform="rotate(-90 48 48)"
        />
      </svg>
      <span class="secs" role="timer" aria-live="off">{secs}</span>
    </button>
  </header>

  <div class="slip-wrap">
    {#if paused}
      <button class="slip paused" onclick={resume}>
        <span class="big">Paused</span>
        <span class="tap">Tap to resume</span>
      </button>
    {:else}
      <div class="slip">
        <div class="card" aria-live="polite">
          {#key turn.current}
            <span class="name" use:fitName>{game.slipText(turn.current)}</span>
          {/key}
        </div>
      </div>
    {/if}
  </div>

  <div class="meta">
    <span>{turn.got.length} this turn</span>
    <span>{s.bowl.length} more in the bowl</span>
  </div>

  <div class="buttons">
    <button class="ghost skip" disabled={paused || s.bowl.length === 0} onclick={skip}>Skip</button>
    <button class="cyan got" disabled={paused} onclick={got}>Got it!</button>
  </div>
  <div class="minor">
    <button disabled={paused || !G.canUndo(s)} onclick={undo}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
      </svg>
      Undo
    </button>
    <button onclick={paused ? resume : pause}>
      {#if paused}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" class="fill" /></svg>
        Resume
      {:else}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" /></svg>
        Pause
      {/if}
    </button>
  </div>
</div>

<style>
  .turn {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
  }
  .who {
    font-family: var(--display);
    font-size: 2.4rem;
    line-height: 1;
    letter-spacing: 0.04em;
    color: var(--team);
    margin: 0;
  }
  .small {
    font-size: 0.85rem;
    margin: 4px 0 0;
  }
  .clock {
    position: relative;
    width: 96px;
    height: 96px;
    min-height: 0;
    flex: none;
    padding: 0;
    border-radius: 50%;
    background: none;
    box-shadow: none;
  }
  .track,
  .arc {
    fill: none;
    stroke-width: 8;
  }
  .track {
    stroke: var(--surface-2);
  }
  .arc {
    stroke: var(--bulbs);
    stroke-linecap: round;
  }
  .secs {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-family: var(--display);
    font-size: 2.9rem;
    line-height: 1;
    color: var(--gold);
    font-variant-numeric: tabular-nums;
  }
  .urgent .arc {
    stroke: var(--pink);
  }
  .urgent .secs {
    color: var(--pink);
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      transform: scale(1.15);
    }
  }
  .slip-wrap {
    flex: 1;
    display: flex;
    align-items: center;
    padding: 20px 0;
  }
  .slip {
    width: 100%;
    min-height: 250px;
    border-radius: var(--radius);
    border: 6px dotted var(--bulbs);
    padding: 10px;
    box-shadow: 0 0 40px light-dark(rgb(143 84 0 / 0.18), rgb(255 207 63 / 0.25));
    display: flex;
  }
  .card {
    flex: 1;
    border-radius: 18px;
    background: var(--card);
    color: var(--card-ink);
    box-shadow: 0 0 0 1px var(--card-ring);
    display: grid;
    place-items: center;
    text-align: center;
    padding: 20px;
  }
  .name {
    font-family: var(--display);
    font-size: clamp(2.8rem, 14vw, 4.4rem);
    line-height: 0.95;
    letter-spacing: 0.02em;
    /* fitName shrinks long words; breaking one is only a last resort. */
    overflow-wrap: anywhere;
    animation: pop 160ms ease-out;
  }
  @keyframes pop {
    from {
      transform: scale(0.85);
      opacity: 0;
    }
  }
  .slip.paused {
    background: var(--surface);
    color: var(--text);
    border-color: var(--line);
    box-shadow: none;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  .big {
    font-size: 3rem;
  }
  .tap {
    font-family: var(--body);
    font-size: 1rem;
    letter-spacing: 0;
    color: var(--muted);
  }
  .meta {
    display: flex;
    justify-content: space-between;
    color: var(--muted);
    font-size: 0.9rem;
    margin-bottom: 12px;
  }
  .buttons {
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 12px;
  }
  .buttons button {
    min-height: 80px;
    border-radius: 32px;
    font-size: 2rem;
  }
  .buttons .got {
    font-size: 2.3rem;
  }
  /* Secondary controls: quiet icon + label, but still a full 44px to tap. */
  .minor {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
  }
  .minor button {
    min-height: 48px;
    padding: 0 14px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: none;
    border: none;
    box-shadow: none;
    color: var(--muted);
    font-family: var(--body);
    font-size: 1rem;
    font-weight: 700;
    letter-spacing: 0;
    text-transform: none;
  }
  .minor button:disabled {
    background: none;
    opacity: 0.4;
  }
  .minor svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .minor .fill {
    fill: currentColor;
    stroke: none;
  }
  @media (max-height: 640px) {
    .slip {
      min-height: 180px;
    }
    .slip-wrap {
      padding: 12px 0;
    }
  }
  /* Phone on its side (in a browser tab; the installed app stays upright):
     card on the left, clock and buttons on the right, nothing below the fold. */
  @media (orientation: landscape) and (max-height: 520px) {
    :global(main:has(.turn)) {
      max-width: 900px;
      padding-top: calc(env(safe-area-inset-top) + 16px);
      padding-left: max(20px, env(safe-area-inset-left));
      padding-right: max(20px, env(safe-area-inset-right));
    }
    .turn {
      display: grid;
      grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
      grid-template-rows: auto 1fr auto auto auto;
      column-gap: 24px;
    }
    .slip-wrap {
      grid-column: 1;
      grid-row: 1 / -1;
      padding: 0;
    }
    .slip {
      min-height: 0;
      height: 100%;
    }
    header {
      grid-column: 2;
      grid-row: 1;
    }
    .meta {
      grid-column: 2;
      grid-row: 3;
    }
    .buttons {
      grid-column: 2;
      grid-row: 4;
    }
    .buttons button {
      min-height: 64px;
    }
    .minor {
      grid-column: 2;
      grid-row: 5;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .urgent .secs,
    .name {
      animation: none;
    }
  }
</style>
