import type { RequestHandler } from '@sveltejs/kit';
import { app } from '$lib/server/hono';

const handler: RequestHandler = ({ request }) => app.fetch(request);
export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
