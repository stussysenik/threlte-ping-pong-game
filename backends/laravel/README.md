# Laravel Backend Adapter

This guide explains how to use this Threlte Pong frontend with a Laravel backend via Inertia.js.

## Architecture

```
Terminal 1: npm run dev              (SvelteKit + Vite + Threlte)
Terminal 2: php artisan serve        (Laravel API + WebSockets)
            npm run dev:ws            (or standalone WS server)
```

## Setup

### 1. Create Laravel Project

```bash
composer create-project laravel/laravel pong-backend
cd pong-backend
composer require inertiajs/inertia-laravel
```

### 2. Configure Inertia

In `app/Http/Middleware/HandleInertiaRequests.php`, add the game route:

```php
public function share(Request $request): array
{
    return array_merge(parent::share($request), [
        'app' => [
            'name' => 'Threlte Pong',
            'ws_url' => env('WS_URL', 'ws://localhost:8080'),
        ],
    ]);
}
```

### 3. API Routes

Add to `routes/api.php`:

```php
Route::prefix('v1')->group(function () {
    Route::get('/scores', [ScoreController::class, 'index']);
    Route::post('/scores', [ScoreController::class, 'store']);
    Route::get('/leaderboard', [ScoreController::class, 'leaderboard']);
});
```

### 4. WebSocket with Laravel

Use Laravel Reverb or a custom solution:

```bash
composer require laravel/reverb
php artisan reverb:install
```

In `.env`:
```
REVERB_APP_ID=pong
REVERB_APP_KEY=pong_key
REVERB_APP_SECRET=pong_secret
REVERB_HOST=localhost
REVERB_PORT=8080
```

### 5. Frontend Communication

Update the Threlte frontend's `.env`:
```
PUBLIC_WS_URL=ws://localhost:8080/app/pong_key
PUBLIC_API_URL=http://localhost:8000/api/v1
```

### Running

```bash
# Terminal 1 - Frontend
npm run dev

# Terminal 2 - Backend
php artisan serve --port=8000
php artisan reverb:start
```

## Key Integration Points

| SvelteKit Side | Laravel Side |
|---|---|
| `src/lib/game/network.ts` | Laravel Reverb channels |
| `src/lib/stores/game.ts` | API calls to `/api/v1/scores` |
| `PUBLIC_API_URL` env var | Laravel API endpoints |
| WebSocket `/ws` | Reverb WebSocket handler |
