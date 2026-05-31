<script lang="ts">
  import { send, getContext, matches, getState } from '$lib/game/state.svelte.ts';
  import { overlay, panel, button } from '$lib/styles/cva';

  let ctx = $derived(getContext());
  let visible = $derived(matches('gameover'));

  let winnerText = $derived(
    ctx.score1 >= 7 ? 'Player 1 Wins!' :
    ctx.mode === 'ai' && ctx.score2 >= 7 ? 'AI Wins!' :
    ctx.mode === 'online' && ctx.score2 >= 7 ? 'Guest Wins!' :
    'Player 2 Wins!'
  );

  function playAgain() {
    send({ type: 'RESTART' });
  }

  function backToMenu() {
    send({ type: 'RESET' });
  }
</script>

{#if visible}
  <div class={overlay()}>
    <div class={panel({ size: 'md' })}>
      <h2 style="font-size:2.5rem; font-weight:800; margin-bottom:1rem; background:linear-gradient(135deg, #ffcc00, #ff8800); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent;">
        {winnerText}
      </h2>
      <p style="font-size:3rem; font-weight:700; margin-bottom:2rem;">
        <span style="color:#ff4444;">{ctx.score1}</span>
        <span style="color:#666; margin:0 0.5rem;">-</span>
        <span style="color:#4488ff;">{ctx.score2}</span>
      </p>
      <div style="display:flex; gap:1rem; justify-content:center;">
        <button class={button({ intent: 'primary' })} onclick={playAgain}>Play Again</button>
        <button class={button({ intent: 'ghost' })} onclick={backToMenu}>Main Menu</button>
      </div>
    </div>
  </div>
{/if}
