<script lang="ts">
  import Canvas3D from '$lib/components/Canvas3D.svelte';
  import GameScene from '$lib/components/GameScene.svelte';
  import GameMenu from '$lib/components/GameMenu.svelte';
  import Scoreboard from '$lib/components/Scoreboard.svelte';
  import CountdownOverlay from '$lib/components/CountdownOverlay.svelte';
  import GameOverOverlay from '$lib/components/GameOverOverlay.svelte';
  import { disconnect } from '$lib/game/network';
  import { onDestroy, onMount } from 'svelte';

  onDestroy(() => {
    disconnect();
  });
</script>

<svelte:head>
  <title>Threlte Pong</title>
  <meta name="description" content="3D Ping Pong game built with Threlte and SvelteKit" />
</svelte:head>

<main class="game-container">
  <Canvas3D renderMode="always">
    <GameScene />
  </Canvas3D>

  <GameMenu />
  <Scoreboard />
  <CountdownOverlay />
  <GameOverOverlay />
</main>

<style>
  .game-container {
    width: 100%;
    height: 100%;
    position: relative;
  }
</style>
