export type { GameState, GameMode, GamePhase, GameConfig, Vec2, BallState, PaddleState } from './engine';
export {
  DEFAULT_CONFIG,
  createInitialState,
  updateGame,
  updateOnlinePaddle,
  clampPaddle,
} from './engine';
