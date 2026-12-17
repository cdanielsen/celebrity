<script lang="ts">
  import { onMount } from 'svelte'
  import { game } from '../lib/store.svelte'
  import * as G from '../lib/game'
  import { applyEntry } from '../lib/codes'
  import { CameraError, startScanner, type ScannerHandle } from '../lib/scanner'
  import { ding, unlockAudio, vibrate } from '../lib/device'

  let { onclose }: { onclose: () => void } = $props()

  let video = $state<HTMLVideoElement>()
  let cameraError = $state('')
  let starting = $state(true)
  let message = $state<{ ok: boolean; text: string } | null>(null)
  let pasting = $state(false)
  let pasted = $state('')

  const waiting = $derived(G.waitingFor(game.state))

  // The same code stays in view for a while; only act on it once.
  let lastText = ''
  let lastAt = 0
  let messageTimer = 0

  function show(ok: boolean, text: string) {
    message = { ok, text }
    clearTimeout(messageTimer)
    messageTimer = window.setTimeout(() => (message = null), 3500)
  }

  function handle(text: string) {
    const now = Date.now()
    if (text === lastText && now - lastAt < 4000) return
    lastText = text
    lastAt = now
    const r = applyEntry(game.state, text)
    if (r.ok) {
      game.apply(() => r.state)
      ding()
      vibrate(80)
      show(true, `${r.player}: ${r.count} names ${r.replaced ? 'updated' : 'added'} ✓`)
    } else {
      vibrate([40, 60, 40])
      show(false, r.error)
    }
  }

  function submitPaste(e: SubmitEvent) {
    e.preventDefault()
    lastText = ''
    handle(pasted)
    pasted = ''
  }

  onMount(() => {
    unlockAudio()
    let handle_: ScannerHandle | null = null
    let cancelled = false
    startScanner(video!, handle)
      .then((h) => {
        if (cancelled) h.stop()
        else handle_ = h
      })
      .catch((e) => {
        cameraError = e instanceof CameraError ? e.message : 'Couldn’t start the camera.'
        pasting = true
      })
      .finally(() => (starting = false))
    return () => {
      cancelled = true
      handle_?.stop()
      clearTimeout(messageTimer)
    }
  })
</script>

<div class="scanner" role="dialog" aria-modal="true" aria-label="Scan players’ codes">
  <header>
    <h2>Scan players’ codes</h2>
    <button class="ghost close" onclick={onclose}>Done</button>
  </header>

  <div class="viewport" class:hidden={!!cameraError}>
    <video bind:this={video} playsinline muted></video>
    <div class="frame" aria-hidden="true"></div>
    {#if starting}<p class="overlay-text">Starting camera…</p>{/if}
  </div>

  {#if cameraError}<p class="error">{cameraError}</p>{/if}

  <div class="status" aria-live="assertive">
    {#if message}
      <p class="msg" class:ok={message.ok} class:bad={!message.ok}>{message.text}</p>
    {:else if waiting.length}
      <p class="muted">Still waiting for: {waiting.join(', ')}</p>
    {:else}
      <p class="msg ok">Everyone’s in! Tap Done to start.</p>
    {/if}
  </div>

  {#if pasting}
    <form class="paste" onsubmit={submitPaste}>
      <input
        bind:value={pasted}
        placeholder="Paste a code (starts with CELEB)"
        aria-label="Paste a code"
        autocomplete="off"
      />
      <button type="submit" class="ghost" disabled={!pasted.trim()}>Add</button>
    </form>
  {:else}
    <button class="link" onclick={() => (pasting = true)}>Paste a code instead</button>
  {/if}
</div>

<style>
  .scanner {
    position: fixed;
    inset: 0;
    z-index: 20;
    background: var(--bg);
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: calc(env(safe-area-inset-top) + 32px) 16px calc(env(safe-area-inset-bottom) + 16px);
    max-width: 520px;
    margin: 0 auto;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h2 {
    margin: 0;
    font-size: 2.2rem;
  }
  .close {
    min-height: 44px;
    font-size: 1.3rem;
  }
  .viewport {
    position: relative;
    border-radius: var(--radius);
    overflow: hidden;
    background: #000;
    aspect-ratio: 1;
    width: 100%;
  }
  .viewport.hidden {
    display: none;
  }
  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .frame {
    position: absolute;
    inset: 14%;
    border: 5px dotted var(--gold-fill);
    border-radius: 22px;
    box-shadow: 0 0 0 999px rgb(0 0 0 / 0.35);
  }
  .overlay-text {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    color: #fff;
  }
  .status {
    min-height: 3.2em;
  }
  .status p {
    margin: 0;
  }
  .msg {
    font-weight: 700;
    padding: 12px 18px;
    border-radius: 999px;
  }
  .msg.ok {
    background: color-mix(in srgb, var(--cyan-fill) 15%, transparent);
    color: var(--good);
  }
  .msg.bad {
    border-radius: 20px;
    background: color-mix(in srgb, var(--pink-fill) 15%, transparent);
    color: var(--bad);
  }
  .error {
    color: var(--bad);
    margin: 0;
  }
  .paste {
    display: flex;
    gap: 8px;
  }
  .paste button {
    flex: none;
    font-size: 1.3rem;
  }
</style>
