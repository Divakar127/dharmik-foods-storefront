import * as T from "three";
import { TAU, createStage, idle, track, type SceneHandle, type SceneOptions } from "../../components/showcase-3d/stage";
import { createDipper } from "./dipper";
import { threadStart } from "./drip";
import type { Honey } from "./honeys";
import { createJarKit, jarHeight, type Jar } from "./jar";
import { drawLabels, loadLabelFonts, loadPicture } from "./labels";
import { absorption, fullLevel, honeyFloor, honeyMaterial, honeyUniforms, threadGeometry, type HoneyUniforms } from "./liquid";
import { honeyStudio } from "./studio";

const { clamp, lerp } = T.MathUtils;
/** Scroll position (viewport heights) against the moment of the scene below. Moments with details to read get the scroll; the moves between them are quick. */
const timeline: [number, number][] = [[0, 0], [.5, 1.05], [1.6, 2.5], [1.92, 3.4], [2.76, 4.12], [3.12, 5.75], [3.8, 6.5], [4.26, 7.4], [4.7, 7.6]];
/** Straight lines between evenly spaced values, carrying on past the last. */
const between = (x: number, values: number[]) => { const i = Math.min(Math.floor(x), values.length - 2); return lerp(values[i], values[i + 1], x - i); };
/** From here on each jar shows its own honey; before it, one jar changes colour as the visitor chooses. */
const labelledFrom = 2.9;

/** `names` gives the captions, in the order of `honeys`, that stand under the jars in the final line-up. */
export async function createHoneyScene({ canvas, reducedMotion, onPick }: SceneOptions, honeys: Honey[], names: () => HTMLElement[]): Promise<SceneHandle> {
  const count = honeys.length;
  const stage = createStage(canvas, reducedMotion, honeyStudio), { renderer, world, small, user, view, ray } = stage;
  const sigmas = honeys.map(item => absorption(item.swatch, item.strength)), lights = honeys.map(item => new T.Color(item.light)), pages = honeys.map(item => new T.Color(item.page)), page = pages[0].clone();

  // Everything below is modelled in millimetres; `set` scales it to the page and `rig` belongs to the visitor.
  const set = new T.Group(), rig = new T.Group(); set.add(rig); world.add(set);
  stage.scene.environmentIntensity = .74;
  const live = honeyUniforms(), sigma = live.uSigma.value, light = live.uLight.value; sigma.copy(sigmas[0]); light.copy(lights[0]);
  const coat = honeyMaterial("coat", live, !small), dipper = createDipper(!small, coat), pour = new T.Group(), strand = threadGeometry(small ? 200 : 380, small ? 14 : 24);
  // Two threads share the honey but not their length: the one that falls, and the stub left hanging when it breaks.
  const hang = () => {
    const uniforms: HoneyUniforms = { ...live, uTop: { value: -threadStart }, uEnd: { value: -60 }, uWidth: { value: 1 }, uBulb: { value: 0 }, uLoose: { value: 0 }, uPour: { value: 0 } };
    const material = honeyMaterial("thread", uniforms), mesh = new T.Mesh(strand, material); mesh.frustumCulled = false; pour.add(mesh);
    return { uniforms, material, mesh };
  };
  const thread = hang(), stub = hang(); pour.add(dipper.group); rig.add(pour);

  await loadLabelFonts();
  const kit = createJarKit(small ? 72 : 144, small ? 512 : 1024, !small);
  const jars = honeys.map((_, index) => {
    const jar = kit.build(), place = new T.Group(); place.add(jar.group, jar.ground); place.visible = false; set.add(place);
    jar.uniforms.uSigma.value.copy(sigmas[index]); jar.uniforms.uLight.value.copy(lights[index]); jar.uniforms.uPage.value = page;
    return { jar, place, pressed: 0 };
  });

  let selected = 0, shown = 0, carousel = 0, spin = 0, spinning = false;
  /** Seconds since the page opened, for the first drop, and the springs that give the honey its weight. */
  let age = 0, lastYaw = 0;
  const sway = new T.Vector2(), swayPush = new T.Vector2(), tilt = new T.Vector2(), tiltPush = new T.Vector2();
  let recoil = 0, recoilPush = 0, broken = false;

  /** Damped springs, stepped finely enough to stay stable on slow frames. */
  function swing(delta: number) {
    const turned = delta > 0 ? clamp((user.yaw - lastYaw) / delta, -14, 14) : 0; lastYaw = user.yaw;
    const steps = Math.max(1, Math.ceil(delta / .012)), h = delta / steps;
    for (let i = 0; i < steps; i++) {
      // The thread trails behind the turn; the honey in the jar is slower and heavier.
      swayPush.x += (-turned * 9 - sway.x * 46 - swayPush.x * 4.2) * h; swayPush.y += (user.pitch * 60 - sway.y * 46 - swayPush.y * 4.2) * h; sway.addScaledVector(swayPush, h);
      tiltPush.x += (turned * .5 - tilt.x * 24 - tiltPush.x * 5) * h; tiltPush.y += (-user.pitch * 5 - tilt.y * 24 - tiltPush.y * 5) * h; tilt.addScaledVector(tiltPush, h);
      recoilPush += ((broken ? 1 : 0) * 120 - recoil * 120 - recoilPush * 7) * h; recoil += recoilPush * h;
    }
    tilt.clampLength(0, .13); live.uSway.value.copy(sway);
  }

  function fillJar(jar: Jar, level: number, poured: number, time: number, lidOn: boolean, main: boolean) {
    const { uniforms } = jar, full = clamp((level - honeyFloor) / (fullLevel - honeyFloor), 0, 1);
    // An empty jar keeps its honey just under the floor.
    uniforms.uSteps.value = main ? 72 : 44; uniforms.uLevel.value = full > .004 ? level : honeyFloor - 6; uniforms.uFull.value = full; uniforms.uLid.value = lidOn ? 1 : 0;
    uniforms.uPour.value = poured; uniforms.uTime.value = time; uniforms.uGlow.value = live.uGlow.value; uniforms.uTilt.value.copy(tilt);
  }

  /** 0 when the page is taller than wide and copy sits above or below the jar, 1 when it sits beside it. */
  const breadth = () => clamp((view.aspect - .9) / .5, 0, 1);
  /** Upright screens: how big the jar can be and where it goes, given that copy takes a fixed number of pixels. `tall` is the world height of the view. */
  function upright() {
    const h = Math.max(view.height, 420), tall = 6.48, free = h - 350, jar = Math.min(free * .86, h * .42), v = clamp((h - 236) / 495 * 728 / h, .6, 1.1);
    return { scale: jar / h * tall / 91, y: (.5 - free / 2 / h) * tall, vScale: .0094 * v, vY: ((116 + 66 * v * h / 728) / h - .5) * tall };
  }

  /** Where a jar stands in the V, by how many places it is from the middle: across, up and back. Wide screens use depth; a phone has height instead. */
  function formation(far: number) {
    const reach = clamp(view.aspect / 2.1, .74, 1.15), phone = [between(far, [0, 66, 101, 134]) * clamp(view.aspect / .54, 1, 1.4), between(far, [0, 142, 254, 366]), far * 6], desk = [between(far, [0, 91, 187, 286]) * reach, far * 17, far * 50];
    return phone.map((value, index) => lerp(value, desk[index], breadth()));
  }

  function pose(time: number) {
    const { t } = stage, wide = breadth(), up = upright(), breath = reducedMotion ? 0 : Math.sin(time * .75);
    const at = (...keys: [number, number, number][]) => track(t, keys.map(([when, phone, desktop]) => [when, lerp(phone, desktop, wide)]));
    const ring = track(t, [[6.8, 0], [7.4, 1]]);

    set.scale.setScalar(at([0, .05, .066], [1.1, .0255, .0285], [2.55, .0255, .0285], [3.2, up.scale, .0435], [4.1, up.scale, .0435], [4.65, up.scale, .05], [5.1, up.scale, .05], [5.7, up.scale, .062], [6.5, up.scale, .062], [7.3, up.vScale, .0245]));
    set.position.set(at([0, .4, 1.35], [1.1, .3, .1], [2.55, .3, .1], [3.2, 0, -1.5], [4.1, 0, -1.5], [4.65, 0, 1.1], [5.1, 0, 1.1], [5.7, 0, 1.2], [6.5, 0, 1.2], [7.2, 0, 0]), at([0, -.3, -.1], [1.1, 1.05, 1], [2.55, 1.05, 1], [3.2, up.y, -.05], [4.1, up.y, -.05], [4.65, up.y, -.05], [5.1, up.y, -.05], [6.5, up.y, -.05], [7.3, up.vY, -1]), 0);
    set.rotation.x = track(t, [[.5, .05], [1.1, .28], [2.6, .28], [3.3, lerp(.2, .06, wide)], [4.2, lerp(.2, .06, wide)], [4.7, .3], [5.1, .3], [5.6, lerp(.18, .03, wide)], [6.6, lerp(.18, .03, wide)], [7.3, lerp(.14, .3, wide)]]) + user.pitch * .5 * (1 - track(t, [[2.7, 0], [3.1, 1]]));
    const solo = track(t, [[2.7, 0], [3.1, 1]]);
    rig.rotation.set(0, user.yaw * (1 - solo) + track(t, [[0, -.12], [1.1, .35], [2.6, .8]]), 0);

    // Pouring: the jar rises into the thread, fills, and the thread lets go.
    const level = track(t, [[1.12, honeyFloor], [2.5, fullLevel]]), jarY = track(t, [[.3, -215], [1.1, -42], [2.55, -42], [3.2, 0]]);
    const dipperY = track(t, [[0, -14], [1.1, 30], [2.6, 30], [3.05, 200]]) + breath * .4, surface = jarY - jarHeight / 2 + level - dipperY + .4, inJar = dipperY - jarY + jarHeight / 2;
    const letGo = clamp((t - 2.5) / .2, 0, 1), landing = track(t, [[.98, 0], [1.14, 1], [2.56, 1], [2.74, 0]]);
    broken = letGo > 0;
    pour.position.y = dipperY; pour.visible = t < 3.05; live.uTime.value = reducedMotion ? 2 : time;
    // On opening, a drop swells at the tip, breaks loose and draws the first thread down behind it.
    const first = reducedMotion ? 9 : Math.max(age - .5, 0), drop = -threadStart - 9.5 - Math.min(first, .55) * 9 - 260 * Math.max(first - .45, 0) ** 2.1;
    const { uniforms: a } = thread, { uniforms: b } = stub, falling = drop > surface;
    a.uEnd.value = falling ? drop : surface; a.uBulb.value = falling ? 3.9 + .5 * Math.min(first, 1) : 0; a.uPour.value = falling ? 0 : landing;
    a.uTop.value = broken ? lerp(-threadStart - 9, surface + 5, letGo * letGo) : -threadStart; a.uLoose.value = broken ? 1 : 0; a.uWidth.value = track(t, [[2.2, 1], [2.5, .62]]);
    thread.mesh.visible = letGo < 1;
    // What is left behind springs back up into a hanging bead.
    stub.mesh.visible = broken; b.uEnd.value = -threadStart - lerp(26, 9.5, recoil); b.uBulb.value = lerp(1, 3.1, clamp(recoil, 0, 1.2)); b.uWidth.value = lerp(.6, .85, clamp(recoil, 0, 1));
    live.uGlow.value = track(t, [[4.2, 0], [4.7, .8], [5.1, .8], [5.6, 0]]);

    const scripted = track(t, [[2.7, -TAU * .75], [3.45, 0], [4.15, 0], [4.7, 1.42], [5.1, 1.72], [5.75, Math.PI], [6.5, Math.PI], [7.2, TAU]]);
    const lidDrop = track(t, [[2.68, 120], [3, 4.5], [3.25, 0]]), lidTurn = track(t, [[2.9, 5.6], [3.25, 0]]), wrap = track(t, [[2.95, 0], [3.4, 1]]);
    const flip = spin * spin * (3 - 2 * spin) * TAU;
    jars.forEach(({ jar, place, pressed }, index) => {
      let slot = index - (ring > 0 ? carousel : shown); slot -= Math.round(slot / count) * count;
      const main = index === shown, far = Math.abs(slot), front = ring > 0 ? clamp(1 - far, 0, 1) : main ? 1 : 0;
      place.visible = main ? t > .3 : ring > .001;
      if (!place.visible) return;
      const [across, rise, back] = formation(far), side = Math.sign(slot);
      place.position.set(side * (across * ring + (1 - ring) * far * 160), main && t < 3.3 ? jarY : rise * ring, -back * ring);
      // A jar leaving one tip of the V shrinks away before it appears at the other.
      place.scale.setScalar(lerp(1, lerp(lerp(.86, 1, wide), lerp(1.38, 1.14, wide), front) * lerp(1, clamp(view.aspect / 2, .74, 1), wide) * clamp((3.5 - far) / .4, .001, 1), ring));
      jar.group.rotation.set(front * user.pitch * solo, front * (user.yaw + scripted + (main ? flip : 0)) - slot * .16 * ring, 0);
      jar.ground.rotation.x = front * user.pitch * solo; jar.presence.value = main ? track(t, [[.85, 0], [1.15, 1]]) : ring;
      jar.lid.visible = !main || t > 2.68; jar.lid.position.y = -jarHeight / 2 + (main ? lidDrop : 0); jar.lid.rotation.y = main ? lidTurn : 0;
      jar.wrap.value = Math.min(main ? wrap : 1, pressed) * 1.001; jar.uniforms.uPaper.value = pressed * (main ? wrap : 1);
      fillJar(jar, main ? level : fullLevel, main ? landing : 0, live.uTime.value, main ? lidDrop < 8 : true, front > .5);
      // The falling thread is a mesh above the rim; inside the glass it is part of what the jar traces.
      jar.uniforms.uThread.value.set(a.uTop.value + inJar, 0, 1.2 * a.uWidth.value, main && landing > .01 && thread.mesh.visible ? 1 : 0);
      const blend = main && t < labelledFrom;
      jar.uniforms.uSigma.value.copy(blend ? sigma : sigmas[index]); jar.uniforms.uLight.value.copy(blend ? light : lights[index]);
    });
  }

  const foot = new T.Vector3();
  /** Keeps each name under its own jar. */
  function placeNames() {
    if (stage.t < 6.8) return;
    names().forEach((name, index) => {
      const { place } = jars[index]; if (!place.visible) return;
      place.localToWorld(foot.set(0, -jarHeight / 2, 34)).project(stage.camera);
      name.style.transform = `translate(${((foot.x + 1) / 2 * view.width).toFixed(1)}px,${((1 - foot.y) / 2 * view.height).toFixed(1)}px) translateX(-50%)`;
      name.style.opacity = place.scale.x > .6 ? "1" : "0";
    });
  }

  let last: number[] = [], slow = 0, pace = 1;
  /** If frames keep arriving late while things move, trade some sharpness for smoothness. A jar at rest is always redrawn at full sharpness. */
  function keepPace(delta: number) {
    if (delta === 0 || age < 1.5) return;
    slow = clamp(slow + (delta > .024 ? delta : -delta * 1.5), 0, 1);
    if (slow > .35 && pace > .61) { pace = Math.max(.6, pace * .8); slow = 0; }
  }

  const update = (time: number, delta: number, ease: (rate: number) => number) => {
    const { t } = stage, jump = reducedMotion || delta === 0;
    sigma.lerp(sigmas[selected], ease(5)); light.lerp(lights[selected], ease(5)); page.lerp(pages[selected], ease(5));
    let step = selected - carousel; step -= Math.round(step / count) * count; carousel += step * ease(6);
    // Once the jar is labelled, a new choice turns it round and swaps it while its back is to the reader.
    if (shown !== selected && !spinning) { if (jump || t < labelledFrom || t > 6.8) shown = selected; else spinning = true; }
    if (spinning) { spin += delta * 1.5; if (spin >= .5) shown = selected; if (spin >= 1 || jump) { spin = 0; spinning = false; shown = selected; } }
    jars.forEach(item => { if (item.jar.labelled) item.pressed = Math.min(1, item.pressed + Math.max((1 - item.pressed) * ease(7), .001)); });
    if (delta > 0) age += delta;
    if (!reducedMotion) swing(delta);
    pose(time);
    keepPace(delta);
    // Past the pour the jar stands still until someone scrolls, turns it or picks another honey.
    const now = [t, user.yaw, user.pitch, carousel, spin, shown, tilt.x, tilt.y, sigma.x, page.r, light.b, jars.reduce((sum, item) => sum + item.pressed, 0)];
    const still = t > 3.4 && now.every((value, index) => Math.abs(value - (last[index] ?? 9)) < 2e-5); last = now;
    const detail = still ? 1 : pace, sharpen = stage.detail !== detail; if (sharpen) stage.detail = detail;
    return !still || sharpen;
  };
  const tap = () => {
    if (stage.t < 7.1) return;
    const hit = jars.findIndex(({ place }, index) => index !== selected && place.visible && ray.intersectObject(place, true).length > 0);
    if (hit >= 0) onPick(hit);
  };
  const dispose = () => { dipper.dispose(); strand.dispose(); coat.dispose(); thread.material.dispose(); stub.material.dispose(); jars.forEach(({ jar }) => jar.dispose()); kit.dispose(); };

  // One jar is enough to compile every glass, honey and metal shader; the other six reuse them.
  jars[0].place.visible = true; await stage.compile(set); jars[0].place.visible = false;
  const handle = stage.start({ update, after: placeNames, tap, dispose, select(index) { selected = index; } });
  const prepare = async () => {
    const pixels = small ? 1984 : 2976;
    while (!stage.disposed) {
      await idle();
      // Whatever the visitor has chosen gets its label first.
      const index = [selected, ...honeys.keys()].find(item => !jars[item].jar.labelled);
      if (index === undefined || stage.disposed) return;
      const picture = await loadPicture(honeys[index].id); if (stage.disposed) return;
      const art = drawLabels(honeys[index], pixels, picture), colour = stage.texture(art.colour, true), mask = stage.texture(art.mask);
      await idle(); if (stage.disposed) { colour.dispose(); mask.dispose(); return; }
      renderer.initTexture(colour); renderer.initTexture(mask); jars[index].jar.addLabels(colour, mask);
    }
  };
  prepare().catch(error => console.error("3D honey: some labels could not be prepared", error));
  return { ...handle, setProgress: (value, immediate) => handle.setProgress(track(value, timeline), immediate) };
}
