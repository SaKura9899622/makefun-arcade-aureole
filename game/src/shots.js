// Deterministic screenshot scenes behind ?shot=title|play|late|end.
// Each scene runs the real rules from a fresh seed with a short-horizon autopilot.
import { FIELD, PLAYER, STEP } from './config.js';
import { SCREEN } from './config.js';
import { EVENT_OVER, KIND_SHARD } from './world.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 22;
const LATE_SECONDS = 48;
const END_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;
const HORIZON_PLAY = 0.85;
const HORIZON_LATE = 0.7;
const HORIZON_END = 0.28;
const TURNS = [-1, 0, 1];

function wrapAngle(angle) {
  let a = angle;
  while (a <= -Math.PI) a += Math.PI * 2;
  while (a > Math.PI) a -= Math.PI * 2;
  return a;
}

function inwardShard(state) {
  let best = null;
  for (let i = 0; i < state.shards.length; i += 1) {
    const shard = state.shards[i];
    if (shard.vr > 40) continue;
    if (!best || shard.radius < best.radius) best = shard;
  }
  return best;
}

function nearestMote(state) {
  let best = null;
  let bestDist = Infinity;
  for (let i = 0; i < state.motes.length; i += 1) {
    const mote = state.motes[i];
    const dist = Math.abs(mote.radius - FIELD.ringRadius) + Math.abs(wrapAngle(mote.angle - state.player.angle)) * 40;
    if (dist < bestDist) {
      bestDist = dist;
      best = mote;
    }
  }
  return best;
}

function timeToCore(state, turn, horizon) {
  const angle0 = state.player.angle;
  let soonest = Infinity;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const angle = wrapAngle(angle0 + turn * PLAYER.speed * t);
    for (let i = 0; i < state.shards.length; i += 1) {
      const shard = state.shards[i];
      const radius = shard.radius + shard.vr * t;
      if (radius > FIELD.sunRadius + shard.size + 8) continue;
      const gap = Math.abs(wrapAngle(shard.angle + shard.vtheta * t - angle));
      // A shard hitting the sun is a miss for the whole ring, so any inbound shard
      // close to the core is treated as urgent no matter the warden's angle.
      if (radius <= FIELD.sunRadius + shard.size + 4) soonest = Math.min(soonest, t);
      if (gap < PLAYER.pulseCone * 0.55 && radius < FIELD.ringRadius) soonest = Math.min(soonest, t);
    }
  }
  return soonest;
}

function shouldPulse(state) {
  for (let i = 0; i < state.shards.length; i += 1) {
    const shard = state.shards[i];
    const gap = Math.abs(wrapAngle(shard.angle - state.player.angle));
    const inCone = gap <= PLAYER.pulseCone * 0.5;
    const inReach = shard.radius <= FIELD.ringRadius + 10 && shard.radius >= FIELD.ringRadius - PLAYER.pulseReach;
    if (inCone && inReach && shard.vr < 80) return true;
  }
  return false;
}

function autopilot(state, horizon) {
  const threat = inwardShard(state);
  const mote = nearestMote(state);
  let wanted = 0;
  if (threat) {
    const gap = wrapAngle(threat.angle - state.player.angle);
    if (Math.abs(gap) > 0.06) wanted = Math.sign(gap);
  } else if (mote) {
    const gap = wrapAngle(mote.angle - state.player.angle);
    if (Math.abs(gap) > 0.08) wanted = Math.sign(gap);
  }
  let best = wanted;
  let bestTime = timeToCore(state, wanted, horizon);
  for (let i = 0; i < TURNS.length; i += 1) {
    const turn = TURNS[i];
    const time = timeToCore(state, turn, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = turn;
    }
  }
  return { turn: best, pulse: shouldPulse(state) };
}

/**
 * Stage `world` to a named scene and return the screen the renderer should draw.
 * Unknown names fall back to the title scene.
 */
export function stageShot(name, world) {
  world.reset(world.state.seed);
  if (name === 'play' || name === 'late' || name === 'end') {
    const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'late' ? LATE_SECONDS : PLAY_SECONDS;
    const horizon = name === 'end' ? HORIZON_END : name === 'late' ? HORIZON_LATE : HORIZON_PLAY;
    for (let i = 0; i < limit / STEP; i += 1) {
      const plan = autopilot(world.state, horizon);
      const events = world.step(STEP, plan.turn, null, plan.pulse, false);
      if (events & EVENT_OVER) break;
    }
    const over = world.state.over || world.state.lives <= 0;
    return { screen: over ? SCREEN.OVER : SCREEN.PLAY, best: world.state.score };
  }
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
    world.step(STEP, 0.25, null, false, true);
  }
  return { screen: SCREEN.TITLE, best: 0 };
}

// Exported so the outline names the threat picker the shots depend on.
export function pickInwardShard(state) {
  return inwardShard(state);
}

export { KIND_SHARD };
