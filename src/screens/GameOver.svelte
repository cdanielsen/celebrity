<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import Stars from '../components/Stars.svelte'

  let { onnew }: { onnew: () => void } = $props()

  const s = $derived(game.state)
  const totals = $derived(G.totals(s))
  const winners = $derived(G.leaders(s))
  const ranked = $derived(s.teams.map((t, i) => ({ ...t, i })).sort((a, b) => totals[b.i] - totals[a.i]))
</script>

<div class="center head">
  <Stars size={150} />
  <p class="eyebrow final">Final scores</p>
  {#if winners.length === 1}
    <h1 style="--team: {teamColor(winners[0])}" class="winner">{s.teams[winners[0]].name} wins!</h1>
  {:else}
    <h1>It’s a tie!</h1>
    <p class="muted">{winners.map((i) => s.teams[i].name).join(' & ')}</p>
  {/if}
</div>

<table>
  <thead>
    <tr>
      <th><span class="sr-only">Team</span></th>
      {#each G.ROUNDS as r (r.title)}<th>{r.title}</th>{/each}
      <th>Total</th>
    </tr>
  </thead>
  <tbody>
    {#each ranked as team (team.i)}
      <tr style="--team: {teamColor(team.i)}">
        <th scope="row">{team.name}</th>
        {#each s.scores as round, r (r)}<td>{round[team.i]}</td>{/each}
        <td class="total">{totals[team.i]}</td>
      </tr>
    {/each}
  </tbody>
</table>

<div class="spacer"></div>
<div class="actions">
  <button onclick={() => game.apply((st) => G.rematch(st, G.newGameId(Math.random)))}>
    Rematch, same teams
  </button>
  <button class="ghost" onclick={onnew}>New game</button>
</div>

<style>
  .head {
    padding-top: 24px;
  }
  .final {
    color: var(--cyan);
    margin-top: 16px;
  }
  h1 {
    font-size: 4.6rem;
    margin: 8px 0;
    color: var(--title);
    text-shadow: var(--title-shadow);
    word-break: break-word;
  }
  h1.winner {
    color: var(--team);
    text-shadow: 0 0 30px light-dark(transparent, color-mix(in srgb, var(--team) 45%, transparent));
  }
  table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0 8px;
    margin-top: 16px;
    font-variant-numeric: tabular-nums;
  }
  thead th {
    font-size: 0.68rem;
    color: var(--muted);
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  tbody th,
  tbody td {
    background: var(--surface);
    padding: 12px 6px;
    text-align: center;
    font-weight: 600;
  }
  tbody th {
    text-align: left;
    border-radius: 999px 0 0 999px;
    padding-left: 18px;
    color: var(--team);
    font-weight: 800;
  }
  .total {
    font-family: var(--display);
    font-size: 1.9rem;
    line-height: 1;
    border-radius: 0 999px 999px 0;
    padding-right: 14px;
  }
</style>
