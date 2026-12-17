<script lang="ts">
  import { renderSVG } from 'uqr'

  let { value, label }: { value: string; label: string } = $props()
  // Low error correction: it exists to survive smudges and damage, which a phone screen
  // doesn't have, and dropping it makes the code noticeably less dense and easier to scan.
  const svg = $derived(
    renderSVG(value, { ecc: 'L', border: 2, whiteColor: 'transparent', blackColor: '#120c2c' }),
  )
</script>

<!-- Safe: the SVG is generated locally by uqr from our own code text, never from raw input. -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
<div class="qr" role="img" aria-label={label}>{@html svg}</div>

<style>
  .qr {
    /* Dark on light in both themes, so it scans the same either way. */
    background: var(--card);
    border-radius: 20px;
    padding: 12px;
    box-shadow:
      0 0 0 2px light-dark(#d8c79f, transparent),
      0 0 30px light-dark(transparent, rgb(63 224 232 / 0.35));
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
