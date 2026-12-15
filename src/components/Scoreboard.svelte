<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'

  let { highlight = -1 }: { highlight?: number } = $props()
  const totals = $derived(G.totals(game.state))
</script>

<div class="board" style="grid-template-columns: repeat({game.state.teams.length}, minmax(0, 1fr))">
  {#each game.state.teams as team, i (i)}
    <div class="tile" class:hl={i === highlight} style="--team: {teamColor(i)}">
      <span class="name">{team.name}</span>
      <span class="score">{totals[i]}</span>
    </div>
  {/each}
</div>

<style>
  .board {
    display: grid;
    gap: 10px;
  }
  .tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    background: var(--surface);
    border-radius: 24px;
    padding: 12px 8px 10px;
    border: 2px solid transparent;
    min-width: 0;
  }
  .tile.hl {
    border-color: var(--team);
    box-shadow: 0 0 22px color-mix(in srgb, var(--team) 30%, transparent);
  }
  .name {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--team);
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .score {
    font-family: var(--display);
    font-size: 3rem;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
</style>
