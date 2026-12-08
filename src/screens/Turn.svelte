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
</script>

<div class="turn" style="--team: {teamColor(turn.team)}" class:urgent={secs <= 5 && !paused}>
  <header>
    <div>
      <p class="who">{turn.giver}</p>
      <p class="muted small">{s.teams[turn.team].name} · Round {s.round + 1}: {G.ROUNDS[s.round].title}</p>
    </div>
    <div class="clock">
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
    </div>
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
            <span class="name">{game.slipText(turn.current)}</span>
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
    <button class="link" disabled={paused || !G.canUndo(s)} onclick={undo}>Undo</button>
    {#if !paused}<button class="link" onclick={pause}>Pause</button>{/if}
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
    flex: none;
  }
  .track,
  .arc {
    fill: none;
    stroke-width: 8;
  }
  .track {
    stroke: var(--stage-2);
  }
  .arc {
    stroke: var(--gold);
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
    border: 6px dotted var(--gold);
    padding: 10px;
    box-shadow: 0 0 40px rgb(255 207 63 / 0.25);
    display: flex;
  }
  .card {
    flex: 1;
    border-radius: 18px;
    background: var(--bulb);
    color: var(--midnight);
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
    word-break: break-word;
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
    min-height: 88px;
    border-radius: 32px;
    font-size: 2rem;
  }
  .buttons .got {
    font-size: 2.3rem;
  }
  .minor {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
  }
</style>
