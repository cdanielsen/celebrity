<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'

  let { onback }: { onback: () => void } = $props()

  const s = $derived(game.state)
  const problems = $derived(G.setupProblems(s))
  let drafts = $state<string[]>([])

  function edit(fn: (s: G.GameState) => void) {
    game.apply((st) => {
      fn(st)
      return st
    })
  }

  /** Inline problem for each team's "Add a player" box, shown once they type. */
  const draftProblem = (team: number) => {
    const d = drafts[team] ?? ''
    if (!d.trim()) return ''
    const name = G.cleanPlayerName(d)
    const taken = s.teams.some((t) => t.players.some((p) => G.normalize(p) === G.normalize(name)))
    return G.playerNameProblem(name) ?? (taken ? `${name} is already playing.` : '')
  }

  function addPlayer(team: number) {
    const name = G.cleanPlayerName(drafts[team] ?? '')
    if (!name || draftProblem(team)) return
    edit((st) => st.teams[team].players.push(name))
    drafts[team] = ''
  }

  function removePlayer(team: number, i: number) {
    edit((st) => st.teams[team].players.splice(i, 1))
  }

  function addTeam() {
    edit((st) => st.teams.push({ name: `Team ${st.teams.length + 1}`, players: [] }))
  }

  const formatMinutes = (secs: number) => {
    if (secs < 60) return `${secs} sec`
    return secs % 60
      ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} min`
      : `${secs / 60} min`
  }

  function removeTeam(i: number) {
    edit((st) => st.teams.splice(i, 1))
  }
</script>

<header class="top">
  <button class="link back" onclick={onback}>‹ Back</button>
  <h1>Game setup</h1>
</header>

{#each s.teams as team, t (t)}
  <section class="card team" style="--team: {teamColor(t)}">
    <div class="team-head">
      <input
        class="team-name"
        aria-label="Team name"
        maxlength={G.MAX_TEAM_NAME}
        value={team.name}
        onchange={(e) => edit((st) => (st.teams[t].name = e.currentTarget.value))}
      />
      {#if s.teams.length > G.MIN_TEAMS}
        <button class="link" aria-label="Remove {team.name}" onclick={() => removeTeam(t)}>Remove</button>
      {/if}
    </div>

    {#if team.players.length}
      <ul class="players">
        {#each team.players as player, i (player)}
          <li>
            <span>{player}</span>
            <button class="x" aria-label="Remove {player}" onclick={() => removePlayer(t, i)}>×</button>
          </li>
        {/each}
      </ul>
    {/if}

    <form
      class="add"
      onsubmit={(e) => {
        e.preventDefault()
        addPlayer(t)
      }}
    >
      <input
        placeholder="Add a player"
        aria-label="Add a player to {team.name}"
        aria-invalid={!!draftProblem(t)}
        aria-describedby="player-problem-{t}"
        bind:value={drafts[t]}
        maxlength={G.MAX_PLAYER_NAME}
        enterkeyhint="done"
        autocapitalize="words"
      />
      <button type="submit" class="ghost" disabled={!drafts[t]?.trim() || !!draftProblem(t)}>Add</button>
    </form>
    <p class="warn" id="player-problem-{t}" aria-live="polite">{draftProblem(t)}</p>
  </section>
{/each}

{#if s.teams.length < G.MAX_TEAMS}
  <button class="ghost add-team" onclick={addTeam}>+ Add a team</button>
{/if}

<section class="card settings">
  <label>
    <span>Names per player</span>
    <select
      value={s.settings.namesPerPlayer}
      onchange={(e) => edit((st) => (st.settings.namesPerPlayer = Number(e.currentTarget.value)))}
    >
      {#each G.NAMES_PER_PLAYER as n (n)}
        <option value={n}>{n}</option>
      {/each}
    </select>
  </label>
  <label>
    <span>Turn length</span>
    <select
      value={s.settings.turnSeconds}
      onchange={(e) => edit((st) => (st.settings.turnSeconds = Number(e.currentTarget.value)))}
    >
      {#each G.TURN_SECONDS as n (n)}
        <option value={n}>{formatMinutes(n)}</option>
      {/each}
    </select>
  </label>
</section>

<div class="spacer"></div>
<div class="actions">
  {#if problems.length}
    <ul class="problems">
      {#each problems as p, i (i)}<li>{p}</li>{/each}
    </ul>
  {/if}
  <button
    disabled={problems.length > 0}
    onclick={() => game.apply((st) => G.startEntry(st, G.newGameId(Math.random)))}
  >
    Start adding names
  </button>
</div>

<style>
  .top {
    text-align: center;
  }
  .back {
    display: block;
    margin-left: -8px;
  }
  .top h1 {
    margin: 4px 0 0;
    font-size: 2.6rem;
  }
  .team {
    margin-top: 16px;
    box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--team) 60%, transparent);
  }
  .team-head {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  .team-name {
    font-family: var(--display);
    font-size: 2rem;
    letter-spacing: 0.04em;
    color: var(--team);
    background: transparent;
    border-color: transparent;
    flex: 1;
    min-width: 0;
    min-height: 48px;
    /* Same inset as the "Add a player" field, so the caret sits inside the pill. */
    padding: 6px 18px 2px;
  }
  .team-name:focus {
    border-color: var(--line);
  }
  .players {
    list-style: none;
    padding: 0;
    margin: 10px 0 0;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .players li {
    display: flex;
    align-items: center;
    font-weight: 600;
    background: var(--surface-2);
    border-radius: 999px;
    padding-left: 14px;
  }
  .x {
    min-height: 44px;
    width: 44px;
    padding: 0;
    background: none;
    box-shadow: none;
    color: var(--muted);
    font-family: var(--body);
    font-size: 1.3rem;
  }
  .add {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .add button {
    flex: none;
    font-size: 1.3rem;
  }
  .warn {
    color: var(--pink);
    font-size: 0.88rem;
    margin: 6px 0 0 18px;
  }
  .warn:empty {
    display: none;
  }
  input[aria-invalid='true'] {
    border-color: var(--pink);
  }
  .add-team {
    margin-top: 16px;
  }
  .settings {
    margin-top: 16px;
    display: grid;
    gap: 12px;
  }
  label {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    font-weight: 600;
  }
  label select {
    width: 130px;
  }
  .problems {
    margin: 0;
    padding-left: 1.1rem;
    color: var(--muted);
    font-size: 0.92rem;
  }
</style>
