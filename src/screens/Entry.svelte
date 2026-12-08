<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'

  const s = $derived(game.state)
  const order = $derived(G.entryOrder(s))
  const player = $derived(order[s.entryIndex])
  const teamIndex = $derived(s.teams.findIndex((t) => t.players.includes(player)))

  let revealed = $state(false)
  let names = $state<string[]>([])
  let draft = $state('')
  let input = $state<HTMLInputElement>()

  // Reset whenever the phone moves to the next player.
  $effect(() => {
    void s.entryIndex
    revealed = false
    names = []
    draft = ''
  })

  const problem = $derived.by(() => {
    const v = draft.trim()
    if (!v) return ''
    if (names.some((n) => G.normalize(n) === G.normalize(v))) return 'You already added that one.'
    if (G.isDuplicate(s, v, player)) return 'Someone already picked that. Choose another!'
    return ''
  })

  function add(e: SubmitEvent) {
    e.preventDefault()
    const v = draft.trim().replace(/\s+/g, ' ')
    if (!v || problem || full) return
    names.push(v)
    draft = ''
    input?.focus()
  }

  const target = $derived(s.settings.namesPerPlayer)
  const full = $derived(names.length >= target)

  function done() {
    if (names.length !== target) return
    game.apply((st) => G.submitNames(st, names, Math.random))
  }
</script>

<p class="eyebrow clear-menu">Filling the bowl · {s.entryIndex + 1} of {order.length}</p>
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
  <h2>{player}, add {target} names</h2>
  <p class="muted">
    Famous people, fictional characters, or anyone everyone here will know. Keep it secret!
  </p>

  <p class="count" aria-live="polite"><strong>{names.length}</strong> of {target}</p>

  {#if !full}
    <form class="add" onsubmit={add} autocomplete="off">
      <input
        bind:this={input}
        bind:value={draft}
        placeholder="Add a name"
        aria-label="Add a name"
        aria-invalid={!!problem}
        autocapitalize="words"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="enter"
      />
      <button type="submit" class="ghost" disabled={!draft.trim() || !!problem}>Add</button>
    </form>
    {#if problem}<p class="warn">{problem}</p>{/if}
  {/if}

  {#if names.length}
    <ul class="names">
      {#each names as name, i (name)}
        <li>
          <span>{name}</span>
          <button class="x" aria-label="Remove {name}" onclick={() => names.splice(i, 1)}>×</button>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="spacer"></div>
  <div class="actions">
    <button disabled={!full} onclick={done}>
      {full ? 'Into the bowl' : `${target - names.length} more to go`}
    </button>
  </div>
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
  .count {
    margin: 12px 0 0;
    color: var(--muted);
  }
  .count strong {
    color: var(--text);
    font-size: 1.2rem;
  }
  .add {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .add button {
    flex: none;
  }
  .warn {
    color: var(--bad);
    font-size: 0.9rem;
    margin: 6px 0 0 4px;
  }
  input[aria-invalid='true'] {
    border-color: var(--bad);
  }
  .names {
    list-style: none;
    padding: 0;
    margin: 14px 0 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .names li {
    display: flex;
    align-items: center;
    background: #fdf8ec;
    color: #1d1626;
    font-weight: 700;
    border-radius: 10px;
    padding-left: 12px;
  }
  .x {
    min-height: 40px;
    width: 40px;
    padding: 0;
    background: none;
    color: #6b5f78;
    font-size: 1.3rem;
  }
</style>
