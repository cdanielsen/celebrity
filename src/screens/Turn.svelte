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
    <div class="clock" role="timer" aria-live="off">{secs}</div>
  </header>
  <div class="bar" aria-hidden="true">
    <div style="width: {Math.min(100, (left / total) * 100)}%"></div>
  </div>

  <div class="slip-wrap">
    {#if paused}
      <button class="slip paused" onclick={resume}>
        <span class="big">Paused</span>
        <span class="muted">Tap to resume</span>
      </button>
    {:else}
      <div class="slip" aria-live="polite">
        {#key turn.current}
          <span class="name">{game.slipText(turn.current)}</span>
        {/key}
      </div>
    {/if}
  </div>

  <div class="meta">
    <span>✓ {turn.got.length} this turn</span>
    <span>{s.bowl.length} more in bowl</span>
  </div>

  <div class="buttons">
    <button class="ghost skip" disabled={paused || s.bowl.length === 0} onclick={skip}>Skip</button>
    <button class="got" disabled={paused} onclick={got}>Got it!</button>
  </div>
  <div class="minor">
    <button class="link" disabled={paused || !G.canUndo(s)} onclick={undo}>↶ Undo</button>
    {#if !paused}<button class="link" onclick={pause}>⏸ Pause</button>{/if}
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
    font-weight: 800;
    font-size: 1.3rem;
    color: var(--team);
    margin: 0;
  }
  .small {
    font-size: 0.85rem;
    margin: 2px 0 0;
  }
  .clock {
    font-size: 3.4rem;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    min-width: 2ch;
    text-align: right;
  }
  .urgent .clock {
    color: var(--bad);
    animation: pulse 1s ease-in-out infinite;
  }
  @keyframes pulse {
    50% {
      transform: scale(1.12);
    }
  }
  .bar {
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    margin: 12px 0 0;
    overflow: hidden;
  }
  .bar div {
    height: 100%;
    background: var(--team);
  }
  .urgent .bar div {
    background: var(--bad);
  }
  .slip-wrap {
    flex: 1;
    display: flex;
    align-items: center;
    padding: 20px 0;
  }
  .slip {
    width: 100%;
    min-height: 220px;
    background: #fdf8ec;
    color: #1d1626;
    border-radius: 20px;
    padding: 24px;
    display: grid;
    place-items: center;
    text-align: center;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.35);
    transform: rotate(-1deg);
  }
  .name {
    font-size: clamp(2rem, 9vw, 3.2rem);
    font-weight: 800;
    line-height: 1.1;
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
    transform: none;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
  }
  .big {
    font-size: 2rem;
  }
  .meta {
    display: flex;
    justify-content: space-between;
    color: var(--muted);
    font-size: 0.9rem;
    margin-bottom: 10px;
  }
  .buttons {
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 10px;
  }
  .buttons button {
    min-height: 88px;
    font-size: 1.4rem;
  }
  .got {
    background: var(--good);
    color: #062615;
  }
  .minor {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
  }
</style>
