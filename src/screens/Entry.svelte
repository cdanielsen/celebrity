<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'

  const s = $derived(game.state)
  const order = $derived(G.entryOrder(s))
  const player = $derived(order[s.entryIndex])
  const teamIndex = $derived(s.teams.findIndex((t) => t.players.includes(player)))

  let revealed = $state(false)
  let names = $state<string[]>([])

  // Reset the form whenever the phone moves to the next player.
  $effect(() => {
    void s.entryIndex
    revealed = false
    names = Array(s.settings.namesPerPlayer).fill('')
  })

  const problem = (i: number) => {
    const v = names[i]?.trim()
    if (!v) return ''
    if (names.some((o, j) => j < i && G.normalize(o) === G.normalize(v))) return 'You already added that one.'
    if (G.isDuplicate(s, v, player)) return 'Someone already picked that. Choose another!'
    return ''
  }
  const complete = $derived(names.every((n, i) => n.trim() && !problem(i)))

  function submit(e: SubmitEvent) {
    e.preventDefault()
    if (!complete) return
    game.apply((st) => G.submitNames(st, names, Math.random))
  }
</script>

<p class="eyebrow">Filling the bowl · {s.entryIndex + 1} of {order.length}</p>
<div class="progress" aria-hidden="true">
  <div style="width: {(s.entryIndex / order.length) * 100}%"></div>
</div>

{#if !revealed}
  <div class="spacer"></div>
  <div class="pass center" style="--team: {teamColor(teamIndex)}">
    <p class="muted">Pass the phone to</p>
    <h1>{player}</h1>
    <p class="team">{s.teams[teamIndex]?.name}</p>
  </div>
  <div class="spacer"></div>
  <div class="actions">
    <button onclick={() => (revealed = true)}>I'm {player}</button>
  </div>
{:else}
  <form onsubmit={submit} autocomplete="off">
    <h2>{player}, add {s.settings.namesPerPlayer} names</h2>
    <p class="muted">
      Famous people, fictional characters, or anyone everyone here will know. Keep it secret!
    </p>
    <div class="fields">
      {#each names as _, i}
        <div>
          <input
            bind:value={names[i]}
            placeholder="Name {i + 1}"
            aria-label="Name {i + 1}"
            aria-invalid={!!problem(i)}
            autocapitalize="words"
            autocorrect="off"
            spellcheck="false"
            enterkeyhint={i === names.length - 1 ? 'done' : 'next'}
          />
          {#if problem(i)}<p class="warn">{problem(i)}</p>{/if}
        </div>
      {/each}
    </div>
    <div class="actions">
      <button type="submit" disabled={!complete}>Into the bowl</button>
    </div>
  </form>
{/if}

<style>
  .progress {
    height: 6px;
    background: var(--surface-2);
    border-radius: 3px;
    margin: 10px 0 20px;
    overflow: hidden;
  }
  .progress div {
    height: 100%;
    background: var(--accent);
    transition: width 300ms ease;
  }
  .pass h1 {
    font-size: 3rem;
    margin: 4px 0;
    word-break: break-word;
  }
  .team {
    color: var(--team);
    font-weight: 800;
    margin: 0;
  }
  h2 {
    margin: 0 0 4px;
  }
  .fields {
    display: grid;
    gap: 10px;
    margin-top: 12px;
  }
  .warn {
    color: var(--bad);
    font-size: 0.9rem;
    margin: 4px 0 0 4px;
  }
  input[aria-invalid='true'] {
    border-color: var(--bad);
  }
</style>
