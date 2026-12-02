// Boot, screen flow and the fixed-step loop for Aureole.
import { SCREEN, STEP, VIEW } from './config.js';
import { seedFrom } from './random.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { EVENT_CLOSE, EVENT_HIT, EVENT_KNOCK, EVENT_MOTE, EVENT_OVER, EVENT_PULSE, EVENT_WAVE, World, angleOf } from './world.js';
import { drawFrame, resizeCanvas } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const status = document.querySelector('#status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = seedFrom(params.get('seed') || 'aureole');
const frozenShot = Boolean(shotName);

const world = new World(seed);
const input = attachInput(canvas);
const audio = createAudio();

let screen = SCREEN.TITLE;
let dpr = 1;
let acc = 0;
let last = performance.now();
let clock = 0;

function announce() {
  if (!status) return;
  const state = world.state;
  if (screen === SCREEN.TITLE) {
    status.textContent = 'Aureole. Keep the sleeping sun. Press any key or click to begin.';
    return;
  }
  if (screen === SCREEN.OVER) {
    status.textContent = `The sun went dark. Final score ${state.score}. Press R to rekindle.`;
    return;
  }
  status.textContent = `Score ${state.score}, ${state.lives} wicks, wave ${state.wave}.`;
}

function beginPlay() {
  world.reset(seed);
  screen = SCREEN.PLAY;
  audio.resume();
  audio.wave();
  announce();
}

function handleEvents(events) {
  if (events & EVENT_PULSE) audio.pulse();
  if (events & EVENT_CLOSE) audio.knock(true);
  else if (events & EVENT_KNOCK) audio.knock(false);
  if (events & EVENT_MOTE) audio.mote();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) {
    screen = SCREEN.OVER;
    audio.over();
  }
}

function tick(dt) {
  if (input.consumeMute()) audio.toggleMute();
  if (frozenShot) return;

  if (screen === SCREEN.TITLE) {
    world.step(dt, 0.2, null, false, true);
    if (input.consumeStart() || input.consumePulse() || input.consumeRestart()) beginPlay();
    return;
  }
  if (screen === SCREEN.OVER) {
    if (input.consumeRestart() || input.consumeStart()) beginPlay();
    world.step(dt, 0, null, false, false);
    return;
  }

  const controls = input.read();
  input.consumeStart();
  const pulse = input.consumePulse();
  let aim = null;
  if (controls.pointerInside) aim = angleOf(controls.pointerX, controls.pointerY);
  const events = world.step(dt, controls.turn, aim, pulse, false);
  handleEvents(events);
  if (input.consumeRestart()) beginPlay();
}

function frame(now) {
  const elapsed = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozenShot) {
    acc += elapsed;
    clock += elapsed;
    while (acc >= STEP) {
      tick(STEP);
      acc -= STEP;
    }
  } else {
    clock = world.state.time;
  }
  drawFrame(canvas.getContext('2d'), dpr, world.state, screen, clock);
  if (Math.floor(clock * 4) !== Math.floor((clock - elapsed) * 4)) announce();
  requestAnimationFrame(frame);
}

function onResize() {
  if (frozenShot) {
    // Shot captures lock the buffer to the official view so screenshots stay 1280x720.
    const locked = 1;
    canvas.style.width = `${VIEW.width}px`;
    canvas.style.height = `${VIEW.height}px`;
    canvas.width = VIEW.width * locked;
    canvas.height = VIEW.height * locked;
    dpr = locked;
    document.body.style.margin = '0';
    document.body.style.background = '#000';
    canvas.style.position = 'fixed';
    canvas.style.left = '0';
    canvas.style.top = '0';
    return;
  }
  dpr = resizeCanvas(canvas);
}

if (frozenShot) {
  audio.setMuted(true);
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  clock = world.state.time;
}

onResize();
window.addEventListener('resize', onResize);
announce();
requestAnimationFrame(frame);
