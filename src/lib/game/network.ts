import { browser } from '$app/environment';
import { PUBLIC_WS_URL } from '$env/static/public';

export interface NetMessage {
  type: string;
  peerId?: string;
  [key: string]: unknown;
}

type MessageHandler = (msg: NetMessage) => void;
type DisconnectHandler = () => void;

let ws: WebSocket | null = null;
let peerId: string | null = null;
let playerNumber = $state<1 | 2 | null>(null);
let isHost = $state(false);
const handlers = new Map<string, Set<MessageHandler>>();
let lobbyResolve: ((data: { playerNumber: 1 | 2; isHost: boolean }) => void) | null = null;
let onDisconnect: DisconnectHandler | null = null;

export function getPlayerNumber() { return playerNumber; }
export function getIsHost() { return isHost; }

export function connectToServer(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!browser) return reject('not in browser');

    const url = PUBLIC_WS_URL || `ws://${location.host}/ws`;
    ws = new WebSocket(url);

    const timeout = setTimeout(() => {
      reject(new Error('Connection timeout'));
    }, 5000);

    ws.onopen = () => {};

    ws.onmessage = (event) => {
      try {
        const msg: NetMessage = JSON.parse(event.data);
        if (msg.type === 'connected') {
          peerId = msg.peerId as string;
          clearTimeout(timeout);
          resolve(peerId);
        }
        if (msg.type === 'lobby_joined') {
          playerNumber = (msg.playerNumber as 1 | 2) || 1;
          isHost = (msg.isHost as boolean) || false;
          if (lobbyResolve) {
            lobbyResolve({ playerNumber: playerNumber!, isHost });
            lobbyResolve = null;
          }
        }
        handlers.get(msg.type)?.forEach((fn) => fn(msg));
        handlers.get('*')?.forEach((fn) => fn(msg));
      } catch {
        // ignore
      }
    };

    ws.onerror = () => {
      clearTimeout(timeout);
      reject(new Error('WebSocket connection failed'));
    };

    ws.onclose = () => {
      peerId = null;
      playerNumber = null;
      isHost = false;
      if (onDisconnect) onDisconnect();
    };
  });
}

export function joinLobby(lobbyId: string = 'default'): Promise<{ playerNumber: 1 | 2; isHost: boolean }> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      lobbyResolve = null;
      reject(new Error('Lobby join timeout'));
    }, 5000);

    lobbyResolve = (data) => {
      clearTimeout(timeout);
      resolve(data);
    };

    sendMessage('join_lobby', { lobbyId });
  });
}

export function sendMessage(type: string, data: Record<string, unknown> = {}) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ type, ...data }));
}

export function onMessage(type: string, handler: MessageHandler) {
  if (!handlers.has(type)) handlers.set(type, new Set());
  handlers.get(type)!.add(handler);
  return () => {
    handlers.get(type)?.delete(handler);
  };
}

export function onDisconnected(handler: DisconnectHandler) {
  onDisconnect = handler;
}

export function getPeerId(): string | null {
  return peerId;
}

export function disconnect() {
  ws?.close();
  ws = null;
  peerId = null;
  playerNumber = null;
  isHost = false;
  handlers.clear();
  onDisconnect = null;
}
