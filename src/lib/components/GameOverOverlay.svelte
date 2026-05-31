<script lang="ts">
  import { send, getContext, matches, getState } from '$lib/game/state.svelte.ts';
  import { overlay, panel, button } from '$lib/styles/cva';
  import { submitScore } from '$lib/stores/pocketbase.svelte';

  let ctx = $derived(getContext());
  let visible = $derived(matches('gameover'));

  let winnerText = $derived(
    ctx.score1 >= 7 ? 'Player 1 Wins!' :
    ctx.mode === 'ai' && ctx.score2 >= 7 ? 'AI Wins!' :
    'Player 2 Wins!'
  );

  let saved = $state(false);

  $effect(() => {
    if (visible && !saved) {
      saved = true;
      submitScore({
        player_name: 'Player 1',
        score: ctx.score1,
        opponent_name: ctx.mode === 'ai' ? 'AI' : 'Player 2',
        opponent_score: ctx.score2,
        mode: ctx.mode,
        won: ctx.score1 >= 7,
      }).catch(() => {});
    }
  });

  function playAgain() {
    saved = false;
    send({ type: 'RESTART' });
  }

  function backToMenu() {
    saved = false;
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
