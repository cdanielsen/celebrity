<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import Scoreboard from '../components/Scoreboard.svelte'

  const s = $derived(game.state)
  const turn = $derived(s.turn!)
  const slips = $derived(G.summarySlips(turn))
  const lastRound = $derived(s.round + 1 >= G.ROUNDS.length)
  const nextTeam = $derived(s.teams[(turn.team + 1) % s.teams.length])
  const cta = $derived(
    s.bowl.length > 0 ? `Pass to ${nextTeam.name}` : lastRound ? 'See final scores' : 'On to the next round',
  )
</script>

<div class="center head" style="--team: {teamColor(turn.team)}">
  <p class="eyebrow">{turn.giver} · {s.teams[turn.team].name}</p>
  <h1>{s.endedBy === 'bowl' ? 'Bowl’s empty!' : 'Time’s up!'}</h1>
  <p class="count"><strong>{turn.got.length}</strong> {turn.got.length === 1 ? 'name' : 'names'} this turn</p>
</div>

{#if slips.length}
  <p class="muted hint">Tap a name to take it back if it wasn’t really guessed.</p>
  <ul class="slips">
    {#each slips as id (id)}
      {@const got = turn.got.includes(id)}
      <li>
        <button class:off={!got} aria-pressed={got} onclick={() => game.apply((st) => G.toggleGot(st, id))}>
          <span class="mark">{got ? '✓' : '↺'}</span>
          <span class="text">{game.slipText(id)}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

{#if s.endedBy === 'bowl' && s.bowl.length === 0 && turn.remainingMs >= G.MIN_CARRY_MS && !lastRound}
  <p class="muted center">
    {turn.giver} keeps going next round with {Math.round(turn.remainingMs / 1000)}s left.
  </p>
{/if}

<section class="scores">
  <Scoreboard highlight={turn.team} />
</section>

<div class="spacer"></div>
<div class="actions">
  <button onclick={() => game.apply((st) => G.finishSummary(st, Math.random))}>{cta}</button>
</div>

<style>
  .head h1 {
    font-size: 2.6rem;
    margin: 6px 0;
    color: var(--team);
  }
  .count {
    margin: 0 0 12px;
    font-size: 1.1rem;
  }
  .hint {
    font-size: 0.9rem;
    margin: 8px 0;
  }
  .slips {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 6px;
  }
  .slips button {
    width: 100%;
    min-height: 48px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    background: var(--surface);
    color: var(--text);
    font-weight: 600;
  }
  .slips button.off {
    opacity: 0.55;
  }
  .slips button.off .text {
    text-decoration: line-through;
  }
  .mark {
    width: 1.5em;
    color: var(--good);
    font-weight: 900;
  }
  .off .mark {
    color: var(--muted);
  }
  .scores {
    margin-top: 20px;
  }
</style>
