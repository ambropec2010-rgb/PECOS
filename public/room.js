// Anfiteatro 3D fotorealistico dei reparti: si apre con doppio clic su un pianeta del nucleo.
// Architettura PBR con ombre morbide reali, piante architettoniche, scrivanie con tazze e lampade,
// persone realistiche con tratti del volto, capelli, occhiali AR e postura seduta/camminata articolata,
// mini-Sole olografico centrale, lavagna KPI olografica (#12), Standup 3D (#53) e Camminata WASD (#13).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const MIN_WORKERS = 10;
const EXTRA_ROAMERS = 2;
const RING = { innerDesk: 4.55, innerSeat: 5.26, outerDesk: 7.28, outerSeat: 8.00, walk: 6.12 };

const HUMAN_SKIN = ['#f4ccb0', '#e5b28c', '#cf956b', '#966140', '#f7d8c0', '#dda278'];
const HUMAN_HAIR = ['#1a1615', '#3d281a', '#6b4426', '#b88a48', '#2a2a30', '#692a1e'];
const HUMAN_PANTS = ['#182230', '#232c3b', '#2c2624', '#1d2b3a', '#252130'];
const HAIR_STYLES = ['short', 'side', 'bun', 'bob', 'fade'];

// Shader Fresnel per il mini-Sole olografico al centro dell'anfiteatro.
const HOLO_CORE_VERT = /* glsl */ `
uniform float uTime;
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  vec3 d = normalize(position);
  float wave = sin(d.x * 6.0 + uTime * 2.2) * cos(d.y * 6.0 - uTime * 1.8) * sin(d.z * 5.0 + uTime * 1.3);
  vec3 p = position + d * wave * 0.03;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalize(normalMatrix * d);
  vV = normalize(-mv.xyz);
  vP = d;
  gl_Position = projectionMatrix * mv;
}
`;

const HOLO_CORE_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
varying vec3 vN;
varying vec3 vV;
varying vec3 vP;
void main() {
  float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float fresnel = pow(max(1.0 - ndv, 0.0001), 2.4);
  float bands = 0.5 + 0.5 * sin(vP.y * 18.0 - uTime * 3.6 + sin(vP.x * 7.0) * 1.5);
  float hot = pow(max(bands, 0.0001), 2.6) * 0.55 + fresnel * 0.85;
  vec3 col = mix(uColor * 0.35, uColor * 1.12, clamp(hot, 0.0, 1.0));
  col += vec3(0.95, 0.98, 1.0) * pow(max(fresnel, 0.0001), 2.2) * 0.62;
  float alpha = clamp(0.45 + fresnel * 0.55 + bands * 0.15, 0.0, 0.95);
  gl_FragColor = vec4(col, alpha);
}
`;

const BEAM_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const BEAM_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
void main() {
  float edge = abs(dot(normalize(vN), normalize(vV)));
  float vFade = smoothstep(0.0, 0.14, vUv.y) * pow(max(1.0 - vUv.y, 0.0001), 1.65);
  float scan = 0.78 + 0.22 * sin(vUv.y * 42.0 - uTime * 4.5);
  float a = vFade * pow(max(edge, 0.0001), 0.75) * scan * 0.15;
  gl_FragColor = vec4(uColor * 1.1, a);
}
`;

const st = {
  open: false, key: null, handlers: {}, sector: null, selected: null, taskBusy: false,
  renderer: null, composer: null, bloom: null, scene: null, camera: null, clock: null, raf: 0, poll: 0,
  canvas: null, workers: [], roamer: [], sectorColor: '#00d8ff',
  orbit: { yaw: 0.32, pitch: 0.40, dist: 15.8, ty: 1.85, drag: false, px: 0, py: 0, idle: 0, curYaw: 0.32, curPitch: 0.40, curDist: 15.8 },
  fp: { active: false, x: 0, y: 1.72, z: 10.6, yaw: 0, pitch: -0.05, keys: new Set() },
  needsResize: true,
  screenCanvas: null, screenTex: null, kpiCanvas: null, kpiTex: null, beacon: null, holo: null, selectRing: null,
  motes: null, holoUniforms: null, screenPage: 0, screenClock: 0,
  standup: { active: false, queue: [], idx: -1, speakerKey: null, timer: 0 },
};

const $ = s => document.querySelector(s);

function disposeObj(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
}

function box(w, h, d, color, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.rough ?? 0.55,
    metalness: opts.metal ?? 0.18,
    emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: opts.ei ?? 0,
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  if (opts.cast) m.castShadow = true;
  if (opts.recv) m.receiveShadow = true;
  return m;
}

function floorTexture(accentHex) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const cx = 256, cy = 256;
  const bg = g.createRadialGradient(cx, cy, 18, cx, cy, 256);
  bg.addColorStop(0, '#0d1d2f');
  bg.addColorStop(0.55, '#071320');
  bg.addColorStop(1, '#040a12');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(130, 185, 225, 0.08)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
    g.lineTo(cx + Math.cos(a) * 256, cy + Math.sin(a) * 256);
    g.stroke();
  }
  for (const r of [64, 118, 162, 208, 246]) {
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
  }
  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, 110);
  glow.addColorStop(0, accentHex + '28');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function keyboardTexture(accentHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#091018';
  g.fillRect(0, 0, 256, 96);
  g.strokeStyle = accentHex;
  g.lineWidth = 3;
  g.strokeRect(2, 2, 252, 92);
  g.fillStyle = 'rgba(200, 238, 255, 0.72)';
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 13; col++) {
      g.fillRect(10 + col * 18, 12 + r * 19, 13, 12);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBadge(name, role, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.55, 1);
  return { sprite, canvas: c, tex, name, role, color, drawn: '' };
}

function paintBadge(b, stateLabel, working) {
  if (b.drawn === stateLabel) return;
  b.drawn = stateLabel;
  const c = b.canvas, g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const r = 24;
  g.fillStyle = 'rgba(5, 10, 18, 0.84)';
  g.strokeStyle = working ? 'rgba(94, 242, 255, 0.92)' : 'rgba(140, 165, 188, 0.42)';
  g.lineWidth = 3.5;
  g.beginPath();
  g.roundRect(6, 10, c.width - 12, c.height - 20, r);
  g.fill(); g.stroke();
  g.fillStyle = working ? '#5ef2ff' : '#8094a8';
  g.beginPath();
  g.arc(46, 58, 13, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffffff';
  g.font = 'bold 38px "Segoe UI", Arial, sans-serif';
  g.fillText(String(b.name || '').slice(0, 16), 78, 56);
  g.fillStyle = working ? '#6bf5ff' : '#9ab0c4';
  g.font = '600 24px "Segoe UI", Arial, sans-serif';
  g.fillText(String(stateLabel).toUpperCase(), 78, 94);
  b.tex.needsUpdate = true;
}

// Pianta architettonica 3D in vaso per dare calore e realismo organico alla sala.
function addPlant(scene, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const potMat = new THREE.MeshStandardMaterial({ color: 0x1e2a38, roughness: 0.48, metalness: 0.35 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1f5c3a, roughness: 0.52, metalness: 0.05 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.52, 16), potMat);
  pot.position.y = 0.26; pot.castShadow = true; pot.receiveShadow = true; g.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 16), soilMat);
  soil.position.y = 0.51; g.add(soil);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const h = 0.55 + (i % 3) * 0.22;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, h, 6), leafMat);
    leaf.position.set(Math.cos(a) * 0.14, 0.52 + h * 0.42, Math.sin(a) * 0.14);
    leaf.rotation.z = -Math.cos(a) * (0.32 + (i % 3) * 0.12);
    leaf.rotation.x = Math.sin(a) * (0.32 + (i % 3) * 0.12);
    leaf.castShadow = true;
    g.add(leaf);
  }
  scene.add(g);
}

// Sedia ergonomica da ufficio dietro ogni scrivania.
function addChair(scene, a, rs, color) {
  const g = new THREE.Group();
  g.position.set(Math.sin(a) * rs, 0, Math.cos(a) * rs);
  g.rotation.y = a + Math.PI;
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.32, metalness: 0.85 });
  const cushion = new THREE.MeshStandardMaterial({ color: 0x121c29, roughness: 0.65, metalness: 0.1 });
  const trim = new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.8, roughness: 0.3 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.52, 12), darkMetal);
  post.position.y = 0.26; post.castShadow = true; g.add(post);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.42), darkMetal);
    foot.position.set(Math.sin(ang) * 0.2, 0.04, Math.cos(ang) * 0.2);
    foot.rotation.y = ang;
    g.add(foot);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.56), cushion);
  seat.position.set(0, 0.54, 0.02); seat.castShadow = true; seat.receiveShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.86, 0.09), cushion);
  back.position.set(0, 1.02, -0.25); back.rotation.x = -0.09; back.castShadow = true; g.add(back);
  for (const dx of [-0.34, 0.34]) {
    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.36), darkMetal);
    armRest.position.set(dx, 0.78, -0.02); g.add(armRest);
  }
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.035, 0.025), trim);
  strip.position.set(0, 1.34, -0.30); g.add(strip);
  scene.add(g);
}

// Persona 3D realistica e articolata: volto naturale, capelli scolpiti, giacca elegante,
// occhiali AR, postura seduta reale con ginocchia piegate sulla sedia oppure camminata naturale!
function makeWorker(spec, index, color, x, z, isRoamer) {
  const g = new THREE.Group();
  const shirtCol = new THREE.Color(spec.color || color);
  const skinMat = new THREE.MeshStandardMaterial({ color: HUMAN_SKIN[index % HUMAN_SKIN.length], roughness: 0.52, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: HUMAN_HAIR[(index * 3 + 1) % HUMAN_HAIR.length], roughness: 0.68, metalness: 0.06 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.44, metalness: 0.14 });
  const innerShirtMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f7, roughness: 0.62, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: HUMAN_PANTS[index % HUMAN_PANTS.length], roughness: 0.72, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x11161e, roughness: 0.35, metalness: 0.2 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x151b24, roughness: 0.1 });
  const glassesMat = new THREE.MeshStandardMaterial({
    color: 0x142638,
    emissive: new THREE.Color(spec.running ? '#5ef2ff' : color),
    emissiveIntensity: spec.running ? 0.65 : 0.18,
    roughness: 0.12,
    metalness: 0.75,
    transparent: true,
    opacity: 0.72,
  });

  // Radice del corpo (si sposta leggermente giù da seduti e si alza nello Standup 3D)
  const body = new THREE.Group();
  g.add(body);

  // Gambe articolate (coscia + ginocchio + polpaccio + scarpa)
  const makeLeg = side => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.32, 6, 12), pantsMat);
    thigh.position.y = -0.21; thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.32, 6, 12), pantsMat);
    calf.position.y = -0.20; calf.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.26), shoeMat);
    shoe.position.set(0, -0.42, 0.05); shoe.castShadow = true;
    knee.add(calf, shoe);
    hip.add(knee);
    return { hip, knee };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  body.add(legL.hip, legR.hip);

  // Bacino + busto con giacca sartoriale, camicia interna e colletto
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.18, 16), pantsMat);
  pelvis.scale.set(1.12, 1, 0.76); pelvis.position.y = 0.90; pelvis.castShadow = true;
  body.add(pelvis);

  const torso = new THREE.Group();
  torso.position.set(0, 0.98, 0);
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.62, 18), jacketMat);
  jacket.scale.set(1.16, 1, 0.72); jacket.position.y = 0.31; jacket.castShadow = true;
  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.06), innerShirtMat);
  innerShirt.position.set(0, 0.34, 0.175);
  // Spalle scolpite
  for (const s of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), jacketMat);
    sh.position.set(s * 0.32, 0.56, 0); sh.castShadow = true; torso.add(sh);
  }
  torso.add(jacket, innerShirt);
  body.add(torso);

  // Braccia articolate (spalla -> braccio -> gomito -> avambraccio -> mano naturale)
  const makeArm = side => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 0.55, 0);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 6, 10), jacketMat);
    upper.position.y = -0.15; upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.31, 0);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 6, 10), jacketMat);
    fore.position.y = -0.14; fore.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), skinMat);
    hand.scale.set(0.88, 1.15, 0.75); hand.position.y = -0.30;
    elbow.add(fore, hand);
    shoulder.add(elbow);
    return { shoulder, elbow, hand };
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  torso.add(armL.shoulder, armR.shoulder);

  if (isRoamer) {
    const pad = box(0.32, 0.024, 0.42, 0x0c1b2a, { rough: 0.22, metal: 0.65, emissive: color, ei: 0.85 });
    pad.position.set(-0.08, -0.32, 0.14);
    pad.rotation.x = 0.4;
    armR.elbow.add(pad);
  }

  // Collo + testa umana realistica con orecchie, naso, occhi, sopracciglia, capelli scolpiti e occhiali AR
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.095, 0.16, 12), skinMat);
  neck.position.set(0, 0.67, 0);
  torso.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.90, 0.01);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 24, 18), skinMat);
  cranium.scale.set(0.92, 1.12, 0.98); cranium.castShadow = true;
  head.add(cranium);

  // Orecchie e naso
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), skinMat);
    ear.scale.set(0.55, 1.2, 0.8); ear.position.set(s * 0.20, -0.01, -0.01); head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.07, 8), skinMat);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, -0.02, 0.21); head.add(nose);

  // Occhi + pupille + sopracciglia
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), eyeWhiteMat);
    eye.position.set(s * 0.072, 0.032, 0.185);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), pupilMat);
    pup.position.set(s * 0.072, 0.032, 0.206);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.018), hairMat);
    brow.position.set(s * 0.072, 0.074, 0.194);
    head.add(eye, pup, brow);
  }
  // Sorriso leggero
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.012, 0.012), new THREE.MeshStandardMaterial({ color: 0x8f4e45, roughness: 0.6 }));
  mouth.position.set(0, -0.088, 0.195); head.add(mouth);

  // Acconciatura varia per ogni agente
  const hStyle = HAIR_STYLES[index % HAIR_STYLES.length];
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.228, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairCap.scale.set(0.95, 1.12, 1.02); hairCap.position.set(0, 0.02, -0.015); hairCap.castShadow = true;
  head.add(hairCap);
  if (hStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), hairMat);
    bun.position.set(0, 0.16, -0.20); head.add(bun);
  } else if (hStyle === 'bob') {
    const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.24, 18, 1, false, Math.PI * 0.35, Math.PI * 1.3), hairMat);
    backHair.position.set(0, -0.06, -0.02); head.add(backHair);
  } else if (hStyle === 'side') {
    const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.14), hairMat);
    quiff.position.set(0.03, 0.21, 0.08); quiff.rotation.z = -0.18; head.add(quiff);
  }

  // Occhiali AR traslucidi su metà degli agenti (e si illuminano quando lavorano!)
  const hasGlasses = index % 2 === 0;
  let visorMat = null;
  if (hasGlasses) {
    visorMat = glassesMat;
    for (const s of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.044, 0.012), glassesMat);
      lens.position.set(s * 0.072, 0.032, 0.218); head.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.01, 0.012), glassesMat);
    bridge.position.set(0, 0.038, 0.218); head.add(bridge);
  }
  torso.add(head);

  // Anello luminoso discreto a terra
  const footRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.49, 32),
    new THREE.MeshBasicMaterial({ color: spec.running ? 0x5ef2ff : shirtCol, transparent: true, opacity: spec.running ? 0.5 : 0.14, side: THREE.DoubleSide, depthWrite: false }),
  );
  footRing.rotation.x = -Math.PI / 2;
  footRing.position.y = 0.022;
  g.add(footRing);

  g.position.set(x, 0, z);
  const badge = makeBadge(spec.label, spec.role, color);
  badge.sprite.position.set(0, isRoamer ? 2.45 : 2.28, 0);
  g.add(badge.sprite);

  return {
    group: g, body, torso, head, armL, armR, legL, legR, badge, visorMat, footRing,
    key: spec.key || null, label: spec.label || 'Assistente AI', role: spec.role || 'Aiuta il reparto',
    running: !!spec.running, task: spec.lastOutput || '', mon: null,
    home: { x, z }, phase: index * 1.31, yaw0: 0, index,
    roamer: !!isRoamer, speed: 0.55 + (index % 4) * 0.14, dir: index % 2 ? 1 : -1,
    standFrac: isRoamer ? 1 : 0,
  };
}

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#02050d');
  gr.addColorStop(0.42, '#051120');
  gr.addColorStop(0.76, '#092038');
  gr.addColorStop(1, '#0e2f4f');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addStars(scene) {
  const n = 750, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const palette = [new THREE.Color('#ffffff'), new THREE.Color('#c8e4ff'), new THREE.Color('#ffe8c4'), new THREE.Color('#a8d6ff')];
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, el = 0.04 + rnd() * 1.4, r = 44 + rnd() * 24;
    pos[i * 3] = Math.cos(a) * Math.cos(el) * r;
    pos[i * 3 + 1] = Math.sin(el) * r;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r;
    const c = palette[Math.floor(rnd() * palette.length)];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    vertexColors: true, size: 0.30, sizeAttenuation: true, transparent: true, opacity: 0.88, depthWrite: false, fog: false,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  scene.add(pts);
}

// Scrivania PBR executive con tazza caffè, lampada da tavolo, tastiera retroilluminata e monitor panoramico.
function addDesk(scene, a, rd, color, kbTex) {
  const g = new THREE.Group();
  g.position.set(Math.sin(a) * rd, 0, Math.cos(a) * rd);
  g.rotation.y = a + Math.PI;

  const top = box(2.14, 0.085, 0.94, 0x111f30, { rough: 0.24, metal: 0.62, cast: true, recv: true });
  top.position.set(0, 0.88, 0);
  const edgeLed = box(2.16, 0.022, 0.022, color, { emissive: color, ei: 1.35, rough: 0.2 });
  edgeLed.position.set(0, 0.88, -0.47);
  const under = box(1.82, 0.36, 0.62, 0x0a1522, { rough: 0.5, metal: 0.45, cast: true, recv: true });
  under.position.set(0, 0.65, -0.05);
  g.add(top, edgeLed, under);

  for (const dx of [-0.92, 0.92]) {
    const leg = box(0.10, 0.85, 0.76, 0x1c2d42, { rough: 0.34, metal: 0.74, cast: true, recv: true });
    leg.position.set(dx, 0.425, 0);
    g.add(leg);
  }

  // Tastiera retroilluminata + mouse
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.22), new THREE.MeshBasicMaterial({ map: kbTex }));
  kb.rotation.x = -Math.PI / 2;
  kb.position.set(-0.08, 0.926, 0.16);
  g.add(kb);
  const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.05, 4, 8), new THREE.MeshStandardMaterial({ color: 0x182536, roughness: 0.3, metalness: 0.5 }));
  mouse.rotation.x = Math.PI / 2; mouse.position.set(0.42, 0.935, 0.16); g.add(mouse);

  // Tazza da caffè in ceramica sul lato sinistro
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.10, 12), new THREE.MeshStandardMaterial({ color: 0xdce6f0, roughness: 0.25 }));
  mug.position.set(-0.74, 0.97, 0.18); mug.castShadow = true; g.add(mug);

  // Lampada da tavolo snella sul lato destro
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.025, 12), new THREE.MeshStandardMaterial({ color: 0x1a2736, metalness: 0.8, roughness: 0.3 }));
  lampBase.position.set(0.78, 0.935, -0.18);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.38, 8), lampBase.material);
  lampStem.position.set(0.78, 1.12, -0.18);
  const lampHead = box(0.18, 0.025, 0.06, '#fff4dc', { emissive: '#ffdfaa', ei: 1.35 });
  lampHead.position.set(0.72, 1.31, -0.14);
  g.add(lampBase, lampStem, lampHead);

  // Monitor sottile panoramico
  const stand = box(0.14, 0.34, 0.09, 0x1e3046, { rough: 0.3, metal: 0.78, cast: true });
  stand.position.set(0, 1.09, -0.16);
  const base = box(0.42, 0.025, 0.22, 0x1e3046, { rough: 0.3, metal: 0.78 });
  base.position.set(0, 0.935, -0.16);
  const frame = box(1.28, 0.74, 0.045, 0x091320, { rough: 0.28, metal: 0.65, cast: true });
  frame.position.set(0, 1.52, -0.24);
  const trimTop = box(1.28, 0.02, 0.05, color, { emissive: color, ei: 1.2 });
  trimTop.position.set(0, 1.90, -0.24);
  g.add(stand, base, frame, trimTop);

  const c = document.createElement('canvas'); c.width = 512; c.height = 300;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const scrA = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.64), mat); scrA.position.set(0, 1.52, -0.214); g.add(scrA);
  const scrB = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.64), mat); scrB.position.set(0, 1.52, -0.266); scrB.rotation.y = Math.PI; g.add(scrB);
  scene.add(g);
  return { canvas: c, tex };
}

function paintMonitor(w) {
  const mon = w.mon;
  if (!mon) return;
  const c = mon.canvas, g = c.getContext('2d');
  const W = c.width, H = c.height;
  g.fillStyle = '#05101b'; g.fillRect(0, 0, W, H);
  g.strokeStyle = w.running ? 'rgba(94,242,255,0.75)' : 'rgba(110,145,175,0.45)';
  g.lineWidth = 4; g.strokeRect(4, 4, W - 8, H - 8);
  g.fillStyle = '#5ef2ff'; g.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  g.fillText(String(w.label || 'Agente').slice(0, 22), 20, 46);
  const active = !!w.running;
  g.fillStyle = active ? '#7dffb2' : '#8fa6b8'; g.font = '600 22px "Segoe UI", Arial, sans-serif';
  g.fillText(active ? 'AL LAVORO' : 'PRONTO', 20, 82);
  g.fillStyle = '#dfeefb'; g.font = '500 24px "Segoe UI", Arial, sans-serif';
  const txt = cleanText(w.task, 140) || cleanText(w.role, 140) || 'In attesa di un compito';
  const words = txt.split(' ');
  let line = '', y = 126;
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 26) {
      g.fillText(line.trim(), 20, y); y += 32; line = word;
      if (y > H - 26) break;
    } else line += ' ' + word;
  }
  if (line.trim() && y <= H - 26) g.fillText(line.trim(), 20, y);
  mon.tex.needsUpdate = true;
}

// #12 Lavagna KPI Olografica 3D del reparto
function paintKpiBoard() {
  const c = st.kpiCanvas;
  if (!c || !st.kpiTex) return;
  const g = c.getContext('2d');
  const W = c.width, H = c.height;
  const acc = st.sectorColor || '#00d8ff';
  const agents = Array.isArray(st.sector?.agents) ? st.sector.agents : [];
  const working = agents.filter(a => a.running).length;
  const waiting = agents.filter(a => a.lastStatus === 'waiting_approval').length;
  const done = agents.filter(a => a.lastStatus && !a.running && a.lastStatus !== 'waiting_approval').length;

  g.fillStyle = 'rgba(4, 14, 26, 0.92)'; g.fillRect(0, 0, W, H);
  g.strokeStyle = acc; g.lineWidth = 6; g.strokeRect(4, 4, W - 8, H - 8);
  g.fillStyle = acc; g.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  g.fillText('KPI REPARTO · LIVE', 30, 56);

  // Grafico circolare progresso
  const cx = 120, cy = 190, r = 68;
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 14;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  const pct = agents.length ? Math.min(1, (working + done) / agents.length) : 0;
  g.strokeStyle = acc; g.lineWidth = 14;
  g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); g.stroke();
  g.fillStyle = '#ffffff'; g.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center'; g.fillText(`${Math.round(pct * 100)}%`, cx, cy + 12);
  g.textAlign = 'left';

  g.font = '600 26px "Segoe UI", Arial, sans-serif';
  g.fillStyle = '#7dffb2'; g.fillText(`Al lavoro: ${working}`, 225, 145);
  g.fillStyle = '#ffd166'; g.fillText(`Da approvare: ${waiting}`, 225, 192);
  g.fillStyle = '#cbe4f8'; g.fillText(`Completati: ${done}`, 225, 239);
  g.fillStyle = '#8fa8be'; g.font = '500 20px "Segoe UI", Arial, sans-serif';
  g.fillText('Premi WASD per camminare o Standup 3D per il briefing', 30, 316);
  st.kpiTex.needsUpdate = true;
}

function buildArenaScene(color) {
  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.FogExp2(0x06101e, 0.016);
  const col = new THREE.Color(color || '#00d8ff');

  scene.add(new THREE.HemisphereLight(0x98ccff, 0x060c16, 0.80));
  const dirLight = new THREE.DirectionalLight(0xe4f1ff, 1.65);
  dirLight.position.set(10, 18, 11);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 2; dirLight.shadow.camera.far = 48;
  dirLight.shadow.camera.left = -16; dirLight.shadow.camera.right = 16;
  dirLight.shadow.camera.top = 16; dirLight.shadow.camera.bottom = -16;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const rim = new THREE.PointLight(col, 90, 36, 1.55); rim.position.set(8, 6.5, -8); scene.add(rim);
  const fill = new THREE.PointLight(0x4a9eff, 58, 36, 1.55); fill.position.set(-9, 5.5, 6); scene.add(fill);
  const stageLight = new THREE.PointLight(col.clone().lerp(new THREE.Color(0xffffff), 0.35), 40, 19, 1.45);
  stageLight.position.set(0, 2.5, 0); scene.add(stageLight);

  addStars(scene);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9.45, 72),
    new THREE.MeshStandardMaterial({ map: floorTexture(color || '#00d8ff'), roughness: 0.36, metalness: 0.56 }),
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const tiers = [[9.4, 11.5, 0.32], [11.5, 13.5, 0.64], [13.5, 15.5, 0.96]];
  const tierCols = [0x0a1c2e, 0x081626, 0x06111d];
  tiers.forEach(([r0, r1, h], i) => {
    const stepMat = new THREE.MeshStandardMaterial({ color: tierCols[i], roughness: 0.5, metalness: 0.42 });
    const top = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 80), stepMat);
    top.rotation.x = -Math.PI / 2; top.position.y = h; top.receiveShadow = true; scene.add(top);
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(r0, r0, h, 80, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x05101c, roughness: 0.72, metalness: 0.25, side: THREE.DoubleSide }),
    );
    wall.position.y = h / 2; wall.receiveShadow = true; scene.add(wall);
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(r0 - 0.04, r0 + 0.04, 80),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    glow.rotation.x = -Math.PI / 2; glow.position.y = h + 0.012; scene.add(glow);
  });

  for (const [r, op] of [[2.85, 0.66], [RING.walk, 0.26], [8.8, 0.44]]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.04, r + 0.04, 96),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.014; scene.add(ring);
  }

  // Lampioni + piante architettoniche alternate lungo il perimetro
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1b2736, roughness: 0.34, metalness: 0.78 });
  const lampGlassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 1.55, roughness: 0.15 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = 9.0;
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.25, 16), poleMat);
    base.position.set(x, 0.125, z); base.castShadow = true; scene.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.35, 14), poleMat);
    pole.position.set(x, 1.8, z); pole.castShadow = true; scene.add(pole);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 16), lampGlassMat);
    lantern.position.set(x, 3.55, z); scene.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.14, 16), poleMat);
    cap.position.set(x, 3.79, z); scene.add(cap);
    // Pianta decorativa accanto a ciascun lampione
    const pa = a + Math.PI / 8;
    addPlant(scene, Math.sin(pa) * 9.0, Math.cos(pa) * 9.0);
  }

  // Palco centrale con mini-Sole olografico
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.52, 1.82, 0.36, 56),
    new THREE.MeshStandardMaterial({ color: 0x0b1c2e, roughness: 0.28, metalness: 0.72 }),
  );
  pedestal.position.y = 0.18; pedestal.receiveShadow = true; pedestal.castShadow = true; scene.add(pedestal);
  const pedTop = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.44, 0.06, 48),
    new THREE.MeshStandardMaterial({ color: 0x10253a, roughness: 0.2, metalness: 0.85 }),
  );
  pedTop.position.y = 0.39; pedTop.receiveShadow = true; scene.add(pedTop);
  const pedGlow = new THREE.Mesh(
    new THREE.RingGeometry(1.40, 1.54, 64),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.82, side: THREE.DoubleSide }),
  );
  pedGlow.rotation.x = -Math.PI / 2; pedGlow.position.y = 0.38; scene.add(pedGlow);

  st.holoUniforms = { uTime: { value: 0 }, uColor: { value: col.clone().lerp(new THREE.Color(0x6bf0ff), 0.38) } };
  const holoCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 40, 28),
    new THREE.ShaderMaterial({
      uniforms: st.holoUniforms, vertexShader: HOLO_CORE_VERT, fragmentShader: HOLO_CORE_FRAG,
      transparent: true, depthWrite: false,
    }),
  );
  holoCore.position.set(0, 2.38, 0); scene.add(holoCore);

  const holoInner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.32, 1),
    new THREE.MeshBasicMaterial({ color: 0xe6fbff, wireframe: true, transparent: true, opacity: 0.52 }),
  );
  holoInner.position.set(0, 2.38, 0); scene.add(holoInner);

  const ringMetal = new THREE.MeshStandardMaterial({ color: 0x1b2938, roughness: 0.24, metalness: 0.9 });
  const ringEmissive = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 1.3, roughness: 0.2 });
  const holoRings = [];
  for (let i = 0; i < 3; i++) {
    const rg = new THREE.Group();
    rg.position.set(0, 2.38, 0);
    const rad = 0.98 + i * 0.20;
    rg.add(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.022, 12, 72), ringMetal));
    rg.add(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.011, 8, 56, Math.PI * 0.85), ringEmissive));
    rg.rotation.set(Math.PI / 2, 0, i * 1.05);
    scene.add(rg); holoRings.push(rg);
  }

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.38, 8.2, 32, 1, true),
    new THREE.ShaderMaterial({
      uniforms: st.holoUniforms, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  beam.position.set(0, 4.48, 0); scene.add(beam);

  const MOTE_N = 90;
  const motePos = new Float32Array(MOTE_N * 3);
  const moteMeta = [];
  for (let i = 0; i < MOTE_N; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.2 + Math.random() * 1.35;
    const y = 0.4 + Math.random() * 4.8;
    motePos.set([Math.cos(ang) * rad, y, Math.sin(ang) * rad], i * 3);
    moteMeta.push({ ang, rad, speed: 0.28 + Math.random() * 0.45, spin: (Math.random() - 0.5) * 0.6 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: col.clone().lerp(new THREE.Color(0xffffff), 0.45),
    size: 0.08, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  scene.add(motes);
  st.motes = { mesh: motes, pos: motePos, meta: moteMeta };
  st.holo = { core: holoCore, inner: holoInner, rings: holoRings, beam, light: stageLight };

  st.selectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.76, 48),
    new THREE.MeshBasicMaterial({ color: 0x6bf5ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  );
  st.selectRing.rotation.x = -Math.PI / 2;
  st.selectRing.position.y = 0.03;
  st.selectRing.visible = false;
  scene.add(st.selectRing);

  // Schermo panoramico LIVE in fondo
  const c = document.createElement('canvas'); c.width = 1024; c.height = 614;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  st.screenCanvas = c; st.screenTex = tex;
  const scrMat = new THREE.MeshBasicMaterial({ map: tex });
  const frameMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.3, roughness: 0.25 });
  const wallScr = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.56), scrMat);
  wallScr.position.set(0, 3.55, -8.9); scene.add(wallScr);
  const wallBack = box(8.05, 4.98, 0.18, 0x071220, { rough: 0.38, metal: 0.65, cast: true, recv: true });
  wallBack.position.set(0, 3.55, -9.04); scene.add(wallBack);
  for (const sx of [-3.1, 3.1]) {
    const pillar = box(0.24, 1.3, 0.28, 0x162436, { rough: 0.35, metal: 0.78, cast: true });
    pillar.position.set(sx, 0.65, -9.04); scene.add(pillar);
  }
  const fTop = box(7.84, 0.07, 0.07, col, { emissive: color, ei: 1.3 }); fTop.position.set(0, 5.87, -8.88); scene.add(fTop);
  const fBot = box(7.84, 0.07, 0.07, col, { emissive: color, ei: 1.3 }); fBot.position.set(0, 1.23, -8.88); scene.add(fBot);
  const fL = box(0.07, 4.72, 0.07, col, { emissive: color, ei: 1.3 }); fL.position.set(-3.88, 3.55, -8.88); scene.add(fL);
  const fR = box(0.07, 4.72, 0.07, col, { emissive: color, ei: 1.3 }); fR.position.set(3.88, 3.55, -8.88); scene.add(fR);

  // #12 Lavagna KPI olografica laterale destra
  const kc = document.createElement('canvas'); kc.width = 512; kc.height = 350;
  const ktex = new THREE.CanvasTexture(kc); ktex.colorSpace = THREE.SRGBColorSpace;
  st.kpiCanvas = kc; st.kpiTex = ktex;
  const kpiMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.3),
    new THREE.MeshBasicMaterial({ map: ktex, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
  );
  kpiMesh.position.set(6.2, 3.0, -6.2);
  kpiMesh.rotation.y = -0.62;
  scene.add(kpiMesh);

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), frameMat);
  beacon.position.y = 3.55; scene.add(beacon);
  const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 10), frameMat);
  beaconPole.position.y = 3.30; scene.add(beaconPole);
  st.beacon = beacon;

  const kbTex = keyboardTexture(color || '#00d8ff');
  const deskPos = [];
  for (let ring = 0; ring < 2; ring++) {
    const n = 6;
    const rd = ring ? RING.outerDesk : RING.innerDesk;
    const rs = ring ? RING.outerSeat : RING.innerSeat;
    const off = ring ? Math.PI / 6 : 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + off;
      addChair(scene, a, rs + 0.05, color || '#00d8ff');
      deskPos.push({ a, rd, rs, row: ring, i, mon: addDesk(scene, a, rd, color || '#00d8ff', kbTex) });
    }
  }
  return { scene, deskPos };
}

function initThree() {
  const canvas = $('#room-canvas');
  if (!canvas) return false;
  if (!st.renderer) {
    st.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    st.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    st.renderer.shadowMap.enabled = true;
    st.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    st.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    st.renderer.toneMappingExposure = 0.96;
    st.clock = new THREE.Clock();
    st.ray = new THREE.Raycaster();
    canvas.addEventListener('pointerdown', e => {
      st.orbit.drag = true; st.orbit.px = e.clientX; st.orbit.py = e.clientY; st.orbit.idle = 0; st.orbit.moved = false;
      canvas.setPointerCapture?.(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!st.orbit.drag) return;
      const dx = e.clientX - st.orbit.px, dy = e.clientY - st.orbit.py;
      if (Math.abs(dx) + Math.abs(dy) > 3) st.orbit.moved = true;
      st.orbit.px = e.clientX; st.orbit.py = e.clientY;
      if (st.fp.active) {
        st.fp.yaw -= dx * 0.005;
        st.fp.pitch = Math.max(-0.6, Math.min(0.6, st.fp.pitch - dy * 0.004));
      } else {
        st.orbit.yaw -= dx * 0.006;
        st.orbit.pitch = Math.max(0.14, Math.min(0.95, st.orbit.pitch + dy * 0.004));
      }
      st.orbit.idle = 0;
    });
    const up = () => { st.orbit.drag = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerup', e => {
      if (st.orbit.moved) return;
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      st.ray.setFromCamera({ x: nx, y: ny }, st.camera);
      const targets = st.workers.filter(w => w.key).map(w => w.group);
      const hits = st.ray.intersectObjects(targets, true);
      if (!hits.length) return;
      let o = hits[0].object;
      while (o && !o.userData.worker) o = o.parent;
      const w = o?.userData.worker;
      if (!w || !w.key) return;
      selectRoomAgent(w.key);
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      if (!st.fp.active) st.orbit.dist = Math.max(8.5, Math.min(26, st.orbit.dist + e.deltaY * 0.014));
      st.orbit.idle = 0;
    }, { passive: false });
    window.addEventListener('resize', () => { st.needsResize = true; });
    window.addEventListener('keydown', e => {
      if (!st.open || !st.fp.active) return;
      if (document.activeElement?.matches?.('input, textarea')) return;
      st.fp.keys.add(e.code);
    });
    window.addEventListener('keyup', e => st.fp.keys.delete(e.code));
  }
  st.canvas = canvas;
  return true;
}

function setupComposer() {
  if (!st.renderer || !st.scene || !st.camera) return;
  const w = st.canvas.clientWidth || window.innerWidth;
  const h = st.canvas.clientHeight || window.innerHeight;
  st.composer = new EffectComposer(st.renderer);
  st.composer.addPass(new RenderPass(st.scene, st.camera));
  st.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.26, 0.36, 0.54);
  st.composer.addPass(st.bloom);
  st.composer.addPass(new OutputPass());
}

function toggleWalkMode() {
  st.fp.active = !st.fp.active;
  st.fp.keys.clear();
  if (st.fp.active) {
    st.fp.x = 0; st.fp.y = 1.72; st.fp.z = 10.6; st.fp.yaw = 0; st.fp.pitch = -0.05;
  }
  const btn = $('#room-walk-btn');
  if (btn) {
    btn.classList.toggle('on', st.fp.active);
    btn.textContent = st.fp.active ? '🎥 Vista Orbita' : '🚶 Cammina WASD';
  }
}

function setCamera(dt = 0.016) {
  const w = st.canvas.clientWidth || window.innerWidth;
  const h = st.canvas.clientHeight || window.innerHeight;
  if (st.needsResize || !st.camera) {
    st.needsResize = false;
    st.renderer.setSize(w, h, false);
    if (!st.camera) st.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 160);
    st.camera.aspect = w / h;
    st.camera.updateProjectionMatrix();
    if (st.composer) { st.composer.setSize(w, h); st.bloom?.setSize(w, h); }
  }
  if (st.fp.active) {
    const f = st.fp;
    const spd = 4.6 * Math.min(dt, 0.05);
    const fwdX = -Math.sin(f.yaw), fwdZ = -Math.cos(f.yaw);
    const rightX = Math.cos(f.yaw), rightZ = -Math.sin(f.yaw);
    if (f.keys.has('KeyW') || f.keys.has('ArrowUp')) { f.x += fwdX * spd; f.z += fwdZ * spd; }
    if (f.keys.has('KeyS') || f.keys.has('ArrowDown')) { f.x -= fwdX * spd; f.z -= fwdZ * spd; }
    if (f.keys.has('KeyA') || f.keys.has('ArrowLeft')) { f.x -= rightX * spd; f.z -= rightZ * spd; }
    if (f.keys.has('KeyD') || f.keys.has('ArrowRight')) { f.x += rightX * spd; f.z += rightZ * spd; }
    const r = Math.hypot(f.x, f.z);
    if (r > 13.5) { f.x *= 13.5 / r; f.z *= 13.5 / r; }
    if (r < 2.2) { f.x *= 2.2 / Math.max(0.01, r); f.z *= 2.2 / Math.max(0.01, r); }
    st.camera.position.set(f.x, f.y, f.z);
    st.camera.lookAt(f.x + fwdX * 4, f.y + Math.sin(f.pitch) * 4, f.z + fwdZ * 4);
    return;
  }
  const o = st.orbit;
  const damp = 1 - Math.exp(-Math.min(dt, 0.05) * 9);
  o.curYaw += (o.yaw - o.curYaw) * damp;
  o.curPitch += (o.pitch - o.curPitch) * damp;
  o.curDist += (o.dist - o.curDist) * damp;
  const cp = Math.cos(o.curPitch), sp = Math.sin(o.curPitch);
  st.camera.position.set(
    Math.sin(o.curYaw) * o.curDist * cp,
    o.ty + sp * o.curDist,
    Math.cos(o.curYaw) * o.curDist * cp,
  );
  st.camera.lookAt(0, o.ty, 0);
}

function cleanText(s, n) {
  return String(s || '')
    .replace(/^(ESEGUITO|PRONTO DA INVIARE|ERRORE|FATTO):\s*/i, '')
    .replace(/\s+/g, ' ').trim().slice(0, n);
}

function paintArenaScreen() {
  const c = st.screenCanvas;
  if (!c || !st.screenTex) return;
  const g = c.getContext('2d'); const W = c.width, H = c.height;
  const acc = st.sectorColor || '#00d8ff';
  const sec = st.sector;
  const agents = Array.isArray(sec?.agents) ? sec.agents : [];
  const working = agents.filter(a => a.running).length;
  const name = String(sec?.name || st.key || 'ULTRON').toUpperCase();
  g.fillStyle = '#040b14'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.022)';
  for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 2);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.38)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = acc; g.lineWidth = 6; g.strokeRect(4, 4, W - 8, H - 8);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = acc; g.font = 'bold 54px "Segoe UI", Arial, sans-serif';
  g.fillText(name, 44, 82);
  g.fillStyle = '#9fb6c5'; g.font = '600 21px "Segoe UI", Arial, sans-serif';
  g.fillText('ANFITEATRO · SCHERMO CENTRALE · COSA STANNO FACENDO', 46, 112);
  const pulse = 0.5 + 0.5 * Math.abs(Math.sin(Date.now() / 420));
  g.fillStyle = `rgba(255,70,70,${pulse.toFixed(2)})`; g.beginPath(); g.arc(W - 132, 72, 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffb4b4'; g.font = 'bold 26px "Segoe UI", Arial, sans-serif'; g.fillText('LIVE', W - 112, 81);
  g.fillStyle = '#eaf8ff'; g.font = 'bold 36px "Segoe UI", Arial, sans-serif';
  g.fillText(`${agents.length} AGENTI · ${working} AL LAVORO`, 44, 166);
  g.fillStyle = acc; g.fillRect(44, 184, W - 88, 3);

  const perPage = 7;
  const pages = Math.max(1, Math.ceil(agents.length / perPage));
  const page = agents.length ? ((st.screenPage || 0) % pages) : 0;
  const slice = agents.slice(page * perPage, page * perPage + perPage);
  let y = 234;
  if (!slice.length) {
    g.fillStyle = '#8fa6b8'; g.font = '600 28px "Segoe UI", Arial, sans-serif';
    g.fillText('Nessun agente in questo reparto.', 44, 262);
  }
  for (const a of slice) {
    const active = !!a.running;
    g.fillStyle = active ? '#5ef2ff' : '#66788a';
    g.beginPath(); g.arc(58, y - 9, 9, 0, Math.PI * 2); g.fill();
    if (active) {
      g.strokeStyle = 'rgba(94,242,255,0.35)'; g.lineWidth = 4;
      g.beginPath(); g.arc(58, y - 9, 16, 0, Math.PI * 2); g.stroke();
    }
    g.textAlign = 'left';
    g.fillStyle = '#eef9ff'; g.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    g.fillText(String(a.label || 'Agente').slice(0, 26), 84, y);
    g.textAlign = 'right';
    g.fillStyle = active ? '#5ef2ff' : (a.lastStatus ? '#a9ffcf' : '#7c8a99');
    g.font = 'bold 19px "Segoe UI", Arial, sans-serif';
    const stTxt = active ? 'AL LAVORO' : a.lastStatus === 'waiting_approval' ? 'DA APPROVARE' : a.lastStatus ? 'FATTO' : 'PRONTO';
    g.fillText(stTxt, W - 44, y);
    g.textAlign = 'left';
    const what = cleanText(a.lastOutput, 62) || cleanText(a.role, 62) || 'In attesa di un compito';
    g.fillStyle = '#8fa6b8'; g.font = '500 20px "Segoe UI", Arial, sans-serif';
    g.fillText(what, 84, y + 26);
    y += 58;
  }
  if (pages > 1) {
    for (let i = 0; i < pages; i++) {
      g.fillStyle = i === page ? acc : 'rgba(160,180,200,0.32)';
      g.beginPath(); g.arc(52 + i * 22, H - 26, 6, 0, Math.PI * 2); g.fill();
    }
    g.textAlign = 'right';
    g.fillStyle = '#7d94a6'; g.font = '600 18px "Segoe UI", Arial, sans-serif';
    g.fillText(`PAGINA ${page + 1}/${pages}`, W - 44, H - 20);
    g.textAlign = 'left';
  }
  st.screenTex.needsUpdate = true;
}

function buildSceneForSector() {
  if (st.scene) { disposeObj(st.scene); st.scene = null; }
  st.workers = []; st.roamer = [];
  st.screenCanvas = null; st.screenTex = null; st.kpiCanvas = null; st.kpiTex = null;
  st.beacon = null; st.selectRing = null; st.motes = null;
  const color = st.sector?.color || '#00d8ff';
  st.sectorColor = color;
  const { scene, deskPos } = buildArenaScene(color);
  st.scene = scene;
  const agents = Array.isArray(st.sector?.agents) ? st.sector.agents.slice() : [];
  const totalSeats = deskPos.length;
  const extra = [];
  for (let i = agents.length; i < Math.max(MIN_WORKERS, agents.length); i++) {
    extra.push({ key: null, label: `Assistente AI ${i + 1}`, role: 'Aiuta il reparto', running: false, helper: true });
  }
  const all = agents.concat(extra).slice(0, totalSeats);
  all.forEach((spec, i) => {
    const seat = deskPos[i];
    const x = Math.sin(seat.a) * seat.rs, z = Math.cos(seat.a) * seat.rs;
    const w = makeWorker(spec, i, color, x, z, false);
    w.row = seat.row;
    w.mon = seat.mon;
    w.group.userData.worker = w;
    w.group.rotation.y = seat.a + Math.PI;
    w.yaw0 = w.group.rotation.y;
    st.scene.add(w.group);
    st.workers.push(w);
    paintBadge(w.badge, w.running ? 'Al lavoro' : 'Pronto', w.running);
    paintMonitor(w);
  });
  for (let i = 0; i < EXTRA_ROAMERS; i++) {
    const spec = { key: null, label: `Assistente AI ${all.length + i + 1}`, role: 'Porta documenti tra le scrivanie', running: true, helper: true };
    const w = makeWorker(spec, all.length + i, color, 0, 0, true);
    w.walkAngle = i * Math.PI + Math.PI / 4;
    w.dir = i % 2 ? -1 : 1;
    w.angSpeed = 0.14 + i * 0.032;
    st.scene.add(w.group);
    st.roamer.push(w);
    st.workers.push(w);
    paintBadge(w.badge, 'In giro', true);
  }
  st.needsResize = true;
  setCamera(1);
  setupComposer();
  paintArenaScreen();
  paintKpiBoard();
  renderRoomList();
}

function renderRoomList() {
  const boxEl = $('#room-list');
  if (!boxEl) return;
  const color = st.sector?.color || '#00d8ff';
  boxEl.style.setProperty('--rc', color);
  const agents = Array.isArray(st.sector?.agents) ? st.sector.agents : [];
  const working = agents.filter(a => a.running).length;
  $('#room-name').textContent = `Reparto ${st.sector?.name || st.key || ''}`;
  $('#room-sub').textContent = `${st.workers.length} persone in anfiteatro · ${working} al lavoro · ${agents.length} nel reparto`;
  const dot = $('#room-dot'); if (dot) dot.style.background = color;
  boxEl.innerHTML = '';
  for (const a of agents) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'room-agent' + (a.running ? ' run' : '') + (a.key === st.selected ? ' sel' : '');
    const ava = String(a.label || '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase().replace(/[&<>"]/g, '');
    const ac = /^#[0-9a-f]{6}$/i.test(a.color || '') ? a.color : color;
    b.innerHTML = `<span class="room-ava" style="--ac:${ac}">${ava}</span><span class="room-agent-txt"><b>${String(a.label || '').replace(/[&<>"]/g, '')}</b><small>${String(a.running ? 'Al lavoro' : a.lastStatus ? 'Ultimo lavoro fatto' : 'Pronto').replace(/[&<>"]/g, '')}</small></span><em>Dai compito</em>`;
    b.title = a.role || '';
    b.onclick = () => selectRoomAgent(a.key);
    boxEl.appendChild(b);
  }
}

async function loadRoomData(rebuild) {
  try {
    const r = await fetch('/api/company', { cache: 'no-store' });
    if (!r.ok) return;
    const data = await r.json();
    const sec = (data.sectors || []).find(x => x.key === st.key);
    if (!sec) return;
    st.sector = sec;
    if (rebuild || !st.scene) buildSceneForSector();
    else {
      for (const w of st.workers) {
        if (!w.key) continue;
        const a = (sec.agents || []).find(x => x.key === w.key);
        if (a) { w.running = !!a.running; w.label = a.label || w.label; w.task = a.lastOutput || w.task || ''; paintMonitor(w); }
      }
      paintArenaScreen();
      paintKpiBoard();
      renderRoomList();
    }
    paintTaskPanel();
  } catch {}
}

function tick() {
  if (!st.open) return;
  st.raf = requestAnimationFrame(tick);
  const dt = Math.min(0.05, st.clock.getDelta());
  const t = st.clock.elapsedTime;
  const o = st.orbit;
  o.idle += dt;
  if (!o.drag && o.idle > 1.8 && !st.standup.active && !st.fp.active) o.yaw += dt * 0.04;
  setCamera(dt);

  if (st.holoUniforms) st.holoUniforms.uTime.value = t;

  if (st.beacon) {
    st.beacon.scale.setScalar(1 + Math.sin(t * 3.0) * 0.14);
    st.beacon.rotation.y = t * 0.85;
  }
  st.screenClock += dt;
  if (st.screenClock > 4.5) { st.screenClock = 0; st.screenPage = (st.screenPage || 0) + 1; paintArenaScreen(); }

  if (st.holo) {
    const h = st.holo;
    h.rings.forEach((r, i) => {
      r.rotation.x = Math.PI / 2 + t * (0.34 + i * 0.15) * (i % 2 ? -1 : 1);
      r.rotation.z = t * 0.24 * (i % 2 ? -1 : 1);
    });
    h.core.rotation.y = t * 0.35;
    h.core.scale.setScalar(1 + Math.sin(t * 2.1) * 0.045);
    h.inner.rotation.y = -t * 0.55;
    h.inner.rotation.x = t * 0.32;
    if (h.light) h.light.intensity = 38 + Math.sin(t * 2.4) * 8;
  }
  if (st.motes) {
    const { mesh, pos, meta } = st.motes;
    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      m.ang += m.spin * dt;
      let y = pos[i * 3 + 1] + m.speed * dt;
      if (y > 5.4) y = 0.45;
      pos[i * 3] = Math.cos(m.ang) * m.rad;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(m.ang) * m.rad;
    }
    mesh.geometry.attributes.position.needsUpdate = true;
  }

  st.monClock = (st.monClock || 0) + dt;
  if (st.monClock > 1.2) { st.monClock = 0; for (const w of st.workers) paintMonitor(w); }

  let selWorker = null;
  const standupOn = st.standup.active;
  for (const w of st.workers) {
    const isSpeaker = standupOn && w.key && w.key === st.standup.speakerKey;
    if (isSpeaker || (!standupOn && w.key && w.key === st.selected)) selWorker = w;

    if (w.roamer) {
      w.walkAngle += w.angSpeed * w.dir * dt;
      const r = RING.walk;
      const sw = Math.sin(t * 6.8 + w.phase);
      w.group.position.set(Math.sin(w.walkAngle) * r, Math.abs(sw) * 0.035, Math.cos(w.walkAngle) * r);
      w.group.rotation.y = w.walkAngle + (w.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      w.body.position.y = 0;
      w.legL.hip.rotation.x = sw * 0.48; w.legL.knee.rotation.x = Math.max(0, -sw * 0.52);
      w.legR.hip.rotation.x = -sw * 0.48; w.legR.knee.rotation.x = Math.max(0, sw * 0.52);
      w.armL.shoulder.rotation.x = -sw * 0.36; w.armL.elbow.rotation.x = -0.25;
      w.armR.shoulder.rotation.x = -0.52; w.armR.elbow.rotation.x = -0.78;
      w.head.rotation.y = Math.sin(t * 1.1 + w.phase) * 0.18;
      continue;
    }

    // Transizione morbida tra postura seduta (0) e in piedi durante lo Standup 3D (1)
    const targetStand = isSpeaker ? 1 : 0;
    w.standFrac += (targetStand - w.standFrac) * (1 - Math.exp(-dt * 6));
    const sit = 1 - w.standFrac;

    // Postura realistica seduta nella sedia (cosce avanti a 90°, ginocchia giù a 90°, piedi a terra!)
    w.body.position.y = -0.34 * sit + (isSpeaker ? Math.abs(Math.sin(t * 4.0)) * 0.02 : 0);
    w.body.position.z = -0.02 * sit;
    w.legL.hip.rotation.x = -1.48 * sit;
    w.legL.knee.rotation.x = 1.48 * sit;
    w.legR.hip.rotation.x = -1.48 * sit;
    w.legR.knee.rotation.x = 1.48 * sit;

    const active = w.running || isSpeaker;
    const breath = 1 + Math.sin(t * 1.9 + w.phase) * 0.015;
    w.torso.scale.set(1, breath, 1);

    if (isSpeaker) {
      w.armL.shoulder.rotation.x = -0.62 + Math.sin(t * 5.8) * 0.24;
      w.armL.elbow.rotation.x = -0.75 + Math.cos(t * 4.5) * 0.22;
      w.armR.shoulder.rotation.x = -0.68 + Math.cos(t * 5.2) * 0.26;
      w.armR.elbow.rotation.x = -0.72 + Math.sin(t * 4.8) * 0.24;
      w.head.rotation.x = Math.sin(t * 4.0) * 0.08;
      w.head.rotation.y = Math.sin(t * 1.9) * 0.16;
      w.torso.rotation.y = Math.sin(t * 1.9) * 0.07;
    } else {
      // Digitazione realistica alla tastiera con gomiti piegati!
      const typeL = active ? Math.sin(t * 13.0 + w.phase) * 0.10 : Math.sin(t * 1.4 + w.phase) * 0.02;
      const typeR = active ? Math.sin(t * 13.0 + w.phase + 1.6) * 0.10 : Math.cos(t * 1.4 + w.phase) * 0.02;
      w.armL.shoulder.rotation.x = (active ? -0.56 : -0.34) + typeL * 0.4;
      w.armL.elbow.rotation.x = (active ? -0.96 : -0.65) + typeL;
      w.armR.shoulder.rotation.x = (active ? -0.56 : -0.34) + typeR * 0.4;
      w.armR.elbow.rotation.x = (active ? -0.96 : -0.65) + typeR;
      w.head.rotation.x = standupOn ? -0.06 : (active ? 0.10 + Math.abs(Math.sin(t * 3.8 + w.phase)) * 0.06 : Math.sin(t * 0.8 + w.phase) * 0.05);
      const look = standupOn ? 0 : (active ? Math.sin(t * 1.5 + w.phase) * 0.10 : Math.sin(t * 0.65 + w.phase * 1.9) * 0.36);
      w.head.rotation.y = look;
      w.torso.rotation.y = look * 0.16;
    }

    if (w.visorMat) {
      w.visorMat.emissiveIntensity = isSpeaker ? (1.1 + 0.3 * Math.sin(t * 7.0)) : active ? (0.72 + 0.2 * Math.sin(t * 4.5 + w.phase)) : 0.18;
    }
    if (w.footRing) {
      w.footRing.material.opacity = isSpeaker ? 0.82 : active ? (0.44 + 0.16 * Math.sin(t * 3.6 + w.phase)) : 0.12;
    }
    paintBadge(w.badge, isSpeaker ? 'In briefing' : active ? 'Al lavoro' : 'Pronto', active);
  }

  if (st.selectRing) {
    if (selWorker) {
      st.selectRing.visible = true;
      st.selectRing.position.set(selWorker.group.position.x, 0.032, selWorker.group.position.z);
      st.selectRing.scale.setScalar(1 + Math.sin(t * 4.0) * 0.06);
    } else {
      st.selectRing.visible = false;
    }
  }

  if (st.composer) st.composer.render(dt);
  else st.renderer.render(st.scene, st.camera);
}

export async function openRoom(key, handlers = {}) {
  const el = $('#room');
  if (!el) return;
  if (!initThree()) return;
  st.open = true; st.key = key; st.handlers = handlers || {}; st.sector = null;
  st.selected = null; st.taskBusy = false; st.fp.active = false; st.fp.keys.clear();
  const walkBtn = $('#room-walk-btn');
  if (walkBtn) { walkBtn.classList.remove('on'); walkBtn.textContent = '🚶 Cammina WASD'; }
  paintTaskPanel();
  el.hidden = false;
  document.body.classList.add('room-open');
  st.orbit.yaw = st.orbit.curYaw = 0.32;
  st.orbit.pitch = st.orbit.curPitch = 0.40;
  st.orbit.dist = st.orbit.curDist = window.innerWidth < 860 ? 21 : 15.8;
  st.orbit.idle = 0;
  st.needsResize = true;
  st.screenPage = 0; st.screenClock = 0;
  $('#room-name').textContent = 'Reparto';
  $('#room-sub').textContent = 'Entro nell\'anfiteatro 3D…';
  await loadRoomData(true);
  if (st.scene) st.clock.getDelta();
  if (!st.raf) st.raf = requestAnimationFrame(tick);
  clearInterval(st.poll);
  st.poll = setInterval(() => { if (st.open) loadRoomData(false); }, 2500);
}

export function closeRoom() {
  stopStandup();
  st.fp.active = false;
  st.fp.keys.clear();
  const el = $('#room');
  if (el) el.hidden = true;
  document.body.classList.remove('room-open');
  st.open = false;
  clearInterval(st.poll); st.poll = 0;
  if (st.raf) cancelAnimationFrame(st.raf);
  st.raf = 0;
}

function setStandupUI(active, speaker = '', line = '') {
  const btn = $('#room-standup-btn');
  if (btn) {
    btn.classList.toggle('on', active);
    btn.textContent = active ? '⏹ Ferma Standup' : '🎙 Standup 3D';
  }
  const bar = $('#room-standup-bar');
  if (!bar) return;
  bar.hidden = !active;
  if (active) {
    const sp = $('#room-standup-who');
    const tx = $('#room-standup-txt');
    if (sp) sp.textContent = speaker;
    if (tx) tx.textContent = line;
  }
}

function stopStandup() {
  clearTimeout(st.standup.timer);
  st.standup = { active: false, queue: [], idx: -1, speakerKey: null, timer: 0 };
  try { window.speechSynthesis?.cancel(); } catch {}
  setStandupUI(false);
}

function nextStandupStep() {
  if (!st.standup.active || !st.open) return;
  st.standup.idx++;
  if (st.standup.idx >= st.standup.queue.length) {
    setStandupUI(true, 'STANDUP COMPLETATO', `Tutti i ${st.standup.queue.length} agenti del reparto ${st.sector?.name || ''} hanno riferito.`);
    st.standup.speakerKey = null;
    st.standup.timer = setTimeout(() => stopStandup(), 2800);
    return;
  }
  const item = st.standup.queue[st.standup.idx];
  st.standup.speakerKey = item.key;
  setStandupUI(true, `${item.label} (${st.standup.idx + 1}/${st.standup.queue.length})`, item.line);

  const w = st.workers.find(x => x.key === item.key);
  if (w && !st.fp.active) {
    const ang = Math.atan2(w.group.position.x, w.group.position.z);
    st.orbit.yaw = ang + 0.36;
    st.orbit.pitch = 0.34;
    st.orbit.dist = 12.2;
  }

  let advanced = false;
  const advance = () => {
    if (advanced || !st.standup.active) return;
    advanced = true;
    clearTimeout(st.standup.timer);
    st.standup.timer = setTimeout(nextStandupStep, 450);
  };

  const fallbackMs = Math.max(3600, Math.min(8500, item.line.length * 68));
  st.standup.timer = setTimeout(advance, fallbackMs);
  try {
    if (window.speechSynthesis && $('#opt-voice')?.checked !== false) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`${item.label}: ${item.line}`);
      u.lang = 'it-IT';
      u.rate = 1.06;
      u.pitch = 0.88 + (st.standup.idx % 4) * 0.1;
      u.onend = advance;
      u.onerror = advance;
      window.speechSynthesis.speak(u);
    }
  } catch {}
}

function startStandup() {
  if (st.standup.active) { stopStandup(); return; }
  const agents = Array.isArray(st.sector?.agents) ? st.sector.agents : [];
  if (!agents.length) return;
  const sorted = agents.slice().sort((a, b) => {
    const sa = (a.running ? 3 : 0) + (a.lastStatus === 'waiting_approval' ? 2 : 0) + (a.lastOutput ? 1 : 0);
    const sb = (b.running ? 3 : 0) + (b.lastStatus === 'waiting_approval' ? 2 : 0) + (b.lastOutput ? 1 : 0);
    return sb - sa;
  }).slice(0, 6);

  st.standup.queue = sorted.map(a => {
    const out = cleanText(a.lastOutput, 115);
    const line = a.running
      ? `Sto lavorando ora${out ? `: ${out}` : ' sul compito assegnato'}.`
      : a.lastStatus === 'waiting_approval'
        ? `Ho una bozza pronta da approvare${out ? `: ${out}` : ''}.`
        : out
          ? `Ultimo aggiornamento completato: ${out}.`
          : `Pronto per nuovi compiti (${cleanText(a.role, 70) || 'supporto reparto'}).`;
    return { key: a.key, label: a.label || 'Agente', line };
  });
  st.standup.active = true;
  st.standup.idx = -1;
  nextStandupStep();
}

export function isRoomOpen() { return st.open; }

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && st.open) { e.preventDefault(); closeRoom(); }
});

function selectRoomAgent(ak) {
  st.selected = ak;
  renderRoomList();
  paintTaskPanel();
  const inp = $('#room-task-input');
  if (inp && !inp.disabled) inp.focus();
}

function paintTaskPanel() {
  const boxEl = $('#room-task');
  if (!boxEl) return;
  const agents = Array.isArray(st.sector?.agents) ? st.sector.agents : [];
  const a = agents.find(x => x.key === st.selected);
  boxEl.hidden = !a;
  if (!a) return;
  const name = $('#room-task-name');
  if (name) { name.textContent = a.label; name.title = a.role || a.label; }
  const out = $('#room-task-out');
  if (out) {
    const txt = st.taskBusy ? `${a.label} sta lavorando al compito. Il risultato arriva qui.`
      : (a.running ? `${a.label} sta lavorando al compito. Il risultato arriva qui.` : (a.lastOutput || ''));
    out.hidden = !txt;
    out.textContent = txt;
  }
  const busy = !!a.running || st.taskBusy;
  const inp = $('#room-task-input');
  if (inp) { inp.disabled = busy; inp.placeholder = `Scrivi il compito per ${a.label}…`; }
  const btn = $('#room-task-send');
  if (btn) btn.disabled = busy;
}

document.addEventListener('click', e => {
  if (!e.target) return;
  if (e.target.id === 'room-close') closeRoom();
  if (e.target.id === 'room-standup-btn' && st.open) startStandup();
  if (e.target.id === 'room-walk-btn' && st.open) toggleWalkMode();
  if (e.target.id === 'room-task-open' && st.open) {
    const handlers = st.handlers || {};
    const key = st.key, ak = st.selected;
    closeRoom();
    if (typeof handlers.onPick === 'function') handlers.onPick(key, ak);
  }
});

document.addEventListener('submit', async e => {
  if (!e.target || e.target.id !== 'room-task-form' || !st.open) return;
  e.preventDefault();
  const agents = Array.isArray(st.sector?.agents) ? st.sector.agents : [];
  const a = agents.find(x => x.key === st.selected);
  const inp = $('#room-task-input');
  const prompt = (inp?.value || '').trim();
  if (!a) return;
  if (!prompt) { inp?.focus(); return; }
  if (st.taskBusy || a.running) return;
  const handlers = st.handlers || {};
  if (typeof handlers.onAssign !== 'function') return;
  st.taskBusy = true;
  paintTaskPanel();
  let res = null;
  try { res = await handlers.onAssign(st.key, a.key, prompt); }
  catch (err) { res = { ok: false, error: err.message || 'compito non eseguito' }; }
  st.taskBusy = false;
  if (inp && res && res.ok) inp.value = '';
  await loadRoomData(false);
  paintTaskPanel();
  const out = $('#room-task-out');
  if (out) {
    if (res && res.ok) { out.hidden = false; if (!out.textContent) out.textContent = res.output || res.message || 'Compito eseguito.'; }
    else { out.hidden = false; out.textContent = `Errore: ${(res && res.error) || 'compito non eseguito'}`; }
  }
});
