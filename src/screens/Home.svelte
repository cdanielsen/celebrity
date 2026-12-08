<script lang="ts">
  import { ROUNDS } from '../lib/game'

  let { onstart }: { onstart: () => void } = $props()
</script>

<header class="hero">
  <div class="bowl" aria-hidden="true">🥣</div>
  <h1>Celebrity</h1>
  <p class="muted">The party game of names. Everyone adds names from their own phone, then you play on one.</p>
</header>

<section class="card how">
  <h2>How to play</h2>
  <ol>
    <li>Split into teams. Everyone scans a code and secretly adds names to the bowl: famous people, characters, anyone the room knows.</li>
    <li>On your turn, get your team to guess as many names as you can before time runs out.</li>
    <li>When the bowl is empty, the same names go back in for the next round, with stricter rules:</li>
  </ol>
  <div class="rounds">
    {#each ROUNDS as round, i}
      <div class="round">
        <span class="num">{i + 1}</span>
        <div>
          <strong>{round.title}</strong>
          <p>{round.rule}</p>
        </div>
      </div>
    {/each}
  </div>
  <p class="muted small">Most names guessed after three rounds wins.</p>
</section>

<div class="spacer"></div>
<div class="actions">
  <button onclick={onstart}>New game</button>
</div>

<style>
  .hero {
    text-align: center;
    padding: 24px 0 8px;
  }
  .bowl {
    font-size: 3.5rem;
  }
  h1 {
    font-size: 2.8rem;
    margin: 4px 0 6px;
  }
  .how h2 {
    margin-top: 0;
  }
  ol {
    padding-left: 1.2rem;
    margin: 0 0 12px;
    line-height: 1.5;
  }
  li + li {
    margin-top: 6px;
  }
  .rounds {
    display: grid;
    gap: 10px;
  }
  .round {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    background: var(--surface-2);
    border-radius: 12px;
    padding: 10px 12px;
  }
  .round p {
    margin: 2px 0 0;
    color: var(--muted);
    font-size: 0.95rem;
  }
  .num {
    flex: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 800;
    display: grid;
    place-items: center;
  }
  .small {
    font-size: 0.9rem;
    margin-bottom: 0;
  }
</style>
