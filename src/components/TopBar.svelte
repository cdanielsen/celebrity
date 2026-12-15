<script lang="ts">
  // The row at the top of a screen: an optional back arrow (top left, opposite the
  // ⋯ game menu) and the screen's small label.
  let { label, onback }: { label: string; onback?: () => void } = $props()
</script>

<div class="topbar" class:has-back={!!onback}>
  {#if onback}
    <button class="back" aria-label="Back" onclick={onback}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
    </button>
  {/if}
  <p class="eyebrow">{label}</p>
</div>

<style>
  .topbar {
    display: flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    /* Sits level with the fixed ⋯ menu button, and stays clear of it. */
    margin-top: -20px;
    padding-right: 44px;
  }
  .has-back {
    margin-left: -12px;
  }
  .back {
    flex: none;
    width: 44px;
    height: 44px;
    min-height: 0;
    padding: 0;
    display: grid;
    place-items: center;
    background: transparent;
    box-shadow: none;
    color: var(--muted);
  }
  svg {
    width: 26px;
    height: 26px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
