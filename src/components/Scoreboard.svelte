<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'

  let { highlight = -1 }: { highlight?: number } = $props()
  const totals = $derived(G.totals(game.state))
</script>

<div class="board">
  {#each game.state.teams as team, i}
    <div class="row" class:hl={i === highlight} style="--team: {teamColor(i)}">
      <span class="dot"></span>
      <span class="name">{team.name}</span>
      <span class="score">{totals[i]}</span>
    </div>
  {/each}
</div>

<style>
  .board {
    display: grid;
    gap: 8px;
  }
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    background: var(--surface);
    border-radius: 12px;
    padding: 12px 14px;
    border: 2px solid transparent;
  }
  .row.hl {
    border-color: var(--team);
  }
  .dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--team);
  }
  .name {
    flex: 1;
    font-weight: 700;
  }
  .score {
    font-weight: 800;
    font-size: 1.3rem;
    font-variant-numeric: tabular-nums;
  }
</style>
