<script lang="ts">
  import { T, useTask } from '@threlte/core';
  import { interactivity, useKeyboard } from '@threlte/extras';
  import { send, getContext, getState, matches, isHost, playerNum } from '$lib/game/state.svelte.ts';
  import { sendMessage, onMessage } from '$lib/game/network';
  import { DEFAULT_CONFIG } from '$lib/game/engine';
  import type * as THREE from 'three';
  import { onDestroy } from 'svelte';
  import Table3D from './Table3D.svelte';
  import Net3D from './Net3D.svelte';

  interactivity();

  const keyboard = useKeyboard();
  const upKey = keyboard.key('w');
  const downKey = keyboard.key('s');
  const upArrow = keyboard.key('ArrowUp');
  const downArrow = keyboard.key('ArrowDown');
  const p2Up = keyboard.key('o');
  const p2Down = keyboard.key('l');

  let ballRef = $state<THREE.Mesh>();
  let paddle1Ref = $state<THREE.Mesh>();
  let paddle2Ref = $state<THREE.Mesh>();

  let lastSentZ = 0;
  let lastSentBallX = 0;
  let lastSentBallZ = 0;
  let lastSentScore1 = -1;
  let lastSentScore2 = -1;

  const unsubPaddle = onMessage('paddle_move', (msg) => {
    const z = msg.z as number;
    if (z !== undefined) {
      send({ type: 'ONLINE_OPPONENT_PADDLE', z });
    }
  });

  const unsubBall = onMessage('ball_update', (msg) => {
    const ballX = msg.ballX as number;
    const ballZ = msg.ballZ as number;
    const ballVX = msg.ballVX as number;
    const ballVZ = msg.ballVZ as number;
    if (ballX !== undefined && ballZ !== undefined) {
      send({ type: 'ONLINE_BALL_SYNC', ballX, ballZ, ballVX, ballVZ });
    }
  });

  const unsubScore = onMessage('score', (msg) => {
    const score1 = msg.score1 as number;
    const score2 = msg.score2 as number;
    const lastScorer = msg.lastScorer as number;
    if (score1 !== undefined && score2 !== undefined) {
      send({ type: 'ONLINE_SCORE_SYNC', score1, score2, lastScorer });
      send({ type: 'ONLINE_GOAL' });
    }
  });

  const unsubPhase = onMessage('game_phase', (msg) => {
    if (msg.phase === 'gameover') {
      send({ type: 'ONLINE_GAMEOVER' });
    }
  });

  onDestroy(() => {
    unsubPaddle();
    unsubBall();
    unsubScore();
    unsubPhase();
  });

  let prevGoalTimer = 0;

  useTask((delta: number) => {
    if (matches('menu') || matches('gameover')) return;

    const ctx = getContext();
    const online = ctx.mode === 'online';
    const host = isHost();

    const paddle1Up = upKey.pressed || upArrow.pressed;
    const paddle1Down = downKey.pressed || downArrow.pressed;
    const paddle2Up = p2Up.pressed;
    const paddle2Down = p2Down.pressed;

    send({
      type: 'TICK',
      delta,
      paddle1Up,
      paddle1Down,
      paddle2Up,
      paddle2Down,
    });

    if (online) {
      const myZ = playerNum() === 1 ? ctx.paddle1Z : ctx.paddle2Z;
      if (Math.abs(myZ - lastSentZ) > 0.01) {
        sendMessage('paddle_move', { z: myZ });
        lastSentZ = myZ;
      }

      if (host) {
        if (
          Math.abs(ctx.ballX - lastSentBallX) > 0.05 ||
          Math.abs(ctx.ballZ - lastSentBallZ) > 0.05
        ) {
          sendMessage('ball_update', {
            ballX: ctx.ballX,
            ballZ: ctx.ballZ,
            ballVX: ctx.ballVX,
            ballVZ: ctx.ballVZ,
          });
          lastSentBallX = ctx.ballX;
          lastSentBallZ = ctx.ballZ;
        }

        if (ctx.score1 !== lastSentScore1 || ctx.score2 !== lastSentScore2) {
          sendMessage('score', {
            score1: ctx.score1,
            score2: ctx.score2,
            lastScorer: ctx.lastScorer,
          });
          sendMessage('game_phase', { phase: 'goal' });
          lastSentScore1 = ctx.score1;
          lastSentScore2 = ctx.score2;
        }

        if (matches('gameover')) {
          sendMessage('game_phase', { phase: 'gameover' });
        }
      }
    }

    if (ballRef) {
      ballRef.position.x = ctx.ballX;
      ballRef.position.z = ctx.ballZ;
    }
    if (paddle1Ref) paddle1Ref.position.z = ctx.paddle1Z;
    if (paddle2Ref) paddle2Ref.position.z = ctx.paddle2Z;
  }, { after: keyboard.task });

  const halfW = DEFAULT_CONFIG.tableWidth / 2;
</script>

<T.PerspectiveCamera
  makeDefault
  position={[0, 11, 11]}
  oncreate={(cam) => cam.lookAt(0, 0, 0)}
/>

<T.AmbientLight intensity={0.5} />
<T.DirectionalLight position={[4, 10, 4]} intensity={0.9} castShadow />
<T.DirectionalLight position={[-4, 6, -2]} intensity={0.3} />

<Table3D />
<Net3D />

<T.Mesh bind:ref={ballRef} position={[0, 0.35, 0]} castShadow>
  <T.SphereGeometry args={[DEFAULT_CONFIG.ballRadius, 32, 32]} />
  <T.MeshStandardMaterial
    color="white"
    roughness={0.2}
    metalness={0.1}
    emissive="white"
    emissiveIntensity={0.15}
  />
</T.Mesh>

<T.Mesh bind:ref={paddle1Ref} position={[-halfW, 0.3, 0]} castShadow>
  <T.BoxGeometry
    args={[DEFAULT_CONFIG.paddleDepth, DEFAULT_CONFIG.paddleHeight, DEFAULT_CONFIG.paddleWidth]}
  />
  <T.MeshStandardMaterial color="#ff4444" roughness={0.3} metalness={0.4} />
</T.Mesh>

<T.Mesh bind:ref={paddle2Ref} position={[halfW, 0.3, 0]} castShadow>
  <T.BoxGeometry
    args={[DEFAULT_CONFIG.paddleDepth, DEFAULT_CONFIG.paddleHeight, DEFAULT_CONFIG.paddleWidth]}
  />
  <T.MeshStandardMaterial color="#4488ff" roughness={0.3} metalness={0.4} />
</T.Mesh>
