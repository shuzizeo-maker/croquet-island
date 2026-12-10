// 3D 群島場景（Three.js）。v0.2：圓角模型、柔和陰影、Q 版人物，全部為本專案原創造型。
import * as THREE from '../vendor/three.module.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const rngSeed = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

export function createScene(container, { islands, onPick, emblemUrl }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'default' });
  } catch (e) { return null; }
  const lowPower = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '3D 群島地圖，可拖曳旋轉、滾輪縮放');
  renderer.domElement.tabIndex = 0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x9bb0c4, 1.0);
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.9);
  sun.position.set(-14, 26, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  sun.target.position.set(0, 0, 3);
  const fill = new THREE.DirectionalLight(0xcfe3ff, 0.5); fill.position.set(14, 10, -12);
  scene.add(hemi, sun, sun.target, fill);

  // ---- 材質：主題色登錄 ----
  const reg = [];
  const mat = (role, f = 1, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0, ...extra });
    reg.push({ m, role, f }); return m;
  };
  const fixed = (hex, extra = {}) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, ...extra });
  const M = {
    grass: mat('grass0'), grassD: mat('grass1'), sand: mat('sand'), cliff: mat('sand', 0.8), rock: mat('sand', 0.68, { flatShading: true }),
    path: mat('sand', 1.04), roof: mat('roof'), roofD: mat('roof', 0.82), wood: mat('wood'), woodL: mat('wood', 1.4),
    accent: mat('accent'), leaf: mat('leaf1'), leaf2: mat('leaf0'), leaf3: mat('leaf1', 0.75),
    wall: fixed(0xfbf1de), wall2: fixed(0xf3e2c4), stone: fixed(0xd8d0c2), trim: fixed(0xffffff), glass: fixed(0x9fd3e6, { roughness: 0.15, metalness: 0.1 }),
    dark: fixed(0x2b2f36, { roughness: 0.4 }), white: fixed(0xffffff, { roughness: 0.5 }), metal: fixed(0x9aa3ad, { metalness: 0.5, roughness: 0.4 }),
    skin: fixed(0xf6d3b3), skin2: fixed(0xd9a27a), skin3: fixed(0xa86f4c), blush: fixed(0xff9aa2, { roughness: 0.9 }),
    cloud: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x666666, emissiveIntensity: 0.25 }),
    flowerA: fixed(0xff7aa8), flowerB: fixed(0xffd24d), flowerC: fixed(0xffffff),
  };
  const LEAF = ['#8fd18a', '#4fa86a'];
  const ROLE = (t, role) => role === 'grass0' ? t.grass[0] : role === 'grass1' ? t.grass[1] : role === 'leaf0' ? (t.leaf || LEAF)[0] : role === 'leaf1' ? (t.leaf || LEAF)[1] : t[role];

  // ---- 幾何小工具 ----
  const shadowy = (o, cast = true, recv = true) => { o.traverse(c => { if (c.isMesh) { c.castShadow = cast; c.receiveShadow = recv; } }); return o; };
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  const rbox = (w, h, d, r, m, x, y, z) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m, x, y, z);
  const cyl = (rt, rb, h, m, x, y, z, s = 16) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), m, x, y, z);
  const ball = (r, m, x, y, z, s = 20) => mesh(new THREE.SphereGeometry(r, s, Math.max(8, s * 0.75 | 0)), m, x, y, z);
  const cap = (r, l, m, x, y, z) => mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m, x, y, z);

  function signTexture(text, bg = '#fffaf0', fg = '#333', size = 128) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, size, size);
    x.fillStyle = fg; x.font = `700 ${size * 0.6}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, size / 2, size / 2 + 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function signBoard(text, fg, x, z, ry = 0) {
    const g = new THREE.Group();
    g.add(cyl(0.035, 0.04, 0.75, M.wood, -0.3, 0.37, 0, 8), cyl(0.035, 0.04, 0.75, M.wood, 0.3, 0.37, 0, 8));
    g.add(rbox(0.82, 0.56, 0.07, 0.03, M.woodL, 0, 0.82, 0));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.42), new THREE.MeshStandardMaterial({ map: signTexture(text, '#fffaf0', fg), roughness: 0.8 }));
    face.position.set(0, 0.82, 0.04); g.add(face);
    g.position.set(x, 0, z); g.rotation.y = ry; return g;
  }

  // ---- 植物與小物 ----
  function roundTree(x, z, s = 1) {
    const g = new THREE.Group();
    g.add(cyl(0.06 * s, 0.1 * s, 0.6 * s, M.wood, 0, 0.3 * s, 0, 8));
    g.add(ball(0.42 * s, M.leaf2, 0, 0.85 * s, 0), ball(0.32 * s, M.leaf2, 0.26 * s, 0.72 * s, 0.1 * s), ball(0.3 * s, M.leaf, -0.22 * s, 0.7 * s, -0.12 * s), ball(0.26 * s, M.leaf2, 0.05 * s, 1.12 * s, 0.05 * s));
    g.position.set(x, 0, z); return g;
  }
  function pine(x, z, s = 1) {
    const g = new THREE.Group();
    g.add(cyl(0.06 * s, 0.09 * s, 0.4 * s, M.wood, 0, 0.2 * s, 0, 8));
    [[0.46, 0.62, 0.5], [0.36, 0.52, 0.85], [0.25, 0.42, 1.15]].forEach(([r, h, y]) => g.add(mesh(new THREE.ConeGeometry(r * s, h * s, 18), M.leaf, 0, y * s, 0)));
    g.position.set(x, 0, z); return g;
  }
  function bush(x, z, s = 1) {
    const g = new THREE.Group();
    g.add(ball(0.2 * s, M.leaf2, 0, 0.12 * s, 0), ball(0.16 * s, M.leaf, 0.16 * s, 0.09 * s, 0.05 * s), ball(0.14 * s, M.leaf2, -0.14 * s, 0.08 * s, 0.04 * s));
    g.position.set(x, 0, z); return g;
  }
  function flowers(g, cx, cz, n, rad, seed) {
    const r = rngSeed(seed); const mats = [M.flowerA, M.flowerB, M.flowerC];
    for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * rad; const f = ball(0.045, mats[i % 3], cx + Math.cos(a) * d, 0.07, cz + Math.sin(a) * d, 8); f.castShadow = false; g.add(f); }
  }
  function bench(x, z, ry = 0) {
    const g = new THREE.Group();
    g.add(rbox(0.7, 0.05, 0.22, 0.02, M.woodL, 0, 0.24, 0), rbox(0.7, 0.18, 0.04, 0.02, M.woodL, 0, 0.38, -0.1));
    g.add(rbox(0.05, 0.24, 0.2, 0.01, M.dark, -0.28, 0.12, 0), rbox(0.05, 0.24, 0.2, 0.01, M.dark, 0.28, 0.12, 0));
    g.position.set(x, 0, z); g.rotation.y = ry; return g;
  }
  function lamp(x, z) {
    const g = new THREE.Group();
    g.add(cyl(0.03, 0.04, 1.1, M.dark, 0, 0.55, 0, 10), ball(0.09, fixed(0xfff2b3, { emissive: 0xffd970, emissiveIntensity: 0.6 }), 0, 1.15, 0, 12), mesh(new THREE.ConeGeometry(0.12, 0.08, 12), M.dark, 0, 1.25, 0));
    g.position.set(x, 0, z); return g;
  }
  function fence(g, x0, z0, x1, z1) {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.35));
    for (let i = 0; i <= n; i++) { const t = i / n; g.add(rbox(0.06, 0.32, 0.06, 0.02, M.woodL, x0 + (x1 - x0) * t, 0.16, z0 + (z1 - z0) * t)); }
    const len = Math.hypot(x1 - x0, z1 - z0); const rail = rbox(len, 0.04, 0.03, 0.01, M.woodL, (x0 + x1) / 2, 0.24, (z0 + z1) / 2);
    rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0); g.add(rail);
  }

  // ---- 建築 ----
  function windowAt(g, x, y, z, ry = 0, w = 0.3, h = 0.32) {
    const wg = new THREE.Group();
    wg.add(rbox(w + 0.08, h + 0.08, 0.05, 0.02, M.trim, 0, 0, 0));
    wg.add(rbox(w, h, 0.03, 0.01, M.glass, 0, 0, 0.02));
    wg.add(rbox(0.025, h, 0.02, 0.005, M.trim, 0, 0, 0.04), rbox(w, 0.025, 0.02, 0.005, M.trim, 0, 0, 0.04));
    const box = rbox(w + 0.1, 0.08, 0.1, 0.02, M.woodL, 0, -h / 2 - 0.07, 0.06); wg.add(box);
    [-0.09, 0, 0.09].forEach((dx, i) => { const f = ball(0.04, [M.flowerA, M.flowerB, M.flowerA][i], dx, -h / 2 - 0.01, 0.07, 8); f.castShadow = false; wg.add(f); });
    wg.position.set(x, y, z); wg.rotation.y = ry; g.add(wg);
  }
  function door(g, x, z, ry = 0, col = M.wood) {
    const d = new THREE.Group();
    d.add(rbox(0.38, 0.6, 0.05, 0.02, M.trim, 0, 0.32, 0), rbox(0.3, 0.54, 0.05, 0.03, col, 0, 0.3, 0.02), ball(0.025, M.metal, 0.09, 0.3, 0.06, 8));
    d.add(rbox(0.46, 0.06, 0.2, 0.02, M.stone, 0, 0.03, 0.1));
    d.position.set(x, 0, z); d.rotation.y = ry; g.add(d);
  }
  // 雙斜屋頂（含瓦片條紋與屋脊）
  function gableRoof(w, d, rise, m, mD) {
    const g = new THREE.Group();
    const half = w / 2 + 0.16, L = Math.hypot(half, rise), ang = Math.atan2(rise, half);
    [-1, 1].forEach(sx => {
      const slab = new THREE.Group();
      slab.add(rbox(L, 0.09, d + 0.3, 0.035, m, 0, 0, 0));
      for (let i = 1; i < 4; i++) slab.add(rbox(0.035, 0.02, d + 0.3, 0.008, mD, -L / 2 + (L / 4) * i, 0.05, 0));
      slab.position.set(sx * half / 2, rise / 2 + 0.03, 0); slab.rotation.z = -sx * ang; g.add(slab);
    });
    const ridge = cyl(0.06, 0.06, d + 0.32, mD, 0, rise + 0.06, 0, 12); ridge.rotation.x = Math.PI / 2; g.add(ridge);
    const tri = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
    const gable = mesh(new THREE.ExtrudeGeometry(tri, { depth: d - 0.02, bevelEnabled: false }), M.wall2, 0, 0, -(d - 0.02) / 2); g.add(gable);
    return g;
  }
  function house({ w = 2, d = 1.4, h = 0.9, rise = 0.7, roof = M.roof, roofD = M.roofD, wall = M.wall, chimney = true, doorCol = M.wood } = {}) {
    const g = new THREE.Group();
    g.add(rbox(w + 0.16, 0.14, d + 0.16, 0.04, M.stone, 0, 0.07, 0));
    g.add(rbox(w, h, d, 0.05, wall, 0, 0.14 + h / 2, 0));
    g.add(rbox(w + 0.04, 0.06, d + 0.04, 0.02, M.woodL, 0, 0.14 + h, 0));
    [-1, 1].forEach(sx => [-1, 1].forEach(sz => g.add(rbox(0.07, h, 0.07, 0.02, M.woodL, sx * (w / 2 - 0.01), 0.14 + h / 2, sz * (d / 2 - 0.01)))));
    const r = gableRoof(w, d, rise, roof, roofD); r.position.y = 0.17 + h; g.add(r);
    if (chimney) { g.add(rbox(0.22, 0.5, 0.22, 0.03, M.stone, w * 0.28, 0.17 + h + rise * 0.7, -d * 0.18)); g.add(rbox(0.28, 0.06, 0.28, 0.02, M.dark, w * 0.28, 0.17 + h + rise * 0.7 + 0.27, -d * 0.18)); }
    door(g, 0, d / 2 + 0.01, 0, doorCol);
    windowAt(g, -w * 0.3, 0.14 + h * 0.56, d / 2 + 0.01); windowAt(g, w * 0.3, 0.14 + h * 0.56, d / 2 + 0.01);
    windowAt(g, w / 2 + 0.01, 0.14 + h * 0.56, 0, Math.PI / 2); windowAt(g, -w / 2 - 0.01, 0.14 + h * 0.56, 0, -Math.PI / 2);
    return g;
  }

  // ---- Q 版人物 ----
  const walkers = [];
  const SHIRTS = [0xff7b54, 0x4d96ff, 0xffc93c, 0x6bcb77, 0xff6b9a, 0x9b72ff];
  const HAIRS = [0x3b2a20, 0x1f1a17, 0x7a4a2a, 0xc98b4a, 0x2a2a3a];
  const PANTS = [0x34495e, 0x5d4a3a, 0x2f5d8a, 0x4a4a4a];
  function person(i, hatColor = null) {
    const g = new THREE.Group();
    const shirt = fixed(SHIRTS[i % SHIRTS.length]), pants = fixed(PANTS[i % PANTS.length]), hair = fixed(HAIRS[i % HAIRS.length], { roughness: 0.6 });
    const skin = [M.skin, M.skin2, M.skin3][i % 3];
    const legs = [-1, 1].map(sx => {
      const hip = new THREE.Group(); hip.position.set(sx * 0.07, 0.24, 0);
      hip.add(cap(0.055, 0.1, pants, 0, -0.1, 0));
      const shoe = rbox(0.11, 0.06, 0.16, 0.03, M.dark, 0, -0.21, 0.025); hip.add(shoe);
      g.add(hip); return hip;
    });
    const body = cap(0.14, 0.12, shirt, 0, 0.4, 0); body.scale.z = 0.82; g.add(body);
    const arms = [-1, 1].map(sx => {
      const sh = new THREE.Group(); sh.position.set(sx * 0.17, 0.48, 0); sh.rotation.z = sx * 0.18;
      sh.add(cap(0.042, 0.13, shirt, 0, -0.09, 0)); sh.add(ball(0.045, skin, 0, -0.2, 0, 10));
      g.add(sh); return sh;
    });
    // 頭
    const head = new THREE.Group(); head.position.y = 0.76; g.add(head);
    head.add(ball(0.215, skin, 0, 0, 0, 28));
    const hairCap = mesh(new THREE.SphereGeometry(0.228, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 0.01, -0.01);
    hairCap.rotation.x = -0.35; head.add(hairCap);
    head.add(ball(0.07, hair, -0.12, 0.12, 0.13, 12), ball(0.075, hair, 0.0, 0.15, 0.15, 12), ball(0.065, hair, 0.12, 0.12, 0.13, 12));
    if (i % 3 === 1) { const tail = ball(0.09, hair, 0, -0.02, -0.22, 14); head.add(tail); }
    [-1, 1].forEach(sx => {
      const eye = ball(0.032, M.dark, sx * 0.075, -0.01, 0.19, 12); eye.scale.set(0.85, 1.15, 0.5); eye.castShadow = false; head.add(eye);
      const hl = ball(0.011, M.white, sx * 0.075 + 0.01, 0.01, 0.207, 6); hl.castShadow = false; head.add(hl);
      const ck = ball(0.035, M.blush, sx * 0.13, -0.065, 0.165, 10); ck.scale.set(1, 0.6, 0.4); ck.castShadow = false; head.add(ck);
    });
    const mouth = mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12, Math.PI), M.dark, 0, -0.07, 0.2); mouth.rotation.z = Math.PI; mouth.castShadow = false; head.add(mouth);
    if (hatColor !== null) {
      const hm = fixed(hatColor);
      const crown = mesh(new THREE.SphereGeometry(0.235, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), hm, 0, 0.03, 0); head.add(crown);
      const brim = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.025, 20, 1, false, -Math.PI / 2, Math.PI), hm, 0, 0.08, 0.13); brim.scale.z = 0.9; head.add(brim);
    }
    // 背包
    g.add(rbox(0.22, 0.24, 0.1, 0.04, fixed(0xf0a93b), 0, 0.42, -0.15));
    g.userData = { legs, arms, head };
    return g;
  }
  function animatePerson(p, t, moving = true) {
    const { legs, arms, head } = p.userData; const s = moving ? Math.sin(t * 7) : 0;
    legs[0].rotation.x = s * 0.5; legs[1].rotation.x = -s * 0.5;
    arms[0].rotation.x = -s * 0.6; arms[1].rotation.x = s * 0.6;
    head.rotation.z = Math.sin(t * 3.5) * 0.04;
  }

  // ---- 海面與天空 ----
  const seaGeo = new THREE.PlaneGeometry(150, 150, 110, 110); seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.08, transparent: true, opacity: 0.94 });
  const seaBase = Float32Array.from(seaGeo.attributes.position.array);
  seaGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(seaBase.length), 3));
  const sea = new THREE.Mesh(seaGeo, seaMat); sea.position.y = -0.55; sea.receiveShadow = true; scene.add(sea);
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;
  const stars = (() => {
    const g = new THREE.BufferGeometry(); const p = []; const r = rngSeed(7);
    for (let i = 0; i < 180; i++) { const a = r() * Math.PI * 2, h = 25 + r() * 40, d = 60 + r() * 30; p.push(Math.cos(a) * d, h, Math.sin(a) * d); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, transparent: true, opacity: 0.9 })); o.visible = false; scene.add(o); return o;
  })();

  // ---- 島嶼 ----
  const islandObjs = {};
  const topY = 0.62;
  function blobShape(r, seed, k = 1) {
    const rn = rngSeed(seed); const pts = []; const n = 40; const ph = [rn() * 6, rn() * 6, rn() * 6];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * k * (1 + 0.12 * Math.sin(a * 2 + ph[0]) + 0.07 * Math.sin(a * 3 + ph[1]) + 0.035 * Math.sin(a * 5 + ph[2]));
      pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr));
    }
    const s = new THREE.Shape(); s.moveTo(pts[0].x, pts[0].y); s.splineThru([...pts.slice(1), pts[0]]); return s;
  }
  function layer(r, seed, k, y0, depth, m, bevel = 0.12) {
    const g = new THREE.ExtrudeGeometry(blobShape(r, seed, k), { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 48 });
    g.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(g, m); o.position.y = y0; o.receiveShadow = true; o.castShadow = true; return o;
  }
  function path(g, pts, w = 0.32) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0.012, z)));
    const geo = new THREE.TubeGeometry(curve, 40, w / 2, 8, false); const o = new THREE.Mesh(geo, M.path); o.scale.y = 0.08; o.receiveShadow = true; g.add(o);
  }
  function landmark(isl, g) {
    const k = isl.kind;
    if (k === 'hub') {
      const h = house({ w: 2.6, d: 1.7, h: 1.0, rise: 0.8 }); h.position.set(0, 0, -0.5); g.add(h);
      // 鐘樓
      const tw = new THREE.Group(); tw.position.set(0, 0, -0.5);
      tw.add(rbox(0.75, 0.75, 0.75, 0.05, M.wall, 0, 2.15, 0), rbox(0.82, 0.07, 0.82, 0.02, M.woodL, 0, 2.55, 0));
      const tr = mesh(new THREE.ConeGeometry(0.62, 0.7, 4), M.roofD, 0, 2.95, 0); tr.rotation.y = Math.PI / 4; tw.add(tr); tw.add(ball(0.06, M.accent, 0, 3.33, 0, 10));
      const face = mesh(new THREE.CircleGeometry(0.24, 32), M.white, 0, 2.15, 0.38); tw.add(face);
      const ring = mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 32), M.woodL, 0, 2.15, 0.385); tw.add(ring);
      const hh = rbox(0.025, 0.14, 0.01, 0.005, M.dark, 0, 2.2, 0.39), mh = rbox(0.02, 0.19, 0.01, 0.005, M.dark, 0.04, 2.15, 0.39); mh.rotation.z = -1.2; tw.add(hh, mh);
      g.add(tw);
      // 徽章旗
      g.add(cyl(0.035, 0.04, 2.3, M.metal, 1.9, 1.15, 0.9, 10), ball(0.06, M.accent, 1.9, 2.32, 0.9, 10));
      const tex = new THREE.TextureLoader().load(emblemUrl); tex.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, roughness: 0.8 }));
      flag.position.set(2.34, 1.85, 0.9); flag.castShadow = true; g.add(flag); g.userData.flag = flag;
      g.add(roundTree(-2.3, 0.9, 1.2), pine(-2.7, -0.9, 1.1), roundTree(2.5, -1.3, 1), bush(-1.6, 1.4), bush(1.2, 1.5, 0.9), lamp(-1.1, 1.2), bench(1.0, 1.75, Math.PI));
      flowers(g, -0.9, 1.9, 10, 0.4, 3); path(g, [[0, 0.5], [0.1, 1.4], [-0.2, 2.4], [0, 3.4]]);
    } else if (k === 'house') {
      const h = house({ w: 2.0, d: 1.5, h: 0.95, rise: 0.75 }); h.position.set(0, 0, -0.4); g.add(h);
      g.add(signBoard('羹', '#b4361f', 1.55, 0.85, -0.3));
      // 湯鍋攤
      g.add(rbox(0.7, 0.4, 0.45, 0.05, M.woodL, -1.3, 0.2, 0.9)); g.add(cyl(0.18, 0.15, 0.22, M.dark, -1.3, 0.52, 0.9, 18)); g.add(cyl(0.17, 0.17, 0.02, M.accent, -1.3, 0.62, 0.9, 18));
      g.add(roundTree(-2.0, -0.6, 1.1), pine(1.9, -1.3, 1), bush(2.1, 0.3), lamp(0.8, 1.4));
      flowers(g, -0.4, 1.4, 12, 0.5, 9); path(g, [[0, 0.4], [0.2, 1.4], [0.9, 2.4]]); fence(g, -2.2, 1.2, -1.7, 1.9);
    } else if (k === 'workshop') {
      const h = house({ w: 2.2, d: 1.5, h: 0.95, rise: 0.6, roof: M.accent, roofD: M.roofD, chimney: false }); h.position.set(0, 0, -0.4); g.add(h);
      for (let i = 0; i < 6; i++) { const s = rbox(0.38, 0.03, 0.5, 0.01, i % 2 ? M.white : M.roof, -0.95 + i * 0.38, 1.0, 0.55); s.rotation.x = 0.35; g.add(s); }
      g.add(signBoard('3:2', '#1c4e80', 1.8, 0.8, -0.4));
      g.add(rbox(0.42, 0.36, 0.42, 0.04, M.woodL, -1.6, 0.18, 0.8), rbox(0.34, 0.3, 0.34, 0.04, M.wood, -1.55, 0.51, 0.78), rbox(0.36, 0.3, 0.36, 0.04, M.woodL, -1.15, 0.15, 1.05));
      g.add(roundTree(-2.0, -1.0, 1.1), roundTree(2.0, -1.2, 0.9), bush(0.9, 1.5));
      path(g, [[0, 0.4], [-0.3, 1.4], [-0.9, 2.3]]); flowers(g, 1.0, 1.0, 8, 0.3, 5);
    } else if (k === 'lighthouse') {
      const lh = new THREE.Group(); lh.position.set(-0.2, 0, -0.3);
      const prof = [[0.78, 0], [0.72, 0.5], [0.64, 1.2], [0.56, 2.0], [0.5, 2.6]].map(([r, y]) => new THREE.Vector2(r, y));
      const bands = [[0, 0.6, M.white], [0.6, 1.2, M.roof], [1.2, 1.8, M.white], [1.8, 2.4, M.roof], [2.4, 2.6, M.white]];
      const rAt = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i].y) { const a = prof[i - 1], b = prof[i]; return a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y); } return 0.5; };
      bands.forEach(([y0, y1, m]) => lh.add(mesh(new THREE.LatheGeometry([new THREE.Vector2(rAt(y0), y0), new THREE.Vector2(rAt(y1), y1)], 32), m)));
      lh.add(cyl(0.72, 0.72, 0.08, M.dark, 0, 2.64, 0, 32));
      const rail = mesh(new THREE.TorusGeometry(0.68, 0.02, 6, 40), M.dark, 0, 2.86, 0); rail.rotation.x = Math.PI / 2; lh.add(rail);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; lh.add(cyl(0.012, 0.012, 0.22, M.dark, Math.cos(a) * 0.68, 2.76, Math.sin(a) * 0.68, 6)); }
      lh.add(cyl(0.36, 0.36, 0.5, M.glass, 0, 2.93, 0, 24), cyl(0.38, 0.38, 0.05, M.dark, 0, 3.2, 0, 24));
      lh.add(mesh(new THREE.SphereGeometry(0.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.roofD, 0, 3.2, 0), ball(0.07, M.accent, 0, 3.64, 0, 10));
      lh.add(ball(0.16, fixed(0xfff2b3, { emissive: 0xffe27a, emissiveIntensity: 1 }), 0, 2.93, 0, 14));
      door(lh, 0, 0.72, 0, M.roofD);
      const beamM = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.16, depthWrite: false });
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7, 24, 1, true), beamM);
      const pivot = new THREE.Group(); pivot.position.set(0, 2.93, 0); beam.position.set(0, 0, 3.5); beam.rotation.x = Math.PI / 2; pivot.add(beam); lh.add(pivot);
      g.userData.beam = pivot; g.add(lh);
      const h = house({ w: 1.5, d: 1.2, h: 0.75, rise: 0.55, chimney: false }); h.position.set(1.6, 0, 0.5); h.rotation.y = -0.4; g.add(h);
      g.add(pine(-2.0, 0.7, 1), pine(-1.6, -1.3, 1.2), bush(0.6, 1.6), bench(-0.9, 1.4, 0.3));
      path(g, [[-0.2, 0.5], [0.3, 1.5], [0.2, 2.5]]); flowers(g, -1.2, 0.2, 8, 0.3, 21);
    } else if (k === 'pavilion') {
      const pv = new THREE.Group();
      pv.add(cyl(1.05, 1.1, 0.12, M.stone, 0, 0.06, 0, 6));
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; pv.add(cyl(0.06, 0.07, 1.25, M.woodL, Math.cos(a) * 0.85, 0.72, Math.sin(a) * 0.85, 10)); }
      const rp = [[0.05, 0.7], [0.5, 0.5], [1.0, 0.18], [1.38, 0.0], [1.42, -0.06]].map(([r, y]) => new THREE.Vector2(r, y));
      const roofG = new THREE.LatheGeometry(rp.reverse(), 6); const rf = mesh(roofG, M.accent, 0, 1.38, 0); rf.rotation.y = Math.PI / 6; pv.add(rf);
      const under = mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.04, 6), M.woodL, 0, 1.33, 0); under.rotation.y = Math.PI / 6; pv.add(under);
      pv.add(ball(0.09, M.roofD, 0, 2.12, 0, 12));
      pv.add(cyl(0.38, 0.38, 0.05, M.woodL, 0, 0.5, 0, 20), cyl(0.05, 0.08, 0.4, M.wood, 0, 0.3, 0, 10));
      g.add(pv);
      g.add(signBoard('蘭', '#1c6e5a', -1.9, 0.9, 0.35));
      g.add(rbox(1.0, 0.18, 0.7, 0.05, M.grassD, 2.0, 0.09, 0.4)); for (let i = 0; i < 4; i++) g.add(cyl(0.02, 0.02, 0.25, M.leaf, 1.65 + i * 0.22, 0.3, 0.4, 6));
      g.add(roundTree(-2.0, -0.8, 1.2), pine(1.6, -1.4, 1), roundTree(-1.2, 1.6, 0.8), bench(0.9, 1.3, -0.4));
      path(g, [[0, 1.0], [0.4, 1.9], [0.2, 2.8]]); flowers(g, 1.6, -0.3, 10, 0.4, 13);
    } else if (k === 'studio') {
      const h = house({ w: 2.0, d: 1.4, h: 1.0, rise: 0.9, roof: M.accent }); h.position.set(0, 0, -0.45); g.add(h);
      const ez = new THREE.Group(); ez.position.set(1.55, 0, 0.75); ez.rotation.y = -0.5;
      [-0.22, 0.22].forEach(x => { const l = rbox(0.04, 1.2, 0.04, 0.01, M.woodL, x, 0.6, 0); l.rotation.z = -x * 0.25; ez.add(l); });
      const back = rbox(0.04, 1.0, 0.04, 0.01, M.woodL, 0, 0.5, -0.25); back.rotation.x = -0.3; ez.add(back);
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const cx = cv.getContext('2d');
      const gr = cx.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#ffcf6b'); gr.addColorStop(1, '#ff6b4a'); cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
      cx.fillStyle = '#fff6e0'; cx.beginPath(); cx.ellipse(64, 84, 40, 18, 0, 0, 7); cx.fill(); cx.fillStyle = '#c0392b'; cx.beginPath(); cx.ellipse(64, 80, 34, 12, 0, 0, 7); cx.fill();
      cx.strokeStyle = '#fff'; cx.lineWidth = 4; [44, 64, 84].forEach(x => { cx.beginPath(); cx.moveTo(x, 60); cx.bezierCurveTo(x - 10, 45, x + 10, 35, x, 18); cx.stroke(); });
      const ct = new THREE.CanvasTexture(cv); ct.colorSpace = THREE.SRGBColorSpace;
      const canvasM = rbox(0.8, 0.62, 0.04, 0.01, M.white, 0, 0.95, 0.04); ez.add(canvasM);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.56), new THREE.MeshStandardMaterial({ map: ct })); pic.position.set(0, 0.95, 0.065); ez.add(pic);
      ez.add(rbox(0.6, 0.04, 0.12, 0.01, M.woodL, 0, 0.6, 0.05)); g.add(ez);
      const pal = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), M.woodL, -1.4, 0.3, 0.9); g.add(pal, rbox(0.4, 0.28, 0.4, 0.04, M.wood, -1.4, 0.14, 0.9));
      ['#e8590c', '#f59f00', '#1c7ed6', '#c92a2a'].forEach((c, i) => g.add(ball(0.05, fixed(c), -1.55 + i * 0.1, 0.34, 0.85 + (i % 2) * 0.12, 8)));
      g.add(roundTree(-2.0, -0.9, 1.1), roundTree(2.0, -1.2, 1.0), bush(-0.9, 1.5), lamp(0.6, 1.4));
      path(g, [[0, 0.3], [-0.2, 1.3], [0.1, 2.3]]); flowers(g, 0.9, 1.6, 10, 0.4, 17);
    }
  }
  function dock(g, ang, r) {
    const d = new THREE.Group();
    for (let i = 0; i < 6; i++) d.add(rbox(0.3, 0.06, 0.85, 0.02, i % 2 ? M.woodL : M.wood, i * 0.33, 0, 0));
    [[0, 0.45], [0, -0.45], [1.65, 0.45], [1.65, -0.45]].forEach(([x, z]) => d.add(cyl(0.055, 0.06, 0.8, M.wood, x, -0.3, z, 10)));
    d.position.set(Math.cos(ang) * (r * 0.8), topY - 0.15, Math.sin(ang) * (r * 0.8)); d.rotation.y = -ang; g.add(d);
  }
  const labelEls = [], rings = [];
  islands.forEach((isl, idx) => {
    const g = new THREE.Group(); g.position.set(isl.pos[0], 0, isl.pos[1]); g.userData.islandId = isl.id;
    const seed = 11 + idx * 7;
    g.add(layer(isl.r * 0.98, seed, 1.0, -1.2, 0.9, M.cliff, 0.15));
    g.add(layer(isl.r, seed, 1.0, -0.12, 0.2, M.sand, 0.1));
    g.add(layer(isl.r, seed, 0.86, 0.22, 0.25, M.grass, 0.14));
    const top = new THREE.Group(); top.position.y = topY; landmark(isl, top); g.add(top); g.userData.top = top;
    dock(g, Math.atan2(-isl.pos[1] + 2, -isl.pos[0]), isl.r);
    const rn = rngSeed(31 + idx);
    for (let i = 0; i < 7; i++) { const a = rn() * 6.28; const s = 0.14 + rn() * 0.2; g.add(mesh(new THREE.DodecahedronGeometry(s, 1), M.rock, Math.cos(a) * isl.r * 1.02, 0.02, Math.sin(a) * isl.r * 1.02)); }
    const n = isl.kind === 'hub' ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const p = person(idx * 2 + i, (idx + i) % 2 ? [0xd94b3d, 0x3b6fd9, 0x2f9e5b, 0xf08c00][(idx + i) % 4] : null);
      walkers.push({ obj: p, cx: isl.pos[0], cz: isl.pos[1], rad: isl.r * (0.52 + 0.1 * i), a: rn() * 6.28, sp: (0.14 + rn() * 0.1) * (i % 2 ? -1 : 1) });
      scene.add(p);
    }
    scene.add(g); islandObjs[isl.id] = g;
    const ring = new THREE.Mesh(new THREE.RingGeometry(isl.r * 1.08, isl.r * 1.16, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(isl.pos[0], -0.48, isl.pos[1]); scene.add(ring); rings.push({ ring });
    const el = document.createElement('button'); el.className = 'island-label'; el.type = 'button';
    el.innerHTML = `<b>${String(isl.no).padStart(2, '0')}</b><span>${isl.name}</span>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); onPick(isl.id); });
    container.appendChild(el); labelEls.push({ el, isl });
  });

  // ---- 雲、鳥、船、海龜、飛機 ----
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Group(); const r = rngSeed(100 + i);
    [[0, 0, 0, 0.9], [0.9, -0.1, 0.1, 0.7], [-0.9, -0.15, 0, 0.65], [0.3, 0.4, 0, 0.6], [-0.4, 0.3, 0.2, 0.55]].forEach(([x, y, z, s]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(s * (0.9 + r() * 0.3), 18, 12), M.cloud); b.position.set(x, y, z); c.add(b); });
    c.scale.y = 0.75; c.position.set(-40 + r() * 80, 10 + r() * 5, -35 + r() * 70); c.userData.sp = 0.15 + r() * 0.25; clouds.push(c); scene.add(c);
  }
  // 船：尖船頭的圓角船身
  const boat = new THREE.Group();
  const hullG = new RoundedBoxGeometry(1.8, 0.42, 0.75, 4, 0.12); const hp = hullG.attributes.position;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i); if (x > 0.1) hp.setZ(i, hp.getZ(i) * (1 - Math.min(0.85, (x - 0.1) / 0.85 * 0.85))); if (hp.getY(i) < 0) hp.setZ(i, hp.getZ(i) * 0.8); }
  hullG.computeVertexNormals();
  boat.add(mesh(hullG, M.accent, 0, 0.1, 0), rbox(1.7, 0.05, 0.7, 0.02, M.white, -0.05, 0.3, 0));
  boat.add(rbox(0.6, 0.38, 0.5, 0.06, M.wall, -0.35, 0.5, 0), rbox(0.72, 0.07, 0.6, 0.03, M.roof, -0.35, 0.72, 0));
  [-0.1, 0.1].forEach(z => boat.add(rbox(0.16, 0.14, 0.02, 0.02, M.glass, -0.2, 0.52, z * 2.6)));
  [0.25, 0.55].forEach((x, i) => { const p = person(i + 3, i ? 0x2f9e5b : null); p.scale.setScalar(0.62); p.position.set(x, 0.3, 0); p.rotation.y = Math.PI / 2; boat.add(p); });
  shadowy(boat); scene.add(boat);
  // 海龜
  const turtle = new THREE.Group();
  const shell = ball(0.9, M.leaf, 0, 0, 0, 28); shell.scale.set(1, 0.42, 0.85); turtle.add(shell);
  const plates = [[0, 0.36, 0], [0.42, 0.3, 0.25], [0.42, 0.3, -0.25], [-0.42, 0.3, 0.25], [-0.42, 0.3, -0.25], [0, 0.31, 0.45], [0, 0.31, -0.45]];
  plates.forEach(([x, y, z]) => { const pl = cyl(0.2, 0.22, 0.05, M.leaf3, x, y, z, 6); pl.rotation.set(z * 0.6, 0, -x * 0.5); turtle.add(pl); });
  const tHead = new THREE.Group(); tHead.position.set(1.0, 0.05, 0); tHead.add(ball(0.26, M.leaf2, 0, 0, 0, 20));
  [-1, 1].forEach(s => tHead.add(ball(0.04, M.dark, 0.18, 0.06, s * 0.13, 10))); turtle.add(tHead);
  const flips = [[0.5, 0.65], [0.5, -0.65], [-0.55, 0.55], [-0.55, -0.55]].map(([x, z]) => { const f = ball(0.22, M.leaf2, x, -0.04, z, 14); f.scale.set(1.4, 0.25, 0.6); f.rotation.y = z > 0 ? -0.5 : 0.5; turtle.add(f); return f; });
  scene.add(turtle);
  // 雙翼飛機
  const plane = new THREE.Group();
  const fus = cap(0.22, 1.1, M.roof, 0, 0, 0); fus.rotation.z = Math.PI / 2; plane.add(fus);
  plane.add(rbox(0.5, 0.05, 2.6, 0.025, M.white, 0.15, 0.32, 0), rbox(0.5, 0.05, 2.6, 0.025, M.white, 0.15, -0.18, 0));
  [-0.9, 0.9].forEach(z => plane.add(cyl(0.02, 0.02, 0.5, M.dark, 0.15, 0.07, z, 6)));
  plane.add(rbox(0.3, 0.42, 0.05, 0.02, M.roof, -0.75, 0.22, 0), rbox(0.28, 0.05, 0.8, 0.02, M.white, -0.75, 0.04, 0));
  plane.add(ball(0.12, M.dark, 0.85, 0, 0, 12));
  const prop = rbox(0.04, 0.9, 0.09, 0.02, M.dark, 0.95, 0, 0); plane.add(prop);
  const pilot = person(5, 0x8b5a2b); pilot.scale.setScalar(0.55); pilot.position.set(-0.05, 0.05, 0); pilot.rotation.y = Math.PI / 2; plane.add(pilot);
  shadowy(plane); scene.add(plane);
  // 海鷗
  const birds = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group(); const body = ball(0.14, M.white, 0, 0, 0, 12); body.scale.set(1.8, 0.8, 0.8); b.add(body);
    b.add(ball(0.03, fixed(0xffb703), 0.27, 0.02, 0, 6));
    const mk = (s) => { const w = new THREE.Group(); const wing = rbox(0.24, 0.025, 0.42, 0.01, M.white, 0, 0, s * 0.22); const tip = rbox(0.18, 0.026, 0.12, 0.01, M.dark, -0.02, 0, s * 0.47); w.add(wing, tip); b.add(w); return w; };
    b.userData = { w1: mk(1), w2: mk(-1) }; birds.push(b); scene.add(b);
  }
  // 船航線
  const routePts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; routePts.push(new THREE.Vector3(Math.cos(a) * 6.8, -0.42, Math.sin(a) * 6.6 + 1)); }
  const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(routePts), new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.4, gapSize: 0.35, transparent: true, opacity: 0.55 }));
  route.computeLineDistances(); scene.add(route);

  // ---- 相機控制 ----
  const OVER = { t: new THREE.Vector3(-6.5, 0, 5), d: 37, th: 0.0, ph: 0.95 };
  const cur = { t: OVER.t.clone(), d: OVER.d, th: OVER.th, ph: OVER.ph };
  const goal = { t: OVER.t.clone(), d: OVER.d, th: OVER.th, ph: OVER.ph };
  let follow = null, mode = 'free', reduced = false, focusedId = null;
  const el = renderer.domElement;
  let drag = null;
  el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, mv: 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.mv += Math.abs(dx) + Math.abs(dy);
    goal.th -= dx * 0.006; goal.ph = Math.min(1.35, Math.max(0.35, goal.ph + dy * 0.005));
  });
  el.addEventListener('pointerup', (e) => { const mv = drag ? drag.mv : 99; drag = null; if (mv < 5) pick(e); });
  el.addEventListener('wheel', (e) => { e.preventDefault(); goal.d = Math.min(90, Math.max(6, goal.d * (1 + Math.sign(e.deltaY) * 0.1))); }, { passive: false });
  el.addEventListener('keydown', (e) => {
    const k = e.key; if (k === 'ArrowLeft') goal.th -= 0.1; else if (k === 'ArrowRight') goal.th += 0.1; else if (k === '+' || k === '=') goal.d *= 0.9; else if (k === '-') goal.d *= 1.1; else return; e.preventDefault();
  });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(Object.values(islandObjs), true);
    if (hits.length) { let o = hits[0].object; while (o && !o.userData.islandId) o = o.parent; if (o) onPick(o.userData.islandId); }
  }
  function overview() { follow = null; mode = 'free'; focusedId = null; Object.assign(goal, { d: OVER.d, th: OVER.th, ph: OVER.ph }); goal.t.copy(OVER.t); }
  function focus(id) {
    if (!id) return overview();
    const g = islandObjs[id]; if (!g) return; follow = null; mode = 'free'; focusedId = id;
    goal.t.set(g.position.x, 1.2, g.position.z); goal.d = 13; goal.ph = 0.9;
  }
  function setMode(m) {
    mode = m; focusedId = null;
    follow = m === 'boat' ? boat : m === 'turtle' ? turtle : m === 'plane' ? plane : m === 'people' ? walkers[1].obj : null;
    if (m === 'free') overview(); else { goal.d = m === 'plane' ? 13 : m === 'people' ? 7 : 11; goal.ph = 1.0; }
  }
  const CAPTIONS = { free: '', boat: '接駁船正在島嶼之間航行', plane: '雙翼小飛機正飛越群島上空', turtle: '海龜正在群島外海巡遊', people: '島民正沿著步道前往下一個學習點' };

  // ---- 主題 ----
  function setTheme(t) {
    reg.forEach(({ m, role, f }) => { m.color.set(ROLE(t, role)).multiplyScalar(f); });
    const x = skyCanvas.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, t.sky[0]); gr.addColorStop(1, t.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true;
    stars.visible = !!t.night; hemi.intensity = t.night ? 0.55 : 1.0; sun.intensity = t.night ? 0.9 : 1.9; fill.intensity = t.night ? 0.3 : 0.5;
    hemi.color.set(t.night ? 0x8fa8ff : 0xffffff); sun.color.set(t.night ? 0xbfd0ff : 0xfff4e0);
    M.cloud.emissiveIntensity = t.night ? 0.05 : 0.25;
    const c1 = new THREE.Color(t.sea[0]), c2 = new THREE.Color(t.sea[1]); const col = seaGeo.attributes.color;
    for (let i = 0; i < col.count; i++) { const d = Math.min(1, Math.hypot(seaBase[i * 3], seaBase[i * 3 + 2]) / 55); const c = c1.clone().lerp(c2, d); col.setXYZ(i, c.r, c.g, c.b); }
    col.needsUpdate = true; scene.fog = new THREE.Fog(new THREE.Color(t.sky[1]), 60, 150);
    rings.forEach(r => r.ring.material.color.set(t.night ? 0xbfd0ff : 0xffffff));
  }

  // ---- 迴圈 ----
  let last = performance.now(), time = 0, raf = 0;
  function resize() {
    const w = container.clientWidth || 800, h = container.clientHeight || 500; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const a = w / h, narrow = a < 1.35; OVER.d = narrow ? 37 * Math.min(2, 1.5 / a) : 37; OVER.t.set(narrow ? 0 : -6.5, 0, narrow ? 3 : 5);
    if (!focusedId && !follow) { goal.d = OVER.d; goal.t.copy(OVER.t); }
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  const v = new THREE.Vector3();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const step = reduced ? 0 : dt; time += step;
    walkers.forEach(w => {
      w.a += w.sp * step;
      w.obj.position.set(w.cx + Math.cos(w.a) * w.rad, topY + Math.abs(Math.sin(time * 7)) * 0.02, w.cz + Math.sin(w.a) * w.rad * 0.8);
      const tx = -Math.sin(w.a) * w.rad * Math.sign(w.sp), tz = Math.cos(w.a) * w.rad * 0.8 * Math.sign(w.sp);
      w.obj.rotation.y = Math.atan2(tx, tz); animatePerson(w.obj, time, !reduced);
    });
    const ba = time * 0.12; boat.position.set(Math.cos(ba) * 6.8, -0.42 + Math.sin(time * 2) * 0.04, Math.sin(ba) * 6.6 + 1); boat.rotation.y = -ba - Math.PI / 2; boat.rotation.z = Math.sin(time * 1.6) * 0.04;
    const ta = -time * 0.07 + 2; turtle.position.set(Math.cos(ta) * 22, -0.4, Math.sin(ta) * 19 + 3); turtle.rotation.y = -ta + Math.PI;
    flips.forEach((f, i) => { f.rotation.z = Math.sin(time * 2.5 + i * 1.6) * 0.35; }); tHead.position.x = 1.0 + Math.sin(time * 1.2) * 0.04;
    const pa = time * 0.18; plane.position.set(Math.cos(pa) * 22, 8 + Math.sin(time * 0.7), Math.sin(pa) * 18); plane.rotation.y = -pa - Math.PI / 2; plane.rotation.x = 0.15; prop.rotation.x = time * 30;
    birds.forEach((b, i) => { const a = time * 0.25 + i * 0.5; b.position.set(Math.cos(a) * (5 + i * 0.4), 5 + Math.sin(time * 2 + i) * 0.3, Math.sin(a) * (4 + i * 0.4) + 3); b.rotation.y = -a; const f = Math.sin(time * 8 + i) * 0.5; b.userData.w1.rotation.x = -f; b.userData.w2.rotation.x = f; });
    clouds.forEach(c => { c.position.x += c.userData.sp * step; if (c.position.x > 45) c.position.x = -45; });
    const beam = islandObjs.science.userData.top.userData.beam; if (beam) beam.rotation.y = time * 1.2;
    const pos = sea.geometry.attributes.position;
    if (!reduced || !sea.userData.done) {
      for (let i = 0; i < pos.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; pos.setY(i, Math.sin(x * 0.45 + time * 0.9) * 0.06 + Math.cos(z * 0.5 + time * 0.7) * 0.05); }
      pos.needsUpdate = true; sea.geometry.computeVertexNormals(); sea.userData.done = true;
    }
    rings.forEach((r, i) => { const s = 1 + (reduced ? 0.03 : Math.sin(time * 0.9 + i) * 0.03); r.ring.scale.set(s, s, 1); });
    if (follow) { follow.getWorldPosition(goal.t); goal.t.y = Math.max(goal.t.y * 0.4, 0.5); }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    cur.t.lerp(goal.t, k); cur.d += (goal.d - cur.d) * k; cur.th += (goal.th - cur.th) * k; cur.ph += (goal.ph - cur.ph) * k;
    camera.position.set(cur.t.x + Math.sin(cur.th) * Math.sin(cur.ph) * cur.d, cur.t.y + Math.cos(cur.ph) * cur.d, cur.t.z + Math.cos(cur.th) * Math.sin(cur.ph) * cur.d);
    camera.lookAt(cur.t);
    const w = container.clientWidth, h = container.clientHeight;
    labelEls.forEach(({ el, isl }) => {
      v.set(isl.pos[0], 4.6 + (isl.kind === 'lighthouse' ? 1.2 : 0), isl.pos[1]).project(camera);
      const vis = v.z < 1 && cur.d > 18; el.style.display = vis ? '' : 'none';
      el.style.transform = `translate(-50%,-100%) translate(${(v.x * 0.5 + 0.5) * w}px,${(-v.y * 0.5 + 0.5) * h}px)`;
      el.classList.toggle('on', focusedId === isl.id);
    });
    const fl = islandObjs.hub.userData.top.userData.flag; if (fl) fl.rotation.y = Math.sin(time * 2) * 0.25;
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(frame);

  return {
    ok: true, setTheme, focus, overview, setMode, captions: CAPTIONS,
    zoom(f) { goal.d = Math.min(90, Math.max(6, goal.d * f)); },
    setReduced(b) { reduced = b; },
    get mode() { return mode; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); },
    debug: { cur, goal },
  };
}
