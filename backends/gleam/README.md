# Gleam Backend Adapter

This guide explains how to use this Threlte Pong frontend with a Gleam backend using the Wisp framework.

## Architecture

```
Terminal 1: npm run dev              (SvelteKit + Vite + Threlte)
Terminal 2: gleam run               (Gleam/Wisp API + WebSockets)
```

## Setup

### 1. Create Gleam Project

```bash
gleam new pong_backend
cd pong_backend
gleam add wisp
gleam add mist
gleam add gleam_json
gleam add gleam_erlang
```

### 2. WebSocket Handler

In `src/pong_backend.gleam`:

```gleam
import gleam/erlang/process
import gleam/list
import gleam/result
import gleam/dynamic
import gleam/json
import wisp
import mist

type GameMessage {
  PaddleMove(z: Float)
  BallUpdate(x: Float, z: Float, vx: Float, vz: Float)
  Score(p1: Int, p2: Int)
  Unknown
}

pub fn main() {
  let assert Ok(_) =
    wisp.serve(handler, mist.handler(secret_key))
  process.sleep_forever()
}

fn handler(req: wisp.Request) -> wisp.Response {
  case wisp.path_segments(req) {
    ["api", "scores"] -> wisp.json_response(scores(), 200)
    ["api", "leaderboard"] -> wisp.json_response(leaderboard(), 200)
    _ -> wisp.not_found()
  }
}

fn scores() -> String {
  json.object([#("scores", json.array([]))])
  |> json.to_string
}

fn leaderboard() -> String {
  json.object([#("leaderboard", json.array([]))])
  |> json.to_string
}
```

### 3. WebSocket Support

For WebSocket support in Gleam, use the `wisp` framework's WebSocket upgrade or a dedicated library:

```gleam
// WebSocket upgrade handler
fn handle_ws(req: Request) -> Response {
  case wisp.websocket_upgrade(req, fn(conn) {
    // Handle messages
    process.sleep_forever()
  }) {
    Ok(response) -> response
    Error(_) -> wisp.bad_request()
  }
}
```

### 4. Frontend Configuration

Update `.env`:
```
PUBLIC_WS_URL=ws://localhost:3000/ws
PUBLIC_API_URL=http://localhost:3000/api
```

### Running

```bash
# Terminal 1 - Frontend
npm run dev

# Terminal 2 - Backend
gleam run
```

## Alternative: Gleam with Custom WS Server

For a standalone WebSocket server in Gleam:

```gleam
import gleam/otp/actor
import mist

pub fn main() {
  let assert Ok(_) = mist.run_service(
    8080,
    fn(_req) { #(200, [], bit_array.from_string("OK")) },
    max_body_limit: 64_000,
  )
  process.sleep_forever()
}
```

## Key Integration Points

| SvelteKit Side | Gleam/Wisp Side |
|---|---|
| `src/lib/game/network.ts` | Wisp WebSocket handler |
| `src/lib/stores/game.ts` | REST API calls to Wisp routes |
| `.env` `PUBLIC_API_URL` | Gleam server port |
| WebSocket messages (JSON) | Gleam JSON encode/decode |
