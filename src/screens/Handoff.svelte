<script lang="ts">
  import TopBar from '../components/TopBar.svelte'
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

<TopBar label="Round {s.round + 1} · {G.ROUNDS[s.round].title} · {s.bowl.length} left" />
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
    font-family: var(--display);
    font-size: 2rem;
    letter-spacing: 0.08em;
    margin: 0 0 12px;
  }
  h1 {
    font-size: 5rem;
    margin: 4px 0 12px;
    word-break: break-word;
  }
  .time {
    font-size: 1.1rem;
    margin-top: 24px;
  }
  .time strong {
    font-family: var(--display);
    font-weight: 400;
    font-size: 2.4rem;
    color: var(--gold);
    letter-spacing: 0.04em;
    vertical-align: -0.12em;
  }
  .go {
    background: var(--team);
    color: var(--midnight);
    box-shadow: 0 0 30px color-mix(in srgb, var(--team) 50%, transparent);
    min-height: 72px;
    font-size: 2rem;
  }
</style>
