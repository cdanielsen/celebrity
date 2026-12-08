<script lang="ts">
  let { size = 120 }: { size?: number } = $props()
</script>

<svg width={size} height={size / 3} viewBox="0 0 120 40" aria-hidden="true">
  <path d="M20 6l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" fill="var(--cyan)" />
  <path d="M60 2l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="var(--gold)" />
  <path d="M100 6l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" fill="var(--pink)" />
</svg>
