import { WebSocketServer, type WebSocket } from 'ws';
import { createServer, type IncomingMessage } from 'http';

interface GameMessage {
  type: string;
  peerId?: string;
  [key: string]: unknown;
}

const PORT = parseInt(process.env.WS_PORT || '8080', 10);
const server = createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Threlte Pong WebSocket Server\n');
});

const wss = new WebSocketServer({ noServer: true });
const peers = new Map<WebSocket, string>();
const lobbies = new Map<string, Set<string>>();

wss.on('connection', (ws: WebSocket, _req: IncomingMessage) => {
  const id = crypto.randomUUID();
  peers.set(ws, id);

  ws.send(JSON.stringify({ type: 'connected', peerId: id }));

  ws.on('message', (raw) => {
    try {
      const msg: GameMessage = JSON.parse(raw.toString());
      handleMessage(ws, msg);
    } catch {
      // ignore
    }
  });

  ws.on('close', () => {
    const pid = peers.get(ws);
    peers.delete(ws);
    if (pid) {
      lobbies.forEach((members) => members.delete(pid));
    }
  });
});

function handleMessage(ws: WebSocket, msg: GameMessage) {
  const peerId = peers.get(ws);
  if (!peerId) return;

  switch (msg.type) {
    case 'join_lobby': {
      const lobbyId = (msg.lobbyId as string) || 'default';
      let lobby = lobbies.get(lobbyId);
      if (!lobby) {
        lobby = new Set();
        lobbies.set(lobbyId, lobby);
      }
      lobby.add(peerId);
      ws.send(JSON.stringify({ type: 'lobby_joined', lobbyId, playerCount: lobby.size }));
      break;
    }
    case 'leave_lobby': {
      const lobbyId = (msg.lobbyId as string) || 'default';
      lobbies.get(lobbyId)?.delete(peerId);
      break;
    }
    case 'paddle_move':
    case 'ball_update':
    case 'score': {
      broadcastToLobby(ws, msg, peerId);
      break;
    }
  }
}

function broadcastToLobby(sender: WebSocket, msg: GameMessage, senderId: string) {
  for (const [, members] of lobbies) {
    if (!members.has(senderId)) continue;
    peers.forEach((pid, client) => {
      if (pid !== senderId && members.has(pid) && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ peerId: senderId, ...msg }));
      }
    });
    return;
  }
}

server.on('upgrade', (request, socket, head) => {
  const { pathname } = new URL(request.url!, `http://localhost:${PORT}`);
  if (pathname === '/ws' || pathname === '/') {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  } else {
    socket.destroy();
  }
});

server.listen(PORT, () => {
  console.log(`\n  Threlte Pong WebSocket server running on ws://localhost:${PORT}\n`);
});
