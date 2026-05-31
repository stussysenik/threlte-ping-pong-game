import { setup, assign, createActor } from 'xstate';

const TABLE_WIDTH = 12;
const TABLE_DEPTH = 8;
const PADDLE_WIDTH = 0.6;
const PADDLE_DEPTH = 2.0;
const BALL_RADIUS = 0.2;
const BALL_MAX_SPEED = 14;
const BALL_INITIAL_SPEED = 6;
const PADDLE_SPEED = 8;
const WINNING_SCORE = 7;
const COUNTDOWN_SECONDS = 3;
const GOAL_PAUSE_SECONDS = 1.5;

const HALF_W = TABLE_WIDTH / 2;
const HALF_D = TABLE_DEPTH / 2;
const HALF_P = PADDLE_WIDTH / 2;

function clampPaddle(z: number): number {
	const limit = HALF_D - HALF_P;
	return Math.max(-limit, Math.min(limit, z));
}

function createBall(vx: number, vz: number) {
	return { ballX: 0, ballZ: 0, ballVX: vx, ballVZ: vz };
}

function randomInitialBall() {
	const dir = Math.random() > 0.5 ? 1 : -1;
	return createBall(BALL_INITIAL_SPEED * dir, (Math.random() - 0.5) * BALL_INITIAL_SPEED * 0.8);
}

function resetBall() {
	const angle = (Math.random() - 0.5) * Math.PI * 0.5;
	const dir = Math.random() > 0.5 ? 1 : -1;
	return createBall(Math.cos(angle) * BALL_INITIAL_SPEED * dir, Math.sin(angle) * BALL_INITIAL_SPEED);
}

export type GameContext = {
	ballX: number;
	ballZ: number;
	ballVX: number;
	ballVZ: number;
	paddle1Z: number;
	paddle2Z: number;
	score1: number;
	score2: number;
	countdown: number;
	goalTimer: number;
	mode: 'ai' | 'local' | 'online';
	lastScorer: number;
	playSide: 1 | 2;
	isHost: boolean;
};

export type GameEvents =
	| { type: 'START'; mode: 'ai' | 'local' | 'online'; playSide?: 1 | 2; isHost?: boolean }
	| { type: 'TICK'; delta: number; paddle1Up: boolean; paddle1Down: boolean; paddle2Up: boolean; paddle2Down: boolean }
	| { type: 'ONLINE_OPPONENT_PADDLE'; z: number }
	| { type: 'ONLINE_BALL_SYNC'; ballX: number; ballZ: number; ballVX: number; ballVZ: number }
	| { type: 'ONLINE_SCORE_SYNC'; score1: number; score2: number; lastScorer: number }
	| { type: 'ONLINE_GOAL' }
	| { type: 'ONLINE_GAMEOVER' }
	| { type: 'ONLINE_COUNTDOWN'; countdown: number }
	| { type: 'RESET' }
	| { type: 'RESTART' };

const initialContext: GameContext = {
	...randomInitialBall(),
	paddle1Z: 0,
	paddle2Z: 0,
	score1: 0,
	score2: 0,
	countdown: COUNTDOWN_SECONDS,
	goalTimer: 0,
	mode: 'ai',
	lastScorer: 0,
	playSide: 1,
	isHost: false,
};

export const gameMachine = setup({
	types: {
		context: {} as GameContext,
		events: {} as GameEvents,
	},
}).createMachine({
	id: 'game',
	initial: 'menu',
	context: initialContext,
	states: {
		menu: {
			on: {
				START: {
					target: 'countdown',
					actions: assign({
						mode: ({ event }) => (event.type === 'START' ? event.mode : 'ai'),
						playSide: ({ event }) => (event.type === 'START' && event.playSide ? event.playSide : 1),
						isHost: ({ event }) => (event.type === 'START' && event.isHost ? event.isHost : false),
						score1: 0,
						score2: 0,
						countdown: COUNTDOWN_SECONDS,
						goalTimer: 0,
						paddle1Z: 0,
						paddle2Z: 0,
						lastScorer: 0,
						...randomInitialBall(),
					}),
				},
			},
		},
		countdown: {
			on: {
				TICK: {
					actions: assign(({ context, event }) => {
						const next = context.countdown - event.delta;
						if (next <= 0) return { countdown: 0 };
						return { countdown: next };
					}),
				},
				ONLINE_COUNTDOWN: {
					actions: assign(({ event }) => ({
						countdown: event.type === 'ONLINE_COUNTDOWN' ? event.countdown : 0,
					})),
				},
			},
			always: {
				guard: ({ context }) => context.countdown <= 0,
				target: 'playing',
			},
			entry: assign(({ context }) => ({
				...resetBall(),
				countdown: COUNTDOWN_SECONDS,
			})),
		},
		playing: {
			on: {
				TICK: {
					actions: assign(({ context, event }) => {
						const dt = Math.min(event.delta, 0.05);

						let paddle1Z = context.paddle1Z;
						let move1 = 0;
						if (event.paddle1Up) move1 -= 1;
						if (event.paddle1Down) move1 += 1;
						paddle1Z = clampPaddle(paddle1Z + move1 * PADDLE_SPEED * dt);

						let paddle2Z = context.paddle2Z;
						if (context.mode === 'ai') {
							const diff = context.ballZ - paddle2Z;
							const aiSpeed = PADDLE_SPEED * 0.75;
							if (Math.abs(diff) < 0.05) {
								paddle2Z = context.ballZ;
							} else {
								paddle2Z += Math.sign(diff) * Math.min(Math.abs(diff), aiSpeed * dt);
							}
							paddle2Z = clampPaddle(paddle2Z);
						} else if (context.mode === 'local') {
							let move2 = 0;
							if (event.paddle2Up) move2 -= 1;
							if (event.paddle2Down) move2 += 1;
							paddle2Z = clampPaddle(paddle2Z + move2 * PADDLE_SPEED * dt);
						}

						if (context.mode === 'online' && !context.isHost) {
							return {
								paddle1Z,
								paddle2Z,
							};
						}

						let bx = context.ballX + context.ballVX * dt;
						let bz = context.ballZ + context.ballVZ * dt;
						let bvx = context.ballVX;
						let bvz = context.ballVZ;

						if (bz + BALL_RADIUS > HALF_D) {
							bz = HALF_D - BALL_RADIUS;
							bvz = -Math.abs(bvz);
						}
						if (bz - BALL_RADIUS < -HALF_D) {
							bz = -HALF_D + BALL_RADIUS;
							bvz = Math.abs(bvz);
						}

						const paddle1Edge = -HALF_W + PADDLE_DEPTH;
						const atP1 = bx - BALL_RADIUS <= paddle1Edge;
						const towardP1 = bvx < 0;
						const zOverlap1 =
							bz + BALL_RADIUS > paddle1Z - HALF_P &&
							bz - BALL_RADIUS < paddle1Z + HALF_P;
						if (atP1 && towardP1 && zOverlap1) {
							const hitPos = (bz - paddle1Z) / HALF_P;
							const angle = hitPos * (Math.PI / 3.5);
							const speed = Math.min(
								Math.sqrt(bvx * bvx + bvz * bvz) * 1.05,
								BALL_MAX_SPEED,
							);
							bvx = Math.cos(angle) * speed;
							bvz = Math.sin(angle) * speed;
							bx = -HALF_W + PADDLE_DEPTH + BALL_RADIUS;
						}

						const paddle2Edge = HALF_W - PADDLE_DEPTH;
						const atP2 = bx + BALL_RADIUS >= paddle2Edge;
						const towardP2 = bvx > 0;
						const zOverlap2 =
							bz + BALL_RADIUS > paddle2Z - HALF_P &&
							bz - BALL_RADIUS < paddle2Z + HALF_P;
						if (atP2 && towardP2 && zOverlap2) {
							const hitPos = (bz - paddle2Z) / HALF_P;
							const angle = hitPos * (Math.PI / 3.5);
							const speed = Math.min(
								Math.sqrt(bvx * bvx + bvz * bvz) * 1.05,
								BALL_MAX_SPEED,
							);
							bvx = Math.cos(angle) * -speed;
							bvz = Math.sin(angle) * speed;
							bx = HALF_W - PADDLE_DEPTH - BALL_RADIUS;
						}

						let score1 = context.score1;
						let score2 = context.score2;
						let lastScorer = context.lastScorer;

						if (bx - BALL_RADIUS < -HALF_W) {
							score2++;
							lastScorer = 2;
						} else if (bx + BALL_RADIUS > HALF_W) {
							score1++;
							lastScorer = 1;
						}

						const goal = bx - BALL_RADIUS < -HALF_W || bx + BALL_RADIUS > HALF_W;

						return {
							ballX: bx,
							ballZ: bz,
							ballVX: bvx,
							ballVZ: bvz,
							paddle1Z,
							paddle2Z,
							score1,
							score2,
							lastScorer,
							goalTimer: goal ? GOAL_PAUSE_SECONDS : context.goalTimer,
						};
					}),
				},
				ONLINE_OPPONENT_PADDLE: {
					actions: assign(({ event }) => {
						if (event.type === 'ONLINE_OPPONENT_PADDLE') {
							return { paddle2Z: clampPaddle(event.z) };
						}
						return {};
					}),
				},
				ONLINE_BALL_SYNC: {
					actions: assign(({ event }) => {
						if (event.type === 'ONLINE_BALL_SYNC') {
							return {
								ballX: event.ballX,
								ballZ: event.ballZ,
								ballVX: event.ballVX,
								ballVZ: event.ballVZ,
							};
						}
						return {};
					}),
				},
				ONLINE_SCORE_SYNC: {
					actions: assign(({ event }) => {
						if (event.type === 'ONLINE_SCORE_SYNC') {
							return {
								score1: event.score1,
								score2: event.score2,
								lastScorer: event.lastScorer,
							};
						}
						return {};
					}),
				},
				ONLINE_GOAL: {
					target: 'goal',
					actions: assign({ goalTimer: GOAL_PAUSE_SECONDS }),
				},
				ONLINE_GAMEOVER: {
					target: 'gameover',
				},
			},
			always: [
				{
					guard: ({ context }) =>
						context.score1 >= WINNING_SCORE || context.score2 >= WINNING_SCORE,
					target: 'gameover',
				},
				{
					guard: ({ context }) => context.goalTimer > 0,
					target: 'goal',
				},
			],
		},
		goal: {
			on: {
				TICK: {
					actions: assign(({ context, event }) => {
						const next = context.goalTimer - event.delta;
						if (next <= 0) return { goalTimer: 0 };
						return { goalTimer: next };
					}),
				},
				ONLINE_COUNTDOWN: {
					actions: assign(({ event }) => ({
						countdown: event.type === 'ONLINE_COUNTDOWN' ? event.countdown : COUNTDOWN_SECONDS,
						goalTimer: 0,
					})),
				},
			},
			always: [
				{
					guard: ({ context }) =>
						context.score1 >= WINNING_SCORE || context.score2 >= WINNING_SCORE,
					target: 'gameover',
				},
				{
					guard: ({ context }) => context.goalTimer <= 0,
					target: 'countdown',
				},
			],
		},
		gameover: {
			entry: assign({
				countdown: 0,
				goalTimer: 0,
			}),
			on: {
				RESET: {
					target: 'menu',
					actions: assign({
						...initialContext,
					}),
				},
				RESTART: {
					target: 'countdown',
					actions: assign(({ context }) => ({
						score1: 0,
						score2: 0,
						countdown: COUNTDOWN_SECONDS,
						goalTimer: 0,
						paddle1Z: 0,
						paddle2Z: 0,
						lastScorer: 0,
						...randomInitialBall(),
					})),
				},
			},
		},
	},
});

export function createGameActor() {
	return createActor(gameMachine);
}

export type GameActor = ReturnType<typeof createGameActor>;
