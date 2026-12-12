import * as THREE from "three";
import { applyPointLightLoop } from "./pointLightShader";
import sheet from "./assets/canopy-sprigs.json";
import { SPRIG } from "./canopyDetails";

type Shader = Parameters<THREE.MeshLambertMaterial["onBeforeCompile"]>[0];
export type CanopyUniforms = {
  seconds: { value: number };
  day: { value: number };
  meadowView: { value: THREE.Vector3 };
};

function sprigMap(): THREE.DataTexture {
  const rgba = new Uint8Array(sheet.pixels.length * 4);
  const bytes = new DataView(rgba.buffer);
  for (let i = 0; i < sheet.pixels.length; i++) {
    bytes.setUint32(4 * i, sheet.colors[sheet.symbols.indexOf(sheet.pixels[i])]);
  }
  const texture = new THREE.DataTexture(rgba, sheet.width, sheet.height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

// Two intersecting, segmented ribbons. Both are anchored at local y=0. The
// second uses a neighboring drawing within the same group of four sprigs.
function crossedRibbons(): THREE.BufferGeometry {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let plane = 0; plane < 2; plane++) {
    for (let j = 0; j <= 5; j++) {
      const t = j / 5;
      const offset = positions.length / 3;
      for (const s of [-1, 1]) {
        const width = s * (plane ? 0.39 : 0.5);
        positions.push(plane ? 0 : width, t, plane ? width : 0);
        uvs.push((s + 1) / 2 + plane * 2, t);
      }
      if (j < 5) indices.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function windAndUv(shader: Shader, uniforms: CanopyUniforms): void {
  shader.uniforms.sprigSeconds = uniforms.seconds;
  shader.uniforms.meadowView = uniforms.meadowView;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>
      uniform float sprigSeconds;
      uniform vec3 meadowView;
      attribute vec2 sprig;
      varying float vSprigLight;`)
    .replace("#include <uv_vertex>", `#include <uv_vertex>
      float crossPlane = step(1.5, uv.x);
      float tile = floor(sprig.x / 4.0) * 4.0 + mod(sprig.x + crossPlane, 4.0);
      float row = floor(tile / 8.0);
      vec2 localUv = vec2(uv.x - crossPlane * 2.0, row == 1.0 ? uv.y : 1.0 - uv.y);
      vMapUv = (vec2(mod(tile, 8.0), row) + mix(vec2(0.5/32.0, 0.5/64.0), vec2(31.5/32.0, 63.5/64.0), localUv)) / vec2(8.0, ${(sheet.height / 64).toFixed(1)});
      vSprigLight = sprig.y * mix(0.68, 1.15, uv.y);`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      float gust = sprigSeconds * 1.45 + dot(root.xz, vec2(0.46, 0.34)) - uv.y * 1.2;
      float sway = sin(gust) * 0.09 + sin(2.17 * gust + root.y) * 0.035;
      float flex = row == 1.0 ? 1.45 : 0.68;
      transformed.x += uv.y * uv.y * flex * sway;
      transformed.z += uv.y * (0.17 * (1.0 - uv.y) + 0.055 * cos(gust + root.x));
      // The shadow and glare cameras need the same falloff as the player.
      if (tile >= ${SPRIG.grass}.0 && (tile < ${SPRIG.greenLeaf}.0 || tile >= ${SPRIG.fern}.0)) {
        transformed *= 1.0 - smoothstep(meadowView.z * 0.68, meadowView.z, length(root.xz - meadowView.xy));
      }`);
}

export function createSprigMesh(capacity: number, uniforms: CanopyUniforms) {
  const map = sprigMap();
  const geometry = crossedRibbons();
  geometry.setAttribute("sprig", new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2));
  const material = new THREE.MeshLambertMaterial({
    map, alphaTest: 0.5, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide
  });
  material.onBeforeCompile = shader => {
    applyPointLightLoop(shader);
    windAndUv(shader, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vSprigLight;")
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #if NUM_HEMI_LIGHTS > 0
          reflectedLight.indirectDiffuse += diffuseColor.rgb * sqrt(hemisphereLights[0].skyColor) * 0.42;
        #endif
        #if NUM_DIR_LIGHTS == 1
          float backlight = max(0.0, dot(-normal, directLight.direction));
          reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * backlight * vec3(0.34, 0.30, 0.19);
        #endif
        reflectedLight.indirectDiffuse *= vSprigLight;
        reflectedLight.directDiffuse *= vSprigLight;`);
  };
  material.customProgramCacheKey = () => "canopy-sprigs-2";
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  const depth = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking });
  const distance = new THREE.MeshDistanceMaterial({ map, alphaTest: 0.5 });
  depth.onBeforeCompile = distance.onBeforeCompile = shader => windAndUv(shader, uniforms);
  depth.customProgramCacheKey = () => "canopy-sprig-depth-2";
  distance.customProgramCacheKey = () => "canopy-sprig-distance-2";
  mesh.customDepthMaterial = depth;
  mesh.customDistanceMaterial = distance;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = "Canopy · sprays and curtains";
  return mesh;
}

// Flat-sided stepped fruit, including a dark calyx and a tiny suspended bead.
// Stem length is independent of fruit size. Only the colored panels light up.
function fruitGeometry(lantern: boolean) {
  const position: number[] = [], colors: number[] = [], glow: number[] = [];
  const cube = new THREE.BoxGeometry();
  const box = cube.toNonIndexed();
  cube.dispose();
  const vertex = box.getAttribute("position");
  function part(x: number, y: number, w: number, h: number, d: number, hex: number, hot = 0) {
    const color = new THREE.Color(hex);
    for (let i = 0; i < vertex.count; i++) {
      position.push(x + vertex.getX(i) * w, y + vertex.getY(i) * h, vertex.getZ(i) * d);
      colors.push(color.r, color.g, color.b);
      glow.push(hot);
    }
  }
  part(0, 1, 0.054, 1, 0.054, 0x553024);
  if (lantern) {
    part(0, 0.43, 0.34, 0.16, 0.34, 0x96311f, 0.24);
    part(0, 0, 0.48, 0.77, 0.48, 0xff6816, 0.96);
    part(0, 0, 0.55, 0.5, 0.55, 0xffad26, 1.45);
    part(0, 0, 0.62, 0.26, 0.62, 0xffe578, 2.1);
    part(0, -0.43, 0.30, 0.14, 0.30, 0xde4219, 0.95);
    part(0, -0.58, 0.11, 0.18, 0.11, 0xffb232, 1.25);
  } else {
    // A split shoulder under the stem, a stepped leaf and a russet blush.
    // Cross two narrower slices so the silhouette also rounds in plan view.
    part(0, 0.43, 0.09, 0.31, 0.09, 0x693520);
    part(-0.16, 0.45, 0.31, 0.09, 0.18, 0x709e25);
    part(-0.34, 0.52, 0.24, 0.08, 0.14, 0xc5d642);
    part(-0.19, 0.32, 0.24, 0.13, 0.45, 0xffaa23);
    part(0.18, 0.32, 0.22, 0.16, 0.48, 0xffcf48);
    part(0, 0.08, 0.73, 0.48, 0.73, 0xff991c);
    part(0, 0.08, 0.5, 0.42, 0.88, 0xffb926);
    part(0, 0.08, 0.89, 0.4, 0.51, 0xffb926);
    part(0, -0.2, 0.64, 0.21, 0.65, 0xef5f1b);
    part(0, -0.34, 0.42, 0.11, 0.43, 0xb93918);
    part(0.13, 0.18, 0.115, 0.115, 0.9, 0xffec82);
  }
  box.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("heat", new THREE.Float32BufferAttribute(glow, 1));
  geometry.computeVertexNormals();
  return geometry;
}

const FRUIT_SWING = `
  vec2 fruitSwing(float seconds, float arm, float phase) {
    float angle = 0.047 * sin(seconds * sqrt(9.81 / arm) + phase * 13.0);
    return vec2(cos(angle), sin(angle));
  }`;

export function createFruitMesh(lantern: boolean, capacity: number, uniforms: CanopyUniforms) {
  const geometry = fruitGeometry(lantern);
  geometry.setAttribute("fruit", new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2));
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    applyPointLightLoop(shader);
    shader.uniforms.canopyDay = uniforms.day;
    shader.uniforms.breeze = uniforms.seconds;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
      uniform float canopyDay;
      uniform float breeze;
      attribute vec2 fruit;
      attribute float heat;
      varying float vHeat;
      ${FRUIT_SWING}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        // Swing about the stem's attachment. Longer stems have slower arcs.
        float pivot = fruit.x / length(instanceMatrix[1].xyz);
        if (position.y > 1.0) transformed.y = pivot;
        vec2 swing = fruitSwing(breeze, fruit.x, fruit.y);
        transformed.y -= pivot;
        transformed.xy = mat2(swing, -swing.y, swing.x) * transformed.xy;
        transformed.y += pivot;
        vHeat = heat * smoothstep(0.07 + fruit.y * 0.34, 0.46 + fruit.y * 0.42, 1.0 - canopyDay);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vHeat;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vHeat;
        #if NUM_HEMI_LIGHTS > 0
          totalEmissiveRadiance += diffuseColor.rgb * sqrt(hemisphereLights[0].skyColor) * 0.46;
        #endif`);
  };
  material.customProgramCacheKey = () => "canopy-fruit-2";
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.receiveShadow = true;
  mesh.name = lantern ? "Canopy · lanterns" : "Canopy · honey apples";
  return mesh;
}

// Fold along a center vein. Tumble about two axes while the leaf accelerates
// into a slow, drag-limited glide. The same frame rotates both wings' normals.
export function createLooseLeafMesh(capacity: number, uniforms: CanopyUniforms) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([
    0, -0.115, 0,   -0.066, -0.033, 0.027,   0, -0.033, 0,   0.066, -0.033, 0.027,
    -0.047, 0.054, 0.022,   0, 0.054, 0,   0.047, 0.054, 0.022,   0, 0.12, 0.012
  ], 3));
  geometry.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 4, 2, 5, 2, 3, 5, 5, 3, 6, 4, 5, 7, 5, 6, 7]);
  geometry.computeVertexNormals();
  geometry.setAttribute("drop", new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2));
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    applyPointLightLoop(shader);
    shader.uniforms.breeze = uniforms.seconds;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
      uniform float breeze;
      attribute vec2 drop;`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float phase = drop.y * 31.0;
        float age = fract(breeze * (0.083 + drop.y * 0.037) + drop.y) * 8.0;
        float fall = min(drop.x, 1.02 * (age - 0.36 * (1.0 - exp(-age / 0.36))));
        float angle = age * 3.7 + phase;
        float pitch = 1.1 + 0.9 * cos(age * 5.3 + phase);
        mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
        mat2 roll = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch));
        objectNormal.yz = roll * objectNormal.yz;
        objectNormal.xz = turn * objectNormal.xz;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        transformed.yz = roll * transformed.yz;
        transformed.xz = turn * transformed.xz;
        transformed *= smoothstep(0.0, 0.16, age) * smoothstep(0.0, 0.26, drop.x - fall);
        transformed.xz += vec2(sin(angle * 0.72), cos(angle * 0.57)) * 0.32 * min(1.0, age);
        transformed.y -= fall;`);
    shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      #if NUM_HEMI_LIGHTS > 0
        reflectedLight.indirectDiffuse += diffuseColor.rgb * sqrt(hemisphereLights[0].skyColor) * 0.68;
      #endif`);
  };
  material.customProgramCacheKey = () => "canopy-loose-leaf-1";
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = "Canopy · loose leaves";
  return mesh;
}

// Screen-facing, depth-tested light only. The actual pods above are opaque
// geometry and the near-field light on other surfaces comes from PointLights.
export function createSparkMesh(capacity: number, uniforms: CanopyUniforms) {
  const geometry = new THREE.PlaneGeometry();
  geometry.setAttribute("spark", new THREE.InstancedBufferAttribute(new Float32Array(capacity * 2), 2));
  const material = new THREE.ShaderMaterial({
    uniforms: { seconds: uniforms.seconds, day: uniforms.day },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float seconds, day;
      attribute vec2 spark;
      varying vec2 vUv;
      varying float light, kind;
      ${FRUIT_SWING}
      void main() {
        vUv = uv * 2.0 - 1.0;
        kind = spark.x;
        float phase = spark.y;
        float t = seconds + phase * 36.0;
        vec3 center = instanceMatrix[3].xyz;
        // A pod stores its negated arm length instead of a separate kind.
        if (kind < 0.0) {
          vec2 swing = fruitSwing(seconds, -kind, phase);
          float yaw = phase * 6.2831853;
          center += -kind * vec3(cos(yaw) * swing.y, 1.0 - swing.x, -sin(yaw) * swing.y);
        }
        if (kind > 1.5) center += vec3(sin(t), 0.42 * cos(1.26*t), sin(0.81*t + 2.0)) * 0.86;
        vec4 view = modelViewMatrix * vec4(center, 1.0);
        float fade = 1.0 - smoothstep(31.0, 50.0, length(view.xyz));
        light = fade * smoothstep(0.07 + phase * 0.34, 0.46 + phase * 0.42, 1.0 - day);
        if (kind > 0.5) light *= 0.5 + 0.5 * sin(t * 2.3);
        view.xy += position.xy * instanceMatrix[0].x;
        view.z += kind < 0.5 ? instanceMatrix[0].x * 0.105 : 0.0;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float light, kind;
      void main() {
        float radius = length(vUv);
        float haze = pow(max(0.0, 1.0 - radius), 3.8);
        float glint = (1.0 - smoothstep(0.0, 0.16, radius)) +
          max(0.0, 1.0 - min(abs(vUv.x), abs(vUv.y)) * 32.0) * max(0.0, 1.0 - radius * 1.8);
        vec3 tint = kind < 0.5 ? vec3(1.0, 0.37, 0.065) :
          (kind < 1.5 ? vec3(0.45, 1.0, 0.90) : vec3(1.0, 0.87, 0.26));
        float alpha = kind < 0.5 ? haze * 0.9 : haze * 0.56 + glint * 1.5;
        gl_FragColor = vec4(tint, alpha * light);
      }`
  });
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.name = "Canopy · dew and fireflies";
  return mesh;
}
