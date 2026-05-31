import { createActor } from 'xstate';
import { gameMachine } from './machine';
import type { GameContext, GameEvents } from './machine';
import { getPlayerNumber, getIsHost, disconnect } from './network';

let actor = $state(createActor(gameMachine));
let snapshot = $state(actor.getSnapshot()!);

actor.subscribe((s) => {
  const prev = snapshot;
  snapshot = s;
  if (prev.matches('gameover') && s.matches('menu')) {
    disconnect();
  }
});

actor.start();

export function send(event: GameEvents) {
  actor.send(event);
}

export function getContext(): GameContext {
  return snapshot.context;
}

export function getState(): string {
  if (typeof snapshot.value === 'string') return snapshot.value;
  return Object.keys(snapshot.value)[0] || 'menu';
}

export function matches(state: 'menu' | 'countdown' | 'playing' | 'goal' | 'gameover'): boolean {
  return snapshot.matches(state);
}

export function getSnapshot() {
  return snapshot;
}

export function isHost(): boolean {
  return getIsHost();
}

export function playerNum(): 1 | 2 | null {
  return getPlayerNumber();
}
