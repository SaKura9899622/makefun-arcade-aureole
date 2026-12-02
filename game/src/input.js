// Keyboard and mouse for orbiting the halo and firing a pulse.
export function attachInput(canvas) {
  const keys = new Set();
  let pointerX = FIELD_FALLBACK_X;
  let pointerY = FIELD_FALLBACK_Y;
  let pointerInside = false;
  let pulseQueued = false;
  let startQueued = false;
  let restartQueued = false;
  let muteQueued = false;

  function onKey(event, down) {
    const key = event.key;
    if (down && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar'].includes(key)) {
      event.preventDefault();
    }
    const name = key.length === 1 ? key.toLowerCase() : key;
    if (down) keys.add(name);
    else keys.delete(name);
    if (down && (key === ' ' || key === 'Spacebar' || key === 'Enter')) pulseQueued = true;
    if (down && (key === ' ' || key === 'Spacebar' || key === 'Enter' || key === 'z' || key === 'Z')) startQueued = true;
    if (down && (key === 'r' || key === 'R')) restartQueued = true;
    if (down && (key === 'm' || key === 'M')) muteQueued = true;
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointerY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    pointerInside = true;
  }

  window.addEventListener('keydown', (event) => onKey(event, true));
  window.addEventListener('keyup', (event) => onKey(event, false));
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('pointerdown', (event) => {
    onPointer(event);
    pulseQueued = true;
    startQueued = true;
    if (event.button === 0) event.preventDefault();
  });
  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
  });

  return {
    read() {
      const left = keys.has('ArrowLeft') || keys.has('a');
      const right = keys.has('ArrowRight') || keys.has('d');
      let turn = 0;
      if (left && !right) turn = -1;
      if (right && !left) turn = 1;
      return {
        turn,
        pointerX,
        pointerY,
        pointerInside,
        pulse: pulseQueued,
      };
    },
    consumePulse() {
      const value = pulseQueued;
      pulseQueued = false;
      return value;
    },
    consumeStart() {
      const value = startQueued;
      startQueued = false;
      return value;
    },
    consumeRestart() {
      const value = restartQueued;
      restartQueued = false;
      return value;
    },
    consumeMute() {
      const value = muteQueued;
      muteQueued = false;
      return value;
    },
  };
}

const FIELD_FALLBACK_X = 640;
const FIELD_FALLBACK_Y = 372;
