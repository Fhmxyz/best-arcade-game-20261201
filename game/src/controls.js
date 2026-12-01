// Starlight Salvage — keyboard and mouse, kept in one place. The game reads
// `keys` (currently held), `tapped` (pressed since the last frame) and the
// mouse aim in arena coordinates; boot.js clears the taps each frame.
export function createControls(canvas) {
  const keys = new Set();
  const tapped = new Set();
  const aim = { x: 0, y: 0, inside: false };
  let mouseDown = false;
  let mouseTapped = false;

  function toArena(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    const key = event.code === 'Space' ? 'Space' : event.key;
    if (!event.repeat) tapped.add(key);
    keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code === 'Space' ? 'Space' : event.key);
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toArena(event);
    aim.x = p.x; aim.y = p.y; aim.inside = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toArena(event);
    aim.x = p.x; aim.y = p.y; aim.inside = true;
    mouseDown = true;
    mouseTapped = true;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    keys,
    aim,
    get mouseDown() { return mouseDown; },
    get mouseTapped() { return mouseTapped; },
    /** True once for the frame the key went down in. */
    tapped(key) { return tapped.has(key); },
    /** Forget this frame's taps; called at the end of every frame. */
    endFrame() {
      tapped.clear();
      mouseTapped = false;
    },
  };
}
