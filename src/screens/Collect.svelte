<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import { joinUrl } from '../lib/codes'
  import Qr from '../components/Qr.svelte'
  import NameForm from '../components/NameForm.svelte'
  import Scanner from './Scanner.svelte'
  import ScanIcon from '../components/ScanIcon.svelte'

  const s = $derived(game.state)
  const waiting = $derived(G.waitingFor(s))
  const total = $derived(G.allPlayers(s).length)
  const url = $derived(joinUrl(s, location.origin + location.pathname))

  let scanning = $state(false)
  /** Player entering names on this phone: first a hand-off screen, then the form. */
  let local = $state<{ player: string; revealed: boolean } | null>(null)

  function saveLocal(names: string[]) {
    const player = local!.player
    game.apply((st) => G.setPlayerNames(st, player, names))
    local = null
  }
</script>

{#if local && !local.revealed}
  <p class="eyebrow clear-menu">Adding names on this phone</p>
  <div class="spacer"></div>
  <div class="center">
    <p class="muted">Pass the phone to</p>
    <h1 class="big-name">{local.player}</h1>
  </div>
  <div class="spacer"></div>
  <div class="actions">
    <button onclick={() => (local!.revealed = true)}>I'm {local.player}</button>
    <button class="ghost" onclick={() => (local = null)}>Cancel</button>
  </div>
{:else if local}
  <NameForm player={local.player} target={s.settings.namesPerPlayer} onsubmit={saveLocal} />
  <button class="link cancel" onclick={() => (local = null)}>Cancel</button>
{:else}
  <p class="eyebrow clear-menu">Filling the bowl · {total - waiting.length} of {total} ready</p>
  <h1 class="title">Everyone, add your names</h1>

  <section class="join card">
    <Qr value={url} label="Join code for this game" />
    <p class="center hint">
      Scan with your phone’s camera, pick your name and add {s.settings.namesPerPlayer} names. Then show your code
      to this phone.
    </p>
    <button class="cyan scan" onclick={() => (scanning = true)}><ScanIcon /> Scan players’ codes</button>
  </section>

  <section class="players">
    {#each s.teams as team, t (t)}
      <h2 style="color: {teamColor(t)}">{team.name}</h2>
      <ul>
        {#each team.players as player (player)}
          {@const done = G.namesBy(s, player).length > 0}
          <li class="pill-row" class:done>
            <span class="dot" style="background: {teamColor(t)}" aria-hidden="true"></span>
            <span class="who">{player}</span>
            <span class="status">{done ? 'Ready' : 'Waiting'}</span>
            <button class="link" onclick={() => (local = { player, revealed: false })}>
              {done ? 'Redo here' : 'Add here'}
            </button>
          </li>
        {/each}
      </ul>
    {/each}
    <p class="muted small">No phone? Tap “Add here” to type names on this one.</p>
  </section>

  <div class="spacer"></div>
  <div class="actions">
    <button disabled={waiting.length > 0} onclick={() => game.apply((st) => G.startRounds(st, Math.random))}>
      {waiting.length
        ? `Waiting for ${waiting.length} ${waiting.length === 1 ? 'player' : 'players'}`
        : 'Start the game'}
    </button>
  </div>
{/if}

{#if scanning}
  <Scanner onclose={() => (scanning = false)} />
{/if}

<style>
  .title {
    margin: 8px 0 14px;
    font-size: 2.8rem;
  }
  .join {
    display: grid;
    gap: 14px;
    justify-items: center;
  }
  .join :global(.qr) {
    max-width: 210px;
  }
  .hint {
    margin: 0;
    color: #cfc6ec;
    font-size: 0.95rem;
  }
  .scan {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .players h2 {
    font-size: 1.6rem;
    letter-spacing: 0.06em;
    margin: 22px 0 8px;
  }
  .players ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .players li {
    /* Let long names shrink to an ellipsis instead of widening the page. */
    min-width: 0;
    padding: 4px 6px 4px 18px;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex: none;
  }
  .who {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .status,
  .players li .link {
    flex: none;
  }
  .status {
    font-size: 0.85rem;
    color: var(--muted);
  }
  .done .status {
    color: var(--gold);
    font-weight: 700;
  }
  .small {
    font-size: 0.85rem;
  }
  .big-name {
    font-size: 4rem;
    margin: 4px 0;
    word-break: break-word;
  }
  .cancel {
    margin: 8px auto 0;
    display: block;
  }
</style>
