<script lang="ts">
  import { encodeEntry, type JoinInfo } from '../lib/codes'
  import { teamColor } from '../lib/store.svelte'
  import Qr from '../components/Qr.svelte'
  import NameForm from '../components/NameForm.svelte'

  let { join, onleave }: { join: JoinInfo; onleave: () => void } = $props()

  // Kept per game on this phone, so a refresh or a locked screen loses nothing.
  // Stored apart from the host game, so joining never touches a game saved here.
  // svelte-ignore state_referenced_locally
  const key = `celebrity:guest:${join.gameId}`
  interface Saved {
    player: string | null
    names: string[]
    editing: boolean
  }
  function load(): Saved {
    try {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw)
    } catch {
      // ignore
    }
    return { player: null, names: [], editing: true }
  }
  let saved = $state<Saved>(load())
  $effect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(saved))
    } catch {
      // Private mode: still works, just won't survive a reload.
    }
  })

  $effect(() => {
    void [saved.player, saved.editing]
    scrollTo(0, 0)
  })

  const code = $derived(
    saved.player ? encodeEntry({ gameId: join.gameId, player: saved.player, names: saved.names }) : '',
  )
  let copied = $state(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      copied = true
      setTimeout(() => (copied = false), 2000)
    } catch {
      prompt('Copy this code:', code)
    }
  }
</script>

{#if !saved.player}
  <p class="eyebrow">Joining a game of Celebrity</p>
  <h1 class="title">Who are you?</h1>
  {#each join.teams as team, t (t)}
    <h2 style="color: {teamColor(t)}">{team.name}</h2>
    <div class="pick">
      {#each team.players as player (player)}
        <button
          class="ghost"
          style="--team: {teamColor(t)}"
          onclick={() => (saved = { player, names: [], editing: true })}
        >
          {player}
        </button>
      {/each}
    </div>
  {/each}
  <div class="spacer"></div>
  <button class="link" onclick={onleave}>Not playing? Start your own game</button>
{:else if saved.editing}
  <p class="eyebrow">Joining a game of Celebrity</p>
  {#key saved.player}
    <NameForm
      player={saved.player}
      target={join.namesPerPlayer}
      initial={saved.names}
      submitLabel="Done, show my code"
      onsubmit={(names) => (saved = { ...saved, names, editing: false })}
      onchange={(names) => (saved.names = names)}
    />
  {/key}
  <button class="link switch" onclick={() => (saved = { player: null, names: [], editing: true })}>
    Not {saved.player}? Pick again
  </button>
{:else}
  <p class="eyebrow">Joining a game of Celebrity</p>
  <h1 class="title">Show this to the host</h1>
  <p class="muted">
    {saved.player}, your {join.namesPerPlayer} names are in this code. Hold it up to the host’s phone when they
    scan.
  </p>
  <Qr value={code} label="Your names code for the host to scan" />
  <div class="row">
    <button class="link" onclick={copy}>{copied ? 'Copied!' : 'Copy code instead'}</button>
    <button class="link" onclick={() => (saved = { ...saved, editing: true })}>Change my names</button>
  </div>
  <p class="muted small center">
    Changed your names after scanning? Just get scanned again: the new ones replace the old.
  </p>
{/if}

<style>
  .title {
    margin: 8px 0 12px;
    font-size: 3rem;
  }
  h2 {
    font-size: 1.6rem;
    letter-spacing: 0.06em;
    margin: 20px 0 8px;
  }
  .pick {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 8px;
  }
  .pick button {
    border-color: var(--team);
    font-size: 1.6rem;
  }
  .switch {
    margin: 8px auto 0;
    display: block;
  }
  .row {
    display: flex;
    justify-content: space-between;
    margin-top: 12px;
  }
  .small {
    font-size: 0.85rem;
  }
</style>
