// Shared constants: the logical canvas, the isometric tile metrics, the tide cycle and the palette.
// Everything draws in a fixed 1280x800 space that main.js scales to fit the window.

export const VIEW = { width: 1280, height: 800 };

/** Isometric metrics: a tile's diamond is tileW by tileH, and each height level lifts it stepH pixels. */
export const ISO = { tileW: 76, tileH: 38, stepH: 16 };

/** Where the middle of the board sits on screen, before the camera pans. */
export const BOARD_CENTER = { x: 640, y: 414 };

/** The tide climbs and falls one level a round: Low, Rising, High, Ebbing, then round again. */
export const TIDE_CYCLE = [0, 1, 2, 1];
export const TIDE_NAMES = ['Low', 'Mid', 'High'];

/** Animation pacing, in seconds. */
export const TIMING = { step: 0.11, attack: 0.32, projectile: 0.28, float: 1.1, pause: 0.18, enemyThink: 0.25 };

export const PALETTE = {
  ink: '#0e1a22',
  panel: 'rgba(12, 24, 32, 0.86)',
  panelEdge: '#3f6b74',
  text: '#eef3e8',
  dim: '#9fb6b0',
  gold: '#f2c14e',
  warden: '#59c3c3',
  wardenDark: '#1d6f73',
  host: '#e0566b',
  hostDark: '#7a2236',
  move: '#6fd0ff',
  attack: '#ff6b5e',
  ally: '#8be37a',
  water: '#2a7fa8',
  deep: '#174d74',
  foam: '#d9f3f7',
  danger: '#ff9f43',
};

export const FONT = {
  title: '700 54px Georgia, "Times New Roman", serif',
  heading: '700 20px Georgia, "Times New Roman", serif',
  body: '600 15px "Trebuchet MS", "Segoe UI", sans-serif',
  small: '600 13px "Trebuchet MS", "Segoe UI", sans-serif',
  big: '800 26px "Trebuchet MS", "Segoe UI", sans-serif',
};
