export interface Vec2 {
  x: number;
  z: number;
}

export interface BallState {
  x: number;
  z: number;
  vx: number;
  vz: number;
}

export interface PaddleState {
  z: number;
  targetZ: number;
}

export type GameMode = 'ai' | 'local' | 'online';
export type GamePhase = 'menu' | 'countdown' | 'playing' | 'goal' | 'gameover';

export interface GameConfig {
  tableWidth: number;
  tableDepth: number;
  paddleWidth: number;
  paddleDepth: number;
  paddleHeight: number;
  ballRadius: number;
  ballMaxSpeed: number;
  ballInitialSpeed: number;
  paddleSpeed: number;
  winningScore: number;
  countdownSeconds: number;
  goalPauseSeconds: number;
}

export const DEFAULT_CONFIG: GameConfig = {
  tableWidth: 12,
  tableDepth: 8,
  paddleWidth: 0.6,
  paddleDepth: 2.0,
  paddleHeight: 0.4,
  ballRadius: 0.2,
  ballMaxSpeed: 14,
  ballInitialSpeed: 6,
  paddleSpeed: 8,
  winningScore: 7,
  countdownSeconds: 3,
  goalPauseSeconds: 1.5,
};

export interface GameState {
  ball: BallState;
  paddle1: PaddleState;
  paddle2: PaddleState;
  score1: number;
  score2: number;
  phase: GamePhase;
  mode: GameMode;
  countdown: number;
  goalTimer: number;
  winner: number;
  lastScorer: number;
}

export function createInitialState(mode: GameMode): GameState {
  const halfWidth = DEFAULT_CONFIG.tableWidth / 2;
  return {
    ball: {
      x: 0,
      z: 0,
      vx: (Math.random() > 0.5 ? 1 : -1) * DEFAULT_CONFIG.ballInitialSpeed,
      vz: (Math.random() - 0.5) * DEFAULT_CONFIG.ballInitialSpeed * 0.8,
    },
    paddle1: { z: 0, targetZ: 0 },
    paddle2: { z: 0, targetZ: 0 },
    score1: 0,
    score2: 0,
    phase: 'countdown',
    mode,
    countdown: DEFAULT_CONFIG.countdownSeconds,
    goalTimer: 0,
    winner: 0,
    lastScorer: 0,
  };
}

export function resetBall(): BallState {
  const angle = (Math.random() - 0.5) * Math.PI * 0.5;
  const speed = DEFAULT_CONFIG.ballInitialSpeed;
  const dir = Math.random() > 0.5 ? 1 : -1;
  return {
    x: 0,
    z: 0,
    vx: Math.cos(angle) * speed * dir,
    vz: Math.sin(angle) * speed,
  };
}

export function clampPaddle(z: number): number {
  const half = DEFAULT_CONFIG.tableDepth / 2 - DEFAULT_CONFIG.paddleWidth / 2;
  return Math.max(-half, Math.min(half, z));
}

export function checkPaddleCollision(
  ball: BallState,
  paddleZ: number,
  paddleX: number,
  isLeft: boolean
): boolean {
  const { tableWidth, ballRadius, paddleWidth, paddleDepth } = DEFAULT_CONFIG;
  const halfW = tableWidth / 2;
  const paddleEdge = isLeft ? -halfW + paddleDepth : halfW - paddleDepth;

  const ballAtEdge = isLeft
    ? ball.x - ballRadius <= paddleEdge
    : ball.x + ballRadius >= paddleEdge;

  if (!ballAtEdge) return false;

  const movingToward = isLeft ? ball.vx < 0 : ball.vx > 0;
  if (!movingToward) return false;

  const halfP = paddleWidth / 2;
  const zOverlap =
    ball.z + ballRadius > paddleZ - halfP &&
    ball.z - ballRadius < paddleZ + halfP;

  return zOverlap;
}

export interface GameUpdate {
  goals: number;
}

const { tableWidth, tableDepth, ballRadius, paddleSpeed, ballMaxSpeed } =
  DEFAULT_CONFIG;
const halfW = tableWidth / 2;
const halfD = tableDepth / 2;

export function updateGame(
  state: GameState,
  delta: number,
  inputUp: boolean,
  inputDown: boolean
): GameUpdate {
  const result: GameUpdate = { goals: 0 };

  if (state.phase === 'countdown') {
    state.countdown -= delta;
    if (state.countdown <= 0) {
      state.countdown = 0;
      state.phase = 'playing';
    }
    return result;
  }

  if (state.phase === 'goal') {
    state.goalTimer -= delta;
    if (state.goalTimer <= 0) {
      state.ball = resetBall();
      state.phase = 'countdown';
      state.countdown = DEFAULT_CONFIG.countdownSeconds;
    }
    return result;
  }

  if (state.phase !== 'playing') return result;

  const dt = Math.min(delta, 0.05);

  let move = 0;
  if (inputUp) move -= 1;
  if (inputDown) move += 1;
  state.paddle1.z = clampPaddle(state.paddle1.z + move * paddleSpeed * dt);

  if (state.mode === 'ai') {
    updateAI(state, dt);
  }

  state.ball.x += state.ball.vx * dt;
  state.ball.z += state.ball.vz * dt;

  if (state.ball.z + ballRadius > halfD) {
    state.ball.z = halfD - ballRadius;
    state.ball.vz = -Math.abs(state.ball.vz);
  }
  if (state.ball.z - ballRadius < -halfD) {
    state.ball.z = -halfD + ballRadius;
    state.ball.vz = Math.abs(state.ball.vz);
  }

  if (checkPaddleCollision(state.ball, state.paddle1.z, -halfW, true)) {
    handlePaddleBounce(state.ball, state.paddle1.z, 1);
  }

  if (checkPaddleCollision(state.ball, state.paddle2.z, halfW, false)) {
    handlePaddleBounce(state.ball, state.paddle2.z, -1);
  }

  if (state.ball.x - ballRadius < -halfW) {
    state.score2++;
    state.lastScorer = 2;
    state.phase = 'goal';
    state.goalTimer = DEFAULT_CONFIG.goalPauseSeconds;
    result.goals = 1;
  } else if (state.ball.x + ballRadius > halfW) {
    state.score1++;
    state.lastScorer = 1;
    state.phase = 'goal';
    state.goalTimer = DEFAULT_CONFIG.goalPauseSeconds;
    result.goals = 1;
  }

  if (
    state.score1 >= DEFAULT_CONFIG.winningScore ||
    state.score2 >= DEFAULT_CONFIG.winningScore
  ) {
    state.phase = 'gameover';
    state.winner = state.score1 >= DEFAULT_CONFIG.winningScore ? 1 : 2;
  }

  return result;
}

function handlePaddleBounce(ball: BallState, paddleZ: number, dirX: number) {
  const hitPos = (ball.z - paddleZ) / (DEFAULT_CONFIG.paddleWidth / 2);
  const angle = hitPos * (Math.PI / 3.5);
  const speed = Math.min(
    Math.sqrt(ball.vx * ball.vx + ball.vz * ball.vz) * 1.05,
    ballMaxSpeed
  );
  ball.vx = Math.cos(angle) * speed * dirX;
  ball.vz = Math.sin(angle) * speed;

  if (dirX === 1) {
    ball.x = -DEFAULT_CONFIG.tableWidth / 2 + DEFAULT_CONFIG.paddleDepth + DEFAULT_CONFIG.ballRadius;
  } else {
    ball.x = DEFAULT_CONFIG.tableWidth / 2 - DEFAULT_CONFIG.paddleDepth - DEFAULT_CONFIG.ballRadius;
  }
}

function updateAI(state: GameState, dt: number) {
  const { ball, paddle2 } = state;
  const reaction = 0.03 + Math.random() * 0.02;

  if (Math.random() < reaction) {
    paddle2.targetZ = ball.z;
  }

  const diff = paddle2.targetZ - paddle2.z;
  const speed = paddleSpeed * 0.75;
  if (Math.abs(diff) < 0.05) {
    paddle2.z = paddle2.targetZ;
  } else {
    paddle2.z += Math.sign(diff) * Math.min(Math.abs(diff), speed * dt);
  }
  paddle2.z = clampPaddle(paddle2.z);
}

export function updateOnlinePaddle(state: GameState, paddleZ: number, player: 1 | 2) {
  if (player === 2) {
    state.paddle2.z = clampPaddle(paddleZ);
  }
}
