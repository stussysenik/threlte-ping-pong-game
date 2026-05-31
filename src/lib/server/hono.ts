import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';

const app = new Hono();

app.use('*', logger());
app.use('/api/*', cors());

const scoreSchema = z.object({
  player_name: z.string(),
  score: z.number(),
  opponent_name: z.string(),
  opponent_score: z.number(),
  mode: z.string(),
  won: z.boolean()
});

const matchSchema = z.object({
  player1_name: z.string(),
  player2_name: z.string(),
  player1_score: z.number(),
  player2_score: z.number(),
  mode: z.string()
});

const routes = app
  .get('/api/health', (c) => c.json({ status: 'ok', pb: 'http://127.0.0.1:8090' }))
  .get('/api/leaderboard', (c) => c.json({ leaderboard: [] }))
  .post('/api/scores', zValidator('json', scoreSchema), (c) => {
    const data = c.req.valid('json');
    return c.json({ success: true, data });
  })
  .post('/api/matches', zValidator('json', matchSchema), (c) => {
    const data = c.req.valid('json');
    return c.json({ success: true, data, id: crypto.randomUUID() });
  });

export { app };
export type AppType = typeof routes;
