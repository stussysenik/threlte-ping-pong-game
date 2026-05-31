import { browser } from '$app/environment';
import { PUBLIC_WS_URL } from '$env/static/public';

export interface NetMessage {
  type: string;
  peerId?: string;
  [key: string]: unknown;
}

type MessageHandler = (msg: NetMessage) => void;

let ws: WebSocket | null = null;
let peerId: string | null = null;
const handlers = new Map<string, Set<MessageHandler>>();

export function connectToServer(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!browser) return reject('not in browser');

    const url = PUBLIC_WS_URL || `ws://${location.host}/ws`;
    ws = new WebSocket(url);

    ws.onopen = () => {
      // connection established
    };

    ws.onmessage = (event) => {
      try {
        const msg: NetMessage = JSON.parse(event.data);
        if (msg.type === 'connected') {
          peerId = msg.peerId as string;
          resolve(peerId);
        }
        handlers.get(msg.type)?.forEach((fn) => fn(msg));
        handlers.get('*')?.forEach((fn) => fn(msg));
      } catch {
        // ignore
      }
    };

    ws.onerror = () => reject(new Error('WebSocket connection failed'));
    ws.onclose = () => {
      peerId = null;
    };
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

export function getPeerId(): string | null {
  return peerId;
}

export function disconnect() {
  ws?.close();
  ws = null;
  peerId = null;
  handlers.clear();
}
