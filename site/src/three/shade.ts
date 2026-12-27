// Ombres analytiques (sans ombres en temps réel) : le toit et le corps bloquent la lumière principale.
// Calcul exact dans le shader (rayon vers la lumière contre le rectangle du toit et la boîte du corps),
// donc cohérent quand la lumière suit la caméra. S'ajoute à une occlusion douce au pied de la borne.
import { Color, MeshStandardMaterial, ShaderChunk, ShaderMaterial, Vector3 } from 'three';
import { BODY, COL, ROOF, ROOF_TOP, roofToWorld } from './constants';

export interface SunUniform {
  value: Vector3;
}

/** 0 = corps (ombre du toit + pied), 1 = dalle (ombre du toit et du corps), 2 = structure (ombre du toit seule). */
export type ShadeMode = 0 | 1 | 2;

const f = (n: number): string => n.toFixed(5);

function shadowGLSL(): string {
  const c = roofToWorld(0, ROOF_TOP, 0);
  const t = ROOF.tilt;
  return /* glsl */ `
uniform vec3 uSunDir;
const vec3 CH_RC = vec3(${f(c.x)}, ${f(c.y)}, ${f(c.z)});
const vec3 CH_RN = vec3(0.0, ${f(Math.cos(t))}, ${f(Math.sin(t))});
const vec3 CH_RZ = vec3(0.0, ${f(-Math.sin(t))}, ${f(Math.cos(t))});
const vec2 CH_RH = vec2(${f(ROOF.panelW + ROOF.gap / 2)}, ${f(ROOF.panelD / 2)});
const vec3 CH_BMIN = vec3(${f(-BODY.w / 2)}, ${f(BODY.y0)}, ${f(-BODY.d / 2)});
const vec3 CH_BMAX = vec3(${f(BODY.w / 2)}, ${f(BODY.y1)}, ${f(BODY.d / 2)});
float chRoofVis(vec3 p) {
  float dn = dot(uSunDir, CH_RN);
  if (dn < 0.02) return 1.0;
  float t = dot(CH_RC - p, CH_RN) / dn;
  if (t < 0.025) return 1.0;
  vec3 h = p + uSunDir * t - CH_RC;
  vec2 q = vec2(abs(h.x), abs(dot(h, CH_RZ))) - CH_RH;
  float d = max(q.x, q.y);
  float pen = 0.02 + 0.05 * t;
  return smoothstep(-pen, pen, d);
}
float chBoxVis(vec3 p) {
  vec3 inv = 1.0 / uSunDir;
  vec3 t0 = (CH_BMIN - p) * inv;
  vec3 t1 = (CH_BMAX - p) * inv;
  vec3 a = min(t0, t1);
  vec3 b = max(t0, t1);
  float tn = max(max(a.x, a.y), a.z);
  float tf = min(min(b.x, b.y), b.z);
  if (tf <= 0.0 || tn >= tf) return 1.0;
  float chord = tf - max(tn, 0.0);
  return 1.0 - smoothstep(0.0, 0.06 + 0.05 * max(tn, 0.0), chord);
}
`;
}

const AO_GLSL = /* glsl */ `
float chAO(vec3 p) {
#if CH_MODE == 1
  vec2 d = max(abs(p.xz) - vec2(${f(BODY.w / 2)}, ${f(BODY.d / 2)}), 0.0);
  return mix(0.62, 1.0, smoothstep(0.0, 0.16, length(d)));
#elif CH_MODE == 0
  // Pied de la borne et dessous du toit (le toit masque une partie du ciel, surtout sur la face avant).
  float under = smoothstep(0.75, 1.68, p.y) * mix(0.45, 1.0, smoothstep(0.05, 0.3, p.z));
  return mix(0.8, 1.0, smoothstep(0.12, 0.48, p.y)) * (1.0 - 0.32 * under);
#else
  return 1.0;
#endif
}
float chSunVis(vec3 p) {
#if CH_MODE == 1
  return chRoofVis(p) * chBoxVis(p);
#else
  return chRoofVis(p);
#endif
}
`;

export function createSunUniform(): SunUniform {
  return { value: new Vector3(-0.3, 0.8, 0.5).normalize() };
}

/** Ajoute l'ombre du toit (sur la lumière principale, index 0) et l'occlusion douce à un matériau standard. */
export function patchShade(mat: MeshStandardMaterial, mode: ShadeMode, sun: SunUniform): void {
  mat.defines = { ...(mat.defines ?? {}), CH_MODE: mode };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDir = sun;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vChW;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
  vec4 chWp = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
  chWp = instanceMatrix * chWp;
  #endif
  vChW = ( modelMatrix * chWp ).xyz;`,
      );
    const begin = ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\n\t\tif ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= chSun;',
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vChW;\n${shadowGLSL()}\n${AO_GLSL}`)
      .replace('#include <lights_fragment_begin>', `float chSun = chSunVis( vChW );\n${begin}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n\treflectedLight.indirectDiffuse *= chAO( vChW );');
  };
  mat.customProgramCacheKey = () => `chams-shade-${mode}`;
}

/** Sol invisible qui ne porte que les ombres (toit, corps) et l'ombre de contact de la dalle. */
export function groundMaterial(sun: SunUniform): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uSunDir: sun,
      uColor: { value: new Color(COL.ombre) },
      uStrength: { value: 0.2 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 );
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: /* glsl */ `
${shadowGLSL()}
uniform vec3 uColor;
uniform float uStrength;
uniform float uOpacity;
varying vec3 vW;
void main() {
  vec3 p = vec3( vW.x, 0.0, vW.z );
  float sh = ( 1.0 - chRoofVis( p ) * chBoxVis( p ) ) * uStrength;
  vec2 q = max( abs( p.xz ) - vec2( 0.8, 0.5 ), 0.0 );
  float dist = length( q );
  float ao = 0.36 * exp( -dist / 0.04 ) + 0.13 * exp( -dist / 0.28 );
  // Ombre douce sous le toit (le ciel est masqué) : l'espace devant la borne reste à l'ombre.
  vec2 rq = abs( p.xz - vec2( 0.0, ${f(ROOF.origin.z)} ) ) - vec2( ${f(ROOF.panelW + ROOF.gap / 2)}, ${f((ROOF.panelD / 2) * Math.cos(ROOF.tilt))} );
  float under = 1.0 - smoothstep( -0.3, 0.35, max( rq.x, rq.y ) );
  float a = 1.0 - ( 1.0 - sh ) * ( 1.0 - ao ) * ( 1.0 - 0.12 * under );
  a *= 1.0 - smoothstep( 1.3, 2.7, length( p.xz - vec2( 0.15, -0.15 ) ) );
  gl_FragColor = vec4( uColor, a * uOpacity );
  #include <colorspace_fragment>
}`,
    transparent: true,
    depthWrite: false,
  });
}
