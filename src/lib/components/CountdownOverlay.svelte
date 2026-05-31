<script lang="ts">
  import { getContext, matches } from '$lib/game/state.svelte.ts';

  let ctx = $derived(getContext());
  let cd = $derived(Math.ceil(ctx.countdown));
  let visible = $derived(matches('countdown') && cd > 0);
</script>

{#if visible}
  <div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; z-index:80; pointer-events:none;">
    {#key cd}
      <span style="font-size:8rem; font-weight:900; color:white; text-shadow:0 0 40px rgba(255,255,255,0.5), 0 0 80px rgba(100,150,255,0.3); animation: pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
        {cd}
      </span>
    {/key}
  </div>
  <style>
    @keyframes pop-in {
      0% { transform: scale(2); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
  </style>
{/if}
