// ULTRON's centrepiece: Solar-System Photorealistic 3D Nucleus inspired by the reference video.
// Features a larger realistic blazing 3D Sun at the centre (warm solar white-gold when idle,
// surging into fiery crimson-red when storing/thinking/speaking/working) surrounded by 5 realistic
// 3D Sun-lit Planets (Ricerche, Finanza, Creatività, YouTube, Memoria), each orbited by its own
// swirling coloured spore cloud & planetary rings, curved energy conduits with live data pulses,
// orbiting ringed agent spores, 3D shockwave pulses, Auto-FPS quality, and deep 3D starry sky.
// Keeps 100% compatibility with the exported API (SECTORS, Orb: update, place, setColors,
// resetColors, focusSector, setWorking, setStyle, setBrightness, setMood, triggerShockwave,
// screen, moved, slot, home).

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Sectors: 5 realistic 3D planets around the giant Sun, each orbited by its coloured spores.
export const SECTORS = [
  { key: 'ricerche', name: 'Ricerche', color: '#a6e22e', pos: [-5.35, 0.35], radius: 1.55, planetR: 0.56, planetType: 0, tilt: [0.35, 0.1, 0.25], ring: false, flat: 0.26, count: 1600, kind: 'disc', spin: 0.14, labelDy: 1.05, prompt: 'Cerca: ' },
  { key: 'finanza', name: 'Finanza', color: '#ffb424', pos: [-0.65, 2.85], radius: 1.85, planetR: 0.64, planetType: 1, tilt: [0.48, 0.15, -0.22], ring: true, flat: 0.18, count: 1850, kind: 'disc', spin: -0.11, labelDy: 0.96, prompt: 'Come vanno le mie finanze? ' },
  { key: 'creativita', name: 'Creatività', color: '#7fe3ee', pos: [3.35, 2.05], radius: 1.65, planetR: 0.58, planetType: 2, tilt: [-0.28, 0.12, 0.32], ring: false, flat: 0.20, count: 1650, kind: 'disc', spin: 0.13, labelDy: 0.94, prompt: 'Aiutami a creare: ' },
  { key: 'youtube', name: 'YouTube', color: '#ffb733', pos: [5.75, -0.2], radius: 1.72, planetR: 0.60, planetType: 3, tilt: [0.22, -0.18, 0.38], ring: false, flat: 0.30, count: 1850, kind: 'disc', spin: -0.14, labelDy: 1.0, prompt: 'Sul mio canale YouTube: ' },
  { key: 'memoria', name: 'Memoria', color: '#ff6fb5', pos: [-2.25, -2.9], radius: 3.15, planetR: 0.78, planetType: 4, tilt: [0.55, 0.12, -0.18], ring: true, flat: 0.34, count: 6400, kind: 'nebula', spin: 0.08, labelDy: -1.18, prompt: 'Ricordami: ' },
];

const DEEP_SPACE = new THREE.Color(0x02040b);
const AGENT_COLORS = ['#ffb424', '#a6e22e', '#ff5a4a', '#7fe3ee', '#ff6fb5', '#ffb733', '#f3f1ea', '#ff8f3a'];
const VALID_STYLES = ['classic', 'neural', 'holo', 'prism', 'wave'];
const MOOD_PRESETS = {
  focus:   ['#0b3659', '#38b6ff', '#e4f8ff'],
  finance: ['#693b02', '#ffb424', '#fff3cc'],
  creative:['#3b126b', '#b84dff', '#f4dcff'],
  code:    ['#0b4d26', '#2ee57d', '#dcffea'],
};

// Shared 3D Simplex Noise GLSL block for solar photosphere & planetary terrain/clouds.
const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 4; i++) {
    v += a * snoise(p);
    p = p * 2.06 + vec3(13.1, 7.7, 5.3);
    a *= 0.48;
  }
  return v;
}
`;

// 1. Giant Realistic Blazing Sun Photosphere: boiling granulation, sunspots, chromospheric rim,
//    idle solar warm-white transitioning into blazing crimson-red when active (like the video!).
const SUN_VERT = /* glsl */ `
${NOISE_GLSL}
uniform float uTime, uSpeak, uListen, uThink, uLevel, uError, uWaveMode;
uniform sampler2D uFreq;
varying vec3 vObjDir;
varying vec3 vNormalV;
varying vec3 vViewPos;
varying float vDisp;
varying float vBand;

void main() {
  vec3 d = normalize(position);
  float freqU = clamp(abs(d.y) * 0.72 + abs(d.x) * 0.22, 0.02, 0.96);
  float band = texture2D(uFreq, vec2(freqU, 0.5)).r;
  float speed = 0.42 + uThink * 0.8 + uSpeak * 0.45 + uError * 0.75;
  float n1 = snoise(d * 2.9 + vec3(uTime * speed, -uTime * speed * 0.65, uTime * 0.3));
  float n2 = snoise(d * 6.5 - vec3(uTime * 0.85, uTime * 0.95, -uTime * 0.55));
  float ripple = sin(d.y * 12.0 - uTime * 4.8) * 0.028 * (uWaveMode + uSpeak * 0.45);
  float amp = 0.032 + uSpeak * 0.048 + uListen * uLevel * 0.12 + uThink * 0.04 + uError * 0.05 + band * 0.075;
  float disp = (n1 * 0.65 + n2 * 0.35) * amp + ripple;
  float breathe = 1.0 + sin(uTime * 1.5) * 0.011 + uSpeak * 0.03 + uLevel * 0.075;
  vec3 p = position * breathe + d * disp;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vObjDir = d;
  vNormalV = normalize(normalMatrix * normalize(d + vec3(n2 * 0.16, n1 * 0.16, -n2 * 0.16)));
  vViewPos = -mv.xyz;
  vDisp = disp;
  vBand = band;
  gl_Position = projectionMatrix * mv;
}
`;

const SUN_FRAG = /* glsl */ `
${NOISE_GLSL}
uniform float uTime, uSpeak, uListen, uThink, uLevel, uError, uActive, uUseCustomCol, uNeuralMode;
uniform vec3 uColA, uColB, uColC;
varying vec3 vObjDir;
varying vec3 vNormalV;
varying vec3 vViewPos;
varying float vDisp;
varying float vBand;

void main() {
  vec3 N = normalize(vNormalV);
  vec3 V = normalize(vViewPos);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndv, 0.0001), 2.35);

  float flow = uTime * (0.28 + uThink * 0.52 + uSpeak * 0.25 + uError * 0.55);
  vec3 p = vObjDir * 3.15;
  vec3 warp = vec3(
    fbm(p + vec3(flow * 0.55, -flow * 0.35, 0.0)),
    fbm(p + vec3(5.2, flow * 0.45, 1.3)),
    fbm(p + vec3(-2.8, 3.1, flow * 0.4))
  );
  float gran = fbm(p * 1.55 + warp * 1.35 + vec3(0.0, flow * 0.3, -flow * 0.2));
  float ridge = 1.0 - abs(snoise(p * 3.6 + warp * 1.6 - vec3(flow * 0.75)));
  float filament = pow(clamp(ridge, 0.0001, 1.0), 3.8);

  // Video-faithful Sun palette: luminous warm solar white-gold at rest -> blazing crimson-red when active!
  vec3 idleA = vec3(0.52, 0.26, 0.06);
  vec3 idleB = vec3(0.98, 0.78, 0.44);
  vec3 idleC = vec3(1.00, 0.97, 0.90);

  vec3 actA = uColA;
  vec3 actB = uColB;
  vec3 actC = uColC;

  float mixAct = max(uActive, uUseCustomCol);
  vec3 cA = mix(idleA, actA, mixAct);
  vec3 cB = mix(idleB, actB, mixAct);
  vec3 cC = mix(idleC, actC, mixAct);

  float heat = clamp(0.45 + gran * 0.52 + filament * (0.44 + uNeuralMode * 0.28) + vDisp * 2.5 + vBand * 0.28, 0.0, 1.2);
  heat += uSpeak * 0.09 + uLevel * 0.20 + uThink * 0.08;

  // Solar granulation with subtle cooler convection pores & white-hot prominences.
  vec3 col = mix(cA * 0.42, cB, smoothstep(0.08, 0.62, heat));
  col = mix(col, cC, smoothstep(0.58, 1.06, heat));
  col += cC * filament * (0.28 + uSpeak * 0.20 + uLevel * 0.32);

  // Physical solar limb darkening + radiant chromosphere rim.
  float limb = 0.66 + 0.34 * pow(max(ndv, 0.0001), 0.52);
  col *= limb;
  col += mix(cB, cC, 0.45) * fresnel * (0.72 + uSpeak * 0.28 + uLevel * 0.38);

  if (uError > 0.01) {
    float warn = 0.5 + 0.5 * sin(uTime * 11.0);
    col = mix(col, vec3(1.0, 0.08, 0.14) * (1.05 + warn * 0.55), uError * 0.65);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

// 2. Solar atmospheric corona & subtle optical containment rim around the giant Sun.
const CORONA_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
void main() {
  vObj = normalize(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const CORONA_FRAG = /* glsl */ `
uniform float uTime, uActive, uUseCustomCol, uHoloMode, uThink, uLevel;
uniform vec3 uColB, uColC;
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;

void main() {
  float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float rim = pow(max(1.0 - ndv, 0.0001), 3.0);
  float sharp = pow(max(1.0 - ndv, 0.0001), 6.0);
  float mixAct = max(uActive, uUseCustomCol);
  vec3 cB = mix(vec3(1.0, 0.80, 0.46), uColB, mixAct);
  vec3 cC = mix(vec3(1.0, 0.97, 0.90), uColC, mixAct);
  float shimmer = 0.82 + 0.18 * sin(vObj.y * 14.0 - uTime * 2.8 + vObj.x * 8.0);
  vec3 col = mix(cB, cC, 0.45) * rim * shimmer * (0.72 + uLevel * 0.45 + uHoloMode * 0.35);
  col += cC * sharp * (0.65 + uThink * 0.25);
  float a = clamp(rim * 0.62 + sharp * 0.35, 0.0, 0.85);
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
}
`;

// 3. Realistic 3D Procedural Planets (5 distinct planetary biomes lit physically by the central Sun!).
const PLANET_VERT = /* glsl */ `
varying vec3 vObj;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vViewPos;
void main() {
  vObj = normalize(position);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * wp;
  vViewPos = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

const PLANET_FRAG = /* glsl */ `
${NOISE_GLSL}
uniform float uTime, uBoost, uPlanetType;
uniform vec3 uColor, uSunPos;
varying vec3 vObj;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vViewPos;

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 L = normalize(uSunPos - vWorldPos);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndl = dot(N, L);
  float diff = smoothstep(-0.18, 0.88, ndl);
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndv, 0.0001), 2.8);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0001), 42.0);

  vec3 p = vObj * 2.8;
  float n1 = fbm(p + vec3(0.0, uTime * 0.03, 0.0));
  float n2 = fbm(p * 2.2 - vec3(uTime * 0.05, 0.0, uTime * 0.03));
  float clouds = smoothstep(0.14, 0.62, fbm(vObj * 3.6 + vec3(uTime * 0.08, -uTime * 0.03, 0.0)));

  vec3 surf = uColor;
  vec3 emissive = vec3(0.0);
  float specAmt = 0.25;

  if (uPlanetType < 0.5) {
    // 0: Ricerche — Emerald Terra Exoplanet (oceans + luminous jade continents + clouds)
    float land = smoothstep(-0.04, 0.22, n1);
    vec3 ocean = vec3(0.04, 0.22, 0.20);
    vec3 terra = mix(uColor * 0.55, uColor * 1.12, smoothstep(-0.2, 0.5, n2));
    surf = mix(ocean, terra, land);
    surf = mix(surf, vec3(0.92, 0.99, 0.92), clouds * 0.42);
    specAmt = (1.0 - land) * 0.65;
    emissive = uColor * smoothstep(0.32, 0.68, n2) * (1.0 - diff) * 0.28;
  } else if (uPlanetType < 1.5) {
    // 1: Finanza — Saturn-like Ringed Golden Gas Giant (latitudinal storm bands)
    float band = sin(vObj.y * 16.0 + n1 * 3.2) * 0.5 + 0.5;
    float swirl = fbm(vec3(vObj.x * 4.0, vObj.y * 10.0, vObj.z * 4.0) + vec3(uTime * 0.04, 0.0, 0.0));
    surf = mix(uColor * 0.46, vec3(1.0, 0.90, 0.62), clamp(band * 0.72 + swirl * 0.35, 0.0, 1.0));
    surf = mix(surf, vec3(0.55, 0.28, 0.06), smoothstep(0.35, 0.75, n2) * 0.4);
    specAmt = 0.16;
  } else if (uPlanetType < 2.5) {
    // 2: Creatività — Crystalline Cyan Ice/Ocean Exoplanet with aurora ribbons
    float ice = smoothstep(-0.15, 0.38, abs(vObj.y) * 0.75 + n1 * 0.55);
    surf = mix(vec3(0.05, 0.32, 0.48), vec3(0.75, 0.97, 1.0), ice);
    surf = mix(surf, uColor, 0.32);
    surf = mix(surf, vec3(0.95, 1.0, 1.0), clouds * 0.35);
    specAmt = 0.58;
    float aurora = pow(max(1.0 - abs(abs(vObj.y) - 0.68) * 4.5, 0.0001), 2.5);
    emissive = uColor * aurora * 0.45;
  } else if (uPlanetType < 3.5) {
    // 3: YouTube — Volcanic Amber-Gold World with glowing magma veins
    float crust = smoothstep(-0.12, 0.25, n1);
    float lava = pow(clamp(1.0 - abs(snoise(p * 2.4 + vec3(0.0, uTime * 0.06, 0.0))), 0.0001, 1.0), 5.0);
    surf = mix(vec3(0.16, 0.07, 0.04), vec3(0.45, 0.22, 0.08), crust);
    emissive = mix(uColor, vec3(1.0, 0.92, 0.65), lava) * lava * (1.25 + uBoost * 0.6);
    specAmt = 0.18;
  } else {
    // 4: Memoria — Deep Cosmic Violet/Magenta Nebula Planet
    float nebula = fbm(p * 1.6 + vec3(n2 * 1.2, uTime * 0.04, -n1));
    surf = mix(vec3(0.18, 0.05, 0.26), uColor * 1.05, smoothstep(-0.35, 0.55, nebula));
    surf = mix(surf, vec3(0.96, 0.78, 1.0), clouds * 0.38);
    emissive = uColor * smoothstep(0.2, 0.75, nebula) * 0.36;
    specAmt = 0.32;
  }

  // Sunlit lighting + ambient bounce + atmospheric Fresnel limb glow.
  vec3 lit = surf * (0.20 + diff * 0.98) + vec3(1.0, 0.96, 0.88) * spec * specAmt * diff;
  lit += emissive;
  lit += mix(uColor, vec3(1.0), 0.35) * fresnel * (0.58 + diff * 0.45 + uBoost * 0.5);
  lit *= (1.0 + uBoost * 0.28);

  gl_FragColor = vec4(lit, 1.0);
}
`;

// 4. Translucent multi-band planetary rings (for Finanza & Memoria planets).
const PRING_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vPos;
void main() {
  vUv = uv;
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const PRING_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uBoost;
varying vec2 vUv;
varying vec3 vPos;
void main() {
  float r = length(vPos.xy);
  float bands = 0.55 + 0.45 * sin(r * 42.0) * cos(r * 17.0);
  float fade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
  float a = bands * fade * (0.42 + uBoost * 0.25);
  if (a < 0.02) discard;
  vec3 col = mix(uColor, vec3(1.0, 0.96, 0.90), bands * 0.45);
  gl_FragColor = vec4(col, a);
}
`;

// 5. Orbiting coloured spore clouds swirling around each Planet!
const SPORE_VERT = /* glsl */ `
uniform float uTime, uSpeak, uListen, uThink, uScale, uBoost;
attribute vec3 aRand; // x = orbitSpeed, y = phase, z = size
attribute float aHot;
varying float vA;
varying float vHot;
void main() {
  // Each spore orbits continuously around its Planet in the planet's tilted orbital plane!
  float ang = uTime * (0.16 + aRand.x * 0.34) * (1.0 + uBoost * 0.85) + aRand.y * 6.28318;
  float cs = cos(ang), sn = sin(ang);
  vec3 p = vec3(
    position.x * cs - position.z * sn,
    position.y + sin(uTime * 1.1 + aRand.y * 30.0) * 0.04,
    position.x * sn + position.z * cs
  );
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float tw = 0.56 + 0.44 * sin(uTime * (1.6 + aRand.z * 3.5) + aRand.x * 60.0);
  float energy = uSpeak * 0.38 + uListen * 0.25 + uThink * 0.28;
  vHot = clamp(aHot + uBoost * 0.42 + energy * 0.14, 0.0, 1.0);
  vA = (0.36 + 0.64 * aHot) * tw * (0.76 + 0.46 * uBoost + energy * 0.45);
  float size = (0.026 + aRand.z * 0.048 + aHot * 0.036) * (1.0 + energy * 0.35 + uBoost * 0.42);
  gl_PointSize = size * uScale / max(-mv.z, 0.1);
  gl_Position = projectionMatrix * mv;
}
`;

const SPORE_FRAG = /* glsl */ `
uniform vec3 uCol;
varying float vA;
varying float vHot;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.08, d) * vA;
  if (a < 0.012) discard;
  vec3 col = mix(uCol, vec3(1.0, 0.98, 0.94), clamp(vHot * 1.1, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}
`;

// 6. Solar embers swirling around the giant Sun.
const EMBER_VERT = /* glsl */ `
uniform float uTime, uSpeak, uListen, uThink, uLevel, uScale;
attribute vec3 aRand;
varying float vA;
varying float vHot;
void main() {
  vec3 d = normalize(position);
  float ang = uTime * (0.14 + aRand.x * 0.24) * (aRand.y > 0.5 ? 1.0 : -1.0);
  float cs = cos(ang), sn = sin(ang);
  vec3 pDir = vec3(d.x * cs - d.z * sn, d.y, d.x * sn + d.z * cs);
  float wave = sin(pDir.x * 5.0 + uTime * 1.4) * cos(pDir.y * 5.0 - uTime * 1.1);
  float r = 1.32 + aRand.z * 0.44 + wave * (0.03 + uSpeak * 0.05 + uThink * 0.04);
  r += uSpeak * (0.03 + 0.08 * aRand.x) + uListen * uLevel * 0.34 * (0.4 + 0.6 * aRand.y);
  vec3 p = pDir * r;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float tw = 0.46 + 0.54 * sin(uTime * (2.0 + aRand.y * 4.5) + aRand.x * 55.0);
  float facing = clamp(normalize(normalMatrix * pDir).z, 0.0, 1.0);
  float rim = pow(max(1.0 - facing, 0.0001), 1.5);
  vA = tw * (0.20 + 0.50 * rim + 0.26 * pow(max(facing, 0.0001), 0.7));
  vHot = clamp(rim * 0.65 + wave * 0.25 + uSpeak * 0.3 + uLevel * 0.4 + aRand.x * 0.25, 0.0, 1.0);
  float size = 0.018 + aRand.z * 0.032 + vHot * 0.022;
  gl_PointSize = size * uScale / max(-mv.z, 0.1);
  gl_Position = projectionMatrix * mv;
}
`;

const EMBER_FRAG = /* glsl */ `
uniform float uActive, uUseCustomCol;
uniform vec3 uColB, uColC;
varying float vA;
varying float vHot;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.06, d) * vA;
  if (a < 0.012) discard;
  float mixAct = max(uActive, uUseCustomCol);
  vec3 cB = mix(vec3(1.0, 0.80, 0.44), uColB, mixAct);
  vec3 cC = mix(vec3(1.0, 0.97, 0.90), uColC, mixAct);
  vec3 col = mix(cB, cC, clamp(0.28 + vHot * 0.72, 0.0, 1.0));
  gl_FragColor = vec4(col * a * 0.68, a * 0.68);
}
`;

// 7. Twinkling deep-space stars with astronomical colours and subtle diffraction sparkle.
const STAR_VERT = /* glsl */ `
uniform float uTime, uScale;
attribute vec3 aColor;
attribute vec3 aMeta;
varying vec3 vCol;
varying float vA;
varying float vBig;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.54 + 0.46 * sin(uTime * aMeta.y + aMeta.z);
  vCol = aColor;
  vA = tw * (0.45 + 0.55 * clamp(aMeta.x / 0.28, 0.0, 1.0));
  vBig = step(0.19, aMeta.x);
  gl_PointSize = clamp(aMeta.x * uScale / max(-mv.z, 0.1), 1.1, 7.2);
  gl_Position = projectionMatrix * mv;
}
`;

const STAR_FRAG = /* glsl */ `
varying vec3 vCol;
varying float vA;
varying float vBig;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float core = smoothstep(0.5, 0.04, d);
  float crossSpike = max(
    exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 5.5),
    exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 5.5)
  ) * vBig * 0.55;
  float a = clamp((core + crossSpike) * vA, 0.0, 1.0);
  if (a < 0.015) discard;
  vec3 col = mix(vCol, vec3(1.0), smoothstep(0.22, 0.0, d) * 0.65);
  gl_FragColor = vec4(col * a, a);
}
`;

// 8. Voice waveform + frequency spectrum ring around the giant Sun.
const RING_VERT = /* glsl */ `
attribute float aU;
uniform sampler2D uWave;
uniform sampler2D uFreq;
uniform float uSpeak, uListen, uLevel, uTime, uWaveMode;
varying float vA;
varying float vAmp;
void main() {
  float m = abs(aU * 2.0 - 1.0);
  float w = texture2D(uWave, vec2(m, 0.5)).r * 2.0 - 1.0;
  float f = texture2D(uFreq, vec2(m * 0.85, 0.5)).r;
  float amp = (uSpeak * 0.24 + uListen * 0.28) * (1.0 + uWaveMode * 0.55);
  float r = 1.72 + w * amp + f * (0.15 + uWaveMode * 0.14) + 0.008 * sin(aU * 120.0 + uTime * 3.2);
  float a = aU * 6.2831853;
  vAmp = clamp(abs(w) * 1.8 + f * 0.9, 0.0, 1.0);
  vA = (0.14 + uWaveMode * 0.28) + 0.86 * clamp(uSpeak + uListen, 0.0, 1.0) * (0.42 + vAmp);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(a) * r, sin(a) * r, 0.0, 1.0);
}
`;

const RING_FRAG = /* glsl */ `
uniform float uActive, uUseCustomCol;
uniform vec3 uColB, uColC;
varying float vA;
varying float vAmp;
void main() {
  float mixAct = max(uActive, uUseCustomCol);
  vec3 cB = mix(vec3(1.0, 0.82, 0.48), uColB, mixAct);
  vec3 cC = mix(vec3(1.0, 0.97, 0.90), uColC, mixAct);
  vec3 col = mix(cB, cC, clamp(vAmp * 0.85 + 0.15, 0.0, 1.0));
  gl_FragColor = vec4(col * vA, vA);
}
`;

// 9. Ringed agent spores orbiting in the solar system.
const NODE_VERT = /* glsl */ `
attribute vec3 aColor;
uniform float uScale;
varying vec3 vC;
void main() {
  vC = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = 0.30 * uScale / max(-mv.z, 0.1);
  gl_Position = projectionMatrix * mv;
}
`;

const NODE_FRAG = /* glsl */ `
uniform sampler2D uMap;
varying vec3 vC;
void main() {
  float a = texture2D(uMap, gl_PointCoord).a;
  if (a < 0.05) discard;
  gl_FragColor = vec4(vC * a, a);
}
`;

// 10. Luminous neural data packets streaming along the Sun -> Planet conduits.
const PULSE_VERT = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
uniform float uScale;
varying vec3 vC;
void main() {
  vC = aColor;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uScale / max(-mv.z, 0.1);
  gl_Position = projectionMatrix * mv;
}
`;

const PULSE_FRAG = /* glsl */ `
varying vec3 vC;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.04, d);
  if (a < 0.02) discard;
  vec3 col = mix(vC, vec3(1.0), smoothstep(0.24, 0.0, d) * 0.78);
  gl_FragColor = vec4(col * a, a);
}
`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.18, 'rgba(255,255,255,0.68)');
  gr.addColorStop(0.48, 'rgba(255,255,255,0.18)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function flareTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 32, 0, 128, 32, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.88)');
  gr.addColorStop(0.18, 'rgba(255,255,255,0.28)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.05)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.save();
  g.translate(128, 32);
  g.scale(1, 0.14);
  g.translate(-128, -32);
  g.fillStyle = gr;
  g.fillRect(0, -128, 256, 320);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function ringTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = '#fff';
  g.lineWidth = 4.5;
  g.beginPath();
  g.arc(32, 32, 23, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(32, 32, 7, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Orb {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.scene = new THREE.Scene();
    this.scene.background = DEEP_SPACE.clone();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 340);
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.waveData = new Uint8Array(256).fill(128);
    this.freqData = new Uint8Array(128);
    const tex = data => {
      const t = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat, THREE.UnsignedByteType);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
      return t;
    };
    this.waveTex = tex(this.waveData);
    this.freqTex = tex(this.freqData);

    this.uniforms = {
      uTime: { value: 0 },
      uLevel: { value: 0 },
      uSpeak: { value: 0 },
      uListen: { value: 0 },
      uThink: { value: 0 },
      uError: { value: 0 },
      uActive: { value: 0 },
      uUseCustomCol: { value: 0 },
      uScale: { value: 10 },
      uNeuralMode: { value: 0 },
      uHoloMode: { value: 0 },
      uWaveMode: { value: 0 },
      uWave: { value: this.waveTex },
      uFreq: { value: this.freqTex },
      uColA: { value: new THREE.Color(0.55, 0.03, 0.04) },
      uColB: { value: new THREE.Color(1.0, 0.20, 0.10) },
      uColC: { value: new THREE.Color(1.0, 0.94, 0.84) },
    };
    this.defaultColors = [
      this.uniforms.uColA.value.clone(),
      this.uniforms.uColB.value.clone(),
      this.uniforms.uColC.value.clone(),
      DEEP_SPACE.clone(),
    ];
    this.glowTex = glowTexture();
    this.flareTex = flareTexture();

    this.style = 'classic';
    this.brightness = 1.0;
    try {
      const savedBr = Number(localStorage.getItem('ultron.orb.brightness'));
      if (Number.isFinite(savedBr) && savedBr >= 0.4 && savedBr <= 1.5) this.brightness = savedBr;
    } catch {}
    this.bass = 0;
    this.customColored = false;
    this.nebulae = [];
    this.shockwaves = [];
    this.fpsAvg = 60;
    this.qualityTier = 2; // 2 = high, 1 = balanced
    this.spinUser = { x: 0, y: 0, vx: 0, vy: 0, dragging: false, moved: false, px: 0, py: 0, downOnCore: false };

    this.sectors = [];
    this.gyroRings = [];
    this.arcs = [];

    this.buildLights();
    this.buildSun();
    this.buildSectors();
    this.buildAgents();
    this.buildVoiceRing();
    this.buildStars();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.42, 0.36);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.mouse = { x: 0, y: 0 };
    this.tilt = { x: 0, y: 0 };
    this.slot = null;
    this.moved = false;
    this.wireInteraction();
    window.addEventListener('resize', () => this.resize());
    this.resize();
    window.ultronOrb = this;
  }

  wireInteraction() {
    const isHud = t => !!(t && t.closest && t.closest('button, a, input, select, textarea, .panel, #sector-panel, #room, .modal, #world, #log, .console, .topbar, .dock-rail, #plan-card, #mem-graph, #screensaver'));
    window.addEventListener('pointerdown', e => {
      if (e.button !== 0 || isHud(e.target)) return;
      const { x, y, r } = this.screen || { x: innerWidth / 2, y: innerHeight / 2, r: 70 };
      const dist = Math.hypot(e.clientX - x, e.clientY - y);
      if (dist > r * 2.4) return;
      this.spinUser.dragging = true;
      this.spinUser.moved = false;
      this.spinUser.downOnCore = dist <= r * 1.5;
      this.spinUser.px = e.clientX;
      this.spinUser.py = e.clientY;
    });
    window.addEventListener('pointermove', e => {
      this.mouse.x = e.clientX / innerWidth - 0.5;
      this.mouse.y = e.clientY / innerHeight - 0.5;
      if (!this.spinUser.dragging) return;
      const dx = e.clientX - this.spinUser.px;
      const dy = e.clientY - this.spinUser.py;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.spinUser.moved = true;
      this.spinUser.px = e.clientX;
      this.spinUser.py = e.clientY;
      this.spinUser.vy = dx * 0.014;
      this.spinUser.vx = dy * 0.012;
      this.spinUser.y += this.spinUser.vy;
      this.spinUser.x = Math.max(-1.2, Math.min(1.2, this.spinUser.x + this.spinUser.vx));
    });
    const endDrag = () => {
      if (!this.spinUser.dragging) return;
      const wasClick = this.spinUser.downOnCore && !this.spinUser.moved;
      this.spinUser.dragging = false;
      this.spinUser.downOnCore = false;
      if (wasClick) {
        this.triggerShockwave();
        window.dispatchEvent(new CustomEvent('ultron:core-click'));
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  setBrightness(val) {
    const v = Math.max(0.45, Math.min(1.45, Number(val) || 1.0));
    this.brightness = v;
    try { localStorage.setItem('ultron.orb.brightness', v.toFixed(2)); } catch {}
  }

  // #1 Mood presets for the Nucleus
  setMood(mood) {
    const p = MOOD_PRESETS[mood];
    if (!p) { this.resetColors(); return; }
    this.setColors(p[0], p[1], p[2]);
    this.triggerShockwave(p[1]);
  }

  // #2 3D expanding shockwave energy ripple radiating from the Sun
  triggerShockwave(hexColor) {
    const col = hexColor
      ? new THREE.Color(hexColor)
      : (this.uniforms.uActive.value > 0.35 || this.customColored ? this.uniforms.uColB.value.clone() : new THREE.Color(0xffdfa6));
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.32, 64), mat);
    mesh.rotation.x = Math.random() * 0.4 - 0.2;
    mesh.rotation.y = Math.random() * 0.4 - 0.2;
    this.group.add(mesh);
    this.shockwaves.push({ mesh, mat, age: 0, dur: 1.15 });
  }

  buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0x88b4e4, 0x060a14, 0.52);
    this.scene.add(this.hemiLight);
    this.keyLight = new THREE.DirectionalLight(0xdff0ff, 1.45);
    this.keyLight.position.set(5, 7, 8);
    this.scene.add(this.keyLight);
    // Point light inside the giant Sun physically lighting rings and nearby space.
    this.coreLight = new THREE.PointLight(0xffe0a8, 7.2, 24, 1.25);
    this.group.add(this.coreLight);
  }

  buildSun() {
    this.coreGroup = new THREE.Group();
    const golden = Math.PI * (3 - Math.sqrt(5));

    // 1. GIANT Realistic Blazing Sun Photosphere (r = 1.22 — noticeably larger centerpiece!)
    this.plasmaCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.22, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: SUN_VERT,
        fragmentShader: SUN_FRAG,
      }),
    );
    this.coreGroup.add(this.plasmaCore);

    // 2. Solar Chromosphere / Fresnel Corona Shell (r = 1.35)
    this.containmentShell = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: CORONA_VERT,
        fragmentShader: CORONA_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.coreGroup.add(this.containmentShell);

    // 2b. Faceted Crystalline Prism shell (revealed smoothly in 'prism' style)
    this.prismMat = new THREE.MeshPhysicalMaterial({
      color: this.uniforms.uColB.value.clone(),
      emissive: this.uniforms.uColA.value.clone(),
      emissiveIntensity: 0.4,
      metalness: 0.16,
      roughness: 0.08,
      transparent: true,
      opacity: 0,
      flatShading: true,
      depthWrite: false,
    });
    this.prismMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.40, 1), this.prismMat);
    this.prismWireMat = new THREE.LineBasicMaterial({
      color: this.uniforms.uColC.value.clone(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.prismMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(this.prismMesh.geometry), this.prismWireMat));
    this.prismMesh.visible = false;
    this.coreGroup.add(this.prismMesh);

    // 3. Delicate holographic orbital rings around the Sun (subtle, never obscuring the Sun!)
    this.ringMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e2836, metalness: 0.88, roughness: 0.25 });
    this.ringAccentMat = new THREE.MeshStandardMaterial({
      color: 0xfff4e0,
      emissive: new THREE.Color(0xffc878),
      emissiveIntensity: 1.05,
      metalness: 0.2,
      roughness: 0.25,
    });
    const ringDefs = [
      { r: 1.50, tube: 0.0085, tiltX: 0.88, tiltY: 0.24, speed: 0.26 },
      { r: 1.62, tube: 0.007, tiltX: -0.68, tiltY: 0.92, speed: -0.19 },
    ];
    for (const rd of ringDefs) {
      const rg = new THREE.Group();
      rg.rotation.set(rd.tiltX, rd.tiltY, 0);
      rg.add(new THREE.Mesh(new THREE.TorusGeometry(rd.r, rd.tube, 10, 128), this.ringMetalMat));
      for (let k = 0; k < 2; k++) {
        const glowArc = new THREE.Mesh(new THREE.TorusGeometry(rd.r, rd.tube * 0.65, 8, 48, 1.05), this.ringAccentMat);
        glowArc.rotation.z = k * Math.PI + 0.35;
        rg.add(glowArc);
      }
      const pts = [];
      for (let s = 0; s < 96; s++) {
        const a = (s / 96) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * (rd.r - 0.03), Math.sin(a) * (rd.r - 0.03), 0));
      }
      const holoMat = new THREE.LineBasicMaterial({
        color: 0xffe4b8,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      rg.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), holoMat));
      this.coreGroup.add(rg);
      this.gyroRings.push({ group: rg, holoMat, speed: rd.speed, baseOp: 0.16 });
    }

    // 4. Dynamic 3D Solar Prominence Arcs erupting from the Sun's magnetic poles
    const ARC_COUNT = 7;
    const ARC_SEGS = 14;
    for (let i = 0; i < ARC_COUNT; i++) {
      const arr = new Float32Array((ARC_SEGS + 1) * 3);
      const ag = new THREE.BufferGeometry();
      ag.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const amat = new THREE.LineBasicMaterial({
        color: 0xffebd0,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(ag, amat);
      line.frustumCulled = false;
      this.coreGroup.add(line);
      this.arcs.push({
        line, mat: amat, pos: arr, segs: ARC_SEGS,
        life: 0, dur: 0.35, cooldown: 0.25 + Math.random() * 1.4,
        a: new THREE.Vector3(), b: new THREE.Vector3(), normal: new THREE.Vector3(),
      });
    }

    // 5. Swirling Solar Embers & Coronal Dust (3.800 particles)
    const EN = 3800;
    const ePos = [], eRnd = [];
    for (let i = 0; i < EN; i++) {
      const y = 1 - ((i + 0.5) / EN) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      ePos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      eRnd.push(Math.random(), Math.random(), Math.random());
    }
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
    eg.setAttribute('aRand', new THREE.Float32BufferAttribute(eRnd, 3));
    this.emberCloud = new THREE.Points(eg, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: EMBER_VERT,
      fragmentShader: EMBER_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.coreGroup.add(this.emberCloud);

    // 6. Soft volumetric solar aura + subtle anamorphic flare
    this.coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, color: 0xfff4dd, transparent: true, opacity: 0.14,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.coreGlow.scale.set(3.4, 3.4, 1);
    this.coreGroup.add(this.coreGlow);

    this.coreAura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.glowTex, color: 0xffb85c, transparent: true, opacity: 0.10,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.coreAura.scale.set(6.0, 6.0, 1);
    this.coreGroup.add(this.coreAura);

    this.lensFlare = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.flareTex, color: 0xffe4b8, transparent: true, opacity: 0.11,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.lensFlare.scale.set(5.4, 1.25, 1);
    this.coreGroup.add(this.lensFlare);

    this.group.add(this.coreGroup);
  }

  updateSolarProminences(dt, energy) {
    const u = this.uniforms;
    for (const arc of this.arcs) {
      if (arc.life <= 0) {
        arc.cooldown -= dt * (1 + energy * 3.2 + u.uError.value * 4.0);
        if (arc.cooldown <= 0) {
          arc.life = 0.001;
          arc.dur = 0.24 + Math.random() * 0.36;
          arc.cooldown = 0.3 + Math.random() * 1.4;
          arc.a.randomDirection().multiplyScalar(1.20);
          const off = new THREE.Vector3().randomDirection().multiplyScalar(0.68);
          arc.b.copy(arc.a).add(off).normalize().multiplyScalar(1.22);
          arc.normal.copy(arc.a).add(arc.b).normalize();
        } else {
          arc.mat.opacity = 0;
          continue;
        }
      }
      arc.life += dt;
      const p = arc.life / arc.dur;
      if (p >= 1) { arc.life = 0; arc.mat.opacity = 0; continue; }
      const env = Math.sin(p * Math.PI);
      arc.mat.opacity = env * (0.28 + energy * 0.52 + u.uError.value * 0.4);
      const loopHeight = 0.22 + energy * 0.24;
      const jitter = 0.025 + energy * 0.03;
      for (let i = 0; i <= arc.segs; i++) {
        const f = i / arc.segs;
        const arch = Math.sin(f * Math.PI) * loopHeight;
        arc.pos[i * 3] = arc.a.x + (arc.b.x - arc.a.x) * f + arc.normal.x * arch + (i > 0 && i < arc.segs ? (Math.random() - 0.5) * jitter : 0);
        arc.pos[i * 3 + 1] = arc.a.y + (arc.b.y - arc.a.y) * f + arc.normal.y * arch + (i > 0 && i < arc.segs ? (Math.random() - 0.5) * jitter : 0);
        arc.pos[i * 3 + 2] = arc.a.z + (arc.b.z - arc.a.z) * f + arc.normal.z * arch + (i > 0 && i < arc.segs ? (Math.random() - 0.5) * jitter : 0);
      }
      arc.line.geometry.attributes.position.needsUpdate = true;
    }
  }

  // Orbiting coloured spores positioned strictly OUTSIDE the planet surface so they swirl around the planet!
  sporeGeometry({ radius, planetR, flat, count, kind }) {
    const pos = [], rnd = [], hot = [];
    const minR = planetR * 1.24;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      let r, x, y, z, h;
      if (kind === 'nebula') {
        r = minR + (radius - minR) * Math.pow(Math.random(), 0.68) * (1 + (Math.random() - 0.5) * 0.2);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r * 0.82;
        y = (Math.random() - 0.5) * r * flat * 0.85;
        h = Math.pow(Math.max(0, 1 - (r - minR) / (radius - minR)), 1.9) + (Math.random() < 0.08 ? 0.5 : 0);
      } else {
        r = minR + (radius - minR) * Math.pow(Math.random(), 0.58);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        y = (Math.random() - 0.5) * r * flat * 0.9;
        h = Math.pow(Math.max(0, 1 - (r - minR) / (radius - minR)), 1.6);
      }
      pos.push(x, y, z);
      rnd.push(Math.random(), Math.random(), Math.random());
      hot.push(Math.min(1, h * 1.15));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 3));
    g.setAttribute('aHot', new THREE.Float32BufferAttribute(hot, 1));
    return g;
  }

  buildSectors() {
    const CONDUIT_SEGS = 18;
    const PULSES_PER_SECTOR = 3;
    const totalPulses = SECTORS.length * PULSES_PER_SECTOR;
    this.pulsePos = new Float32Array(totalPulses * 3);
    this.pulseCol = new Float32Array(totalPulses * 3);
    this.pulseSize = new Float32Array(totalPulses);
    this.pulseMeta = [];
    this.sunPosVec = new THREE.Vector3(0, 0, 0);

    SECTORS.forEach((def, index) => {
      const color = new THREE.Color(def.color);
      const g = new THREE.Group();
      g.position.set(def.pos[0], def.pos[1], 0);

      // 1. REALISTIC 3D PLANET mesh lit by the central Sun!
      const planetMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: this.uniforms.uTime,
          uBoost: { value: 0 },
          uPlanetType: { value: def.planetType },
          uColor: { value: color },
          uSunPos: { value: this.sunPosVec },
        },
        vertexShader: PLANET_VERT,
        fragmentShader: PLANET_FRAG,
      });
      const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(def.planetR, 40, 28), planetMat);
      planetMesh.rotation.z = def.tilt[2] || 0;
      g.add(planetMesh);

      // 2. Translucent planetary rings on Finanza & Memoria (tilted majestically!)
      let planetRing = null;
      let planetRingMat = null;
      if (def.ring) {
        planetRingMat = new THREE.ShaderMaterial({
          uniforms: { uColor: { value: color }, uBoost: { value: 0 } },
          vertexShader: PRING_VERT,
          fragmentShader: PRING_FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        planetRing = new THREE.Mesh(new THREE.RingGeometry(def.planetR * 1.35, def.planetR * 2.08, 72), planetRingMat);
        planetRing.rotation.set(Math.PI / 2 + def.tilt[0], def.tilt[1], def.tilt[2]);
        g.add(planetRing);
      }

      // 3. Orbiting coloured spores swirling in a tilted orbital plane around the Planet!
      const sporeMat = new THREE.ShaderMaterial({
        uniforms: { ...this.uniforms, uCol: { value: color }, uBoost: { value: 0 } },
        vertexShader: SPORE_VERT,
        fragmentShader: SPORE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sporeCloud = new THREE.Points(this.sporeGeometry(def), sporeMat);
      sporeCloud.rotation.set(def.tilt[0], def.tilt[1], def.tilt[2]);
      g.add(sporeCloud);

      // 4. Soft atmospheric planetary halo
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex,
        color,
        transparent: true,
        opacity: def.kind === 'nebula' ? 0.18 : 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      halo.scale.set(def.planetR * 4.4, def.planetR * 4.4, 1);
      g.add(halo);
      this.group.add(g);

      // 5. Smooth curved 3D conduit from the Sun corona to this Planet
      const cArr = new Float32Array((CONDUIT_SEGS + 1) * 3);
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.BufferAttribute(cArr, 3));
      const cMat = new THREE.LineBasicMaterial({
        color: color.clone().lerp(new THREE.Color(0xffffff), 0.2),
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cLine = new THREE.Line(cg, cMat);
      cLine.frustumCulled = false;
      this.group.add(cLine);

      for (let k = 0; k < PULSES_PER_SECTOR; k++) {
        const pi = index * PULSES_PER_SECTOR + k;
        this.pulseCol.set([color.r, color.g, color.b], pi * 3);
        this.pulseSize[pi] = 0.13;
        this.pulseMeta.push({
          sectorIndex: index,
          t: k / PULSES_PER_SECTOR + Math.random() * 0.2,
          dir: k % 2 === 0 ? 1 : -1,
          speed: 0.17 + k * 0.055,
        });
      }

      this.sectors.push({
        ...def,
        index,
        colorObj: color,
        group: g,
        planetMesh,
        planetMat,
        planetRingMat,
        mat: sporeMat,
        halo,
        conduit: { line: cLine, mat: cMat, pos: cArr, segs: CONDUIT_SEGS, ctrl: new THREE.Vector3(), start: new THREE.Vector3(), endRim: new THREE.Vector3() },
        boost: 0,
        phase: index * 1.7,
      });
    });

    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.pulsePos, 3));
    pg.setAttribute('aColor', new THREE.BufferAttribute(this.pulseCol, 3));
    pg.setAttribute('aSize', new THREE.BufferAttribute(this.pulseSize, 1));
    this.conduitPulses = new THREE.Points(pg, new THREE.ShaderMaterial({
      uniforms: { uScale: this.uniforms.uScale },
      vertexShader: PULSE_VERT,
      fragmentShader: PULSE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.conduitPulses.frustumCulled = false;
    this.group.add(this.conduitPulses);
  }

  buildAgents() {
    this.agents = [];
    for (let i = 0; i < 20; i++) {
      const near = i < 12;
      this.agents.push({
        a: near ? 2.15 + Math.random() * 1.45 : 3.4 + Math.random() * 2.5,
        b: near ? 1.05 + Math.random() * 1.3 : 1.55 + Math.random() * 1.8,
        speed: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.22),
        phase: Math.random() * Math.PI * 2,
        y0: (Math.random() - 0.5) * 2.4,
        color: new THREE.Color(AGENT_COLORS[i % AGENT_COLORS.length]),
        x: 0, y: 0, z: 0,
      });
    }
    const pos = new Float32Array((this.agents.length + 1) * 3);
    const col = new Float32Array((this.agents.length + 1) * 3);
    this.agents.forEach((n, i) => col.set([n.color.r, n.color.g, n.color.b], (i + 1) * 3));
    col.set([1, 0.96, 0.9], 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.nodeMat = new THREE.ShaderMaterial({
      uniforms: { uScale: this.uniforms.uScale, uMap: { value: ringTexture() } },
      vertexShader: NODE_VERT,
      fragmentShader: NODE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.nodePoints = new THREE.Points(g, this.nodeMat);
    this.nodePoints.frustumCulled = false;
    this.group.add(this.nodePoints);

    this.linkPos = new Float32Array(this.agents.length * 2 * 3);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(this.linkPos, 3));
    this.linkMat = new THREE.LineBasicMaterial({
      color: 0xffd28a,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.links = new THREE.LineSegments(lg, this.linkMat);
    this.links.frustumCulled = false;
    this.group.add(this.links);
  }

  buildVoiceRing() {
    const N = 512, u = new Float32Array(N), pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) u[i] = i / N;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aU', new THREE.BufferAttribute(u, 1));
    this.voiceRing = new THREE.LineLoop(g, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: RING_VERT,
      fragmentShader: RING_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    this.voiceRing.frustumCulled = false;
    this.scene.add(this.voiceRing);
  }

  buildStars() {
    this.skyGroup = new THREE.Group();
    const STAR_PALETTE = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#cfe8ff'),
      new THREE.Color('#a4d4ff'),
      new THREE.Color('#fff2d6'),
      new THREE.Color('#ffd59e'),
      new THREE.Color('#d8c4ff'),
    ];
    const STAR_COUNT = 3800;
    const pos = new Float32Array(STAR_COUNT * 3);
    const col = new Float32Array(STAR_COUNT * 3);
    const meta = new Float32Array(STAR_COUNT * 3);

    for (let i = 0; i < STAR_COUNT; i++) {
      let v;
      if (i < STAR_COUNT * 0.3) {
        const ang = Math.random() * Math.PI * 2;
        const spread = (Math.random() + Math.random() - 1) * 0.24;
        const rad = 42 + Math.random() * 88;
        v = new THREE.Vector3(Math.cos(ang) * rad, spread * rad, Math.sin(ang) * rad);
        v.applyEuler(new THREE.Euler(0.36, 0.2, 0.48));
      } else {
        v = new THREE.Vector3().randomDirection().multiplyScalar(36 + Math.random() * 115);
      }
      pos.set([v.x, v.y, v.z], i * 3);
      const c = STAR_PALETTE[Math.floor(Math.pow(Math.random(), 1.25) * STAR_PALETTE.length)];
      col.set([c.r, c.g, c.b], i * 3);
      const bright = Math.random() < 0.065;
      const size = bright ? (0.21 + Math.random() * 0.14) : (0.065 + Math.random() * 0.12);
      meta.set([size, 0.7 + Math.random() * 2.6, Math.random() * Math.PI * 2], i * 3);
    }

    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    sg.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));
    this.starMat = new THREE.ShaderMaterial({
      uniforms: { uTime: this.uniforms.uTime, uScale: this.uniforms.uScale },
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.stars = new THREE.Points(sg, this.starMat);
    this.skyGroup.add(this.stars);

    const nebDefs = [
      { pos: [-26, 14, -68], scale: [64, 34], color: 0x163868, op: 0.13 },
      { pos: [28, -12, -74], scale: [70, 36], color: 0x2c1952, op: 0.11 },
      { pos: [0, 4, -80], scale: [86, 40], color: 0x0d2b45, op: 0.12 },
    ];
    for (const nd of nebDefs) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex, color: nd.color, transparent: true, opacity: nd.op,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      sp.position.set(nd.pos[0], nd.pos[1], nd.pos[2]);
      sp.scale.set(nd.scale[0], nd.scale[1], 1);
      this.nebulae.push({ sprite: sp, baseOp: nd.op, baseScale: nd.scale });
      this.skyGroup.add(sp);
    }

    this.meteorPos = new Float32Array(6);
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(this.meteorPos, 3));
    this.meteorMat = new THREE.LineBasicMaterial({
      color: 0xdff5ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.meteor = new THREE.Line(mg, this.meteorMat);
    this.meteor.frustumCulled = false;
    this.skyGroup.add(this.meteor);
    this.meteorState = { active: false, nextAt: 4 + Math.random() * 5, t: 0, dur: 0.9, start: new THREE.Vector3(), dir: new THREE.Vector3() };

    this.scene.add(this.skyGroup);
  }

  updateMeteor(dt, t) {
    const m = this.meteorState;
    if (!m.active) {
      if (t >= m.nextAt) {
        m.active = true; m.t = 0; m.dur = 0.65 + Math.random() * 0.55;
        const side = Math.random() < 0.5 ? -1 : 1;
        m.start.set(side * (24 + Math.random() * 18), 12 + Math.random() * 16, -42 - Math.random() * 24);
        m.dir.set(-side * (28 + Math.random() * 18), -(12 + Math.random() * 10), 0);
      }
      return;
    }
    m.t += dt;
    const p = m.t / m.dur;
    if (p >= 1) { m.active = false; m.nextAt = t + 7 + Math.random() * 8; this.meteorMat.opacity = 0; return; }
    const head = m.start.clone().addScaledVector(m.dir, p);
    const tail = m.start.clone().addScaledVector(m.dir, Math.max(0, p - 0.16));
    this.meteorPos.set([tail.x, tail.y, tail.z, head.x, head.y, head.z], 0);
    this.meteor.geometry.attributes.position.needsUpdate = true;
    this.meteorMat.opacity = Math.sin(p * Math.PI) * 0.85;
  }

  setStyle(style) {
    this.style = VALID_STYLES.includes(style) ? style : 'classic';
  }

  syncStyleFromBody() {
    const cl = document.body?.classList;
    if (!cl) return;
    for (const s of VALID_STYLES) {
      if (cl.contains(`orb-style-${s}`)) { this.style = s; return; }
    }
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    const phone = w < 860;
    const centre = phone ? w : w - 700;
    const rPx = phone
      ? Math.max(16, Math.min(w * 0.075, h * 0.035))
      : Math.max(38, Math.min(centre / 15.5, h * 0.070, 86));
    const offsetY = Math.round(h * (phone ? 0.19 : 0.155));
    this.camera.aspect = w / h;
    this.uniforms.uScale.value = (this.renderer.getPixelRatio() * h) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2));
    this.home = { x: w / 2, y: h / 2 - offsetY, r: rPx };
    this.place(this.slot || this.home);
  }

  place({ x, y, r }) {
    const w = innerWidth, h = innerHeight, fov = THREE.MathUtils.degToRad(this.camera.fov);
    this.camera.position.z = 1 / (Math.tan(fov / 2) * (r / (h / 2)));
    this.camera.setViewOffset(w, h, w / 2 - x, h / 2 - y, w, h);
    this.camera.updateProjectionMatrix();
    this.screen = { x, y, r };
  }

  focusSector(index, ms = 2600) {
    const s = this.sectors[index];
    if (!s) return;
    s.boost = 1.6;
    s.mat.uniforms.uBoost.value = 1.6;
    this.triggerShockwave(s.color);
    clearTimeout(s.boostTimer);
    s.boostTimer = setTimeout(() => { if (!s.working) s.boost = 0; }, ms);
  }

  setWorking(keys = []) {
    const set = new Set(keys);
    for (const s of this.sectors) s.working = set.has(s.key);
  }

  setColors(a, b, c, bg) {
    const u = this.uniforms;
    [u.uColA, u.uColB, u.uColC].forEach((uc, i) => { const col = [a, b, c][i]; if (col) uc.value.set(col); });
    this.customColored = true;
    u.uUseCustomCol.value = 1;
    if (bg) this.scene.background.copy(DEEP_SPACE).lerp(new THREE.Color(bg), 0.28);
    this.syncColors();
  }

  resetColors() {
    const [a, b, c, bg] = this.defaultColors;
    this.uniforms.uColA.value.copy(a);
    this.uniforms.uColB.value.copy(b);
    this.uniforms.uColC.value.copy(c);
    this.customColored = false;
    this.uniforms.uUseCustomCol.value = 0;
    this.scene.background.copy(bg);
    this.syncColors();
  }

  syncColors() {
    const u = this.uniforms;
    const act = Math.max(u.uActive.value, u.uUseCustomCol.value);
    const solarB = new THREE.Color(0xffc878).lerp(u.uColB.value, act);
    const solarC = new THREE.Color(0xfff6e5).lerp(u.uColC.value, act);
    this.linkMat.color.copy(solarB);
    this.coreLight.color.copy(solarB).lerp(solarC, 0.35);
    this.coreGlow.material.color.copy(solarC);
    this.coreAura.material.color.copy(solarB);
    this.lensFlare.material.color.copy(solarC).lerp(solarB, 0.3);
    this.ringAccentMat.color.copy(solarC);
    this.ringAccentMat.emissive.copy(solarB);
    this.prismMat.color.copy(solarB);
    this.prismMat.emissive.copy(u.uColA.value);
    this.prismWireMat.color.copy(solarC);
    for (const gr of this.gyroRings) gr.holoMat.color.copy(solarB).lerp(solarC, 0.45);
    for (const arc of this.arcs) arc.mat.color.copy(solarC).lerp(solarB, 0.25);
  }

  update(rawDt, a) {
    const dt = Math.min(rawDt || 0.016, 0.05);
    // #4 Auto-FPS adaptive quality: steps down pixelRatio smoothly if GPU struggles
    if (rawDt > 0.001 && rawDt < 0.25) {
      this.fpsAvg = this.fpsAvg * 0.96 + (1 / rawDt) * 0.04;
      if (this.fpsAvg < 34 && this.qualityTier === 2) {
        this.qualityTier = 1;
        this.renderer.setPixelRatio(1);
        this.resize();
      }
    }

    const u = this.uniforms;
    u.uTime.value += dt;
    const t = u.uTime.value;

    if (a.wave) { this.waveData.set(a.wave); this.waveTex.needsUpdate = true; }
    if (a.freq) {
      this.freqData.set(a.freq);
      this.freqTex.needsUpdate = true;
      let bSum = 0;
      for (let i = 0; i < 14; i++) bSum += a.freq[i];
      const rawBass = bSum / (14 * 255);
      this.bass = this.bass + (rawBass - this.bass) * (1 - Math.exp(-dt * 12));
    } else {
      this.bass *= Math.exp(-dt * 6);
    }

    const br = this.brightness;
    this.renderer.toneMappingExposure = 0.90 * br;
    if (document.documentElement) {
      document.documentElement.style.setProperty('--orb-bass', this.bass.toFixed(3));
    }

    this.syncStyleFromBody();
    const isErr = document.body?.classList?.contains('orb-err') ? 1 : 0;
    const anyWorking = this.sectors.some(s => s.working || s.boost > 0.35);
    const activeTarget = (a.thinking || a.speaking || a.listening || anyWorking || isErr) ? 1 : 0;

    const ease = (cur, target, rate) => cur + (target - cur) * (1 - Math.exp(-dt * rate));
    u.uSpeak.value = ease(u.uSpeak.value, a.speaking ? 1 : 0, 3.2);
    u.uListen.value = ease(u.uListen.value, a.listening ? 1 : 0, 5.0);
    u.uThink.value = ease(u.uThink.value, a.thinking ? 1 : 0, 4.0);
    u.uLevel.value = ease(u.uLevel.value, a.level || 0, 14.0);
    u.uError.value = ease(u.uError.value, isErr, 5.0);
    u.uActive.value = ease(u.uActive.value, activeTarget, 2.2);
    u.uNeuralMode.value = ease(u.uNeuralMode.value, this.style === 'neural' ? 1 : 0, 4.0);
    u.uHoloMode.value = ease(u.uHoloMode.value, this.style === 'holo' ? 1 : 0, 4.0);
    u.uWaveMode.value = ease(u.uWaveMode.value, this.style === 'wave' ? 1 : 0, 4.0);

    // Sync Sun corona/ring colours smoothly between warm white-gold idle and red active!
    this.syncColors();

    const prismTarget = this.style === 'prism' ? 1 : 0;
    this.prismMat.opacity = ease(this.prismMat.opacity, prismTarget * 0.32, 5.0);
    this.prismWireMat.opacity = ease(this.prismWireMat.opacity, prismTarget * 0.72, 5.0);
    this.prismMesh.visible = this.prismMat.opacity > 0.01;

    const to = this.slot || this.home, at = this.screen, k = 1 - Math.exp(-dt * 7);
    this.moved = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(to.r - at.r) > 0.25;
    if (this.moved) this.place({ x: at.x + (to.x - at.x) * k, y: at.y + (to.y - at.y) * k, r: at.r + (to.r - at.r) * k });

    this.tilt.x = ease(this.tilt.x, this.mouse.y * 0.22, 2.2);
    this.tilt.y = ease(this.tilt.y, this.mouse.x * 0.3, 2.2);
    this.group.rotation.set(this.tilt.x, this.tilt.y, 0);
    this.group.scale.setScalar(1 + u.uLevel.value * 0.055 + u.uListen.value * 0.015);

    const energy = u.uSpeak.value * 0.65 + u.uThink.value * 0.8 + u.uLevel.value * 1.1;
    const spinBoost = 1 + u.uThink.value * 2.2 + u.uSpeak.value * 0.8 + u.uError.value * 1.5;

    if (!this.spinUser.dragging) {
      this.spinUser.vx *= Math.exp(-dt * 3.2);
      this.spinUser.vy *= Math.exp(-dt * 3.2);
      this.spinUser.y += this.spinUser.vy;
      this.spinUser.x = (this.spinUser.x + this.spinUser.vx) * Math.exp(-dt * 0.45);
    }
    this.coreGroup.rotation.y += dt * 0.10 * spinBoost + this.spinUser.vy;
    this.coreGroup.rotation.x = Math.sin(t * 0.2) * 0.1 + this.spinUser.x;
    this.plasmaCore.rotation.y += dt * 0.12 * spinBoost;
    this.emberCloud.rotation.y -= dt * 0.07 * spinBoost;
    if (this.prismMesh.visible) {
      this.prismMesh.rotation.y -= dt * 0.3 * spinBoost;
      this.prismMesh.rotation.x += dt * 0.16 * spinBoost;
    }

    const showRings = this.style !== 'wave';
    this.ringAccentMat.emissiveIntensity = (1.0 + energy * 0.9 + this.bass * 0.7 + u.uHoloMode.value * 0.6) * br;
    this.coreLight.intensity = (6.5 + u.uSpeak.value * 2.4 + u.uLevel.value * 4.5 + this.bass * 2.0) * br;
    for (const gr of this.gyroRings) {
      gr.group.visible = showRings;
      gr.group.rotation.z += dt * gr.speed * spinBoost;
      gr.group.rotation.x += dt * gr.speed * 0.28;
      gr.group.scale.setScalar(ease(gr.group.scale.x, (this.style === 'holo' ? 1.09 : 1.0) + this.bass * 0.035, 4.0));
      gr.holoMat.opacity = gr.baseOp + u.uSpeak.value * 0.14 + u.uThink.value * 0.18 + u.uHoloMode.value * 0.28;
    }

    this.updateSolarProminences(dt, energy + this.bass * 0.4);

    // Update 3D shockwave rings (#2)
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const p = sw.age / sw.dur;
      if (p >= 1) {
        this.group.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const s = 1 + p * 5.2;
        sw.mesh.scale.setScalar(s);
        sw.mat.opacity = (1 - p) * (1 - p) * 0.65;
      }
    }

    this.coreGlow.material.opacity = (0.12 + u.uSpeak.value * 0.08 + u.uLevel.value * 0.18 + this.bass * 0.06) * br;
    this.coreAura.material.opacity = (0.09 + u.uThink.value * 0.07 + u.uSpeak.value * 0.07 + u.uLevel.value * 0.12) * br;
    this.lensFlare.material.opacity = (0.10 + u.uSpeak.value * 0.09 + u.uLevel.value * 0.20 + this.bass * 0.12) * br;
    this.lensFlare.scale.set(5.2 + u.uLevel.value * 2.2 + this.bass * 1.4, 1.15 + u.uLevel.value * 0.3, 1);

    // Update world-space Sun position for accurate Planet day/night lighting.
    this.sunPosVec.setFromMatrixPosition(this.coreGroup.matrixWorld);

    // Update 5 Planets, their orbiting spores, and curved conduits from the Sun!
    this.sectors.forEach((s, i) => {
      const target = s.working ? 0.8 + 0.35 * Math.sin(t * 3 + s.phase) : 0;
      s.boost = ease(s.boost, target, s.working ? 5 : 2.6);
      s.mat.uniforms.uBoost.value = s.boost;
      s.planetMat.uniforms.uBoost.value = s.boost;
      if (s.planetRingMat) s.planetRingMat.uniforms.uBoost.value = s.boost;
      s.halo.material.opacity = (s.kind === 'nebula' ? 0.18 : 0.24) + s.boost * 0.2 + u.uThink.value * 0.05;

      // Planets spin smoothly on their own axes while drifting gracefully in space
      s.planetMesh.rotation.y += dt * (0.24 + s.boost * 0.35) * (s.spin >= 0 ? 1 : -1);
      const dx = Math.sin(t * 0.17 + s.phase) * 0.22;
      const dy = Math.cos(t * 0.13 + s.phase * 1.3) * 0.16;
      s.group.position.x = s.pos[0] + dx;
      s.group.position.y = s.pos[1] + dy;
      s.group.position.z = Math.sin(t * 0.1 + s.phase) * 0.28;

      // Curved conduit from Sun corona (r = 1.34) to Planet atmosphere rim
      const c = s.conduit;
      const end = s.group.position;
      const len = Math.max(0.01, end.length());
      c.start.copy(end).multiplyScalar(1.34 / len);
      c.endRim.copy(end).multiplyScalar(Math.max(0.2, (len - s.planetR * 1.08)) / len);
      const bend = (i % 2 === 0 ? 1 : -1) * 0.62;
      c.ctrl.set(
        (c.start.x + c.endRim.x) * 0.5 - (end.y / len) * bend,
        (c.start.y + c.endRim.y) * 0.5 + (end.x / len) * bend,
        (c.start.z + c.endRim.z) * 0.5 + Math.sin(t * 0.45 + s.phase) * 0.35,
      );
      for (let seg = 0; seg <= c.segs; seg++) {
        const f = seg / c.segs;
        const inv = 1 - f;
        c.pos[seg * 3] = inv * inv * c.start.x + 2 * inv * f * c.ctrl.x + f * f * c.endRim.x;
        c.pos[seg * 3 + 1] = inv * inv * c.start.y + 2 * inv * f * c.ctrl.y + f * f * c.endRim.y;
        c.pos[seg * 3 + 2] = inv * inv * c.start.z + 2 * inv * f * c.ctrl.z + f * f * c.endRim.z;
      }
      c.line.geometry.attributes.position.needsUpdate = true;
      c.mat.opacity = 0.18 + s.boost * 0.34 + u.uThink.value * 0.12;
    });

    for (let i = 0; i < this.pulseMeta.length; i++) {
      const pm = this.pulseMeta[i];
      const s = this.sectors[pm.sectorIndex];
      const c = s.conduit;
      const spd = pm.speed * (1 + s.boost * 1.65 + u.uThink.value * 0.9);
      pm.t = (pm.t + dt * spd * pm.dir + 1) % 1;
      const f = pm.t, inv = 1 - f;
      this.pulsePos[i * 3] = inv * inv * c.start.x + 2 * inv * f * c.ctrl.x + f * f * c.endRim.x;
      this.pulsePos[i * 3 + 1] = inv * inv * c.start.y + 2 * inv * f * c.ctrl.y + f * f * c.endRim.y;
      this.pulsePos[i * 3 + 2] = inv * inv * c.start.z + 2 * inv * f * c.ctrl.z + f * f * c.endRim.z;
      this.pulseSize[i] = 0.13 + s.boost * 0.1 + u.uThink.value * 0.04;
    }
    this.conduitPulses.geometry.attributes.position.needsUpdate = true;
    this.conduitPulses.geometry.attributes.aSize.needsUpdate = true;

    const np = this.nodePoints.geometry.attributes.position;
    const linkPos = this.linkPos;
    this.agents.forEach((n, i) => {
      const ang = t * n.speed * (1 + u.uThink.value * 1.4) + n.phase;
      n.x = Math.cos(ang) * n.a;
      n.z = Math.sin(ang) * n.a * 0.55;
      n.y = Math.sin(ang * 1.3) * n.b * 0.6 + n.y0;
      np.setXYZ(i + 1, n.x, n.y, n.z);
      const invL = 1.36 / Math.max(0.01, Math.hypot(n.x, n.y, n.z));
      const o = i * 6;
      linkPos[o] = n.x * invL; linkPos[o + 1] = n.y * invL; linkPos[o + 2] = n.z * invL;
      linkPos[o + 3] = n.x; linkPos[o + 4] = n.y; linkPos[o + 5] = n.z;
    });
    np.needsUpdate = true;
    this.links.geometry.attributes.position.needsUpdate = true;
    this.linkMat.opacity = 0.14 + u.uThink.value * 0.12 + u.uSpeak.value * 0.05;

    this.stars.rotation.y += dt * (0.0055 + this.bass * 0.012);
    this.stars.rotation.x += dt * 0.0012;
    this.skyGroup.rotation.x = ease(this.skyGroup.rotation.x, this.mouse.y * 0.06, 1.5);
    this.skyGroup.rotation.y = ease(this.skyGroup.rotation.y, this.mouse.x * 0.08, 1.5);
    for (const neb of this.nebulae) {
      neb.sprite.material.opacity = neb.baseOp + this.bass * 0.10;
      const sc = 1 + this.bass * 0.05;
      neb.sprite.scale.set(neb.baseScale[0] * sc, neb.baseScale[1] * sc, 1);
    }
    this.updateMeteor(dt, t);

    this.bloom.strength = (0.33 + u.uSpeak.value * 0.10 + u.uLevel.value * 0.24 + this.bass * 0.09 + u.uThink.value * 0.08 + u.uError.value * 0.14) * br;
    this.composer.render(dt);
  }
}
