// Simulation: shards drift inward, the warden orbits the halo, a pulse knocks them out.
import { FIELD, PLAYER, RULES, STEP } from './config.js';
import { mulberry32 } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PULSE = 1;
export const EVENT_KNOCK = 2;
export const EVENT_CLOSE = 4;
export const EVENT_MOTE = 8;
export const EVENT_HIT = 16;
export const EVENT_WAVE = 32;
export const EVENT_OVER = 64;
export const EVENT_ESCAPE = 128;

export const KIND_SHARD = 'shard';
export const KIND_SPINNER = 'spinner';
export const KIND_BURSTER = 'burster';
export const KIND_HEAVY = 'heavy';

let nextId = 1;

function wrapAngle(angle) {
  let a = angle;
  while (a <= -Math.PI) a += Math.PI * 2;
  while (a > Math.PI) a -= Math.PI * 2;
  return a;
}

function angleGap(a, b) {
  return Math.abs(wrapAngle(a - b));
}

function waveClearCount(wave) {
  const table = RULES.waveClear;
  if (wave <= table.length) return table[wave - 1];
  return table[table.length - 1] + (wave - table.length) * 4;
}

function spawnInterval(wave) {
  const faster = RULES.spawnBase - (wave - 1) * 0.09;
  return Math.max(RULES.spawnFloor, faster);
}

function polarPoint(angle, radius) {
  return {
    x: FIELD.sunX + Math.cos(angle) * radius,
    y: FIELD.sunY + Math.sin(angle) * radius,
  };
}

export class World {
  constructor(seed) {
    this._seed = seed >>> 0;
    this._random = mulberry32(this._seed);
    this.state = this._blank();
  }

  _blank() {
    return {
      seed: this._seed,
      time: 0,
      score: 0,
      lives: RULES.lives,
      wave: 1,
      combo: 0,
      comboTimer: 0,
      bestCombo: 0,
      invuln: 0,
      banner: '',
      bannerT: 0,
      lastHitReason: '',
      over: false,
      spawnTimer: 1.1,
      cleared: 0,
      goal: waveClearCount(1),
      sunFlash: 0,
      sunHurt: 0,
      player: {
        angle: -Math.PI / 2,
        pulseT: 0,
        pulseFlash: 0,
        trail: [],
      },
      shards: [],
      motes: [],
      sparks: [],
      pops: [],
    };
  }

  reset(seed) {
    if (seed !== undefined) this._seed = seed >>> 0;
    this._random = mulberry32(this._seed);
    nextId = 1;
    this.state = this._blank();
  }

  _rand(min, max) {
    return min + this._random() * (max - min);
  }

  _pickAngleAwayFrom(existing, minGap) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const angle = this._rand(-Math.PI, Math.PI);
      let ok = true;
      for (let i = 0; i < existing.length; i += 1) {
        if (angleGap(angle, existing[i].angle) < minGap && Math.abs(existing[i].radius - FIELD.outerRadius) < 50) {
          ok = false;
          break;
        }
      }
      if (ok) return angle;
    }
    return this._rand(-Math.PI, Math.PI);
  }

  _kindForWave(wave) {
    const roll = this._random();
    if (wave >= 5 && roll < 0.16) return KIND_HEAVY;
    if (wave >= 3 && roll < 0.22) return KIND_BURSTER;
    if (wave >= 2 && roll < 0.32) return KIND_SPINNER;
    return KIND_SHARD;
  }

  _spawnShard(kind) {
    const angle = this._pickAngleAwayFrom(this.state.shards, 0.35);
    const inward = 36 + this.state.wave * 6 + this._rand(0, 16);
    const spin = this._rand(-2.2, 2.2);
    const size = kind === KIND_HEAVY ? 16 : kind === KIND_BURSTER ? 13 : 11;
    this.state.shards.push({
      id: nextId++,
      kind,
      angle,
      radius: FIELD.outerRadius + this._rand(0, 18),
      vr: -inward,
      vtheta: kind === KIND_SPINNER ? this._rand(-1.15, 1.15) : this._rand(-0.25, 0.25),
      size,
      spin,
      spinRate: spin,
      hits: kind === KIND_HEAVY ? 2 : 1,
      split: false,
    });
  }

  _spawnMote() {
    const angle = this._rand(-Math.PI, Math.PI);
    this.state.motes.push({
      id: nextId++,
      angle,
      radius: this._rand(FIELD.ringRadius - 70, FIELD.ringRadius + 36),
      vr: this._rand(-12, 12),
      vtheta: this._rand(-0.55, 0.55),
      size: 7,
      life: 7,
    });
  }

  _addSpark(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const a = this._rand(-Math.PI, Math.PI);
      const s = this._rand(40, 180);
      this.state.sparks.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: this._rand(0.25, 0.55),
        max: 0.55,
        size: this._rand(1.4, 3.2),
        color,
      });
    }
  }

  _addPop(x, y, text, color) {
    this.state.pops.push({ x, y, text, color, life: 0.8 });
  }

  _advanceWave() {
    const state = this.state;
    state.wave += 1;
    state.cleared = 0;
    state.goal = waveClearCount(state.wave);
    state.banner = `WAVE ${String(state.wave).padStart(2, '0')}`;
    state.bannerT = 1.6;
    state.spawnTimer = 0.4;
    return EVENT_WAVE;
  }

  _hitSun(shard) {
    const state = this.state;
    const point = polarPoint(shard.angle, shard.radius);
    this._addSpark(point.x, point.y, '#ff6a7a', 14);
    state.sunFlash = 0.28;
    state.sunHurt = 0.45;
    if (state.invuln > 0) return EVENT_NONE;
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.invuln = RULES.invulnTime;
    state.lastHitReason = 'A shard struck the core';
    if (state.lives <= 0) {
      state.lives = 0;
      state.over = true;
      state.banner = 'THE SUN WENT DARK';
      state.bannerT = 99;
      return EVENT_HIT | EVENT_OVER;
    }
    state.banner = 'WICK LOST';
    state.bannerT = 0.9;
    return EVENT_HIT;
  }

  _pulse(events) {
    const state = this.state;
    if (state.player.pulseT > 0) return events;
    state.player.pulseT = PLAYER.pulseCooldown;
    state.player.pulseFlash = PLAYER.pulseFlash;
    events |= EVENT_PULSE;
    const reachInner = FIELD.ringRadius - PLAYER.pulseReach;
    const kept = [];
    for (let i = 0; i < state.shards.length; i += 1) {
      const shard = state.shards[i];
      const inCone = angleGap(shard.angle, state.player.angle) <= PLAYER.pulseCone * 0.5;
      const inReach = shard.radius <= FIELD.ringRadius + 16 && shard.radius >= reachInner;
      if (!inCone || !inReach) {
        kept.push(shard);
        continue;
      }
      shard.hits -= 1;
      const close = shard.radius <= RULES.closeHushInner;
      const point = polarPoint(shard.angle, shard.radius);
      if (shard.hits > 0) {
        shard.vr = Math.abs(shard.vr) * 0.25 + RULES.knockSpeed * 0.45;
        this._addSpark(point.x, point.y, '#ffd0a0', 6);
        events |= EVENT_KNOCK;
        kept.push(shard);
        continue;
      }
      if (shard.kind === KIND_BURSTER && !shard.split && shard.radius < FIELD.ringRadius - 30) {
        shard.split = true;
        for (const offset of [-0.28, 0.28]) {
          kept.push({
            id: nextId++,
            kind: KIND_SHARD,
            angle: shard.angle + offset,
            radius: shard.radius,
            vr: RULES.knockSpeed * 0.35,
            vtheta: offset * 2,
            size: 10,
            spin: shard.spin,
            spinRate: shard.spinRate,
            hits: 1,
            split: true,
          });
        }
        this._addSpark(point.x, point.y, '#ffb347', 10);
        events |= EVENT_KNOCK;
        continue;
      }
      let award = RULES.knockScore * state.wave;
      if (close) award += RULES.closeBonus;
      if (state.comboTimer > 0) state.combo += 1;
      else state.combo = 1;
      state.comboTimer = RULES.comboWindow;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      if (state.combo > 1) award += (state.combo - 1) * 20;
      state.score += award;
      state.cleared += 1;
      this._addSpark(point.x, point.y, close ? '#fff3a8' : '#7ff0d4', close ? 12 : 8);
      this._addPop(point.x, point.y, close ? `CLOSE HUSH +${award}` : `+${award}`, close ? '#fff3a8' : '#9cffc2');
      events |= EVENT_KNOCK | (close ? EVENT_CLOSE : 0);
    }
    state.shards = kept;
    return events;
  }

  /**
   * Advance the world by `dt` seconds.
   * `steer` is a keyboard turn (-1, 0, 1). `aimAngle` is an optional target angle.
   * `wantPulse` fires a cone if the pulse is ready. `idle` runs a title drift with no lives lost.
   */
  step(dt, steer, aimAngle, wantPulse, idle) {
    const state = this.state;
    let events = EVENT_NONE;
    if (state.over && !idle) {
      this._ageFx(dt);
      return events;
    }

    state.time += dt;
    if (state.invuln > 0) state.invuln = Math.max(0, state.invuln - dt);
    if (state.bannerT > 0) state.bannerT = Math.max(0, state.bannerT - dt);
    if (state.sunFlash > 0) state.sunFlash = Math.max(0, state.sunFlash - dt);
    if (state.sunHurt > 0) state.sunHurt = Math.max(0, state.sunHurt - dt);
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - dt);
      if (state.comboTimer === 0) state.combo = 0;
    }
    if (state.player.pulseT > 0) state.player.pulseT = Math.max(0, state.player.pulseT - dt);
    if (state.player.pulseFlash > 0) state.player.pulseFlash = Math.max(0, state.player.pulseFlash - dt);

    const player = state.player;
    if (typeof aimAngle === 'number') {
      const gap = wrapAngle(aimAngle - player.angle);
      const maxStep = PLAYER.speed * dt;
      if (Math.abs(gap) <= maxStep) player.angle = aimAngle;
      else player.angle = wrapAngle(player.angle + Math.sign(gap) * maxStep);
    } else {
      player.angle = wrapAngle(player.angle + (steer || 0) * PLAYER.speed * dt);
    }

    const here = polarPoint(player.angle, FIELD.ringRadius);
    player.trail.push({ x: here.x, y: here.y, life: 0.35 });
    if (player.trail.length > 18) player.trail.shift();

    if (wantPulse && !idle) events = this._pulse(events);

    if (!idle) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        this._spawnShard(this._kindForWave(state.wave));
        if (state.wave >= 2 && this._random() < 0.28) this._spawnShard(KIND_SHARD);
        if (this._random() < 0.45) this._spawnMote();
        state.spawnTimer = spawnInterval(state.wave) + this._rand(0, 0.18);
      }
    } else if (state.shards.length < 6 && this._random() < 0.02) {
      this._spawnShard(KIND_SHARD);
      if (this._random() < 0.5) this._spawnMote();
    }

    const nextShards = [];
    for (let i = 0; i < state.shards.length; i += 1) {
      const shard = state.shards[i];
      shard.vr -= RULES.inwardAccel * dt;
      if (shard.kind === KIND_SPINNER) shard.vtheta += Math.sin(state.time * 3 + shard.id) * 0.4 * dt;
      shard.radius += shard.vr * dt;
      shard.angle = wrapAngle(shard.angle + shard.vtheta * dt);
      shard.spin += shard.spinRate * dt;
      if (shard.kind === KIND_BURSTER && !shard.split && shard.radius < FIELD.ringRadius * 0.62 && shard.vr < 0) {
        shard.split = true;
        for (const offset of [-0.32, 0.32]) {
          nextShards.push({
            id: nextId++,
            kind: KIND_SHARD,
            angle: shard.angle + offset,
            radius: shard.radius,
            vr: shard.vr * 0.85,
            vtheta: shard.vtheta + offset * 1.4,
            size: 10,
            spin: shard.spin,
            spinRate: shard.spinRate,
            hits: 1,
            split: true,
          });
        }
        continue;
      }
      if (shard.radius > FIELD.outerRadius + 40 && shard.vr > 0) {
        if (!idle) {
          state.score += RULES.escapeScore * state.wave;
          state.cleared += 1;
          events |= EVENT_ESCAPE;
        }
        continue;
      }
      if (shard.radius <= FIELD.sunRadius + shard.size * 0.55) {
        if (idle) continue;
        events |= this._hitSun(shard);
        continue;
      }
      nextShards.push(shard);
    }
    state.shards = nextShards;

    const nextMotes = [];
    for (let i = 0; i < state.motes.length; i += 1) {
      const mote = state.motes[i];
      mote.life -= dt;
      mote.radius += mote.vr * dt;
      mote.angle = wrapAngle(mote.angle + mote.vtheta * dt);
      if (mote.life <= 0 || mote.radius < FIELD.sunRadius + 20 || mote.radius > FIELD.outerRadius + 10) continue;
      const nearRing = Math.abs(mote.radius - FIELD.ringRadius) < PLAYER.scoopRadius;
      const nearAngle = angleGap(mote.angle, player.angle) < 0.18;
      if (!idle && nearRing && nearAngle) {
        if (state.comboTimer > 0) state.combo += 1;
        else state.combo = 1;
        state.comboTimer = RULES.comboWindow;
        const award = RULES.moteScore * state.wave + (state.combo > 1 ? (state.combo - 1) * 10 : 0);
        state.score += award;
        const p = polarPoint(mote.angle, mote.radius);
        this._addSpark(p.x, p.y, '#6cf0ff', 7);
        this._addPop(p.x, p.y, `+${award}`, '#6cf0ff');
        events |= EVENT_MOTE;
        continue;
      }
      nextMotes.push(mote);
    }
    state.motes = nextMotes;

    if (!idle && !state.over && state.cleared >= state.goal) events |= this._advanceWave();

    this._ageFx(dt);
    return events;
  }

  _ageFx(dt) {
    const state = this.state;
    const nextSparks = [];
    for (let i = 0; i < state.sparks.length; i += 1) {
      const spark = state.sparks[i];
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vx *= 0.98;
      spark.vy *= 0.98;
      if (spark.life > 0) nextSparks.push(spark);
    }
    state.sparks = nextSparks;
    const nextPops = [];
    for (let i = 0; i < state.pops.length; i += 1) {
      const pop = state.pops[i];
      pop.life -= dt;
      pop.y -= 28 * dt;
      if (pop.life > 0) nextPops.push(pop);
    }
    state.pops = nextPops;
    const nextTrail = [];
    for (let i = 0; i < state.player.trail.length; i += 1) {
      const bead = state.player.trail[i];
      bead.life -= dt;
      if (bead.life > 0) nextTrail.push(bead);
    }
    state.player.trail = nextTrail;
  }
}

export function playerPoint(state) {
  return {
    x: FIELD.sunX + Math.cos(state.player.angle) * FIELD.ringRadius,
    y: FIELD.sunY + Math.sin(state.player.angle) * FIELD.ringRadius,
  };
}

export function angleOf(x, y) {
  return Math.atan2(y - FIELD.sunY, x - FIELD.sunX);
}

// Keep STEP import used for documentation of callers; a fixed step is the official tick.
export const TICK = STEP;
