# Phoenix Backend Adapter

This guide explains how to use this Threlte Pong frontend with an Elixir Phoenix backend.

## Architecture

```
Terminal 1: npm run dev              (SvelteKit + Vite + Threlte)
Terminal 2: mix phx.server           (Phoenix API + WebSockets)
```

## Setup

### 1. Create Phoenix Project

```bash
mix phx.new pong_backend --no-html --no-assets
cd pong_backend
mix deps.get
```

### 2. Add CORS

In `lib/pong_backend_web/endpoint.ex`:

```elixir
plug CORSPlug, origin: ["http://localhost:5173"]
```

Add `{:cors_plug, "~> 3.0"}` to `mix.exs`.

### 3. WebSocket via Phoenix Channels

In `lib/pong_backend_web/channels/game_channel.ex`:

```elixir
defmodule PongBackendWeb.GameChannel do
  use Phoenix.Channel

  def join("game:lobby", _payload, socket) do
    {:ok, socket}
  end

  def handle_in("paddle_move", %{"z" => z}, socket) do
    broadcast!(socket, "paddle_move", %{z: z})
    {:noreply, socket}
  end

  def handle_in("ball_update", payload, socket) do
    broadcast!(socket, "ball_update", payload)
    {:noreply, socket}
  end

  def handle_in("score", payload, socket) do
    broadcast!(socket, "score", payload)
    {:noreply, socket}
  end
end
```

### 4. UserSocket

In `lib/pong_backend_web/channels/user_socket.ex`:

```elixir
channel "game:*", PongBackendWeb.GameChannel
```

### 5. API Endpoints

In `lib/pong_backend_web/controllers/score_controller.ex`:

```elixir
defmodule PongBackendWeb.ScoreController do
  use PongBackendWeb, :controller

  def index(conn, _params) do
    json(conn, %{scores: []})
  end

  def leaderboard(conn, _params) do
    json(conn, %{leaderboard: []})
  end
end
```

### 6. Frontend Configuration

Update `.env`:
```
PUBLIC_WS_URL=ws://localhost:4000/socket/websocket
PUBLIC_API_URL=http://localhost:4000/api
```

### 7. Phoenix Socket Client in SvelteKit

Install the Phoenix socket client:

```bash
npm install phoenix
```

Create a Phoenix socket adapter in `src/lib/game/phoenix-socket.ts`:

```ts
import { Socket } from 'phoenix';

const socket = new Socket('ws://localhost:4000/socket');
socket.connect();

const channel = socket.channel('game:lobby', {});
channel.join()
  .receive('ok', () => console.log('Joined game lobby'))
  .receive('error', (err) => console.error('Join failed', err));

channel.on('paddle_move', (msg) => {
  // Update opponent paddle
});

export function sendPaddleMove(z: number) {
  channel.push('paddle_move', { z });
}
```

### Running

```bash
# Terminal 1 - Frontend
npm run dev

# Terminal 2 - Backend
mix phx.server
```

## Key Integration Points

| SvelteKit Side | Phoenix Side |
|---|---|
| `src/lib/game/network.ts` | Phoenix Channels via `phoenix.js` |
| `src/lib/stores/game.ts` | REST API calls to Phoenix controllers |
| WebSocket | Phoenix Socket / Channels |
| Auth (future) | Phoenix.Token |
