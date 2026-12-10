// 3D 群島場景（Three.js，全部為本專案原創的低多邊形造型）
import * as THREE from '../vendor/three.module.js';

const rngSeed = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

export function createScene(container, { islands, onPick, emblemUrl }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'default' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '3D 群島地圖，可拖曳旋轉、滾輪縮放');
  renderer.domElement.tabIndex = 0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x88aacc, 1.0);
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-14, 24, 10);
  scene.add(hemi, sun);

  // ---- 主題材質登錄 ----
  const reg = [];
  const mat = (role, f = 1, extra = {}) => {
    const m = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9, metalness: 0, ...extra });
    reg.push({ m, role, f });
    return m;
  };
  const fixed = (hex, extra = {}) => new THREE.MeshStandardMaterial({ color: hex, flatShading: true, roughness: 0.85, ...extra });
  const M = {
    grass: mat('grass0'), grass2: mat('grass1'), sand: mat('sand'), rock: mat('sand', 0.72),
    roof: mat('roof'), roof2: mat('roof', 0.8), wood: mat('wood'), woodL: mat('wood', 1.35),
    accent: mat('accent'), foliage: mat('grass1', 0.78), foliage2: mat('grass0', 0.82),
    wall: fixed(0xf7ecd6), glass: fixed(0x7fb5c9, { roughness: 0.3 }), white: fixed(0xffffff), dark: fixed(0x30343a),
    skin: fixed(0xf0c9a2), skin2: fixed(0xc68a5a), cloud: new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1 }),
  };
  const ROLE = (t, role) => {
    if (role === 'grass0') return t.grass[0]; if (role === 'grass1') return t.grass[1];
    return t[role];
  };

  // ---- 海面 ----
  const seaGeo = new THREE.PlaneGeometry(150, 150, 90, 90);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.96 });
  const seaBase = Float32Array.from(seaGeo.attributes.position.array);
  seaGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(seaBase.length), 3));
  const sea = new THREE.Mesh(seaGeo, seaMat);
  sea.position.y = -0.55;
  scene.add(sea);

  // ---- 天空 ----
  const skyCanvas = document.createElement('canvas'); skyCanvas.width = 4; skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  const stars = (() => {
    const g = new THREE.BufferGeometry(); const p = []; const r = rngSeed(7);
    for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, h = 25 + r() * 40, d = 60 + r() * 30; p.push(Math.cos(a) * d, h, Math.sin(a) * d); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.8, sizeAttenuation: true, transparent: true, opacity: 0.9 }));
    o.visible = false; scene.add(o); return o;
  })();

  // ---- 工具：文字招牌 ----
  function signTexture(text, bg = '#fffaf0', fg = '#333', size = 128) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, size, size);
    x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(6, 6, size - 12, size - 12);
    x.fillStyle = fg; x.font = `700 ${size * 0.6}px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, size / 2, size / 2 + 4);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (rt, rb, h, m, x, y, z, s = 8) => mesh(new THREE.CylinderGeometry(rt, rb, h, s), m, x, y, z);

  function tree(x, z, s = 1, round = false) {
    const g = new THREE.Group();
    g.add(cyl(0.08 * s, 0.12 * s, 0.4 * s, M.wood, 0, 0.2 * s, 0, 6));
    if (round) { g.add(mesh(new THREE.IcosahedronGeometry(0.42 * s, 0), M.foliage2, 0, 0.7 * s, 0)); }
    else { g.add(mesh(new THREE.ConeGeometry(0.4 * s, 0.8 * s, 7), M.foliage, 0, 0.75 * s, 0)); g.add(mesh(new THREE.ConeGeometry(0.3 * s, 0.6 * s, 7), M.foliage, 0, 1.15 * s, 0)); }
    g.position.set(x, 0, z); return g;
  }
  function roofPrism(w, h, d, m) {
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
    return new THREE.Mesh(g, m);
  }
  function house(w, d, wallH, roofM, wallM = M.wall) {
    const g = new THREE.Group();
    g.add(box(w, wallH, d, wallM, 0, wallH / 2, 0));
    const r = roofPrism(w + 0.35, wallH * 0.75, d + 0.35, roofM); r.position.y = wallH; g.add(r);
    g.add(box(0.32, 0.5, 0.05, M.wood, 0, 0.25, d / 2 + 0.01));
    g.add(box(0.28, 0.28, 0.05, M.glass, w * 0.28, wallH * 0.6, d / 2 + 0.01));
    g.add(box(0.28, 0.28, 0.05, M.glass, -w * 0.28, wallH * 0.6, d / 2 + 0.01));
    return g;
  }

  // ---- 人物（原創 Q 版比例） ----
  const walkers = [];
  const SHIRTS = [0xe8590c, 0x1c7ed6, 0xf59f00, 0x2f9e44, 0xd6336c, 0x7048e8];
  function person(i, hatColor) {
    const g = new THREE.Group();
    const sh = fixed(SHIRTS[i % SHIRTS.length]);
    g.add(cyl(0.15, 0.19, 0.42, sh, 0, 0.36, 0, 8));
    g.add(cyl(0.07, 0.07, 0.15, M.dark, -0.08, 0.075, 0, 6)); g.add(cyl(0.07, 0.07, 0.15, M.dark, 0.08, 0.075, 0, 6));
    g.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), i % 2 ? M.skin2 : M.skin, 0, 0.78, 0));
    const cap = mesh(new THREE.SphereGeometry(0.215, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), fixed(hatColor), 0, 0.8, 0);
    g.add(cap); g.add(box(0.22, 0.03, 0.16, fixed(hatColor), 0, 0.82, 0.2));
    g.add(box(0.22, 0.28, 0.1, fixed(0xf0b429), 0, 0.4, -0.17));
    g.add(mesh(new THREE.SphereGeometry(0.025, 6, 6), M.dark, -0.07, 0.78, 0.18)); g.add(mesh(new THREE.SphereGeometry(0.025, 6, 6), M.dark, 0.07, 0.78, 0.18));
    return g;
  }

  // ---- 島嶼 ----
  const islandObjs = {};
  const topY = 0.62;
  function blobShape(r, seed, k = 1) {
    const rn = rngSeed(seed); const pts = []; const n = 22; const ph = [rn() * 6, rn() * 6, rn() * 6];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * k * (1 + 0.14 * Math.sin(a * 2 + ph[0]) + 0.09 * Math.sin(a * 3 + ph[1]) + 0.05 * Math.sin(a * 5 + ph[2]));
      pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr));
    }
    return new THREE.Shape(pts);
  }
  function layer(r, seed, k, y0, depth, m) {
    const g = new THREE.ExtrudeGeometry(blobShape(r, seed, k), { depth, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(g, m); o.position.y = y0; return o;
  }
  function landmark(isl, g) {
    const k = isl.kind;
    if (k === 'hub') {
      const h = house(2.8, 1.8, 1.1, M.roof); h.position.set(0, 0, -0.4); g.add(h);
      const t = box(0.8, 1.2, 0.8, M.wall, 0, 1.7, -0.4); g.add(t);
      const tr = mesh(new THREE.ConeGeometry(0.7, 0.6, 4), M.roof2, 0, 2.6, -0.4); tr.rotation.y = Math.PI / 4; g.add(tr);
      const cl = mesh(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 1.75, 0.01);
      g.add(cl);
      // 徽章旗
      g.add(cyl(0.04, 0.04, 2.2, M.wood, 1.9, 1.1, 0.9, 6));
      const tex = new THREE.TextureLoader().load(emblemUrl); tex.colorSpace = THREE.SRGBColorSpace;
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
      flag.position.set(2.35, 1.75, 0.9); g.add(flag); g.userData.flag = flag;
      g.add(tree(-2.2, 0.8, 1.2)); g.add(tree(-2.6, -0.8, 1)); g.add(tree(2.4, -1.2, 1.1, true));
    } else if (k === 'house') {
      const h = house(2.0, 1.5, 0.9, M.roof); h.position.set(0, 0, -0.3); g.add(h);
      const sg = box(0.9, 0.9, 0.08, new THREE.MeshBasicMaterial({ map: signTexture('羹', '#fff6e2', '#b4361f') }), 0, 1.0, 0.95); sg.rotation.y = 0; sg.position.set(1.6, 0.9, 0.9);
      g.add(cyl(0.04, 0.04, 0.9, M.wood, 1.6, 0.45, 0.9, 6)); g.add(sg);
      g.add(tree(-2, 0.7, 1.1)); g.add(tree(1.9, -1.2, 1)); g.add(tree(-1.6, -1.3, 0.9, true));
    } else if (k === 'workshop') {
      const h = house(2.2, 1.5, 0.9, M.accent); h.position.set(0, 0, -0.3); g.add(h);
      for (let i = 0; i < 5; i++) g.add(box(0.44, 0.1, 0.18, i % 2 ? M.white : M.roof, -0.88 + i * 0.44, 1.05, 0.62));
      const sg = box(0.9, 0.9, 0.08, new THREE.MeshBasicMaterial({ map: signTexture('3:2', '#fff6e2', '#1c4e80') }), 1.8, 0.9, 0.9);
      g.add(cyl(0.04, 0.04, 0.9, M.wood, 1.8, 0.45, 0.9, 6)); g.add(sg);
      g.add(box(0.5, 0.4, 0.5, M.woodL, -1.7, 0.2, 0.8)); g.add(box(0.4, 0.3, 0.4, M.wood, -1.7, 0.55, 0.8));
      g.add(tree(-2, -1, 1.1)); g.add(tree(2, -1.2, 0.9, true));
    } else if (k === 'lighthouse') {
      const t = cyl(0.55, 0.8, 3, M.white, 0, 1.5, -0.2, 10); g.add(t);
      g.add(cyl(0.57, 0.64, 0.4, M.roof, 0, 0.9, -0.2, 10)); g.add(cyl(0.54, 0.58, 0.4, M.roof, 0, 1.9, -0.2, 10));
      g.add(cyl(0.45, 0.45, 0.4, M.glass, 0, 3.2, -0.2, 10)); g.add(mesh(new THREE.ConeGeometry(0.6, 0.5, 10), M.roof2, 0, 3.65, -0.2));
      const beamM = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.22, depthWrite: false });
      const beam = mesh(new THREE.ConeGeometry(1.3, 7, 16, 1, true), beamM, 0, 3.2, -0.2);
      const pivot = new THREE.Group(); pivot.position.set(0, 3.2, -0.2);
      beam.position.set(0, 0, 3.5); beam.rotation.x = Math.PI / 2; pivot.add(beam); g.add(pivot); g.userData.beam = pivot;
      const h = house(1.5, 1.2, 0.7, M.roof2); h.position.set(1.8, 0, 0.5); g.add(h);
      g.add(tree(-2, 0.6, 1)); g.add(tree(-1.6, -1.2, 1.2));
    } else if (k === 'pavilion') {
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(cyl(0.07, 0.07, 1.3, M.wood, Math.cos(a) * 0.9, 0.65, Math.sin(a) * 0.9, 6)); }
      g.add(mesh(new THREE.ConeGeometry(1.5, 0.9, 6), M.accent, 0, 1.75, 0)); g.add(cyl(0.9, 0.9, 0.1, M.woodL, 0, 0.05, 0, 6));
      g.add(box(1.2, 0.5, 1.2, M.wood, 2, 0.25, 0.7)); g.add(mesh(new THREE.SphereGeometry(0.5, 8, 6), M.foliage2, 2, 0.75, 0.7));
      const map = box(0.8, 0.6, 0.06, new THREE.MeshBasicMaterial({ map: signTexture('蘭', '#fff6e2', '#1c6e5a') }), -1.9, 0.9, 0.9);
      g.add(cyl(0.04, 0.04, 0.9, M.wood, -1.9, 0.45, 0.9, 6)); g.add(map);
      g.add(tree(-2, -0.8, 1.2)); g.add(tree(1.6, -1.4, 1)); g.add(tree(-1.2, 1.5, 0.9, true));
    } else if (k === 'studio') {
      const h = house(2.0, 1.4, 0.9, M.accent); h.position.set(0, 0, -0.4); g.add(h);
      // 畫架
      g.add(cyl(0.04, 0.04, 1.4, M.wood, 1.7, 0.7, 0.7, 6));
      const cv = box(0.95, 0.75, 0.05, M.white, 1.7, 1.05, 0.85); g.add(cv);
      ['#e8590c', '#f59f00', '#c92a2a'].forEach((c, i) => g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), fixed(c), 1.45 + i * 0.25, 1.1 - (i % 2) * 0.15, 0.9)));
      const pal = cyl(0.4, 0.4, 0.05, M.woodL, -1.5, 0.3, 0.9, 12); g.add(pal);
      g.add(tree(-2, -0.9, 1.1)); g.add(tree(2, -1.2, 1.0, true));
    }
  }
  const dockPlanks = (g, ang, r) => {
    const d = new THREE.Group();
    for (let i = 0; i < 5; i++) d.add(box(0.5, 0.06, 0.9, M.woodL, i * 0.52, 0, 0));
    d.add(cyl(0.06, 0.06, 0.6, M.wood, 0, -0.2, 0.5, 6)); d.add(cyl(0.06, 0.06, 0.6, M.wood, 2.1, -0.2, -0.5, 6));
    d.position.set(Math.cos(ang) * (r * 0.78), topY - 0.2, Math.sin(ang) * (r * 0.78)); d.rotation.y = -ang; g.add(d);
  };
  const labelEls = [];
  const rings = [];
  islands.forEach((isl, idx) => {
    const g = new THREE.Group(); g.position.set(isl.pos[0], 0, isl.pos[1]);
    g.userData.islandId = isl.id;
    g.add(layer(isl.r, 11 + idx * 7, 1.0, -1.3, 1.3, M.rock));
    g.add(layer(isl.r, 11 + idx * 7, 1.0, -0.02, 0.28, M.sand));
    g.add(layer(isl.r, 11 + idx * 7, 0.9, 0.24, 0.38, M.grass));
    const top = new THREE.Group(); top.position.y = topY; landmark(isl, top); g.add(top); g.userData.top = top;
    dockPlanks(g, Math.atan2(-isl.pos[1] + 2, -isl.pos[0]), isl.r);
    // 石頭
    const rn = rngSeed(31 + idx);
    for (let i = 0; i < 4; i++) { const a = rn() * 6.28; const s = 0.15 + rn() * 0.2; const rk = mesh(new THREE.DodecahedronGeometry(s, 0), M.rock, Math.cos(a) * isl.r * 1.0, 0.1, Math.sin(a) * isl.r * 1.0); g.add(rk); }
    // 島民
    const n = isl.kind === 'hub' ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const p = person(idx + i, [0xc92a2a, 0x364fc7, 0x2b8a3e, 0xf08c00][(idx + i) % 4]);
      const w = { obj: p, cx: isl.pos[0], cz: isl.pos[1], rad: isl.r * (0.5 + 0.12 * i), a: Math.random() * 6.28, sp: (0.15 + Math.random() * 0.12) * (i % 2 ? -1 : 1) };
      walkers.push(w); scene.add(p);
    }
    scene.add(g); islandObjs[isl.id] = g;
    // 波紋
    const ring = new THREE.Mesh(new THREE.RingGeometry(isl.r * 1.05, isl.r * 1.12, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(isl.pos[0], -0.5, isl.pos[1]); scene.add(ring); rings.push({ ring, base: isl.r });
    // DOM 標籤
    const el = document.createElement('button'); el.className = 'island-label'; el.type = 'button';
    el.innerHTML = `<b>${String(isl.no).padStart(2, '0')}</b><span>${isl.name}</span>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); onPick(isl.id); });
    container.appendChild(el); labelEls.push({ el, isl });
  });

  // ---- 雲、鳥、船、海龜、飛機 ----
  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const c = new THREE.Group(); const r = rngSeed(100 + i);
    for (let j = 0; j < 4; j++) c.add(mesh(new THREE.IcosahedronGeometry(0.7 + r() * 0.6, 0), M.cloud, j * 0.9 - 1.2, r() * 0.3, r() * 0.6));
    c.position.set(-40 + r() * 80, 9 + r() * 5, -35 + r() * 70); c.userData.sp = 0.15 + r() * 0.25; clouds.push(c); scene.add(c);
  }
  const boat = new THREE.Group();
  boat.add(box(1.6, 0.35, 0.6, M.accent, 0, 0.1, 0)); boat.add(box(0.5, 0.35, 0.4, M.wall, -0.2, 0.45, 0)); boat.add(box(0.55, 0.08, 0.45, M.roof, -0.2, 0.67, 0));
  [0.4, 0.8].forEach((x, i) => { const p = person(i + 2, 0x2b8a3e); p.scale.setScalar(0.6); p.position.set(x, 0.25, 0); boat.add(p); });
  scene.add(boat);
  const turtle = new THREE.Group();
  turtle.add(mesh(new THREE.SphereGeometry(0.9, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.foliage, 0, 0, 0));
  turtle.add(mesh(new THREE.SphereGeometry(0.3, 8, 6), M.foliage2, 1.05, 0.12, 0));
  [[0.5, 0.6], [0.5, -0.6], [-0.5, 0.6], [-0.5, -0.6]].forEach(([x, z]) => { const f = box(0.5, 0.08, 0.28, M.foliage2, x, 0.02, z); f.rotation.y = z > 0 ? -0.4 : 0.4; turtle.add(f); });
  scene.add(turtle);
  const plane = new THREE.Group();
  const fus = cyl(0.22, 0.22, 1.6, M.roof, 0, 0, 0, 10); fus.rotation.z = Math.PI / 2; plane.add(fus);
  const wing = box(0.5, 0.05, 2.4, M.white, 0.1, 0, 0); plane.add(wing); plane.add(box(0.3, 0.4, 0.05, M.roof, -0.8, 0.2, 0));
  const prop = box(0.04, 0.8, 0.06, M.dark, 0.85, 0, 0); plane.add(prop);
  scene.add(plane);
  const birds = [];
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); const w1 = box(0.5, 0.03, 0.18, M.white, 0, 0, 0.25), w2 = box(0.5, 0.03, 0.18, M.white, 0, 0, -0.25); b.add(w1, w2, box(0.3, 0.1, 0.1, M.white, 0, 0, 0)); b.userData = { w1, w2, ph: i }; birds.push(b); scene.add(b); }
  // 船航線
  const routePts = [];
  for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; routePts.push(new THREE.Vector3(Math.cos(a) * 6.8, -0.4, Math.sin(a) * 6.6 + 1)); }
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
    if (m === 'free') overview(); else { goal.d = m === 'plane' ? 13 : 11; goal.ph = 1.0; }
  }
  const CAPTIONS = { free: '', boat: '藍色接駁船正在島嶼之間航行', plane: '雙翼小飛機正飛越群島上空', turtle: '海龜正在群島外海巡遊', people: '島民正沿著步道前往下一個學習點' };

  // ---- 主題 ----
  function setTheme(t) {
    reg.forEach(({ m, role, f }) => { m.color.set(ROLE(t, role)).multiplyScalar(f); });
    const x = skyCanvas.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, t.sky[0]); gr.addColorStop(1, t.sky[1]); x.fillStyle = gr; x.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true;
    stars.visible = !!t.night; hemi.intensity = t.night ? 0.55 : 1.0; sun.intensity = t.night ? 0.9 : 1.7;
    hemi.color.set(t.night ? 0x8fa8ff : 0xffffff); sun.color.set(t.night ? 0xbfd0ff : 0xfff4e0);
    const c1 = new THREE.Color(t.sea[0]), c2 = new THREE.Color(t.sea[1]); const col = seaGeo.attributes.color; const pos = seaBase;
    for (let i = 0; i < col.count; i++) { const d = Math.min(1, Math.hypot(pos[i * 3], pos[i * 3 + 2]) / 55); const c = c1.clone().lerp(c2, d); col.setXYZ(i, c.r, c.g, c.b); }
    col.needsUpdate = true; scene.fog = new THREE.Fog(new THREE.Color(t.sky[1]), 60, 150);
    rings.forEach(r => r.ring.material.color.set(t.night ? 0xbfd0ff : 0xffffff));
  }

  // ---- 迴圈 ----
  let last = performance.now(), time = 0, running = true, raf = 0;
  function resize() {
    const w = container.clientWidth || 800, h = container.clientHeight || 500; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const a = w / h, narrow = a < 1.35; OVER.d = narrow ? 37 * Math.min(2, 1.5 / a) : 37; OVER.t.set(narrow ? 0 : -6.5, 0, narrow ? 3 : 5);
    if (!focusedId && !follow) { goal.d = OVER.d; goal.t.copy(OVER.t); }
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  const v = new THREE.Vector3();
  let captionCb = () => {};
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const step = reduced ? 0 : dt; time += step;
    // 動畫
    walkers.forEach(w => { w.a += w.sp * step; w.obj.position.set(w.cx + Math.cos(w.a) * w.rad, topY + Math.abs(Math.sin(time * 6 + w.a * 9)) * 0.04, w.cz + Math.sin(w.a) * w.rad * 0.8); w.obj.rotation.y = -w.a + (w.sp > 0 ? 0 : Math.PI); });
    const ba = time * 0.12; boat.position.set(Math.cos(ba) * 6.8, -0.35 + Math.sin(time * 2) * 0.04, Math.sin(ba) * 6.6 + 1); boat.rotation.y = -ba - Math.PI / 2; boat.rotation.z = Math.sin(time * 1.6) * 0.04;
    const ta = -time * 0.07 + 2; turtle.position.set(Math.cos(ta) * 22, -0.35, Math.sin(ta) * 19 + 3); turtle.rotation.y = -ta + Math.PI;
    const pa = time * 0.18; plane.position.set(Math.cos(pa) * 22, 8 + Math.sin(time * 0.7), Math.sin(pa) * 18); plane.rotation.y = -pa - Math.PI / 2; plane.rotation.x = 0.1; prop.rotation.x = time * 30;
    birds.forEach((b, i) => { const a = time * 0.25 + i * 0.5; b.position.set(Math.cos(a) * (5 + i * 0.4), 5 + Math.sin(time * 2 + i) * 0.3, Math.sin(a) * (4 + i * 0.4) + 3); b.rotation.y = -a; const f = Math.sin(time * 9 + i) * 0.6; b.userData.w1.rotation.x = f; b.userData.w2.rotation.x = -f; });
    clouds.forEach(c => { c.position.x += c.userData.sp * step; if (c.position.x > 45) c.position.x = -45; });
    const beam = islandObjs.science.userData.top.userData.beam; if (beam) beam.rotation.y = time * 1.2;
    const pos = sea.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; pos.setY(i, Math.sin(x * 0.45 + time * 0.9) * 0.07 + Math.cos(z * 0.5 + time * 0.7) * 0.06); }
    if (!reduced || !sea.userData.done) { pos.needsUpdate = true; sea.geometry.computeVertexNormals(); sea.userData.done = true; }
    rings.forEach((r, i) => { const s = 1 + (reduced ? 0.03 : Math.sin(time * 0.9 + i) * 0.03); r.ring.scale.set(s, s, 1); });
    // 相機
    if (follow) { goal.t.copy(follow.position); goal.t.y = Math.max(goal.t.y * 0.4, 0.5); }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3.2);
    cur.t.lerp(goal.t, k); cur.d += (goal.d - cur.d) * k; cur.th += (goal.th - cur.th) * k; cur.ph += (goal.ph - cur.ph) * k;
    camera.position.set(cur.t.x + Math.sin(cur.th) * Math.sin(cur.ph) * cur.d, cur.t.y + Math.cos(cur.ph) * cur.d, cur.t.z + Math.cos(cur.th) * Math.sin(cur.ph) * cur.d);
    camera.lookAt(cur.t);
    // 標籤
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
