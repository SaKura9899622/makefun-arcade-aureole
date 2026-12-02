// Tunable layout, colours and rules for Aureole: a warden on a halo ring
// knocks inward shards away from a sleeping sun.
export const VIEW = Object.freeze({
  width: 1280,
  height: 720,
});

export const STEP = 1 / 60;

export const FIELD = Object.freeze({
  width: 1280,
  height: 720,
  sunX: 640,
  sunY: 372,
  sunRadius: 56,
  ringRadius: 268,
  outerRadius: 430,
});

export const PLAYER = Object.freeze({
  speed: 3.15, // radians per second
  size: 18,
  pulseCooldown: 0.22,
  pulseFlash: 0.16,
  pulseCone: 0.5,
  pulseReach: 168,
  scoopRadius: 28,
});

export const RULES = Object.freeze({
  lives: 3,
  invulnTime: 1.15,
  knockSpeed: 320,
  inwardAccel: 18,
  closeHushInner: 132,
  moteScore: 40,
  knockScore: 50,
  escapeScore: 15,
  closeBonus: 180,
  comboWindow: 2.4,
  waveClear: [14, 18, 22, 26, 30, 34],
  spawnBase: 0.95,
  spawnFloor: 0.32,
});

export const COLOR = Object.freeze({
  void: '#07060f',
  nebula: '#1a1030',
  haze: '#2c1648',
  sunCore: '#fff6c8',
  sunMid: '#ffb13a',
  sunRim: '#ff6a2a',
  ring: '#e8c56a',
  ringDim: '#8a6a28',
  warden: '#7ff0d4',
  wardenEdge: '#e9fff8',
  shard: '#ff4d7a',
  shardEdge: '#ffd0e0',
  spinner: '#d26bff',
  burster: '#ffb347',
  heavy: '#ff6b4a',
  mote: '#6cf0ff',
  hud: '#f4efe2',
  hudDim: '#b9b0a0',
  danger: '#ff3355',
  good: '#9cffc2',
});

export const SCREEN = Object.freeze({
  TITLE: 'title',
  PLAY: 'play',
  OVER: 'over',
});
