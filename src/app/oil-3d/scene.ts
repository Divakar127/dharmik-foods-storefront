import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { ShadowGenerator } from "@babylonjs/core/Lights/Shadows/shadowGenerator";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { BackgroundMaterial } from "@babylonjs/core/Materials/Background/backgroundMaterial";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { FxaaPostProcess } from "@babylonjs/core/PostProcesses/fxaaPostProcess";
import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { RawCubeTexture } from "@babylonjs/core/Materials/Textures/rawCubeTexture";
import { HDRFiltering } from "@babylonjs/core/Materials/Textures/Filtering/hdrFiltering";
import { CubeMapToSphericalPolynomialTools } from "@babylonjs/core/Misc/HighDynamicRange/cubemapToSphericalPolynomial";
import { ToHalfFloat } from "@babylonjs/core/Misc/textureTools";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { Constants } from "@babylonjs/core/Engines/constants";
import "@babylonjs/core/Engines/Extensions/engine.multiRender";
import "@babylonjs/core/Engines/Extensions/engine.rawTexture";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import "@babylonjs/core/Rendering/fluidRenderer/fluidRenderer";
import "@babylonjs/core/Shaders/fluidRenderingBilateralBlur.fragment";
import "@babylonjs/core/Shaders/fluidRenderingParticleDepth.fragment";
import "@babylonjs/core/Shaders/fluidRenderingParticleDepth.vertex";
import "@babylonjs/core/Shaders/fluidRenderingParticleDiffuse.fragment";
import "@babylonjs/core/Shaders/fluidRenderingParticleDiffuse.vertex";
import "@babylonjs/core/Shaders/fluidRenderingParticleThickness.fragment";
import "@babylonjs/core/Shaders/fluidRenderingParticleThickness.vertex";
import "@babylonjs/core/Shaders/fluidRenderingRender.fragment";
import "@babylonjs/core/Shaders/fluidRenderingStandardBlur.fragment";
import { FluidRenderingObjectCustomParticles } from "@babylonjs/core/Rendering/fluidRenderer/fluidRenderingObjectCustomParticles";
import { createFluid } from "./fluid";
import type { Oil } from "./oils";

export type OilScene = { select(index: number): void; pour(): void; setRunning(on: boolean): void; dispose(): void };
const bowl = { centreY: 1.3, radius: 1.25, rim: .86 };
const bottleHeight = 2.8, home = new Vector3(2.3, 0, .1), hold = new Vector3(2.74, 2.42, 0), tilt = 1.78;
const smooth = (x: number) => { const v = Math.min(Math.max(x, 0), 1); return v * v * v * (v * (v * 6 - 15) + 10); };

/** The light the metal and glass reflect: a dim warm room with large soft boxes, worked out in code instead of downloaded. */
async function studio(scene: Scene) {
  const size = 256, boxes: [Vector3, number, number, [number, number, number]][] = [
    [new Vector3(-.8, .75, -.5), .5, 3.6, [1, .96, .9]], [new Vector3(.95, .5, -.1), .3, 3, [1, .92, .8]], [new Vector3(.1, 1, .25), .55, 1.9, [1, 1, 1]], [new Vector3(.25, .3, 1), .25, 1.6, [1, .92, .8]],
  ];
  boxes.forEach(box => box[0].normalize());
  const faces: ((u: number, v: number) => [number, number, number])[] = [(u, v) => [1, -v, -u], (u, v) => [-1, -v, u], (u, v) => [u, 1, v], (u, v) => [u, -1, -v], (u, v) => [u, -v, 1], (u, v) => [-u, -v, -1]];
  const light = faces.map(face => {
    const data = new Float32Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const d = face((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1), n = Math.hypot(...d), dx = d[0] / n, dy = d[1] / n, dz = d[2] / n;
      const sky = .34 + .3 * Math.max(dy, 0); let r = sky, g = sky * .95, b = sky * .86;
      if (dy < 0) { const t = Math.min(-dy * 2.2, 1); r += (.5 - r) * t; g += (.4 - g) * t; b += (.28 - b) * t; }
      for (const [at, reach, power, c] of boxes) { const s = 1 - Math.acos(Math.min(1, dx * at.x + dy * at.y + dz * at.z)) / reach; if (s > 0) { const p = power * smooth(s * 4); r += c[0] * p; g += c[1] * p; b += c[2] * p; } }
      const a = (y * size + x) * 4; data[a] = r; data[a + 1] = g; data[a + 2] = b; data[a + 3] = 1;
    }
    return data;
  });
  const texture = new RawCubeTexture(scene, light.map(face => Uint16Array.from(face, ToHalfFloat)), size, Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_HALF_FLOAT, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  texture.gammaSpace = false;
  const [right, left, up, down, front, back] = light;
  texture.sphericalPolynomial = CubeMapToSphericalPolynomialTools.ConvertCubeMapToSphericalPolynomial({ size, right, left, up, down, front, back, format: Constants.TEXTUREFORMAT_RGBA, type: Constants.TEXTURETYPE_FLOAT, gammaSpace: false });
  await new HDRFiltering(scene.getEngine(), { quality: Constants.TEXTURE_FILTERING_QUALITY_MEDIUM }).prefilter(texture);
  return texture;
}

export async function createOilScene(canvas: HTMLCanvasElement, oils: Oil[], reducedMotion: boolean): Promise<OilScene> {
  const small = Math.min(innerWidth, innerHeight) < 620;
  const engine = new Engine(canvas, true, { powerPreference: "high-performance", stencil: false }); engine.setHardwareScalingLevel(1 / Math.min(devicePixelRatio, small ? 1.5 : 2));
  const scene = new Scene(engine); scene.clearColor = Color4.FromColor3(Color3.FromHexString("#e9dfcb"), 1);
  scene.environmentTexture = await studio(scene); scene.environmentIntensity = .85; scene.imageProcessingConfiguration.toneMappingEnabled = true; scene.imageProcessingConfiguration.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;

  const camera = new ArcRotateCamera("camera", -1.62, 1.2, 9, new Vector3(.75, 1.45, 0), scene); camera.fov = .5; camera.minZ = .5; camera.maxZ = 40;
  camera.lowerBetaLimit = .75; camera.upperBetaLimit = 1.42; camera.lowerAlphaLimit = -2.5; camera.upperAlphaLimit = -.7; camera.panningSensibility = 0; camera.angularSensibilityX = camera.angularSensibilityY = 1400;
  camera.attachControl(true); camera.inputs.removeByType("ArcRotateCameraMouseWheelInput"); canvas.style.touchAction = "pan-y";
  const sun = new DirectionalLight("sun", new Vector3(.62, -1, .5), scene); sun.position = new Vector3(-5, 8, -4); sun.intensity = 1.9; sun.diffuse = Color3.FromHexString("#fff0d8");
  const shadows = new ShadowGenerator(small ? 1024 : 2048, sun); shadows.useContactHardeningShadow = true; shadows.contactHardeningLightSizeUVRatio = .09; shadows.bias = .002; shadows.normalBias = .02; shadows.setDarkness(.25);
  shadows.filteringQuality = ShadowGenerator.QUALITY_LOW;

  const paint = (name: string, colour: string, metallic: number, roughness: number) => { const m = new PBRMaterial(name, scene); m.albedoColor = Color3.FromHexString(colour).toLinearSpace(); m.metallic = metallic; m.roughness = roughness; return m; };
  const lathe = (name: string, shape: [number, number][], material: PBRMaterial, closed = false) => { const mesh = MeshBuilder.CreateLathe(name, { shape: shape.map(([x, y]) => new Vector3(x, y, 0)), tessellation: 128, closed, sideOrientation: Mesh.DOUBLESIDE }, scene); mesh.material = material; return mesh; };

  // Table: only the shadows are drawn, so it is exactly the page colour everywhere else.
  const table = MeshBuilder.CreateGround("table", { width: 24, height: 24 }, scene), cloth = new BackgroundMaterial("cloth", scene); cloth.shadowOnly = true; cloth.primaryColor = Color3.FromHexString("#4a3216").toLinearSpace(); cloth.alpha = .62; table.material = cloth; table.receiveShadows = true;
  // A soft dark patch where something touches the table.
  const touch = (width: number, parent?: TransformNode) => {
    const spot = MeshBuilder.CreateGround("touch", { width, height: width }, scene), map = new DynamicTexture("touch", 128, scene), c = map.getContext() as CanvasRenderingContext2D, g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.45, "rgba(255,255,255,.62)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.clearRect(0, 0, 128, 128); c.fillStyle = g; c.fillRect(0, 0, 128, 128); map.update(); map.hasAlpha = true;
    const m = new BackgroundMaterial("touch", scene); m.diffuseTexture = map; m.primaryColor = Color3.FromHexString("#4a3216").toLinearSpace(); m.useRGBColor = false; m.alpha = .5; m.disableDepthWrite = true; spot.material = m; spot.position.y = .004; if (parent) spot.parent = parent; return spot;
  };
  touch(2.1); const under = touch(1.7);

  // Steel bowl, spun on a lathe: the stretched highlights come from the anisotropic metal.
  const steel = paint("steel", "#dcdad5", 1, .3); steel.anisotropy.isEnabled = true; steel.anisotropy.intensity = .45; steel.anisotropy.direction.set(1, 0);
  const curve: [number, number][] = [], outer: [number, number][] = [];
  for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.acos((bowl.centreY - bowl.rim) / bowl.radius); curve.push([Math.sin(a) * bowl.radius, bowl.centreY - Math.cos(a) * bowl.radius]); outer.push([Math.sin(a) * (bowl.radius + .05), bowl.centreY - Math.cos(a) * (bowl.radius + .045)]); }
  const lip = curve[40];
  const dish = lathe("bowl", [...curve, [lip[0] + .05, lip[1] + .035], [lip[0] + .13, lip[1] + .045], [lip[0] + .15, lip[1] + .015], [lip[0] + .1, lip[1] - .02], ...outer.reverse().slice(1)], steel); dish.position.y = 0;
  const base = lathe("foot", [[.3, .08], [.42, .06], [.46, 0], [.5, 0], [.5, .05], [.44, .12]], steel);
  const handles = [-1, 1].map(side => { const ear = MeshBuilder.CreateTorus("ear", { diameter: .27, thickness: .06, tessellation: 48 }, scene); ear.material = steel; ear.rotation.x = Math.PI / 2; ear.position.set(side * (lip[0] + .2), lip[1] - .03, 0); return ear; });
  [dish, base, ...handles].forEach(mesh => { shadows.addShadowCaster(mesh); mesh.receiveShadows = true; });

  // Bottle: clear glass, oil that stays level as it tips, and a printed label.
  const bottle = new TransformNode("bottle", scene); bottle.rotationQuaternion = Quaternion.Identity();
  const wall: [number, number][] = [[0, .03], [.4, .03], [.48, .07], [.5, .16], [.5, 1.62], [.48, 1.78], [.4, 1.96], [.26, 2.14], [.185, 2.3], [.17, 2.44], [.17, 2.66], [.205, 2.68], [.21, bottleHeight - .02], [.185, bottleHeight], [.15, bottleHeight], [.14, 2.66]];
  const glass = paint("glass", "#c9d8cc", 0, .04); glass.alpha = .17; glass.indexOfRefraction = 1.5; glass.backFaceCulling = true; glass.useRadianceOverAlpha = true; glass.useSpecularOverAlpha = true;
  const shell = lathe("shell", wall, glass); shell.parent = bottle; shell.alphaIndex = 20;
  // The oil lets the light of the page through: longer paths are deeper in colour, and everything above the level is cut away.
  const liquid = new ShaderMaterial("liquid", scene, {
    vertexSource: "precision highp float; attribute vec3 position,normal; uniform mat4 world,viewProjection; varying vec3 vP,vN; void main(){ vec4 p=world*vec4(position,1.); vP=p.xyz; vN=mat3(world)*normal; gl_Position=viewProjection*p; }",
    fragmentSource: `precision highp float; varying vec3 vP,vN; uniform vec3 eye,oil,page,axis; uniform float level;
      void main(){ if(vP.y>level) discard; vec3 v=normalize(eye-vP), n=normalize(vN); float f=abs(dot(n,v)); vec3 lost=1.-oil;
        if(dot(n,v)<0.){ gl_FragColor=vec4(page*exp(-lost*.75)*1.04,1.); return; }
        vec3 side=normalize(cross(axis,v)); float across=dot(n,side), depth=level-vP.y;
        float bent=smoothstep(.62,.98,abs(across)); float glow=.9+.2*smoothstep(.75,-.55,across)-.16*smoothstep(0.,2.2,depth);
        vec3 c=page*exp(-lost*mix(1.7,2.6,f))*glow; c=mix(c,page*exp(-lost*3.4)*.62,bent*.75);
        c+=page*exp(-lost)*.32*smoothstep(.16,0.,abs(across-.44))*smoothstep(.0,.5,f); c=mix(page*exp(-lost*.9),c,smoothstep(0.,.03,depth));
        gl_FragColor=vec4(c,1.); }`,
  }, { attributes: ["position", "normal"], uniforms: ["world", "viewProjection", "eye", "oil", "page", "axis", "level"] }); liquid.backFaceCulling = false; liquid.setColor3("page", Color3.FromHexString("#fbf3df"));
  const insideShape: [number, number][] = [[0, .1], [.4, .1], [.455, .16], [.455, 1.62], [.44, 1.76], [.365, 1.94], [.225, 2.12], [.15, 2.3], [.135, 2.44], [.135, 2.78], [0, 2.78]];
  const inside = MeshBuilder.CreateLathe("inside", { shape: insideShape.map(([x, y]) => new Vector3(x, y, 0)), tessellation: 96, closed: false }, scene); inside.material = liquid; inside.parent = bottle;
  const label = MeshBuilder.CreateCylinder("label", { height: 1.12, diameter: 1.012, tessellation: 96, cap: Mesh.NO_CAP, arc: .56, sideOrientation: Mesh.DOUBLESIDE }, scene); label.parent = bottle; label.position.y = .92; label.rotation.y = Math.PI * .06;
  const paper = paint("paper", "#ffffff", 0, .62), print = new DynamicTexture("print", { width: 1024, height: 640 }, scene, true); paper.albedoTexture = print; print.uScale = -1; print.uOffset = 1; print.anisotropicFilteringLevel = 16; paper.environmentIntensity = 1.5; paper.backFaceCulling = false; label.material = paper;
  shadows.addShadowCaster(inside); shadows.addShadowCaster(label);

  function drawLabel(oil: Oil) {
    const c = print.getContext() as CanvasRenderingContext2D, name = oil.name.replace(/\s*\(.*?\)/, "").replace(/ oil$/i, "");
    c.save(); c.textAlign = "center"; c.fillStyle = "#f7f2e4"; c.fillRect(0, 0, 1024, 640); c.fillStyle = "#1c4631"; c.fillRect(0, 0, 1024, 26); c.fillRect(0, 614, 1024, 26);
    c.font = "600 40px Poppins, sans-serif"; c.fillText("DHARMIK FOODS", 512, 122); let size = 132; do c.font = `600 ${size -= 4}px Poppins, sans-serif`; while (c.measureText(name).width > 610); c.fillStyle = "#26231c"; c.fillText(name, 512, 318);
    c.font = "500 52px Poppins, sans-serif"; c.fillText("oil", 512, 392); c.fillStyle = "#5c5443"; c.font = "400 38px Poppins, sans-serif"; c.fillText(`Cold-pressed, ${oil.size}`, 512, 500); c.restore(); print.update();
  }

  // Loose seeds of the chosen oil around the bowl.
  const looks: Record<Oil["seed"], { colour: string; scale: [number, number, number]; count: number }> = { nut: { colour: "#a5714f", scale: [.068, .062, .1], count: 58 }, sesame: { colour: "#ead9b0", scale: [.03, .016, .05], count: 260 }, blackSesame: { colour: "#26211d", scale: [.03, .016, .05], count: 260 }, mustard: { colour: "#a86f1a", scale: [.034, .034, .034], count: 240 }, sunflower: { colour: "#cfc3a0", scale: [.055, .028, .125], count: 70 }, none: { colour: "#ffffff", scale: [0, 0, 0], count: 0 } };
  const seed = MeshBuilder.CreateSphere("seed", { diameter: 2, segments: 14, updatable: true }, scene), husk = paint("husk", "#ffffff", 0, .62);
  { // One end slightly pointed and a shallow crease, so it reads as a seed and not a ball.
    const at = seed.getVerticesData(VertexBuffer.PositionKind)!, normals: number[] = [];
    for (let i = 0; i < at.length; i += 3) { const z = at[i + 2], slim = 1 - .24 * smooth((z + .1) / 1.1), crease = 1 - .13 * Math.exp(-((at[i] / .16) ** 2)) * (at[i + 1] > 0 ? 1 : 0); at[i] *= slim; at[i + 1] *= slim * crease; }
    VertexData.ComputeNormals(at, seed.getIndices(), normals); seed.updateVerticesData(VertexBuffer.PositionKind, at); seed.updateVerticesData(VertexBuffer.NormalKind, normals);
    const skin = new DynamicTexture("skin", 256, scene, true), c = skin.getContext() as CanvasRenderingContext2D; c.fillStyle = "#fff"; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) { c.strokeStyle = `rgba(70,30,10,${.05 + (i % 7) * .02})`; c.lineWidth = 1 + i % 3; c.beginPath(); const x = i * 97 % 256, y = i * 61 % 256; c.moveTo(x, y); c.lineTo(x + (i % 5) - 2, y + 14 + i % 26); c.stroke(); } skin.update(); husk.albedoTexture = skin;
  } seed.material = husk; seed.receiveShadows = true; shadows.addShadowCaster(seed);
  function scatter(kind: Oil["seed"]) {
    const { colour, scale, count } = looks[kind]; seed.setEnabled(count > 0); if (!count) return;
    husk.albedoColor = Color3.FromHexString(colour).toLinearSpace(); let s = 7; const random = () => { s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0; return ((s ^ (s >>> 14)) >>> 0) / 4294967296; };
    const data = new Float32Array(count * 16), tints = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const pile = random() < .75, turn = random() * Math.PI * 2, far = Math.sqrt(random()) * (pile ? .42 : .95), x = -.95 + Math.cos(turn) * far * 1.15, z = -1.05 + Math.sin(turn) * far * .5, grow = .85 + random() * .3;
      const lift = scale[1] * (pile ? 1 + Math.max(0, .42 - far) * 5 * random() : 1), shade = .78 + random() * .3; tints.set([shade, shade, shade, 1], i * 4);
      Matrix.ComposeToRef(new Vector3(scale[0] * grow, scale[1] * grow, scale[2] * grow), Quaternion.RotationYawPitchRoll(random() * 6.3, (random() - .5) * .35, 0), new Vector3(x, lift, z), Matrix.Identity()).copyToArray(data, i * 16);
    }
    seed.thinInstanceSetBuffer("matrix", data, 16, true); seed.thinInstanceSetBuffer("color", tints, 4, true); seed.thinInstanceRefreshBoundingInfo(true);
  }

  // The pour: simulated particles, drawn by Babylon as one smooth, see-through liquid.
  const most = small ? 1300 : 1700, fluid = createFluid(most, bowl), renderer = scene.enableFluidRenderer()!;
  const { object: drawn, targetRenderer: oilView } = renderer.addCustomParticles({ position: fluid.positions }, 0, false), object = drawn as FluidRenderingObjectCustomParticles;
  object.particleSize = .19; object.particleThicknessAlpha = .06; object.useVelocity = false;
  Object.assign(oilView, { depthMapSize: 1024, thicknessMapSize: 720, blurDepthFilterSize: 14, blurDepthNumIterations: 2, blurDepthMaxFilterSize: 70, blurDepthDepthScale: 10, blurThicknessFilterSize: 8, blurThicknessNumIterations: 2, density: 1.7, refractionStrength: .06, fresnelClamp: .7, specularPower: 260, minimumThickness: .02, samples: 1 });
  oilView.environmentMap = scene.environmentTexture; oilView.dirLight = sun.direction.clone().normalize();
  // The liquid cannot be drawn with hardware edge smoothing on (samples above 1 give an invalid framebuffer in 9.40), so edges are smoothed at the end instead.
  new FxaaPostProcess("edges", 1, camera);

  let time = -1, owed = 0, clock = 0, spread = 0, still = 0; const mouth = new Vector3(), aim = new Vector3(), lift = 1.5, pourFor = small ? 5.8 : 7;
  function pose(tip: number) {
    const go = smooth(tip * 1.25), turn = smooth((tip - .3) / .7) * tilt; Vector3.LerpToRef(home, hold, go, bottle.position); bottle.position.y += Math.sin(go * Math.PI) * .35;
    Quaternion.RotationAxis(Vector3.Forward(), turn).multiplyToRef(Quaternion.RotationAxis(Vector3.Up(), turn * -.3), bottle.rotationQuaternion!); // Rolls a little so the label stays readable. bottle.computeWorldMatrix(true);
    Vector3.TransformCoordinatesFromFloatsToRef(0, bottleHeight - .02, 0, bottle.getWorldMatrix(), mouth); Vector3.TransformNormalFromFloatsToRef(0, 1, 0, bottle.getWorldMatrix(), aim);
    // Keep the oil's surface flat: level with the lip while pouring, at the fill line while standing.
    const used = Math.min(fluid.count / most, 1), standing = bottle.position.y + 2.02 - used * .55, pouring = mouth.y + .07 - used * .06; liquid.setFloat("level", standing + (pouring - standing) * smooth(turn / 1.35)); liquid.setVector3("axis", aim); under.position.set(bottle.position.x, .004, bottle.position.z); under.visibility = Math.max(0, 1 - bottle.position.y * 1.6);
  }
  function emit(dt: number) {
    owed += dt * (small ? 230 : 250); const speed = 1.35;
    while (owed >= 1 && !fluid.full) { owed--; const a = spread++ * 2.39996, r = .11 * Math.sqrt((spread * .618) % 1), back = Math.random() * dt * speed; fluid.add(mouth.x + aim.x * back, mouth.y + Math.cos(a) * r, Math.sin(a) * r, aim.x * speed, aim.y * speed - .1, 0); }
  }
  function advance(dt: number) {
    if (time >= 0) { time += dt; const tip = time < lift ? time / lift : time < lift + pourFor ? 1 : 1 - (time - lift - pourFor) / lift; pose(Math.max(tip, 0)); if (tip > .97 && !fluid.full) emit(dt); if (tip <= 0) time = -1; }
    still = time >= 0 ? 0 : still + dt; if (fluid.count && still < 5) { clock = Math.min(clock + dt, 1 / 30); while (clock >= 1 / 90) { fluid.step(1 / 90); clock -= 1 / 90; } }
  }
  function show() { liquid.setVector3("eye", camera.globalPosition); object.setNumParticles(fluid.count); object.vertexBuffers.position.updateDirectly(fluid.positions, 0); }

  const fit = () => { engine.resize(); const wide = engine.getAspectRatio(camera); camera.radius = wide > 1 ? 10.7 : 7.8 + 5.4 / wide; camera.lowerRadiusLimit = camera.upperRadiusLimit = camera.radius; camera.targetScreenOffset.x = wide > 1.2 ? 1.1 : 0; camera.targetScreenOffset.y = wide > 1.2 ? .12 : -.55; };
  const observer = new ResizeObserver(fit); observer.observe(canvas); fit(); pose(0);
  let running = false, chosen = -1; const frame = () => { advance(Math.min(engine.getDeltaTime() / 1000, 1 / 24)); show(); scene.render(); };
  const pour = () => { fluid.clear(); owed = 0; time = 0; if (reducedMotion) { for (let i = 0; i < 60 * 14; i++) advance(1 / 60); } };
  return {
    select(index) { if (index === chosen) return; chosen = index; const oil = oils[index], colour = Color3.FromHexString(oil.colour); liquid.setColor3("oil", colour); oilView.fluidColor = colour; drawLabel(oil); scatter(oil.seed); pour(); },
    pour, setRunning(on) { if (on === running) return; running = on; if (on) engine.runRenderLoop(frame); else engine.stopRenderLoop(frame); },
    dispose() { observer.disconnect(); engine.stopRenderLoop(); scene.dispose(); engine.dispose(); },
  };
}
