import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import type { ViteDevServer } from 'vite';
import type { IncomingMessage } from 'http';
import path from 'path';

interface PeerMessage {
  type: string;
  [key: string]: unknown;
}

interface GameLobby {
  players: Map<string, WebSocket>;
  nextPlayerNumber: number;
}

function websocketPlugin() {
  let wss: WebSocketServer | null = null;
  const lobbies = new Map<string, GameLobby>();
  const peerIds = new Map<WebSocket, string>();

  return {
    name: 'game-websocket',
    configureServer(server: ViteDevServer) {
      wss = new WebSocketServer({ noServer: true });

      wss.on('connection', (ws: WebSocket, _req: IncomingMessage) => {
        const id = crypto.randomUUID();
        peerIds.set(ws, id);
        ws.send(JSON.stringify({ type: 'connected', peerId: id }));

        ws.on('message', (raw) => {
          try {
            const msg: PeerMessage = JSON.parse(raw.toString());
            handleMessage(ws, msg);
          } catch {}
        });

        ws.on('close', () => {
          const pid = peerIds.get(ws);
          peerIds.delete(ws);
          if (pid) {
            lobbies.forEach((lobby, lobbyId) => {
              lobby.players.delete(id);
              if (lobby.players.size === 0) lobbies.delete(lobbyId);
            });
          }
        });
      });

      function handleMessage(ws: WebSocket, msg: PeerMessage) {
        const peerId = peerIds.get(ws);
        if (!peerId) return;
        switch (msg.type) {
          case 'join_lobby': {
            const lobbyId = (msg.lobbyId as string) || 'default';
            let lobby = lobbies.get(lobbyId);
            if (!lobby) {
              lobby = { players: new Map(), nextPlayerNumber: 1 };
              lobbies.set(lobbyId, lobby);
            }
            const playerNumber = lobby.nextPlayerNumber++;
            const isHost = playerNumber === 1;
            lobby.players.set(peerId, ws);
            ws.send(
              JSON.stringify({
                type: 'lobby_joined',
                lobbyId,
                playerNumber,
                isHost,
                playerCount: lobby.players.size,
              })
            );
            break;
          }
          case 'paddle_move':
          case 'ball_update':
          case 'score':
          case 'game_phase':
            broadcastToLobby(ws, msg, peerId);
            break;
        }
      }

      function broadcastToLobby(sender: WebSocket, msg: PeerMessage, senderId: string) {
        for (const [, lobby] of lobbies) {
          if (lobby.players.has(senderId)) {
            lobby.players.forEach((client, pid) => {
              if (pid !== senderId && client.readyState === 1) {
                client.send(JSON.stringify({ peerId: senderId, ...msg }));
              }
            });
            return;
          }
        }
      }

      server.httpServer!.on('upgrade', (request, socket, head) => {
        const { pathname } = new URL(request.url!, 'http://localhost');
        if (pathname === '/ws') {
          wss?.handleUpgrade(request, socket, head, (ws) => {
            wss!.emit('connection', ws, request);
          });
        } else {
          socket.destroy();
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [websocketPlugin(), sveltekit()],
  resolve: {
    alias: {
      'three/examples/jsm/objects/GroundProjectedSkybox':
        path.resolve('./src/lib/stubs/GroundProjectedSkybox.ts'),
    },
  },
  ssr: {
    noExternal: ['@threlte/core', '@threlte/extras', 'three', 'xstate', 'pocketbase'],
  },
});
