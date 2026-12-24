import * as T from "three";

/** Photographic set for glass, honey and wood: feathered softboxes and black cards. Also used by rays bouncing inside the jar. */
export const roomGLSL = `
float box(vec3 d, vec3 c, vec2 size, float feather){
  c = normalize(c); vec3 u = normalize(cross(vec3(0., 1., .001), c)), v = cross(c, u); float k = dot(d, c); if (k < .05) return 0.;
  vec2 q = abs(vec2(dot(d, u), dot(d, v)) / k), e = 1. - smoothstep(size - feather, size + feather, q); return e.x * e.y;
}
vec3 room(vec3 d){
  vec3 c = mix(vec3(.2, .165, .13), vec3(.62, .63, .62), smoothstep(-.6, .7, d.y));
  c += vec3(1., .98, .95) * 11. * box(d, vec3(-1., .22, .5), vec2(.24, .92), .035) * (.55 + .45 * smoothstep(-.6, .7, d.y));
  c += vec3(1., .94, .84) * 9. * box(d, vec3(1., .16, .22), vec2(.07, 1.02), .02);
  c += vec3(1.) * 4.2 * box(d, vec3(.1, 1., .28), vec2(.8, .42), .18);
  c += vec3(1., .97, .92) * 2.6 * box(d, vec3(-.55, .1, -1.), vec2(.16, 1.), .06);
  c += vec3(1., .95, .88) * 2.2 * box(d, vec3(.7, .1, -1.), vec2(.3, .9), .12);
  c += vec3(1.) * .7 * box(d, vec3(.25, .12, 1.), vec2(.5, .55), .3);
  c *= 1. - .85 * box(d, vec3(.62, 0., 1.), vec2(.09, 1.4), .05) - .85 * box(d, vec3(-.5, 0., 1.), vec2(.08, 1.4), .05);
  return c;
}`;

export function honeyStudio(renderer: T.WebGLRenderer) {
  const dome = new T.SphereGeometry(20, 48, 32), paint = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vD;\n${roomGLSL}\nvoid main(){ gl_FragColor = vec4(room(normalize(vD)), 1.); }`,
  });
  const room = new T.Scene(); room.add(new T.Mesh(dome, paint));
  const generator = new T.PMREMGenerator(renderer), target = generator.fromScene(room, 0, .1, 100, { size: 512 });
  generator.dispose(); dome.dispose(); paint.dispose();
  return target;
}
