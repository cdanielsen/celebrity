<script lang="ts">
  import { ROUNDS } from '../lib/game'
  import Stars from '../components/Stars.svelte'

  let { onstart }: { onstart: () => void } = $props()
  const numberColors = ['var(--cyan)', 'var(--gold)', 'var(--pink)']
</script>

<header class="hero">
  <Stars />
  <p class="eyebrow tonight">Tonight’s game</p>
  <h1>Celebrity</h1>
  <p class="tagline">Everyone adds names from their own phone. Then you play on one.</p>
</header>

<section class="how">
  <p class="eyebrow">Three rounds, same names</p>
  {#each ROUNDS as round, i (round.title)}
    <div class="pill-row">
      <span class="num" style="color: {numberColors[i]}">{i + 1}</span>
      <span><strong>{round.title}.</strong> <span class="muted">{round.rule}</span></span>
    </div>
  {/each}
  <p class="muted small">
    On your turn, get your team to guess as many names as you can before time runs out. Most names after three
    rounds wins.
  </p>
</section>

<div class="spacer"></div>
<div class="actions">
  <button onclick={onstart}>New game</button>
</div>

<style>
  .hero {
    text-align: center;
    padding: 28px 0 8px;
  }
  .tonight {
    color: var(--cyan);
    margin-top: 18px;
  }
  h1 {
    /* Shrinks on narrow phones and with enlarged text so it never overflows. */
    font-size: min(6rem, 26vw);
    line-height: 0.85;
    color: var(--gold);
    text-shadow: 0 0 30px rgb(255 207 63 / 0.4);
    margin: 8px 0 12px;
  }
  .tagline {
    color: #cfc6ec;
    margin: 0 auto;
    max-width: 22em;
  }
  .how {
    display: grid;
    gap: 10px;
    margin-top: 24px;
  }
  .how .pill-row {
    border-radius: 24px;
    align-items: flex-start;
    line-height: 1.4;
  }
  .num {
    font-family: var(--display);
    font-size: 1.7rem;
    line-height: 1;
    width: 18px;
    flex: none;
  }
  .small {
    font-size: 0.9rem;
    margin: 4px 0 0;
  }
</style>
