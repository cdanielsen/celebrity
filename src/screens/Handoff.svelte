<script lang="ts">
  import { game, teamColor } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import { unlockAudio } from '../lib/device'

  const s = $derived(game.state)
  const giver = $derived(G.currentGiver(s))
  const team = $derived(s.teams[s.turnTeam])
  const seconds = $derived(Math.round(G.nextTurnMs(s) / 1000))

  function start() {
    unlockAudio()
    game.apply((st) => G.startTurn(st, Date.now(), Math.random))
  }
</script>

<p class="eyebrow clear-menu">Round {s.round + 1} · {G.ROUNDS[s.round].title} · {s.bowl.length} left</p>
<div class="spacer"></div>
<div class="center" style="--team: {teamColor(s.turnTeam)}">
  <p class="team">{team.name}</p>
  <p class="muted">Pass the phone to</p>
  <h1>{giver}</h1>
  <p class="muted">
    {team.players.filter((p) => p !== giver).join(', ')}: get ready to guess.
  </p>
  <p class="time"><strong>{seconds}</strong> seconds{s.carryMs ? ' (left over)' : ''}</p>
</div>
<div class="spacer"></div>
<div class="actions">
  <button class="go" style="--team: {teamColor(s.turnTeam)}" onclick={start}>Start turn</button>
</div>

<style>
  .team {
    color: var(--team);
    font-weight: 800;
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin: 0 0 16px;
  }
  h1 {
    font-size: 3.2rem;
    margin: 4px 0 10px;
    word-break: break-word;
  }
  .time {
    font-size: 1.2rem;
    margin-top: 20px;
  }
  .go {
    background: var(--team);
    color: #120c18;
    min-height: 64px;
    font-size: 1.3rem;
  }
</style>
