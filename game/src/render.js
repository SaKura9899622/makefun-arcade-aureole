// Draws the well, the sleeping sun, threats, the warden and the HUD.
import { COLOR, FIELD, PLAYER, SCREEN, VIEW } from './config.js';
import { KIND_BURSTER, KIND_HEAVY, KIND_SPINNER, playerPoint } from './world.js';

export function resizeCanvas(canvas) {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  return dpr;
}

function letterbox(ctx, dpr) {
  const cssW = canvasWidth(ctx) / dpr;
  const cssH = canvasHeight(ctx) / dpr;
  const scale = Math.min(cssW / VIEW.width, cssH / VIEW.height);
  const ox = (cssW - VIEW.width * scale) / 2;
  const oy = (cssH - VIEW.height * scale) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
  return scale;
}

function canvasWidth(ctx) {
  return ctx.canvas.width;
}
function canvasHeight(ctx) {
  return ctx.canvas.height;
}

function drawBackdrop(ctx, time) {
  const g = ctx.createRadialGradient(FIELD.sunX, FIELD.sunY, 40, FIELD.sunX, FIELD.sunY, 520);
  g.addColorStop(0, '#20102a');
  g.addColorStop(0.45, COLOR.nebula);
  g.addColorStop(1, COLOR.void);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 48; i += 1) {
    const a = i * 1.37 + time * 0.03;
    const r = 80 + ((i * 73) % 400);
    const x = FIELD.sunX + Math.cos(a) * r;
    const y = FIELD.sunY + Math.sin(a) * r * 0.72;
    ctx.fillStyle = i % 3 === 0 ? '#fff6' : '#c8a8ff55';
    ctx.beginPath();
    ctx.arc(x, y, i % 5 === 0 ? 1.6 : 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHalo(ctx, time, hurt) {
  ctx.save();
  ctx.translate(FIELD.sunX, FIELD.sunY);
  ctx.strokeStyle = hurt > 0 ? COLOR.danger : COLOR.ring;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 14]);
  ctx.lineDashOffset = -time * 40;
  ctx.beginPath();
  ctx.arc(0, 0, FIELD.ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 10;
  ctx.strokeStyle = COLOR.ringDim;
  ctx.beginPath();
  ctx.arc(0, 0, FIELD.ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawSun(ctx, state, time) {
  const pulse = 1 + Math.sin(time * 2.2) * 0.04;
  const hurt = state.sunHurt;
  const flash = state.sunFlash;
  const radius = FIELD.sunRadius * pulse * (state.over ? 0.86 : 1);
  ctx.save();
  ctx.translate(FIELD.sunX, FIELD.sunY);
  const corona = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 2.4);
  corona.addColorStop(0, hurt > 0 ? 'rgba(255,80,90,0.55)' : 'rgba(255,180,60,0.55)');
  corona.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(time * 0.12);
  ctx.globalAlpha = state.over ? 0.35 : 0.7;
  ctx.fillStyle = hurt > 0 ? COLOR.danger : COLOR.sunRim;
  for (let i = 0; i < 10; i += 1) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, radius * 1.35);
    ctx.lineTo(-8, radius * 1.35);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(FIELD.sunX, FIELD.sunY);
  const core = ctx.createRadialGradient(-radius * 0.25, -radius * 0.25, 4, 0, 0, radius);
  core.addColorStop(0, state.over ? '#d8c8a0' : COLOR.sunCore);
  core.addColorStop(0.45, state.over ? '#8a7060' : COLOR.sunMid);
  core.addColorStop(1, state.over ? '#3a2a28' : COLOR.sunRim);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  if (flash > 0) {
    ctx.globalAlpha = flash * 2;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWarden(ctx, state) {
  const p = playerPoint(state);
  const angle = state.player.angle;
  ctx.save();
  for (let i = 0; i < state.player.trail.length; i += 1) {
    const bead = state.player.trail[i];
    ctx.globalAlpha = Math.max(0, bead.life / 0.35) * 0.45;
    ctx.fillStyle = COLOR.warden;
    ctx.beginPath();
    ctx.arc(bead.x, bead.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (state.player.pulseFlash > 0) {
    const t = state.player.pulseFlash / PLAYER.pulseFlash;
    ctx.save();
    ctx.translate(FIELD.sunX, FIELD.sunY);
    ctx.strokeStyle = `rgba(127,240,212,${0.55 * t})`;
    ctx.lineWidth = 6 * t;
    ctx.beginPath();
    ctx.arc(0, 0, FIELD.ringRadius - 20, angle - PLAYER.pulseCone * 0.5, angle + PLAYER.pulseCone * 0.5);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,243,180,${0.35 * t})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, FIELD.ringRadius - PLAYER.pulseReach, angle - PLAYER.pulseCone * 0.5, angle + PLAYER.pulseCone * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angle + Math.PI / 2);
  const blink = state.invuln > 0 && Math.floor(state.invuln * 12) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = COLOR.warden;
  ctx.strokeStyle = COLOR.wardenEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER.size);
  ctx.lineTo(13, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#083830';
  ctx.beginPath();
  ctx.arc(0, -2, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function shardColor(kind) {
  if (kind === KIND_SPINNER) return COLOR.spinner;
  if (kind === KIND_BURSTER) return COLOR.burster;
  if (kind === KIND_HEAVY) return COLOR.heavy;
  return COLOR.shard;
}

function drawShards(ctx, state) {
  for (let i = 0; i < state.shards.length; i += 1) {
    const shard = state.shards[i];
    const x = FIELD.sunX + Math.cos(shard.angle) * shard.radius;
    const y = FIELD.sunY + Math.sin(shard.angle) * shard.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(shard.spin);
    ctx.fillStyle = shardColor(shard.kind);
    ctx.strokeStyle = COLOR.shardEdge;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const s = shard.size;
    if (shard.kind === KIND_HEAVY) {
      ctx.moveTo(-s, -s * 0.4);
      ctx.lineTo(s, -s * 0.6);
      ctx.lineTo(s * 0.6, s);
      ctx.lineTo(-s * 0.7, s * 0.7);
    } else {
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.85, s * 0.6);
      ctx.lineTo(-s * 0.85, s * 0.6);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawMotes(ctx, state) {
  for (let i = 0; i < state.motes.length; i += 1) {
    const mote = state.motes[i];
    const x = FIELD.sunX + Math.cos(mote.angle) * mote.radius;
    const y = FIELD.sunY + Math.sin(mote.angle) * mote.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(mote.angle);
    ctx.globalAlpha = Math.min(1, mote.life);
    ctx.fillStyle = COLOR.mote;
    ctx.beginPath();
    ctx.moveTo(0, -mote.size);
    ctx.lineTo(mote.size, 0);
    ctx.lineTo(0, mote.size);
    ctx.lineTo(-mote.size, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawFx(ctx, state) {
  for (let i = 0; i < state.sparks.length; i += 1) {
    const spark = state.sparks[i];
    ctx.globalAlpha = Math.max(0, spark.life / (spark.max || 0.55));
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '700 16px Trebuchet MS, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < state.pops.length; i += 1) {
    const pop = state.pops[i];
    ctx.globalAlpha = Math.max(0, pop.life / 0.8);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
}

function padScore(score) {
  return String(Math.max(0, Math.floor(score))).padStart(6, '0');
}

function drawWicks(ctx, lives) {
  for (let i = 0; i < 3; i += 1) {
    const x = 46 + i * 28;
    const y = 54;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < lives ? COLOR.sunMid : '#3a3340';
    ctx.strokeStyle = i < lives ? COLOR.sunCore : '#6a6270';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.bezierCurveTo(-9, 2, -6, -8, 0, -11);
    ctx.bezierCurveTo(6, -8, 9, 2, 0, 11);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,15,0.35)';
  ctx.fillRect(0, 0, VIEW.width, 78);

  ctx.fillStyle = COLOR.hudDim;
  ctx.font = '700 13px Trebuchet MS, Segoe UI, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WICKS', 32, 28);
  drawWicks(ctx, state.lives);

  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.hudDim;
  ctx.fillText('SCORE', VIEW.width / 2, 26);
  ctx.fillStyle = COLOR.hud;
  ctx.font = '700 46px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText(padScore(state.score), VIEW.width / 2, 68);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLOR.hudDim;
  ctx.font = '700 13px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 36, 28);
  ctx.fillStyle = COLOR.ring;
  ctx.font = '700 36px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText(String(state.wave).padStart(2, '0'), VIEW.width - 36, 66);

  if (state.combo > 1 && !state.over) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOR.good;
    ctx.font = '700 18px Trebuchet MS, Segoe UI, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, VIEW.width / 2, 104);
  }
  ctx.restore();
}

export function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,15,0.28)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.ring;
  ctx.font = '700 18px Trebuchet MS, Segoe UI, sans-serif';
  ctx.letterSpacing = '0.46em';
  ctx.fillText('A HALO AROUND A SLEEPING SUN', VIEW.width / 2, 150);
  ctx.letterSpacing = '0.2em';
  ctx.fillStyle = COLOR.hud;
  ctx.font = '800 96px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('AUREOLE', VIEW.width / 2, 250);
  ctx.letterSpacing = '0';
  ctx.fillStyle = COLOR.warden;
  ctx.font = '700 22px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('KEEP THE SLEEPING SUN', VIEW.width / 2, 292);
  ctx.fillStyle = COLOR.hud;
  ctx.font = '16px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('Move around the halo with the mouse or A / D. Pulse with click or Space to knock shards out.', VIEW.width / 2, 600);
  ctx.fillText('A shard that touches the core costs a wick. Catch teal motes. Close hushes pay more.', VIEW.width / 2, 626);
  ctx.fillStyle = COLOR.ring;
  ctx.font = '700 20px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('PRESS ANY KEY  ·  CLICK TO BEGIN', VIEW.width / 2, 670);
  ctx.restore();
}

export function drawOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,6,15,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.danger;
  ctx.font = '700 18px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText(state.lastHitReason || 'The core went quiet', VIEW.width / 2, 230);
  ctx.fillStyle = COLOR.hud;
  ctx.font = '800 64px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('THE SUN WENT DARK', VIEW.width / 2, 300);
  ctx.fillStyle = COLOR.hudDim;
  ctx.font = '700 18px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 360);
  ctx.fillStyle = COLOR.ring;
  ctx.font = '800 80px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText(padScore(state.score), VIEW.width / 2, 450);
  ctx.fillStyle = COLOR.hud;
  ctx.font = '16px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText(`Wave ${state.wave}   ·   Best combo x${Math.max(1, state.bestCombo)}`, VIEW.width / 2, 500);
  ctx.fillStyle = COLOR.warden;
  ctx.font = '700 20px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText('PRESS R TO REKINDLE', VIEW.width / 2, 620);
  ctx.restore();
}

export function drawBanner(ctx, state) {
  if (state.bannerT <= 0 || !state.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.bannerT);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.hud;
  ctx.font = '800 42px Trebuchet MS, Segoe UI, sans-serif';
  ctx.fillText(state.banner, VIEW.width / 2, 420);
  ctx.restore();
}

export function drawFrame(ctx, dpr, state, screen, time) {
  letterbox(ctx, dpr);
  drawBackdrop(ctx, time);
  drawHalo(ctx, time, state.sunHurt);
  drawSun(ctx, state, time);
  drawMotes(ctx, state);
  drawShards(ctx, state);
  drawWarden(ctx, state);
  drawFx(ctx, state);
  drawHud(ctx, state);
  if (screen === SCREEN.TITLE) drawTitle(ctx, state);
  if (screen === SCREEN.OVER) drawOver(ctx, state);
  else drawBanner(ctx, state);
}

export { SCREEN };
