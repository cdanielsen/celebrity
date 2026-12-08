<script lang="ts">
  import { normalize } from '../lib/game'

  let {
    player,
    target,
    initial = [],
    submitLabel = 'Into the bowl',
    onsubmit,
    onchange,
  }: {
    player: string
    target: number
    initial?: string[]
    submitLabel?: string
    onsubmit: (names: string[]) => void
    /** Called whenever the list changes, so a caller can save progress. */
    onchange?: (names: string[]) => void
  } = $props()

  // Seeded once from `initial`; after that the form owns the list.
  // svelte-ignore state_referenced_locally
  let names = $state<string[]>([...initial])
  let draft = $state('')
  let input = $state<HTMLInputElement>()

  $effect(() => {
    onchange?.([...names])
  })

  const full = $derived(names.length >= target)
  const problem = $derived.by(() => {
    const v = draft.trim()
    if (v && names.some((n) => normalize(n) === normalize(v))) return 'You already added that one.'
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
</script>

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
  <button disabled={!full} onclick={() => onsubmit([...names])}>
    {full ? submitLabel : `${target - names.length} more to go`}
  </button>
</div>

<style>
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
