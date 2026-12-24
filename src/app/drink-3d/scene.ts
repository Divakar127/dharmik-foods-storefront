import * as T from "three";
import { TAU, createStage, idle, seeded, track, type SceneHandle, type SceneOptions, type Stage } from "../../components/showcase-3d/stage";
import { canHeight, createCanKit, createCondensation, createDropletMaterial } from "./can";
import { drinks, type AnchorId } from "./drinks";
import { createFruit, type Fruit } from "./fruits";
import { drawLabel, labelWidth, loadLabelFonts, panels, type FruitArt } from "./labels";

type Options = SceneOptions & { onAnchor: (id: AnchorId, x: number, y: number) => void };
const { clamp, lerp } = T.MathUtils;

/** Yaw that brings the nutrition panel round to the reader. */
const nutritionYaw = (.5 - panels.nutrition / labelWidth) * TAU;

/**
 * Photographs a fruit, whole and cut, so the can carries the same fruit the visitor just opened.
 * It borrows the page's own canvas and hands it back before the browser paints, so nothing flickers.
 */
function photograph({ renderer, scene, camera, world, fit, repaint }: Stage, fruit: Fruit, index: number, pixels: number): FruitArt {
  const home = fruit.group.parent, shown = fruit.group.visible, stand = new T.Group();
  stand.add(fruit.group); scene.add(stand); world.visible = false; fruit.group.visible = true;
  [fruit.top, fruit.bottom].forEach(half => { half.position.set(0, 0, 0); half.rotation.set(0, 0, 0); });
  renderer.setPixelRatio(1); renderer.setSize(pixels, pixels, false); camera.aspect = 1; camera.updateProjectionMatrix();
  const tall = drinks[index].id === "pineapple", long = drinks[index].id === "strawberry";
  const shoot = () => {
    renderer.render(scene, camera);
    const copy = document.createElement("canvas"); copy.width = copy.height = pixels;
    copy.getContext("2d")?.drawImage(renderer.domElement, 0, 0); return copy;
  };
  stand.scale.setScalar(tall ? 1.56 : 2.35); stand.position.y = tall ? -1.02 : long ? -.25 : -.2;
  stand.rotation.set(.12, -.5, long ? Math.PI / 2 - .22 : -.16);
  const whole = shoot();
  fruit.top.visible = false; stand.position.y = long ? -.1 : 0; stand.scale.setScalar(long ? 2.3 : 2.95);
  stand.rotation.set(long ? 1.36 : 1.2, .12, long ? Math.PI / 2 + .2 : 0, "ZYX");
  const cut = shoot();
  fruit.top.visible = true; scene.remove(stand); home?.add(fruit.group); fruit.group.visible = shown; world.visible = true;
  fit(); repaint();
  return { whole, cut };
}

export async function createDrinkScene({ canvas, reducedMotion, onAnchor, onPick }: Options): Promise<SceneHandle> {
  const stage = createStage(canvas, reducedMotion), { renderer, world, small, user, view, ray } = stage;
  const random = seeded(41);

  // Fruit. `place` follows the scroll, `twist` belongs to the visitor, `roll` turns the cut from flat to upright.
  const fruits: (Fruit | undefined)[] = drinks.map(() => undefined);
  const fruitPlace = new T.Group(), fruitTwist = new T.Group(), fruitRoll = new T.Group();
  fruitTwist.add(fruitRoll); fruitPlace.add(fruitTwist); world.add(fruitPlace);
  const growFruit = async (index: number) => {
    const fruit = createFruit(drinks[index].id, !small, seeded(41 + index * 17));
    await stage.compile(fruit.group);
    if (stage.disposed) { fruit.dispose(); return; }
    fruit.group.visible = index === shown; fruitRoll.add(fruit.group); fruits[index] = fruit;
  };

  // Cans share geometry; each has its own printed label.
  type Can = ReturnType<typeof kit.build> & { place: T.Group; twist: T.Group; textures: T.CanvasTexture[]; arrived: number };
  const kit = createCanKit(small ? 72 : 128);
  const cans: (Can | undefined)[] = drinks.map(() => undefined);
  const labelPixels = Math.min(small ? 2048 : 4096, renderer.capabilities.maxTextureSize);
  const beads = createCondensation(small ? 260 : 620, random);
  const canScale = 4.1 / canHeight;
  const fillCan = async (index: number, fruit: Fruit) => {
    const photographs = photograph(stage, fruit, index, small ? 640 : 1100);
    await idle(); if (stage.disposed) return;
    const art = drawLabel(drinks[index], labelPixels, photographs);
    const colour = stage.texture(art.colour, true), mask = stage.texture(art.mask), textures = [colour, mask];
    const built = kit.build(colour, mask), place = new T.Group(), twist = new T.Group();
    twist.add(built.group); place.add(twist); place.visible = false;
    await idle(); if (!stage.disposed) renderer.initTexture(colour);
    await idle(); if (!stage.disposed) { renderer.initTexture(mask); await stage.compile(place); }
    if (stage.disposed) { built.print.dispose(); textures.forEach(item => item.dispose()); return; }
    world.add(place); cans[index] = { ...built, place, twist, textures, arrived: 0 };
  };

  // Juice thrown out as the fruit splits.
  const dropCount = small ? 40 : 90;
  const dropGeometry = new T.SphereGeometry(1, 20, 14);
  const dropMaterial = createDropletMaterial(.86); dropMaterial.uniforms.uTint.value.set(drinks[0].splash);
  const drops = new T.InstancedMesh(dropGeometry, dropMaterial, dropCount); drops.frustumCulled = false; world.add(drops);
  const dropPaths = Array.from({ length: dropCount }, () => {
    const angle = random() * TAU, reach = 1.6 + random() * 3.4;
    return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * .8 + .9, z: (random() - .3) * 3, size: .025 + .1 * random() ** 2.5, spin: random() * TAU };
  });
  const dropMatrix = new T.Matrix4(), dropPosition = new T.Vector3(), dropTurn = new T.Quaternion(), dropScale = new T.Vector3(), dropEuler = new T.Euler();

  let selected = 0, carousel = 0, shown = 0, swap = 1;
  const scratch = new T.Vector3();
  let rippleAt = 0;

  function pose(time: number) {
    const { t } = stage, { wide } = view, fit = lerp(.74, 1, wide), still = reducedMotion ? 0 : 1;
    const sway = Math.sin(time * .8) * .05 * still;

    world.rotation.x = track(t, [[.25, .12], [1.05, .66], [1.95, .66], [2.4, 0]]) * (t < 3.6 ? 1 : 0);
    const open = track(t, [[.4, 0], [1.05, 1], [1.95, 1], [2.4, 0]]);
    const burst = track(t, [[2.72, 0], [2.86, .07], [3.5, 1]]);
    const fruit = fruits[shown];
    fruitPlace.visible = t < 3.5;
    if (fruitPlace.visible && fruit) {
      const { heroScale, heroY, heroRoll, openScale, lift } = fruit.layout, pop = swap * swap * (3 - 2 * swap);
      fruitPlace.position.set(track(t, [[0, lerp(.1, 2.15, wide)], [.95, 0]]), track(t, [[0, lerp(-.12, 0, wide) + heroY], [1, lerp(-.2, -.7, wide)], [1.95, lerp(-.2, -.7, wide)], [2.4, 0]]) + sway * (1 - open), 0);
      fruitPlace.scale.setScalar(track(t, [[0, heroScale * lerp(.64, 1, wide)], [1, openScale * lerp(.76, 1, wide)], [1.95, openScale * lerp(.76, 1, wide)], [2.5, openScale * lerp(.74, .9, wide)]]) * Math.max(pop, .001));
      fruitTwist.rotation.set(user.pitch, user.yaw + track(t, [[0, -.5], [1, .2], [1.95, .6], [2.6, TAU]]) - (1 - pop) * 2.4, 0);
      fruitRoll.rotation.z = track(t, [[0, heroRoll], [.6, 0], [2.05, 0], [2.6, Math.PI / 2]]);
      // The top lifts away in the fruit's own frame, then both halves part once the cut is upright.
      fruit.top.position.set(open * lerp(.3, lift[0], wide), open * lerp(1.45, lift[1], wide) + burst * 4.2, open * lerp(-.7, -1.1, wide));
      fruit.top.rotation.set(open * -1.15, 0, open * -.35 + burst * 1.1);
      fruit.bottom.position.y = -burst * 4.2; fruit.bottom.rotation.z = burst * -1.1;
      fruit.tick(time);
    }

    const born = track(t, [[2.76, 0], [3.4, 1]]);
    const ring = track(t, [[6.85, 0], [7.5, 1]]);
    const read = track(t, [[5.25, 0], [5.8, 1], [6.5, 1], [7, 0]]);
    const close = track(t, [[4.15, 0], [4.65, 1], [5, 1], [5.5, 0]]);
    cans.forEach((can, index) => {
      if (!can) return;
      let slot = index - carousel; slot -= Math.round(slot / drinks.length) * drinks.length;
      const front = clamp(1 - Math.abs(slot), 0, 1), far = Math.abs(slot), angle = Math.sign(slot) * (far < 1 ? far * Math.PI / 2 : Math.PI / 2 + (far - 1) * Math.PI);
      can.place.visible = born > 0 && (ring > .001 || front > .001);
      if (!can.place.visible) return;
      const radius = lerp(1.75, 3.1, wide);
      const enter = 1 - ring;
      can.place.position.set(
        Math.sin(angle) * radius + Math.sign(slot) * (1 - front) * enter * 5 + front * (close * lerp(0, .9, wide) + read * lerp(0, 1.15, wide)),
        lerp(lerp(.2, 0, wide), lerp(.72, 0, wide), ring) - close * .15 + read * front * lerp(.38, .02, wide) + sway * front * (1 - read),
        (Math.cos(angle) - 1) * radius * .9 + close * front * 1.2,
      );
      can.place.scale.setScalar(canScale * fit * lerp(.3, 1, born) * can.arrived * lerp(1, lerp(.84, .93, wide), ring) * lerp(1, 1.5, read * front));
      const scripted = track(t, [[2.76, -TAU * 1.25], [3.6, 0], [4.05, 0], [5.05, TAU], [5.8, TAU + nutritionYaw], [6.5, TAU + nutritionYaw], [7.2, TAU * 2]]);
      can.twist.rotation.set(front * (user.pitch + close * .78), front * (user.yaw + scripted) - slot * .3, close * front * -.16 + (1 - born) * .5);
    });
    const holder = cans[Math.round(carousel + drinks.length * 8) % drinks.length]?.twist;
    if (holder && beads.mesh.parent !== holder) holder.add(beads.mesh);

    const flight = clamp((t - 2.74) / .85, 0, 1);
    drops.visible = flight > 0 && flight < 1;
    if (drops.visible) {
      const spread = 1 - (1 - flight) ** 2.2, fade = Math.sin(Math.PI * Math.min(flight * 1.12, 1));
      dropPaths.forEach((path, i) => {
        dropPosition.set(path.x * spread * lerp(.55, 1, wide), path.y * spread - 3.2 * flight * flight, path.z * spread);
        dropTurn.setFromEuler(dropEuler.set(path.spin, flight * 3, path.spin));
        const size = path.size * fade; dropScale.set(size, size * 1.25, size);
        drops.setMatrixAt(i, dropMatrix.compose(dropPosition, dropTurn, dropScale));
      });
      drops.instanceMatrix.needsUpdate = true;
    }
  }

  const update = (time: number, delta: number, ease: (rate: number) => number) => {
    let step = selected - carousel; step -= Math.round(step / drinks.length) * drinks.length;
    carousel += step * ease(6);
    // Changing flavour shrinks one fruit away and spins the next one in, once that fruit has been prepared.
    const jump = reducedMotion || delta === 0, want = shown === selected || !fruits[selected] ? 1 : 0;
    swap = jump ? want : clamp(swap + Math.sign(want - swap) * delta * 5, 0, 1);
    if (swap === 0 && shown !== selected) {
      fruits.forEach((fruit, index) => { if (fruit) fruit.group.visible = index === selected; });
      shown = selected; dropMaterial.uniforms.uTint.value.set(drinks[shown].splash); if (jump) swap = 1;
    }
    cans.forEach(can => { if (can) can.arrived = Math.min(1, can.arrived + Math.max((1 - can.arrived) * ease(8), .001)); });
    pose(time);
  };
  const after = () => {
    const fruit = fruits[shown];
    if (fruit && stage.t > .8 && stage.t < 2.2) (Object.keys(fruit.anchors) as AnchorId[]).forEach(id => {
      // Labels follow the fruit but not the visitor's twist, so their leaders never cross.
      fruitPlace.localToWorld(scratch.copy(fruit.anchors[id])).project(stage.camera);
      onAnchor(id, (scratch.x + 1) / 2 * view.width, (1 - scratch.y) / 2 * view.height);
    });
  };
  const hover = (event: PointerEvent) => {
    const fruit = fruits[shown];
    if (!fruit || event.timeStamp - rippleAt < 90 || stage.t < .9 || stage.t > 2.1) return;
    const hit = stage.aim(event).intersectObject(fruit.face)[0];
    if (hit) { rippleAt = event.timeStamp; fruit.face.worldToLocal(scratch.copy(hit.point)); fruit.ripple(scratch.x, scratch.z); }
  };
  const tap = () => {
    if (stage.t < 7.2) return;
    const hit = cans.findIndex(can => can && can.place.visible && ray.intersectObject(can.place, true).length > 0 && Math.abs(can.place.position.x) > .5);
    if (hit >= 0) onPick(hit);
  };

  const dispose = () => {
    fruits.forEach(fruit => fruit?.dispose()); kit.dispose(); beads.dispose();
    cans.forEach(can => { can?.print.dispose(); can?.textures.forEach(item => item.dispose()); });
    dropGeometry.dispose(); dropMaterial.dispose(); drops.dispose();
  };

  // Only the first fruit is needed to open the page. The rest is prepared while the visitor reads.
  await Promise.all([growFruit(0), stage.compile(drops)]);
  const handle = stage.start({ update, after, hover, tap, dispose, select(index) { selected = index; } });
  const prepare = async () => {
    await loadLabelFonts();
    while (!stage.disposed) {
      await idle();
      // Whatever the visitor has chosen always goes first.
      const order = [selected, ...drinks.keys()], index = order.find(item => !fruits[item] || !cans[item]);
      if (index === undefined || stage.disposed) return;
      const fruit = fruits[index];
      if (fruit) await fillCan(index, fruit); else await growFruit(index);
    }
  };
  prepare().catch(error => console.error("3D drink: some cans could not be prepared", error));
  return handle;
}
