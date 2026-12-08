<script lang="ts">
  import { game } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import Scoreboard from '../components/Scoreboard.svelte'

  const s = $derived(game.state)
  const round = $derived(G.ROUNDS[s.round])
</script>

<div class="spacer"></div>
<div class="center">
  <p class="eyebrow">Round {s.round + 1} of {G.ROUNDS.length}</p>
  <h1>{round.title}</h1>
  <p class="rule">{round.rule}</p>
  <p class="muted">{s.slips.length} names in the bowl.</p>
</div>

{#if s.round > 0}
  <section class="standings">
    <p class="eyebrow">Standings</p>
    <Scoreboard />
  </section>
{/if}

{#if s.carryMs}
  <p class="carry center">
    {G.currentGiver(s)} emptied the bowl with time left, so they start this round with
    <strong>{Math.round(s.carryMs / 1000)} seconds</strong>.
  </p>
{/if}

<div class="spacer"></div>
<div class="actions">
  <button onclick={() => game.apply(G.toHandoff)}>Let's go</button>
</div>

<style>
  h1 {
    font-size: 3rem;
    margin: 6px 0 10px;
  }
  .rule {
    font-size: 1.25rem;
    margin: 0 auto 8px;
    max-width: 22em;
  }
  .standings {
    margin-top: 28px;
  }
  .standings .eyebrow {
    margin-bottom: 8px;
  }
  .carry {
    margin-top: 20px;
    color: var(--muted);
  }
</style>
