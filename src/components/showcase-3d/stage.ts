import * as T from "three";

/** What every 3D story needs: a studio, a renderer, damped scrolling and a product the visitor can twist. */
export type SceneOptions = { canvas: HTMLCanvasElement; reducedMotion: boolean; onPick: (index: number) => void };
export type SceneHandle = {
  setRunning(next: boolean): void;
  setProgress(next: number, immediate?: boolean): void;
  select(index: number): void;
  turn(yaw: number, pitch: number): void;
  settle(): void;
  dispose(): void;
};
type Parts = {
  /** Poses the scene for this frame. A `delta` of 0 means "jump to the final state". Return false when nothing has moved, and the last picture is kept. */
  update(time: number, delta: number, ease: (rate: number) => number): void | boolean;
  after?(): void;
  hover?(event: PointerEvent): void;
  tap?(): void;
  select(index: number): void;
  dispose(): void;
};
export type Stage = ReturnType<typeof createStage>;

const { clamp, lerp } = T.MathUtils;
export const TAU = Math.PI * 2;

/** Eased keyframes over scroll position. */
export function track(t: number, keys: [at: number, value: number][]) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [end, value] = keys[i], [start, from] = keys[i - 1];
    if (t < end) { const x = (t - start) / (end - start); return lerp(from, value, x * x * (3 - 2 * x)); }
  }
  return keys[keys.length - 1][1];
}

export function seeded(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/** Waits for a quiet moment, so background work does not interrupt scrolling. Safari has no idle callback. */
export const idle = () => new Promise<void>(resolve => {
  if ("requestIdleCallback" in window) requestIdleCallback(() => resolve(), { timeout: 400 }); else setTimeout(resolve, 60);
});

/** Softbox studio used only for reflections: metal and glass look flat without something bright to mirror. */
function studio(renderer: T.WebGLRenderer) {
  const room = new T.Scene(); room.background = new T.Color("#8d918b");
  const box = new T.PlaneGeometry(1, 1), used: T.Material[] = [];
  const panel = (x: number, y: number, z: number, w: number, h: number, power: number, colour = "#ffffff") => {
    const material = new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(power), side: T.DoubleSide }); used.push(material);
    const mesh = new T.Mesh(box, material); mesh.position.set(x, y, z); mesh.scale.set(w, h, 1); mesh.lookAt(0, 0, 0); room.add(mesh);
  };
  panel(-6, 1.5, 3.5, 2.2, 9, 7); panel(6.5, 1, 1.5, 1.3, 9, 5, "#fff3df"); panel(0, 7, 1, 7, 4, 2.6);
  panel(1.5, 1, 9, 5, 5, .8); panel(-3, 0, -8, 3, 8, 2.4); panel(0, -7, 0, 10, 10, .35, "#c9b79a"); panel(3.4, 0, 6, .6, 9, .1, "#101010"); panel(-3.2, 0, 6.6, .5, 9, .1, "#101010");
  const generator = new T.PMREMGenerator(renderer), target = generator.fromScene(room, .025);
  generator.dispose(); box.dispose(); used.forEach(item => item.dispose());
  return target;
}

/** `reflections` replaces the default softbox studio. */
export function createStage(canvas: HTMLCanvasElement, reducedMotion: boolean, reflections = studio) {
  const small = Math.min(innerWidth, innerHeight) < 620;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, .1, 60); camera.position.z = 13;
  const environment = reflections(renderer); scene.environment = environment.texture; scene.environmentIntensity = .72;
  const key = new T.DirectionalLight("#fff4e2", 2.1); key.position.set(-4, 7, 6); key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .025;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  const fill = new T.DirectionalLight("#f2f6ff", .7); fill.position.set(1.5, -2.5, 8);
  const world = new T.Group(); scene.add(key, fill, world);

  const view = { width: 1, height: 1, aspect: 1, /** 0 on a phone held upright, 1 on a desktop. */ wide: 1 };
  const user = { yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0, velocity: 0, dragging: false };
  const pointer = new T.Vector2(9, 9), ray = new T.Raycaster();
  let parts: Parts | null = null, observer: ResizeObserver | null = null;
  let detail = 1, target = 0, t = 0, frame = 0, last = 0, running = false, disposed = false;

  const fit = () => {
    view.width = canvas.clientWidth || 1; view.height = canvas.clientHeight || 1; view.aspect = view.width / view.height; view.wide = clamp((view.aspect - .55) / .9, 0, 1);
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2) * detail); renderer.setSize(view.width, view.height, false);
    camera.aspect = view.aspect; camera.updateProjectionMatrix();
  };
  /** Turn back to the front by the shortest way, so the label faces the reader again. */
  const settle = () => { user.yawTo = Math.round(user.yawTo / TAU) * TAU; user.pitchTo = 0; user.velocity = 0; };

  const draw = (delta: number) => {
    if (!parts) return;
    const ease = (rate: number) => delta === 0 || reducedMotion ? 1 : 1 - Math.exp(-delta * rate);
    t += (target - t) * ease(9);
    if (!user.dragging && !reducedMotion) { user.yawTo += user.velocity * delta; user.velocity *= Math.exp(-delta * 2.6); user.pitchTo *= Math.exp(-delta * 1.4); }
    user.yaw += (user.yawTo - user.yaw) * ease(14); user.pitch += (user.pitchTo - user.pitch) * ease(14);
    if (parts.update(performance.now() / 1000, delta, ease) === false && delta > 0) return;
    renderer.render(scene, camera);
    parts.after?.();
  };
  const loop = (now: number) => { frame = requestAnimationFrame(loop); const delta = Math.min((now - last) / 1000, .05); last = now; if (delta > 0) draw(delta); };
  const setRunning = (next: boolean) => {
    if (next === running) return; running = next;
    if (next) { last = performance.now(); frame = requestAnimationFrame(loop); } else cancelAnimationFrame(frame);
  };

  const aim = (event: PointerEvent) => { const box = canvas.getBoundingClientRect(); pointer.set((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2); ray.setFromCamera(pointer, camera); return ray; };
  let startX = 0, startY = 0, lastX = 0, lastY = 0, lastMove = 0;
  const down = (event: PointerEvent) => {
    if (event.button !== 0 || !event.isPrimary) return;
    user.dragging = true; user.velocity = 0; startX = lastX = event.clientX; startY = lastY = event.clientY; lastMove = event.timeStamp;
    canvas.setPointerCapture(event.pointerId); canvas.dataset.dragging = ""; parts?.hover?.(event);
  };
  const move = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    parts?.hover?.(event);
    if (!user.dragging) return;
    const dx = event.clientX - lastX, dy = event.clientY - lastY, gap = Math.max(event.timeStamp - lastMove, 8) / 1000;
    user.yawTo += dx * .0095; user.pitchTo = clamp(user.pitchTo + dy * .006, -1.1, 1.1);
    user.velocity = lerp(user.velocity, clamp(dx * .0095 / gap, -14, 14), .35);
    lastX = event.clientX; lastY = event.clientY; lastMove = event.timeStamp;
  };
  const up = (event: PointerEvent) => {
    if (!user.dragging) return;
    user.dragging = false; delete canvas.dataset.dragging;
    // Holding still before letting go means "stop here", not "keep spinning".
    if (event.timeStamp - lastMove > 90) user.velocity = 0;
    if (event.type !== "pointerup" || Math.hypot(event.clientX - startX, event.clientY - startY) > 6) return;
    aim(event); parts?.tap?.();
  };

  return {
    renderer, scene, camera, world, small, reducedMotion, view, user, ray, aim, fit,
    /** Damped scroll position, in viewport heights. */
    get t() { return t; },
    get disposed() { return disposed; },
    /** Fraction of full resolution, for scenes that are heavy on slow graphics chips. */
    get detail() { return detail; }, set detail(next: number) { detail = next; fit(); },
    /** Draws the current state again, without moving anything. */
    repaint() { renderer.render(scene, camera); },
    /** Compiles an object's shaders in parallel, off the main thread where the browser can. */
    async compile(object: T.Object3D) { if (!disposed) await renderer.compileAsync(object, camera, scene); },
    texture(source: HTMLCanvasElement, colour = false) {
      const texture = new T.CanvasTexture(source); texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      if (colour) texture.colorSpace = T.SRGBColorSpace;
      return texture;
    },
    start(next: Parts): SceneHandle {
      parts = next;
      canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
      observer = new ResizeObserver(() => { fit(); draw(0); }); observer.observe(canvas);
      fit(); draw(0);
      return {
        setRunning, settle,
        setProgress(value, immediate = false) {
          if (Math.abs(value - target) > .015 && !user.dragging) settle();
          target = value; if (immediate) t = value;
        },
        select(index) { settle(); next.select(index); },
        turn(yaw, pitch) { user.velocity = 0; user.yawTo += yaw; user.pitchTo = clamp(user.pitchTo + pitch, -1.1, 1.1); },
        dispose() {
          disposed = true; setRunning(false); observer?.disconnect(); parts = null;
          canvas.removeEventListener("pointerdown", down); canvas.removeEventListener("pointermove", move);
          canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up);
          next.dispose(); environment.dispose(); key.dispose(); renderer.dispose();
        },
      };
    },
  };
}
