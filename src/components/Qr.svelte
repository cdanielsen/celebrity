<script lang="ts">
  import { renderSVG } from 'uqr'

  let { value, label }: { value: string; label: string } = $props()
  // Medium error correction: robust when scanned off a bright phone screen, still compact.
  const svg = $derived(renderSVG(value, { ecc: 'M', border: 2, whiteColor: '#fff6dc', blackColor: '#120c2c' }))
</script>

<div class="qr" role="img" aria-label={label}>{@html svg}</div>

<style>
  .qr {
    background: var(--bulb);
    border-radius: 20px;
    padding: 12px;
    box-shadow: 0 0 30px rgb(63 224 232 / 0.35);
    width: 100%;
    max-width: 340px;
    margin: 0 auto;
    aspect-ratio: 1;
  }
  .qr :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
    shape-rendering: crispEdges;
  }
</style>
