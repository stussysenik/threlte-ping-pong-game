import { createActor } from 'xstate';
import { gameMachine } from './machine';
import type { GameContext, GameEvents } from './machine';

let actor = $state(createActor(gameMachine));
let snapshot = $state(actor.getSnapshot()!);

actor.subscribe((s) => {
  snapshot = s;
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

export function matches(state: string): boolean {
  return snapshot.matches(state);
}

export function getSnapshot() {
  return snapshot;
}
