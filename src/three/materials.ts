import { Color, DataTexture, FloatType, MeshStandardMaterial, NearestFilter, RGBAFormat, ShaderChunk, type WebGLProgramParametersWithUniforms } from "three";

/**
 * Procedural surfaces. Nothing here loads an image: muscle fibre, tendon, bone and clay are computed
 * in the shader from data stored on each vertex by scripts/build-anatomy.mjs.
 */

/* ---------- colour grade ---------- */

/**
 * One grade for every scene, written as the renderer's tone curve so it costs no extra pass:
 * a soft shoulder, shadows leaning to forest green and highlights to warm ivory.
 */
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  /vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,
  /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
    color *= toneMappingExposure;
    color = color * ( 1.0 + color * 0.10 ) / ( 1.0 + color * 0.22 );
    float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
    color = mix( vec3( l ), color, 0.95 );
    color += vec3( -0.010, 0.004, -0.004 ) * ( 1.0 - smoothstep( 0.0, 0.35, l ) );
    color *= mix( vec3( 1.0 ), vec3( 1.035, 1.008, 0.955 ), smoothstep( 0.35, 1.0, l ) );
    return saturate( color );
  }`,
);

const NOISE = /* glsl */ `
float hash31( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float vnoise( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( hash31( i ), hash31( i + vec3( 1, 0, 0 ) ), f.x ), mix( hash31( i + vec3( 0, 1, 0 ) ), hash31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( hash31( i + vec3( 0, 0, 1 ) ), hash31( i + vec3( 1, 0, 1 ) ), f.x ), mix( hash31( i + vec3( 0, 1, 1 ) ), hash31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
vec3 bumpFrom( vec3 pos, vec3 n, float h, float facing ) {
  vec3 dx = dFdx( pos ), dy = dFdy( pos );
  vec3 r1 = cross( dy, n ), r2 = cross( n, dx );
  float det = dot( dx, r1 ) * facing;
  vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 );
  return normalize( abs( det ) * n - g );
}`;

/* ---------- muscle ---------- */

export interface PartState {
  /** Muscle belly colour. */
  color: Color;
  /** 1 shows it, 0 removes it, between the two dissolves it. */
  show: number;
  /** 0 to 1: how much colour also covers the tendon, so a highlighted muscle reads as one shape. */
  fill: number;
}

/** Two rows, one texel for each muscle: colour and visibility, then fill. */
export function createPartTexture(count: number): DataTexture {
  const texture = new DataTexture(new Float32Array(count * 2 * 4), count, 2, RGBAFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

export function writeParts(texture: DataTexture, states: PartState[]) {
  const data = texture.image.data as unknown as Float32Array, row = states.length * 4;
  states.forEach((s, i) => {
    data.set([s.color.r, s.color.g, s.color.b, s.show], i * 4);
    data.set([s.fill, 0, 0, 1], row + i * 4);
  });
  texture.needsUpdate = true;
}

export function muscleMaterial(parts: DataTexture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 0.62, metalness: 0 });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uParts = { value: parts };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 _data; attribute vec3 _fibre;
        varying vec3 vFibre; varying vec2 vTissue; flat varying int vPart;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vFibre = _fibre / 16.0; vTissue = _data.yz / 255.0; vPart = int( _data.x + 0.5 );`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D uParts; varying vec3 vFibre; varying vec2 vTissue; flat varying int vPart; ${NOISE}
        float fibreHeight; float bellyMask;`)
      .replace("#include <color_fragment>", `
        vec4 part = texelFetch( uParts, ivec2( vPart, 0 ), 0 );
        float fill = texelFetch( uParts, ivec2( vPart, 1 ), 0 ).r;
        float grainNoise = hash31( vec3( gl_FragCoord.xy, 1.0 ) );
        if ( part.a < 0.999 && grainNoise > part.a ) discard;
        // Bundles run along the fibre axis; they fade out before they get finer than a pixel.
        float wide = max( fwidth( vFibre.x ), fwidth( vFibre.y ) );
        float bundles = vnoise( vec3( vFibre.xy * 0.42, vFibre.z * 0.035 ) );
        float strands = vnoise( vec3( vFibre.xy * 1.55, vFibre.z * 0.06 + 7.0 ) );
        float fine = 1.0 - smoothstep( 0.25, 0.75, wide * 1.55 );
        fibreHeight = bundles * 0.62 + strands * 0.38 * fine;
        float tendon = smoothstep( 0.28, 0.82, vTissue.x + ( bundles - 0.5 ) * 0.38 );
        bellyMask = 1.0 - tendon;
        vec3 belly = part.rgb * mix( 0.80, 1.16, fibreHeight );
        vec3 pale = vec3( 0.83, 0.765, 0.64 ) * mix( 0.90, 1.07, strands );
        diffuseColor.rgb = mix( belly, mix( pale, part.rgb * 1.12, fill ), tendon );`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix( roughness, 0.48, 1.0 - bellyMask ) + fibreHeight * 0.08;`)
      .replace("#include <normal_fragment_maps>", `
        normal = bumpFrom( -vViewPosition, normal, fibreHeight * mix( 0.00035, 0.00095, bellyMask ), faceDirection );`)
      .replace("#include <aomap_fragment>", `
        float shade = mix( 0.30, 1.0, smoothstep( 0.0, 0.92, vTissue.y ) );
        reflectedLight.indirectDiffuse *= shade; reflectedLight.directDiffuse *= mix( 0.62, 1.0, shade ); reflectedLight.directSpecular *= shade;`);
  };
  return material;
}

/* ---------- bone, and the plain clay of head, hands and feet ---------- */

export function boneMaterial(kind: "bone" | "clay", color: string): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ color, roughness: kind === "bone" ? 0.7 : 0.78, metalness: 0 });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 _data; varying float vShade; varying vec3 vRest;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvShade = _data.z / 255.0; vRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vShade; varying vec3 vRest; ${NOISE}\nfloat grain;`)
      .replace("#include <color_fragment>", `
        grain = vnoise( vRest * ${kind === "bone" ? "210.0" : "900.0"} ) * 0.65 + vnoise( vRest * ${kind === "bone" ? "620.0" : "2100.0"} ) * 0.35;
        diffuseColor.rgb *= mix( ${kind === "bone" ? "0.90, 1.05" : "0.975, 1.02"}, grain );
        ${kind === "bone" ? "diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.86, 0.72, 0.56 ), ( 1.0 - vShade ) * 0.7 );" : ""}`)
      .replace("#include <normal_fragment_maps>", `normal = bumpFrom( -vViewPosition, normal, grain * ${kind === "bone" ? "0.0005" : "0.00006"}, faceDirection );`)
      .replace("#include <aomap_fragment>", `
        float shade = mix( 0.34, 1.0, smoothstep( 0.0, 0.92, vShade ) );
        reflectedLight.indirectDiffuse *= shade; reflectedLight.directDiffuse *= mix( 0.66, 1.0, shade );`);
  };
  return material;
}

/* ---------- objects made of code: matte, with a fine grain ---------- */

export type Finish = "matte" | "metal" | "wood" | "cloth" | "steel";
const FINISH: Record<Finish, [rough: number, metal: number, scale: string, amount: number]> = {
  matte: [0.8, 0, "vec3( 900.0 )", 0.06], cloth: [0.95, 0, "vec3( 520.0 )", 0.16], metal: [0.45, 0.55, "vec3( 40.0, 900.0, 900.0 )", 0.08], steel: [0.32, 0.7, "vec3( 20.0, 700.0, 700.0 )", 0.1], wood: [0.7, 0, "vec3( 9.0, 60.0, 90.0 )", 0.22],
};

export function objectMaterial(color: string, finish: Finish = "matte"): MeshStandardMaterial {
  const [roughness, metalness, scale, amount] = FINISH[finish];
  const material = new MeshStandardMaterial({ color, roughness, metalness });
  material.customProgramCacheKey = () => `object-${finish}`;
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLocal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vLocal; ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float grain = vnoise( vLocal * ${scale} ) * 0.6 + vnoise( vLocal * ${scale} * 2.7 ) * 0.4;
        float seen = 1.0 - smoothstep( 0.4, 1.2, length( fwidth( vLocal * ${scale} ) ) * 0.5 );
        diffuseColor.rgb *= 1.0 + ( grain - 0.5 ) * 2.0 * ${amount.toFixed(3)} * mix( 0.35, 1.0, seen );`);
  };
  return material;
}
