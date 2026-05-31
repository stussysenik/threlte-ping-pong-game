<script lang="ts">
  import { getContext } from '$lib/game/state.svelte.ts';
  import { scoreboard, scoreNum } from '$lib/styles/cva';

  let ctx = $derived(getContext());
  let p2Label = $derived(ctx.mode === 'ai' ? 'AI' : 'P2');
</script>

<div class={scoreboard()}>
  <span style="font-size:0.9rem; font-weight:600; text-transform:uppercase; letter-spacing:1px; color:#ff6666;">P1</span>
  <div style="display:flex; align-items:center; gap:0.5rem;">
    <span class={scoreNum({ side: 'p1' })}>{ctx.score1}</span>
    <span style="color:#666; font-size:2rem; font-weight:300;">:</span>
    <span class={scoreNum({ side: 'p2' })}>{ctx.score2}</span>
  </div>
  <span style="font-size:0.9rem; font-weight:600; text-transform:uppercase; letter-spacing:1px; color:#6699ff;">{p2Label}</span>
</div>
