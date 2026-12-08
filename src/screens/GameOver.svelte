<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'

  let { onnew }: { onnew: () => void } = $props()

  const s = $derived(game.state)
  const totals = $derived(G.totals(s))
  const winners = $derived(G.leaders(s))
  const ranked = $derived(s.teams.map((t, i) => ({ ...t, i })).sort((a, b) => totals[b.i] - totals[a.i]))
  let showNames = $state(false)
</script>

<div class="center head">
  <div class="trophy" aria-hidden="true">🏆</div>
  {#if winners.length === 1}
    <h1 style="color: {teamColor(winners[0])}">{s.teams[winners[0]].name} wins!</h1>
  {:else}
    <h1>It’s a tie!</h1>
    <p class="muted">{winners.map((i) => s.teams[i].name).join(' & ')}</p>
  {/if}
</div>

<table>
  <thead>
    <tr>
      <th></th>
      {#each G.ROUNDS as r}<th>{r.title}</th>{/each}
      <th>Total</th>
    </tr>
  </thead>
  <tbody>
    {#each ranked as team}
      <tr style="--team: {teamColor(team.i)}">
        <th scope="row">{team.name}</th>
        {#each s.scores as round}<td>{round[team.i]}</td>{/each}
        <td class="total">{totals[team.i]}</td>
      </tr>
    {/each}
  </tbody>
</table>

<button class="link reveal" onclick={() => (showNames = !showNames)}>
  {showNames ? 'Hide' : 'Show'} who wrote what
</button>
{#if showNames}
  <ul class="names">
    {#each s.slips as slip}
      <li><strong>{slip.text}</strong> <span class="muted">({slip.author})</span></li>
    {/each}
  </ul>
{/if}

<div class="spacer"></div>
<div class="actions">
  <button onclick={() => game.apply((st) => G.rematch(st, G.newGameId(Math.random)))}>Rematch, same teams</button>
  <button class="ghost" onclick={onnew}>New game</button>
</div>

<style>
  .head {
    padding-top: 24px;
  }
  .trophy {
    font-size: 4rem;
  }
  h1 {
    font-size: 2.6rem;
    margin: 6px 0;
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0 6px;
    margin-top: 16px;
    font-variant-numeric: tabular-nums;
  }
  thead th {
    font-size: 0.75rem;
    color: var(--muted);
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  tbody th,
  tbody td {
    background: var(--surface);
    padding: 12px 8px;
    text-align: center;
  }
  tbody th {
    text-align: left;
    border-radius: 12px 0 0 12px;
    border-left: 5px solid var(--team);
    padding-left: 12px;
  }
  .total {
    font-weight: 900;
    font-size: 1.2rem;
    border-radius: 0 12px 12px 0;
  }
  .reveal {
    margin: 12px auto 0;
    display: block;
  }
  .names {
    columns: 2;
    padding-left: 1.1rem;
    font-size: 0.95rem;
    line-height: 1.6;
  }
</style>
