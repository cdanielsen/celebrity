<script lang="ts">
  import { renderSVG } from 'uqr'

  let { value, label }: { value: string; label: string } = $props()
  // Medium error correction: robust when scanned off a bright phone screen, still compact.
  const svg = $derived(renderSVG(value, { ecc: 'M', border: 2 }))
</script>

<div class="qr" role="img" aria-label={label}>{@html svg}</div>

<style>
  .qr {
    background: #fff;
    border-radius: 16px;
    padding: 10px;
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
