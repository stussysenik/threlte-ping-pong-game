<script lang="ts">
  import { send, getState } from '$lib/game/state.svelte.ts';
  import { connectToServer, joinLobby } from '$lib/game/network';
  import { overlay, panel, button, title } from '$lib/styles/cva';

  let connecting = $state(false);
  let error = $state('');

  async function selectMode(mode: 'ai' | 'local' | 'online') {
    if (mode === 'online') {
      connecting = true;
      error = '';
      try {
        await connectToServer();
        const { playerNumber, isHost } = await joinLobby();
        send({ type: 'START', mode: 'online', playSide: playerNumber, isHost });
        connecting = false;
      } catch (e) {
        connecting = false;
        error = 'WebSocket server not running. Start with: npm run dev:ws';
      }
    } else {
      send({ type: 'START', mode });
    }
  }

  let visible = $derived(getState() === 'menu');
</script>

{#if visible}
  <div class={overlay()}>
    <div class={panel({ size: 'lg' })}>
      <h1 class={title() + ' bg-gradient-to-r from-red-500 via-blue-500 to-green-500 bg-clip-text text-transparent'}>
        THRELTE PONG
      </h1>
      <p style="color:#8888aa; margin-bottom:2rem; letter-spacing:2px; text-transform:uppercase; font-size:0.9rem;">
        3D Ping Pong
      </p>
      <div style="display:flex; flex-direction:column; gap:0.8rem;">
        <button class={button({ intent: 'ai', size: 'lg' })} onclick={() => selectMode('ai')} disabled={connecting}>
          vs AI
        </button>
        <button class={button({ intent: 'local', size: 'lg' })} onclick={() => selectMode('local')} disabled={connecting}>
          Local 2P
        </button>
        <button class={button({ intent: 'online', size: 'lg' })} onclick={() => selectMode('online')} disabled={connecting}>
          {connecting ? 'Connecting...' : 'Online'}
        </button>
      </div>
      {#if error}
        <p style="color:#ff6666; margin-top:1rem; font-size:0.85rem;">{error}</p>
      {/if}
      <p style="margin-top:1.5rem; font-size:0.8rem; color:#555577;">
        P1: W/S &uarr;&darr; &bull; P2: O/L
      </p>
    </div>
  </div>
{/if}
