import { ShaderChunk, type MeshStandardMaterial } from "three";

type LightShader = Pick<Parameters<MeshStandardMaterial["onBeforeCompile"]>[0],
  "fragmentShader" | "numPointLights" | "numPointLightShadows">;

// Three expands the entire BRDF for every point light. With 32 reserved
// proxies this made each new surface variant take hundreds of ms to compile
// in Firefox, even in broad daylight with all the proxies switched off.
// Only replace the unshadowed point loop. Shadow sampler arrays still need
// literal indices, and the other light types keep Three's original code.
const compactLights = ShaderChunk.lights_fragment_begin.replace(
  /#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{[\s\S]*?#pragma unroll_loop_end/,
  `for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
    pointLight = pointLights[ i ];
    if ( all( equal( pointLight.color, vec3( 0.0 ) ) ) ) continue;
    getPointLightInfo( pointLight, geometryPosition, directLight );
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }`
);

export function applyPointLightLoop(shader: LightShader): void {
  if (!shader.numPointLights || shader.numPointLightShadows !== 0) return;
  shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_begin>", compactLights);
}
