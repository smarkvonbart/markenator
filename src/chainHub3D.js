import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * MARKENATOR — DEEP ABYSSAL UNDERWATER 3D ENGINE v3 (Active Theory Craft)
 *
 * Key upgrades:
 * - True deep obsidian underwater mood (zero washed-out purple!) that gets
 *   progressively DARKER as you descend deeper into the abyss (uDepth 0 -> 1).
 * - Vertical floating rusty 20 KG plate at TOP with 2 chaotic swaying chains
 *   emerging from its hole -> descending into a SECOND hanging rusty 20 KG plate
 *   suspended over a misty dark underwater SEABED FLOOR at the bottom!
 * - True SCRATCHED & FROSTED CRYSTAL GLASS slabs (procedural micro-scratches,
 *   bevel speculars, live 2-pass refraction of chains & colored bokeh, RGB dispersion).
 * - Wider orbit radius (4.15) & generous vertical spacing (2.35) so cards float
 *   cleanly further from the chains and glide smoothly off-screen as you scroll down.
 * - Slow, hypnotic 680ms 3D camera pull-in directly toward the clicked glass card!
 */

export const HUB_CHAPTERS = [
  {
    id: 'about',
    index: '01',
    title: 'ОБО МНЕ',
    subtitle: '16 ЛЕТ · КАЛИНИНГРАД',
    meta: 'ПРОФИЛЬ · 16 ЛЕТ',
    accent: '#68c6ff',
    image: './images/about-hummer.jpg',
  },
  {
    id: 'achievements',
    index: '02',
    title: 'ДОСТИЖЕНИЯ',
    subtitle: 'КМС 420 · 65 КГ · 35 КГ',
    meta: 'IRON · SAILING',
    accent: '#68c6ff',
    image: './images/sailing-story-v2.jpg?v=7',
  },
  {
    id: 'sailing',
    index: '03',
    title: 'SAILING',
    subtitle: '9 ЛЕТ · КЛАСС 420 · NEPTUNE',
    meta: 'КЛАСС 420 · КМС',
    accent: '#68c6ff',
    image: './images/sailing-strip.jpg',
  },
  {
    id: 'pain-zone',
    index: '04',
    title: 'PAIN ZONE',
    subtitle: '2 ГОДА В ЗАЛЕ',
    meta: 'GYM · IRON',
    accent: '#e10600',
    image: './images/pain-strip.jpg?v=7',
  },
  {
    id: 'collab',
    index: '05',
    title: 'МОИ КАНАЛЫ',
    subtitle: 'VK · YOUTUBE · СОЦСЕТИ',
    meta: '@BARTOSH_MARK',
    accent: '#68c6ff',
    image: './images/collab-card.jpg?v=8',
    cropBiasX: 0.78,
  },
  {
    id: 'survey',
    index: '06',
    title: 'ОПРОС',
    subtitle: 'ПРОГОЛОСУЙ ЗА КОНТЕНТ',
    meta: 'ТВОЁ МНЕНИЕ',
    accent: '#e10600',
    image: null,
  },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stadium-oval heavy gym chain link geometry (lighter tube segments on mobile for smooth 60fps!)
function createChainLinkGeometry(isMobile = false) {
  const straight = 0.135;
  const radius = 0.125;
  const tubeRadius = 0.052;
  const pts = [];
  const segs = isMobile ? 8 : 12;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, straight + Math.sin(a) * radius, 0));
  }
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI + (i / segs) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, -straight + Math.sin(a) * radius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.15);
  return new THREE.TubeGeometry(curve, isMobile ? 18 : 34, tubeRadius, isMobile ? 8 : 12, true);
}

// Rounded 3D extruded ice/glass slab with crisp faceted bevels
function createRoundedGlassSlabGeometry(w, h, r, depth) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.028,
    bevelSegments: 6,
    curveSegments: 20,
  });
  geo.center();

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

// Procedural micro-scratched, weathered crystal/ice surface texture for true Active Theory glass!
// R = fine micro-scratches, G = frosted smudge/ice density, B = water dust specks
function createGlassScratchTexture() {
  const size = 1024;
  const rand = mulberry32(77123);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#001800';
  ctx.fillRect(0, 0, size, size);

  // Soft frosted cloud patches (G channel)
  for (let i = 0; i < 160; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 35 + rand() * 140;
    const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, `rgba(0, ${Math.floor(40 + rand() * 85)}, 0, 0.22)`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hundreds of fine optical hairline scratches & crystal scuffs (R channel)
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 420; i++) {
    const x1 = rand() * size;
    const y1 = rand() * size;
    const len = 18 + Math.pow(rand(), 1.8) * 210;
    const ang = (rand() - 0.5) * Math.PI * 2;
    const bend = (rand() - 0.5) * 32;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    const cx = (x1 + x2) * 0.5 + Math.cos(ang + Math.PI / 2) * bend;
    const cy = (y1 + y2) * 0.5 + Math.sin(ang + Math.PI / 2) * bend;

    const alpha = 0.08 + rand() * 0.34;
    ctx.strokeStyle = `rgba(${Math.floor(170 + rand() * 85)}, ${Math.floor(50 + rand() * 60)}, 0, ${alpha})`;
    ctx.lineWidth = 0.5 + rand() * 1.3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  }

  // Tiny ice pits & mineral specks on glass (B channel)
  for (let i = 0; i < 1200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 0.5 + rand() * 1.8;
    ctx.fillStyle = `rgba(60, 40, ${Math.floor(130 + rand() * 125)}, ${0.12 + rand() * 0.35})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle corner fracture veins & chipped edge stress cracks (strictly near outer borders!)
  const drawEdgeCrack = (sx, sy, baseAng, segs, stepLen, width) => {
    let x = sx;
    let y = sy;
    let ang = baseAng;
    ctx.strokeStyle = 'rgba(255, 110, 90, 0.72)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      ang += (rand() - 0.5) * 0.55;
      x += Math.cos(ang) * stepLen * (0.7 + rand() * 0.55);
      y += Math.sin(ang) * stepLen * (0.7 + rand() * 0.55);
      ctx.lineTo(x, y);
      if (s === 2 && width > 1.1) {
        drawEdgeCrack(x, y, ang + (rand() > 0.5 ? 0.55 : -0.55), 3, stepLen * 0.62, width * 0.58);
      }
    }
    ctx.stroke();
  };

  // Top-left, top-right, bottom-left, bottom-right crystal edge stress veins
  drawEdgeCrack(8, 36, 0.42, 5, 24, 1.8);
  drawEdgeCrack(42, 6, 1.05, 4, 20, 1.4);
  drawEdgeCrack(size - 8, 52, Math.PI - 0.35, 5, 22, 1.7);
  drawEdgeCrack(size - 64, 6, Math.PI - 1.12, 4, 18, 1.3);
  drawEdgeCrack(10, size - 48, -0.45, 5, 26, 1.9);
  drawEdgeCrack(54, size - 8, -1.1, 4, 18, 1.3);
  drawEdgeCrack(size - 12, size - 32, -Math.PI + 0.48, 5, 24, 1.7);
  drawEdgeCrack(size - 56, size - 10, -Math.PI + 1.05, 4, 19, 1.3);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  return tex;
}

// Weathered RUSTY / CAST-IRON / PATINA plate texture generator (supports varied weights, finishes & lightweight mobile size!)
function createRustyPlateTextures(weightLabel = '20 KG', variant = 'rust', seed = 42065, size = 1024) {
  const sc = size / 1024;
  const rand = mulberry32(seed);

  const colC = document.createElement('canvas');
  colC.width = colC.height = size;
  const ctx = colC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = bumpC.height = size;
  const bctx = bumpC.getContext('2d');

  const roughC = document.createElement('canvas');
  roughC.width = roughC.height = size;
  const rctx = roughC.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;

  const baseGrad = ctx.createRadialGradient(cx, cy, 45, cx, cy, size * 0.5);
  if (variant === 'darkIron') {
    baseGrad.addColorStop(0, '#1e2329');
    baseGrad.addColorStop(0.55, '#15191f');
    baseGrad.addColorStop(0.88, '#23282e');
    baseGrad.addColorStop(1, '#0e1116');
  } else if (variant === 'bronze') {
    baseGrad.addColorStop(0, '#232a22');
    baseGrad.addColorStop(0.55, '#1c231c');
    baseGrad.addColorStop(0.88, '#342c1d');
    baseGrad.addColorStop(1, '#121712');
  } else if (variant === 'heavyRust') {
    baseGrad.addColorStop(0, '#361f14');
    baseGrad.addColorStop(0.55, '#29170f');
    baseGrad.addColorStop(0.88, '#4a2614');
    baseGrad.addColorStop(1, '#1a0e09');
  } else {
    baseGrad.addColorStop(0, '#272321');
    baseGrad.addColorStop(0.28, '#1a191a');
    baseGrad.addColorStop(0.68, '#241e1b');
    baseGrad.addColorStop(0.88, '#362319');
    baseGrad.addColorStop(1, '#141110');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#929292';
  rctx.fillRect(0, 0, size, size);

  const blobCount = Math.round(660 * (0.55 + sc * 0.45));
  for (let i = 0; i < blobCount; i++) {
    const ang = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.72) * size * 0.48;
    const px = cx + Math.cos(ang) * rad;
    const py = cy + Math.sin(ang) * rad;
    const blobR = (8 + rand() * 58) * sc;

    const rustTone = rand();
    let r, g, b, a;
    if (variant === 'darkIron') {
      r = rustTone < 0.35 ? 92 + Math.floor(rand() * 38) : 34 + Math.floor(rand() * 26);
      g = rustTone < 0.35 ? 46 + Math.floor(rand() * 20) : 40 + Math.floor(rand() * 28);
      b = rustTone < 0.35 ? 24 + Math.floor(rand() * 14) : 48 + Math.floor(rand() * 32);
      a = 0.24 + rand() * 0.30;
    } else if (variant === 'bronze') {
      r = rustTone < 0.5 ? 54 + Math.floor(rand() * 34) : 112 + Math.floor(rand() * 44);
      g = rustTone < 0.5 ? 88 + Math.floor(rand() * 38) : 76 + Math.floor(rand() * 30);
      b = rustTone < 0.5 ? 64 + Math.floor(rand() * 28) : 32 + Math.floor(rand() * 18);
      a = 0.26 + rand() * 0.30;
    } else if (rustTone < 0.45) {
      r = (variant === 'heavyRust' ? 150 : 122) + Math.floor(rand() * 55);
      g = (variant === 'heavyRust' ? 54 : 44) + Math.floor(rand() * 26);
      b = 16 + Math.floor(rand() * 14);
      a = 0.28 + rand() * 0.34;
    } else if (rustTone < 0.75) {
      r = (variant === 'heavyRust' ? 190 : 165) + Math.floor(rand() * 48);
      g = (variant === 'heavyRust' ? 76 : 66) + Math.floor(rand() * 30);
      b = 20 + Math.floor(rand() * 16);
      a = 0.20 + rand() * 0.26;
    } else {
      r = 18 + Math.floor(rand() * 22);
      g = 30 + Math.floor(rand() * 26);
      b = 34 + Math.floor(rand() * 24);
      a = 0.3 + rand() * 0.32;
    }

    const rg = ctx.createRadialGradient(px, py, 0, px, py, blobR);
    rg.addColorStop(0, `rgba(${r},${g},${b},${a})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, py, blobR, 0, Math.PI * 2);
    ctx.fill();

    const bVal = rustTone < 0.75 ? 38 : 168;
    const bg = bctx.createRadialGradient(px, py, 0, px, py, blobR * 0.8);
    bg.addColorStop(0, `rgba(${bVal},${bVal},${bVal},0.38)`);
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(px, py, blobR * 0.8, 0, Math.PI * 2);
    bctx.fill();

    const rVal = rustTone < 0.75 ? 236 : 92;
    const rog = rctx.createRadialGradient(px, py, 0, px, py, blobR * 0.9);
    rog.addColorStop(0, `rgba(${rVal},${rVal},${rVal},0.48)`);
    rog.addColorStop(1, 'rgba(130,130,130,0)');
    rctx.fillStyle = rog;
    rctx.beginPath();
    rctx.arc(px, py, blobR * 0.9, 0, Math.PI * 2);
    rctx.fill();
  }

  const speckCount = Math.round(4800 * sc * sc);
  for (let i = 0; i < speckCount; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const sz = (1 + rand() * 2.5) * Math.max(0.7, sc);
    bctx.fillStyle = rand() > 0.5 ? 'rgba(215,215,215,0.28)' : 'rgba(22,22,22,0.4)';
    bctx.fillRect(px, py, sz, sz);
  }

  [0.25, 0.79, 0.89].forEach((frac) => {
    ctx.strokeStyle = 'rgba(204, 118, 68, 0.28)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.5 * frac, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = '#efefef';
    bctx.lineWidth = 9;
    bctx.beginPath();
    bctx.arc(cx, cy, size * 0.5 * frac, 0, Math.PI * 2);
    bctx.stroke();
  });

  const drawArcText = (c, text, radius, startAngle, step, color, font) => {
    c.save();
    c.fillStyle = color;
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + (i - (text.length - 1) / 2) * step;
      c.save();
      c.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      c.rotate(a + Math.PI / 2);
      c.fillText(text[i], 0, 0);
      c.restore();
    }
    c.restore();
  };

  const rText = size * 0.31;
  const fBig = Math.round(48 * sc);
  const fMid = Math.round(42 * sc);
  const fKg = Math.round(66 * sc);
  drawArcText(ctx, 'MARKENATOR', rText, -Math.PI / 2, 0.175, 'rgba(225, 195, 168, 0.56)', `700 ${fBig}px Oswald, sans-serif`);
  drawArcText(ctx, 'IRON · 420', rText, Math.PI / 2, -0.17, 'rgba(182, 134, 96, 0.52)', `700 ${fMid}px Oswald, sans-serif`);
  drawArcText(bctx, 'MARKENATOR', rText, -Math.PI / 2, 0.175, '#ffffff', `700 ${fBig}px Oswald, sans-serif`);
  drawArcText(bctx, 'IRON · 420', rText, Math.PI / 2, -0.17, '#ffffff', `700 ${fMid}px Oswald, sans-serif`);

  [0, Math.PI].forEach((ang) => {
    const x = cx + Math.cos(ang) * rText;
    const y = cy + Math.sin(ang) * rText;
    [
      [ctx, 'rgba(232, 206, 180, 0.65)'],
      [bctx, '#ffffff'],
    ].forEach(([c, col]) => {
      c.save();
      c.translate(x, y);
      c.rotate(ang + Math.PI / 2);
      c.fillStyle = col;
      c.font = `700 ${fKg}px Oswald, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(weightLabel, 0, 0);
      c.restore();
    });
  });

  const colorMap = new THREE.CanvasTexture(colC);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 16;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.anisotropy = 16;

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.anisotropy = 16;

  return { colorMap, bumpMap, roughnessMap };
}

function createVerticalRustyPlate(tex, scale = 1.0, rimColor = 0x5c4132) {
  const group = new THREE.Group();

  const pts = [
    new THREE.Vector2(0.46, -0.22),
    new THREE.Vector2(0.68, -0.22),
    new THREE.Vector2(0.74, -0.14),
    new THREE.Vector2(1.78, -0.14),
    new THREE.Vector2(1.9, -0.26),
    new THREE.Vector2(2.18, -0.26),
    new THREE.Vector2(2.26, -0.18),
    new THREE.Vector2(2.26, 0.18),
    new THREE.Vector2(2.18, 0.26),
    new THREE.Vector2(1.9, 0.26),
    new THREE.Vector2(1.78, 0.14),
    new THREE.Vector2(0.74, 0.14),
    new THREE.Vector2(0.68, 0.22),
    new THREE.Vector2(0.46, 0.22),
    new THREE.Vector2(0.46, -0.22),
  ];

  const bodyGeo = new THREE.LatheGeometry(pts, 72);
  const ironMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    bumpMap: tex.bumpMap,
    bumpScale: 0.048,
    roughnessMap: tex.roughnessMap,
    metalness: 0.72,
    roughness: 0.74,
  });
  group.add(new THREE.Mesh(bodyGeo, ironMat));

  const faceGeo = new THREE.RingGeometry(0.7, 1.82, 72);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex.colorMap,
    bumpMap: tex.bumpMap,
    bumpScale: 0.055,
    roughnessMap: tex.roughnessMap,
    metalness: 0.66,
    roughness: 0.8,
  });

  const f1 = new THREE.Mesh(faceGeo, faceMat);
  f1.rotation.x = -Math.PI / 2;
  f1.position.y = 0.144;
  group.add(f1);

  const f2 = new THREE.Mesh(faceGeo, faceMat);
  f2.rotation.x = Math.PI / 2;
  f2.position.y = -0.144;
  group.add(f2);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.47, 0.47, 0.46, 36, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x6f5e54,
      metalness: 0.82,
      roughness: 0.45,
      side: THREE.DoubleSide,
    })
  );
  group.add(collar);

  group.rotation.x = Math.PI / 2;
  group.scale.setScalar(scale);
  return group;
}

// Build chain loops threading cleanly through a vertical plate's center hole, arcing OUTSIDE both faces
// with generous clearance, and converging into a forged iron shackle ring right at the outer rim!
function buildPlateWrapChains(linkGeo, chainMat, topAnchor = false, plateScale = 1.0) {
  const wrapGroup = new THREE.Group();
  const wrapSpecs = [];
  const baseAng = topAnchor ? Math.PI / 2 : -Math.PI / 2;
  const signY = topAnchor ? 1 : -1;

  const evalLoopPt = (sideSign, angleOffset, a) => {
    const uOuter = 0.5 + 0.5 * Math.cos(a); // 0 inside hole -> 1 at outer shackle
    const radial = (0.30 + uOuter * 2.08) * plateScale;
    // Wide V-grip at center hole, converging neatly into the single outer shackle ring!
    const spread = (0.44 * (1 - uOuter * 0.86) + 0.04) * sideSign + angleOffset * (1 - uOuter);
    const plateAng = baseAng + spread;
    // Clear air-gap envelope over both the inner collar (±0.22) and outer rim (±0.26)
    const zClear = (0.46 + 0.06 * Math.sin(uOuter * Math.PI)) * plateScale;
    const zOff = Math.sin(a) * zClear;
    return new THREE.Vector3(Math.cos(plateAng) * radial, Math.sin(plateAng) * radial, zOff);
  };

  const addLoop = (sideSign, angleOffset) => {
    const steps = 20;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const p0 = evalLoopPt(sideSign, angleOffset, a);
      const p1 = evalLoopPt(sideSign, angleOffset, a + 0.06);
      wrapSpecs.push({
        pos: p0,
        dir: p1.sub(p0).normalize(),
        twist: i % 2 === 0 ? 0 : Math.PI / 2,
      });
    }
  };
  addLoop(-1, -0.06);
  addLoop(1, 0.06);

  const mesh = new THREE.InstancedMesh(linkGeo, chainMat, wrapSpecs.length);
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const qTwist = new THREE.Quaternion();
  wrapSpecs.forEach((s, i) => {
    dummy.position.copy(s.pos);
    q.setFromUnitVectors(up, s.dir);
    qTwist.setFromAxisAngle(up, s.twist);
    dummy.quaternion.copy(q).multiply(qTwist);
    dummy.scale.setScalar(1.02 * plateScale);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  wrapGroup.add(mesh);

  // Heavy forged iron shackle ring right outside the plate rim where wrap loops & hanging chains meet!
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.24 * plateScale, 0.068 * plateScale, 10, 20), chainMat);
  shackle.position.set(0, signY * 2.38 * plateScale, 0);
  shackle.rotation.y = Math.PI / 2;
  wrapGroup.add(shackle);

  return wrapGroup;
}

// Upgraded editorial glass artifact media texture (Active Theory viewfinder + crisp typography + subtle scanlines!)
function buildGlassCardMediaTexture(chapter, img = null) {
  const w = 960;
  const h = 600;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  if (img) {
    const imgRatio = img.width / img.height;
    const targetRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;
    if (imgRatio > targetRatio) {
      sw = img.height * targetRatio;
      const biasX = typeof chapter.cropBiasX === 'number' ? chapter.cropBiasX : 0.5;
      sx = (img.width - sw) * biasX;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) * 0.25;
    }
    ctx.save();
    ctx.globalAlpha = 0.84;
    ctx.filter = 'contrast(1.08) saturate(0.92)';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();
  } else {
    // Sleek dark glass graphic for SURVEY card
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(22, 9, 14, 0.92)');
    g.addColorStop(0.5, 'rgba(7, 11, 18, 0.82)');
    g.addColorStop(1, 'rgba(6, 22, 32, 0.88)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle acoustic waveform / bar telemetry
    for (let i = 0; i < 28; i++) {
      const bx = 92 + i * 28;
      const bh = 24 + Math.abs(Math.sin(i * 0.55)) * 120;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(225, 6, 0, 0.32)' : 'rgba(104, 198, 255, 0.24)';
      ctx.fillRect(bx, h * 0.5 - bh * 0.5, 10, bh);
    }
  }

  // Deep smoked editorial gradient vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, w * 0.65);
  vig.addColorStop(0, 'rgba(4, 7, 12, 0.18)');
  vig.addColorStop(1, 'rgba(2, 4, 9, 0.84)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural viewfinder corner brackets
  ctx.strokeStyle = 'rgba(235, 244, 255, 0.28)';
  ctx.lineWidth = 2;
  const pad = 28;
  const br = 18;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(pad, pad + br); ctx.lineTo(pad, pad); ctx.lineTo(pad + br, pad);
  // Top-right
  ctx.moveTo(w - pad - br, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + br);
  // Bottom-left
  ctx.moveTo(pad, h - pad - br); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + br, h - pad);
  // Bottom-right
  ctx.moveTo(w - pad - br, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - br);
  ctx.stroke();

  // Subtle horizontal hairline divider inside card
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, 76); ctx.lineTo(w - 48, 76);
  ctx.moveTo(48, h - 74); ctx.lineTo(w - 48, h - 74);
  ctx.stroke();

  // Top telemetry row
  const accentCol = chapter.accent === '#e10600' ? 'rgba(255, 92, 84, 0.94)' : 'rgba(138, 214, 255, 0.92)';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillStyle = accentCol;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${chapter.index} // ${chapter.meta}`, 52, 54);

  // Monumental spaced Active Theory-style centered title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#f8faff';
  ctx.font = '700 88px Oswald, sans-serif';
  ctx.fillText(chapter.title, w * 0.5, h * 0.51);

  // Bottom subtitle inside frame
  ctx.shadowBlur = 10;
  ctx.fillStyle = accentCol;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(chapter.subtitle, w * 0.5, h - 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ============================================================================
// SCRATCHED & FROSTED CRYSTAL GLASS SHADER (ACTIVE THEORY ICE-GLASS!)
// ============================================================================
function createGlassCardMaterial(bgTexture, mediaTexture, scratchTexture, accentHex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uBgTex: { value: bgTexture },
      uMediaTex: { value: mediaTexture },
      uScratchTex: { value: scratchTexture },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uFocus: { value: 0 },
      uDepth: { value: 0 },
      uDimOthers: { value: 0 }, // dims non-selected cards during slow camera pull-in!
      uMobileBoost: { value: 1.0 },
      uSimpleGlass: { value: 0.0 }, // 1.0 on Mobile -> single-pass real alpha glass (ZERO bgRT FBO flush = silky 60fps on iPhone!)
      uAccent: { value: new THREE.Color(accentHex) },
      uFogColor: { value: new THREE.Color(0x020409) },
      uFogDensity: { value: 0.082 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalNormal;

      void main() {
        vUv = uv;
        vLocalNormal = normal;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uBgTex;
      uniform sampler2D uMediaTex;
      uniform sampler2D uScratchTex;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform float uHover;
      uniform float uFocus;
      uniform float uDepth;
      uniform float uDimOthers;
      uniform float uMobileBoost;
      uniform float uSimpleGlass;
      uniform vec3 uAccent;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalNormal;

      void main() {
        vec2 screenUV = gl_FragCoord.xy / uResolution;
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.7);

        // Distinguish front glass face vs rear frosted face vs thick 3D beveled edge
        float isBevel = 1.0 - smoothstep(0.60, 0.94, abs(vLocalNormal.z));
        float isFront = smoothstep(0.15, 0.55, vLocalNormal.z);

        // Sample micro-scratches + edge stress cracks (R), frost cloud (G), and mineral/ice specks (B)
        vec3 surf = texture2D(uScratchTex, clamp(vUv, 0.002, 0.998)).rgb;
        float scratches = surf.r;
        float frostCloud = surf.g;
        float specks = surf.b;

        vec3 bgRefract;
        if (uSimpleGlass > 0.5) {
          // Mobile single-pass fast smoked crystal base (chains & bokeh show straight through via native GPU alpha!)
          bgRefract = vec3(0.024, 0.052, 0.092) + vec3(0.012, 0.032, 0.056) * frostCloud;
        } else {
          // Desktop PC: full optical refraction + 5-tap frosted blur through bgRT (100% untouched!)
          vec2 refractOffset = N.xy * (0.052 + isBevel * 0.125) + vec2(scratches - 0.15, frostCloud - 0.15) * 0.016;
          float disp = (0.005 + fresnel * 0.012 + isBevel * 0.024) * (1.0 - uHover * 0.25);
          vec2 uvR = clamp(screenUV + refractOffset + vec2(disp, 0.0), 0.002, 0.998);
          vec2 uvG = clamp(screenUV + refractOffset, 0.002, 0.998);
          vec2 uvB = clamp(screenUV + refractOffset - vec2(disp, 0.0), 0.002, 0.998);

          bgRefract = vec3(
            texture2D(uBgTex, uvR).r,
            texture2D(uBgTex, uvG).g,
            texture2D(uBgTex, uvB).b
          ) * 0.44;
          float blurR = 0.0048 + frostCloud * 0.0062 + isBevel * 0.004;
          bgRefract += texture2D(uBgTex, clamp(uvG + vec2( blurR,  blurR), 0.002, 0.998)).rgb * 0.14;
          bgRefract += texture2D(uBgTex, clamp(uvG + vec2(-blurR,  blurR), 0.002, 0.998)).rgb * 0.14;
          bgRefract += texture2D(uBgTex, clamp(uvG + vec2( blurR, -blurR), 0.002, 0.998)).rgb * 0.14;
          bgRefract += texture2D(uBgTex, clamp(uvG + vec2(-blurR, -blurR), 0.002, 0.998)).rgb * 0.14;
        }

        // Rich dark obsidian smoked-crystal internal absorption
        vec3 smokedGlass = bgRefract * vec3(0.46, 0.56, 0.68) + vec3(0.004, 0.008, 0.015);

        // Etched front media (photo + crisp title) with gentle chromatic edge shift when angled
        float mediaDisp = (1.0 - ndotv) * 0.006 * (1.0 - uHover * 0.8);
        vec4 mCenter = texture2D(uMediaTex, vUv);
        float mR = texture2D(uMediaTex, clamp(vUv + vec2(mediaDisp, 0.0), 0.0, 1.0)).r;
        float mB = texture2D(uMediaTex, clamp(vUv - vec2(mediaDisp, 0.0), 0.0, 1.0)).b;
        vec3 mediaCol = vec3(mR, mCenter.g, mB);

        float mediaOpacity = mix(0.42, 0.78, uHover * 0.6 + uFocus * 0.4) * (1.0 - isBevel * 0.94) * isFront;
        vec3 col = mix(smokedGlass, mediaCol, mediaOpacity);

        // Dual directional speculars to catch micro-scratches, edge cracks & thick beveled facets!
        vec3 L1 = normalize(vec3(0.58, 0.82, 0.62));
        vec3 H1 = normalize(L1 + V);
        float spec1 = pow(max(dot(N, H1), 0.0), 64.0);

        vec3 L2 = normalize(vec3(-0.68, -0.42, 0.60));
        vec3 H2 = normalize(L2 + V);
        float spec2 = pow(max(dot(N, H2), 0.0), 48.0);

        float scratchGlint = scratches * (0.16 + fresnel * 0.65 + spec1 * 1.2);
        col += mix(vec3(0.76, 0.90, 1.0), uAccent, 0.25) * scratchGlint * 0.36;
        col += vec3(0.75, 0.88, 1.0) * specks * (0.09 + fresnel * 0.24);

        // THICK cut-crystal bevel wall: deep translucent dark refractive glass (NEVER chalky white!)
        // Shows refracted underwater chains & colored bokeh THROUGH the thick glass side wall!
        float internalDark = mix(0.28, 0.62, pow(ndotv, 0.65));
        vec3 thickCrystalWall = bgRefract * vec3(0.36, 0.50, 0.64) * internalDark + vec3(0.002, 0.005, 0.011);
        // Subtle prismatic internal reflection tint at steep glass wall angles
        thickCrystalWall += vec3(0.03, 0.14, 0.22) * pow(1.0 - ndotv, 3.2) * 0.22;
        col = mix(col, thickCrystalWall, isBevel * 0.96);

        // Razor-sharp optical crystal ridge speculars ONLY where light kisses the bevel edge!
        vec3 edgeGlint = mix(vec3(0.45, 0.74, 0.94), uAccent, 0.42 + uHover * 0.38);
        col += edgeGlint * (fresnel * 0.032 + isBevel * (0.008 + uHover * 0.032));
        col += vec3(0.82, 0.92, 1.0) * spec1 * (0.12 + isBevel * 0.42);
        col += mix(vec3(0.32, 0.72, 0.95), uAccent, 0.5) * spec2 * (0.06 + isBevel * 0.26);

        // Deep underwater fog (gets thicker & darker at deeper scroll depths!)
        vec3 abyssFog = mix(vec3(0.006, 0.012, 0.024), vec3(0.002, 0.003, 0.006), uDepth);
        float dist = length(vViewPos);
        float density = uFogDensity + uDepth * 0.025;
        float fogFactor = 1.0 - exp(-pow(max(dist - 4.8, 0.0) * density, 2.0));
        col = mix(col, abyssFog, clamp(fogFactor * 0.94, 0.0, 0.94));

        // Gently fade other cards into darkness during slow camera zoom-in
        col *= (1.0 - uDimOthers * 0.72) * uMobileBoost;

        float baseAlpha = uSimpleGlass > 0.5
          ? mix(0.76, 0.92, isFront * uFocus * 0.65 + isBevel * 0.35 + fresnel * 0.2) * (1.0 - uDimOthers * 0.85)
          : mix(0.90, 0.96, isBevel * 0.5 + fresnel * 0.25);
        gl_FragColor = vec4(col, baseAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

// ============================================================================
// UNDERWATER FLUID MOUSE RIPPLE + FILM GRAIN + DEPTH DARKENING POST-PROCESS
// ============================================================================
function createUnderwaterPostMaterial(sceneTex) {
  const ripples = Array.from({ length: 12 }, () => new THREE.Vector4(-10, -10, 0, 0));

  return new THREE.ShaderMaterial({
    uniforms: {
      uSceneTex: { value: sceneTex },
      uTime: { value: 0 },
      uDepth: { value: 0 },
      uAspect: { value: window.innerWidth / Math.max(window.innerHeight, 1) },
      uRipples: { value: ripples },
      uRippleDamp: { value: 1.0 },
      uZoomWarp: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSceneTex;
      uniform float uTime;
      uniform float uDepth;
      uniform float uAspect;
      uniform vec4 uRipples[12];
      uniform float uRippleDamp;
      uniform float uZoomWarp;
      varying vec2 vUv;

      float rand(vec2 co) {
        return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        vec2 uv = vUv;
        vec2 center = uv - 0.5;

        // Smooth hypnotic optical barrel pull-in during slow card entry!
        if (uZoomWarp > 0.001) {
          float r2 = dot(center, center);
          uv = 0.5 + center * (1.0 - r2 * 0.52 * uZoomWarp);
        }

        // Silky underwater refractive mouse wake (pure water physics, zero harsh stamp!)
        vec2 rippleDisp = vec2(0.0);
        float causticGlow = 0.0;
        for (int i = 0; i < 12; i++) {
          vec4 rp = uRipples[i];
          if (rp.w > 0.001) {
            vec2 d = uv - rp.xy;
            d.x *= uAspect;
            float dist = length(d);
            float radius = rp.z * 0.36;
            float ring = exp(-pow((dist - radius) * 10.5, 2.0));
            float wave = sin((dist - radius) * 32.0) * ring * rp.w * exp(-rp.z * 2.3);
            vec2 dir = dist > 0.0001 ? normalize(d) : vec2(0.0);
            dir.x /= uAspect;
            rippleDisp += dir * wave * 0.011 * uRippleDamp;
            causticGlow += abs(wave) * 0.018 * uRippleDamp;
          }
        }

        vec2 ambientDrift = vec2(
          sin(uv.y * 4.5 + uTime * 0.65) * 0.00045,
          cos(uv.x * 4.0 + uTime * 0.5) * 0.00045
        ) * uRippleDamp;

        vec2 finalUV = clamp(uv + rippleDisp + ambientDrift, 0.001, 0.999);

        float ca = length(rippleDisp) * 1.5 + uZoomWarp * 0.011;
        vec3 col;
        col.r = texture2D(uSceneTex, clamp(finalUV + vec2(ca, 0.0), 0.001, 0.999)).r;
        col.g = texture2D(uSceneTex, finalUV).g;
        col.b = texture2D(uSceneTex, clamp(finalUV - vec2(ca, 0.0), 0.001, 0.999)).b;

        col += vec3(0.28, 0.72, 0.96) * causticGlow;

        // Deeper vignette as we descend into the dark ocean abyss!
        float vigInner = mix(0.32, 0.20, uDepth);
        float vigDark = mix(0.62, 0.38, uDepth);
        float vig = smoothstep(0.95, vigInner, length(center));
        col *= mix(vigDark, 1.0, vig);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Ultra-fine sRGB cinema grain AFTER gamma encoding (zero coarse static noise on PC!)
        float grain = (rand(uv * 920.0 + fract(uTime * 11.0)) - 0.5) * 0.014;
        gl_FragColor.rgb += grain;
      }
    `,
  });
}

// ============================================================================
// MJÖLNIR (THOR'S HAMMER) + DYNAMIC ELECTRIC LIGHTNING + RUSTY IRON MAN MASK
// + HEX CAST-IRON GYM DUMBBELLS FOR THE GOLDEN TREASURE SEABED!
// ============================================================================
function createMjolnirTextures(size = 512) {
  const rand = mulberry32(73319);

  const colC = document.createElement('canvas');
  colC.width = colC.height = size;
  const ctx = colC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = bumpC.height = size;
  const bctx = bumpC.getContext('2d');

  const emC = document.createElement('canvas');
  emC.width = emC.height = size;
  const ectx = emC.getContext('2d');

  // Forged ancient Uru dark steel base
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#4f5a66');
  g.addColorStop(0.45, '#3b444f');
  g.addColorStop(1, '#262d35');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Hammered metal pitting & subtle ocean weathering
  for (let i = 0; i < 1600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 1.5 + rand() * 8;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? 'rgba(18, 22, 28, 0.24)' : 'rgba(170, 190, 208, 0.16)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = dark ? 'rgba(40,40,40,0.34)' : 'rgba(200,200,200,0.28)';
    bctx.beginPath();
    bctx.arc(px, py, rad * 0.85, 0, Math.PI * 2);
    bctx.fill();
  }

  const sc = size / 512;
  ctx.save();
  bctx.save();
  ectx.save();
  ctx.scale(sc, sc);
  bctx.scale(sc, sc);
  ectx.scale(sc, sc);

  // Engraved Asgardian Celtic border frame + glowing electric runes
  const pad = 42;
  const refSize = 512;
  [
    [ctx, 'rgba(205, 224, 240, 0.55)', 6],
    [bctx, '#ffffff', 9],
    [ectx, '#38c8ff', 4],
  ].forEach(([c, col, lw]) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.strokeRect(pad, pad, refSize - pad * 2, refSize - pad * 2);
    c.strokeRect(pad + 18, pad + 18, refSize - (pad + 18) * 2, refSize - (pad + 18) * 2);
  });

  // Central Asgardian Triquetra / Nordic knotwork emblem
  const cx = refSize * 0.5;
  const cy = refSize * 0.5;
  const drawEmblem = (c, col, lw) => {
    c.save();
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.arc(cx, cy, 78, 0, Math.PI * 2);
    c.stroke();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 - Math.PI / 2;
      const a2 = a + (Math.PI * 2) / 3;
      const x1 = cx + Math.cos(a) * 102;
      const y1 = cy + Math.sin(a) * 102;
      const x2 = cx + Math.cos(a2) * 102;
      const y2 = cy + Math.sin(a2) * 102;
      c.beginPath();
      c.moveTo(x1, y1);
      c.quadraticCurveTo(cx, cy, x2, y2);
      c.stroke();
    }
    // Norse angular rune strokes along left/right edges
    for (let r = 0; r < 4; r++) {
      const ry = 136 + r * 78;
      for (const sx of [-1, 1]) {
        const rx = cx + sx * 162;
        c.beginPath();
        c.moveTo(rx, ry - 18);
        c.lineTo(rx, ry + 18);
        c.moveTo(rx, ry - 6);
        c.lineTo(rx - sx * 16, ry - 18);
        c.moveTo(rx, ry + 6);
        c.lineTo(rx - sx * 16, ry + 18);
        c.stroke();
      }
    }
    c.restore();
  };
  drawEmblem(ctx, 'rgba(218, 236, 250, 0.72)', 6);
  drawEmblem(bctx, '#ffffff', 9);
  drawEmblem(ectx, '#5ce2ff', 5);
  ctx.restore();
  bctx.restore();
  ectx.restore();

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.anisotropy = 8;
  const emissiveMap = new THREE.CanvasTexture(emC);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, bumpMap, emissiveMap };
}

function createMjolnirWithMound(isMobile = false) {
  const root = new THREE.Group();

  // 1. Tall dramatic volcanic/seabed rock & coin mound pedestal elevating Mjölnir cleanly above foreground plates!
  const moundGeo = new THREE.ConeGeometry(2.15, 1.95, isMobile ? 16 : 22, isMobile ? 4 : 6);
  const mp = moundGeo.attributes.position;
  const mRand = mulberry32(31415);
  for (let i = 0; i < mp.count; i++) {
    const mx = mp.getX(i);
    const my = mp.getY(i);
    const mz = mp.getZ(i);
    const topMask = THREE.MathUtils.clamp((my + 0.975) / 1.95, 0, 1);
    const angle = Math.atan2(mz, mx);
    const crag = 1.0 + Math.sin(angle * 5.0 + my * 2.2) * 0.14 + (mRand() - 0.5) * 0.12;
    const flatY = my > 0.62 ? 0.62 + (my - 0.62) * 0.25 : my;
    mp.setXYZ(i, mx * crag * (1.0 + topMask * 0.16), flatY, mz * crag * (1.0 + topMask * 0.16));
  }
  moundGeo.computeVertexNormals();
  const moundMat = new THREE.MeshStandardMaterial({
    color: 0x262119,
    roughness: 0.82,
    metalness: 0.24,
  });
  const mound = new THREE.Mesh(moundGeo, moundMat);
  mound.position.set(0, 0.72, 0);
  root.add(mound);

  // 2. Sculpted Mjölnir (chamfered octagonal Asgardian Uru head + upright leather-wrapped handle!)
  const hammerGroup = new THREE.Group();
  hammerGroup.position.set(0, 1.84, 0);
  hammerGroup.rotation.z = -0.09;
  hammerGroup.rotation.x = 0.08;
  root.add(hammerGroup);

  const uruTex = createMjolnirTextures(isMobile ? 256 : 512);
  const uruMat = new THREE.MeshStandardMaterial({
    map: uruTex.map,
    bumpMap: uruTex.bumpMap,
    bumpScale: 0.04,
    metalness: 0.86,
    roughness: 0.26,
    emissive: new THREE.Color(0x2ebfff),
    emissiveMap: uruTex.emissiveMap,
    emissiveIntensity: 0.75,
  });

  // Classic chamfered rectangular-octagon Mjölnir head profile extruded along X (width = 1.62)
  const hw = 0.48;
  const hh = 0.46;
  const ch = 0.14;
  const headShape = new THREE.Shape();
  headShape.moveTo(-hw + ch, -hh);
  headShape.lineTo(hw - ch, -hh);
  headShape.lineTo(hw, -hh + ch);
  headShape.lineTo(hw, hh - ch);
  headShape.lineTo(hw - ch, hh);
  headShape.lineTo(-hw + ch, hh);
  headShape.lineTo(-hw, hh - ch);
  headShape.lineTo(-hw, -hh + ch);
  headShape.closePath();

  const headGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.13,
    bevelSegments: 2,
  });
  headGeo.center();
  headGeo.rotateY(Math.PI / 2); // Wide forged faces along X, chamfered striking faces at ±X!
  const headMesh = new THREE.Mesh(headGeo, uruMat);
  hammerGroup.add(headMesh);

  // Forged steel collar plates on top & bottom center of the head
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x6f7c8a,
    metalness: 0.9,
    roughness: 0.24,
  });
  const topCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.18, 8), collarMat);
  topCollar.position.set(0, 0.54, 0);
  hammerGroup.add(topCollar);

  // Upright weathered leather-wrapped handle pointing STRAIGHT UP (exact match to Mark's sketch!)
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2417,
    roughness: 0.84,
    metalness: 0.08,
  });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.096, 1.52, 14), leatherMat);
  handle.position.set(0, 1.32, 0);
  hammerGroup.add(handle);

  // Crisp leather grip wrap ribs along the upright handle
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0x26160e,
    roughness: 0.9,
    metalness: 0.05,
  });
  for (let i = 0; i < 8; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.016, 8, 16), wrapMat);
    ring.rotation.x = Math.PI / 2 + 0.14;
    ring.position.set(0, 0.72 + i * 0.165, 0);
    hammerGroup.add(ring);
  }

  // Asgardian steel pommel cap & lightning receptor tip at the top of the handle
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.105, 0.18, 10), collarMat);
  pommel.position.set(0, 2.12, 0);
  hammerGroup.add(pommel);

  const pommelTip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), collarMat);
  pommelTip.position.set(0, 2.24, 0);
  hammerGroup.add(pommelTip);

  // Hanging weathered leather wrist strap off the pommel
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 2.18, 0.0),
    new THREE.Vector3(0.28, 1.96, 0.06),
    new THREE.Vector3(0.32, 1.62, 0.08),
    new THREE.Vector3(0.16, 1.48, 0.02),
    new THREE.Vector3(0.04, 1.72, -0.02),
    new THREE.Vector3(0.06, 2.14, 0.0),
  ]);
  const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 18, 0.02, 6, false), leatherMat);
  hammerGroup.add(strap);

  // Mobile: keep Mjölnir clean & lightweight (NO storm cloud or lightning bolts on phone; PC keeps full storm!)
  if (isMobile) {
    uruMat.emissiveIntensity = 0.65;
    root.userData = { updateLightning: null };
    return root;
  }

  // 3. Electric Impact Plasma Glow Halo right at the pommel tip & hammer head!
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d');
  const rg = gctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  rg.addColorStop(0.24, 'rgba(130, 232, 255, 0.92)');
  rg.addColorStop(0.55, 'rgba(28, 140, 255, 0.42)');
  rg.addColorStop(1.0, 'rgba(0, 80, 255, 0.0)');
  gctx.fillStyle = rg;
  gctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCanvas);

  const impactSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x7ce4ff,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.9,
  });
  const impactSprite = new THREE.Sprite(impactSpriteMat);
  impactSprite.position.set(0.20, 4.06, 0.14);
  impactSprite.scale.set(1.95, 1.95, 1);
  root.add(impactSprite);

  // 3B. VOLUMETRIC BILLOWING STORM CLOUD (ТУЧКА) HOVERING RIGHT ABOVE MJÖLNIR!
  //     Built from 1 tiny 128x128 procedural cloud puff texture + 10 layered sprites (~20 tris total = ultra-light!)
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = cloudCanvas.height = 128;
  const cctx = cloudCanvas.getContext('2d');
  cctx.clearRect(0, 0, 128, 128);
  const puffBlobs = [
    [64, 68, 44, 0.85],
    [40, 74, 34, 0.72],
    [88, 74, 34, 0.72],
    [52, 48, 32, 0.78],
    [76, 50, 30, 0.74],
    [64, 62, 36, 0.65],
  ];
  puffBlobs.forEach(([bx, by, br, ba]) => {
    const cg = cctx.createRadialGradient(bx, by, br * 0.08, bx, by, br);
    cg.addColorStop(0.0, `rgba(220, 232, 248, ${ba})`);
    cg.addColorStop(0.55, `rgba(145, 168, 198, ${ba * 0.55})`);
    cg.addColorStop(1.0, 'rgba(30, 45, 70, 0.0)');
    cctx.fillStyle = cg;
    cctx.beginPath();
    cctx.arc(bx, by, br, 0, Math.PI * 2);
    cctx.fill();
  });
  const cloudTex = new THREE.CanvasTexture(cloudCanvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;

  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(0.14, 6.08, 0.36);
  root.add(cloudGroup);

  // Sculptural rim-lit thunderhead puffs (fog: false so the cloud stays clearly readable against the abyss!)
  const darkPuffSpecs = [
    { x: -0.36, y: 0.44, z: -0.04, sx: 1.55, sy: 1.12, col: 0x6c86a8, op: 0.90 }, // moonlit silver-blue top crest
    { x: 0.42, y: 0.38, z: 0.02, sx: 1.48, sy: 1.06, col: 0x5c7698, op: 0.88 },
    { x: 0.0, y: 0.18, z: 0.04, sx: 2.25, sy: 1.40, col: 0x435a78, op: 0.94 }, // main storm cloud body
    { x: -0.78, y: -0.02, z: 0.08, sx: 1.75, sy: 1.18, col: 0x394d68, op: 0.92 },
    { x: 0.80, y: -0.04, z: -0.02, sx: 1.78, sy: 1.18, col: 0x3b506c, op: 0.92 },
    { x: 0.04, y: -0.22, z: 0.14, sx: 2.10, sy: 0.96, col: 0x1e2c40, op: 0.95 }, // dark heavy storm underbelly
    { x: -0.44, y: -0.18, z: 0.10, sx: 1.55, sy: 0.88, col: 0x223248, op: 0.92 },
  ];
  const darkCloudPuffs = darkPuffSpecs.map((p, idx) => {
    const mat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: p.col,
      transparent: true,
      opacity: p.op,
      depthWrite: false,
      fog: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(p.x, p.y, p.z);
    sp.scale.set(p.sx, p.sy, 1);
    sp.userData = { baseX: p.x, baseY: p.y, phase: idx * 1.17 };
    cloudGroup.add(sp);
    return sp;
  });

  // Inner electric-blue thundercloud charge glow (lights up the belly of the cloud right before & during lightning!)
  const cloudGlowMats = [
    { x: 0.0, y: -0.14, z: 0.18, sx: 2.15, sy: 1.18, col: 0x5ce0ff },
    { x: -0.48, y: -0.02, z: 0.14, sx: 1.48, sy: 0.96, col: 0x30aaff },
    { x: 0.46, y: -0.04, z: 0.14, sx: 1.48, sy: 0.96, col: 0x8ceeff },
  ].map((g) => {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: g.col,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      opacity: 0.24,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(g.x, g.y, g.z);
    sp.scale.set(g.sx, g.sy, 1);
    cloudGroup.add(sp);
    return mat;
  });

  // 4. REAL-TIME 3D CROSSED-RIBBON ELECTRIC LIGHTNING BOLTS (ZERO GC PER FRAME!)
  const makeBoltRibbon = (segments, colorHex, opacity = 1.0) => {
    // 2 orthogonal crossed quad-strips along the bolt path -> thick & visible from every angle!
    const vertCount = (segments + 1) * 4;
    const positions = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < segments; i++) {
      // Plane A (verts 0,1 per segment)
      const a0 = i * 4;
      const a1 = (i + 1) * 4;
      indices.push(a0, a0 + 1, a1, a0 + 1, a1 + 1, a1);
      // Plane B (verts 2,3 per segment)
      const b0 = i * 4 + 2;
      const b1 = (i + 1) * 4 + 2;
      indices.push(b0, b0 + 1, b1, b0 + 1, b1 + 1, b1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return { mesh, geo, mat, segments };
  };

  const writeRibbonPoints = (ribbon, pts, baseWidth, taper = true) => {
    const pos = ribbon.geo.attributes.position.array;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const frac = i / (n - 1);
      const w = baseWidth * (taper ? 1.15 - frac * 0.55 : 1.0);
      const p = pts[i];
      const base = i * 12;
      // Plane A spread along X
      pos[base + 0] = p.x - w;
      pos[base + 1] = p.y;
      pos[base + 2] = p.z;
      pos[base + 3] = p.x + w;
      pos[base + 4] = p.y;
      pos[base + 5] = p.z;
      // Plane B spread along Z
      pos[base + 6] = p.x;
      pos[base + 7] = p.y;
      pos[base + 8] = p.z - w;
      pos[base + 9] = p.x;
      pos[base + 10] = p.y;
      pos[base + 11] = p.z + w;
    }
    ribbon.geo.attributes.position.needsUpdate = true;
  };

  const lightningGroup = new THREE.Group();
  root.add(lightningGroup);

  const mainCore = makeBoltRibbon(18, 0xe8fbff, 1.0);
  const mainHalo = makeBoltRibbon(18, 0x1e96ff, 0.72);
  const branchA = makeBoltRibbon(10, 0x62d8ff, 0.85);
  const branchB = makeBoltRibbon(10, 0x3eb8ff, 0.78);
  const surfaceArc = makeBoltRibbon(12, 0x8ceeff, 0.92);

  [mainHalo, mainCore, branchA, branchB, surfaceArc].forEach((r) => lightningGroup.add(r.mesh));

  // Pre-allocated point arrays for zero-allocation procedural re-jagging
  const mainPts = Array.from({ length: 19 }, () => new THREE.Vector3());
  const branchAPts = Array.from({ length: 11 }, () => new THREE.Vector3());
  const branchBPts = Array.from({ length: 11 }, () => new THREE.Vector3());
  const arcPts = Array.from({ length: 13 }, () => new THREE.Vector3());

  let forkAFrac = 0.45;
  let forkBFrac = 0.70;
  let lastCycleIdx = -1;
  let lastImpactJag = -10;
  let boltSeed = 4201;
  const nextRand = () => {
    boltSeed = (boltSeed * 1664525 + 1013904223) >>> 0;
    return boltSeed / 4294967296;
  };

  const regenerateBolts = () => {
    const tipX = 0.20;
    const tipY = 4.05;
    const tipZ = 0.14;
    // Originates right inside the dark belly of the storm cloud above Mjölnir!
    const topY = 5.92;
    const topX = 0.16 + (nextRand() - 0.5) * 0.55;
    const topZ = 0.34 + (nextRand() - 0.5) * 0.25;

    // Main jagged vertical bolt descending from the storm cloud belly -> Mjölnir's pommel!
    let driftX = 0;
    let driftZ = 0;
    for (let i = 0; i < mainPts.length; i++) {
      const u = i / (mainPts.length - 1); // 0 = inside storm cloud, 1 = pommel tip
      const env = Math.sin(u * Math.PI);
      driftX = driftX * 0.42 + (nextRand() - 0.5) * 0.72;
      driftZ = driftZ * 0.42 + (nextRand() - 0.5) * 0.52;
      const x = THREE.MathUtils.lerp(topX, tipX, u) + driftX * env;
      const y = THREE.MathUtils.lerp(topY, tipY, u);
      const z = THREE.MathUtils.lerp(topZ, tipZ, u) + driftZ * env;
      mainPts[i].set(x, y, z);
    }
    writeRibbonPoints(mainCore, mainPts, 0.032, true);
    writeRibbonPoints(mainHalo, mainPts, 0.115, true);

    // Forked Branch A splitting mid-air outward left from the cloud bolt
    const forkAIdx = 5 + Math.floor(nextRand() * 4);
    forkAFrac = forkAIdx / (mainPts.length - 1);
    const startA = mainPts[forkAIdx];
    const endAX = startA.x - 0.68 - nextRand() * 0.62;
    const endAY = startA.y - 1.15 - nextRand() * 0.65;
    const endAZ = startA.z + (nextRand() - 0.5) * 0.75;
    for (let i = 0; i < branchAPts.length; i++) {
      const u = i / (branchAPts.length - 1);
      const env = Math.sin(u * Math.PI);
      branchAPts[i].set(
        THREE.MathUtils.lerp(startA.x, endAX, u) + (nextRand() - 0.5) * 0.36 * env,
        THREE.MathUtils.lerp(startA.y, endAY, u) + (nextRand() - 0.5) * 0.18 * env,
        THREE.MathUtils.lerp(startA.z, endAZ, u) + (nextRand() - 0.5) * 0.36 * env
      );
    }
    writeRibbonPoints(branchA, branchAPts, 0.020, true);

    // Forked Branch B splitting down toward the hammer head corner
    const forkBIdx = 10 + Math.floor(nextRand() * 4);
    forkBFrac = forkBIdx / (mainPts.length - 1);
    const startB = mainPts[forkBIdx];
    const endBX = (nextRand() > 0.5 ? 1 : -1) * 0.72;
    const endBY = 2.08;
    const endBZ = (nextRand() - 0.5) * 0.42;
    for (let i = 0; i < branchBPts.length; i++) {
      const u = i / (branchBPts.length - 1);
      const env = Math.sin(u * Math.PI);
      branchBPts[i].set(
        THREE.MathUtils.lerp(startB.x, endBX, u) + (nextRand() - 0.5) * 0.34 * env,
        THREE.MathUtils.lerp(startB.y, endBY, u),
        THREE.MathUtils.lerp(startB.z, endBZ, u) + (nextRand() - 0.5) * 0.34 * env
      );
    }
    writeRibbonPoints(branchB, branchBPts, 0.022, true);

    // Crackling surface arc wrapping around the Uru head!
    for (let i = 0; i < arcPts.length; i++) {
      const u = i / (arcPts.length - 1);
      const ang = u * Math.PI * 1.35 + nextRand() * 0.35;
      arcPts[i].set(
        Math.cos(ang) * (0.94 + (nextRand() - 0.5) * 0.22),
        1.84 + (nextRand() - 0.5) * 0.62,
        Math.sin(ang) * (0.66 + (nextRand() - 0.5) * 0.22)
      );
    }
    writeRibbonPoints(surfaceArc, arcPts, 0.022, false);
  };

  regenerateBolts();

  // PROGRESSIVE TOP-TO-BOTTOM LIGHTNING STRIKE ANIMATION:
  // 1) Calm pause (0.00..0.68s) -> bolt hidden, runes softly hum
  // 2) Leader appears at top & races down segment-by-segment into Mjölnir (0.68..1.02s)
  // 3) Direct impact flash + double-crackle + hammer arcs (1.02..1.48s)
  // 4) Clean decay & afterglow fade (1.48..1.88s) -> repeats every 2.25s!
  const PERIOD = 2.25;
  const updateLightning = (t) => {
    const cycleIdx = Math.floor(t / PERIOD);
    const localT = t - cycleIdx * PERIOD;

    if (cycleIdx !== lastCycleIdx) {
      lastCycleIdx = cycleIdx;
      regenerateBolts();
    }

    let mainDrawSegs = 0;
    let branchADrawSegs = 0;
    let branchBDrawSegs = 0;
    let mainOpacity = 0;
    let branchOpacity = 0;
    let arcOpacity = 0;
    let impactFlash = 0;

    if (localT < 0.68) {
      mainDrawSegs = 0;
    } else if (localT < 1.02) {
      // PHASE 1: Bolt appears overhead & travels down into Mjölnir!
      const p = (localT - 0.68) / 0.34;
      const eased = p * p * (3 - 2 * p);
      mainDrawSegs = Math.max(1, Math.ceil(eased * mainCore.segments));
      mainOpacity = 0.72 + eased * 0.28;

      if (eased > forkAFrac) {
        const bp = THREE.MathUtils.clamp((eased - forkAFrac) / 0.28, 0, 1);
        branchADrawSegs = Math.ceil(bp * branchA.segments);
        branchOpacity = 0.78;
      }
      if (eased > forkBFrac) {
        const bp = THREE.MathUtils.clamp((eased - forkBFrac) / 0.24, 0, 1);
        branchBDrawSegs = Math.ceil(bp * branchB.segments);
        branchOpacity = 0.85;
      }
      impactFlash = THREE.MathUtils.smoothstep(eased, 0.82, 1.0) * 0.85;
      arcOpacity = impactFlash * 0.7;
    } else if (localT < 1.48) {
      // PHASE 2: Direct impact on Mjölnir! Crisp double-strike flash + crackling surface arcs!
      const impP = (localT - 1.02) / 0.46;
      if (t - lastImpactJag > 0.11) {
        lastImpactJag = t;
        for (let i = 0; i < arcPts.length; i++) {
          const u = i / (arcPts.length - 1);
          const ang = u * Math.PI * 1.4 + nextRand() * 0.4;
          arcPts[i].set(
            Math.cos(ang) * (0.94 + (nextRand() - 0.5) * 0.24),
            1.84 + (nextRand() - 0.5) * 0.65,
            Math.sin(ang) * (0.66 + (nextRand() - 0.5) * 0.24)
          );
        }
        writeRibbonPoints(surfaceArc, arcPts, 0.024, false);
      }
      const doubleFlicker = impP < 0.36 ? 1.0 : impP < 0.52 ? 0.32 : 0.96 - (impP - 0.52) * 0.35;
      mainDrawSegs = mainCore.segments;
      branchADrawSegs = branchA.segments;
      branchBDrawSegs = branchB.segments;
      mainOpacity = doubleFlicker;
      branchOpacity = doubleFlicker * 0.9;
      arcOpacity = 0.65 + doubleFlicker * 0.35;
      impactFlash = doubleFlicker;
    } else if (localT < 1.88) {
      // PHASE 3: Rapid natural decay + residual sparks on the hammer head
      const fade = 1.0 - (localT - 1.48) / 0.40;
      const smoothFade = fade * fade;
      mainDrawSegs = mainCore.segments;
      branchADrawSegs = branchA.segments;
      branchBDrawSegs = branchB.segments;
      mainOpacity = smoothFade * 0.78;
      branchOpacity = smoothFade * 0.55;
      arcOpacity = smoothFade * 0.85;
      impactFlash = smoothFade * 0.65;
    }

    mainCore.geo.setDrawRange(0, mainDrawSegs * 12);
    mainHalo.geo.setDrawRange(0, mainDrawSegs * 12);
    branchA.geo.setDrawRange(0, branchADrawSegs * 12);
    branchB.geo.setDrawRange(0, branchBDrawSegs * 12);
    surfaceArc.geo.setDrawRange(0, arcOpacity > 0.02 ? surfaceArc.segments * 12 : 0);

    mainCore.mat.opacity = mainOpacity;
    mainHalo.mat.opacity = mainOpacity * 0.72;
    branchA.mat.opacity = branchOpacity;
    branchB.mat.opacity = branchOpacity;
    surfaceArc.mat.opacity = arcOpacity;

    impactSpriteMat.opacity = impactFlash * 0.95;
    const s = 0.65 + impactFlash * 1.75;
    impactSprite.scale.set(s, s, 1);

    // Gently billow the storm cloud puffs & illuminate the cloud belly from within!
    darkCloudPuffs.forEach((sp) => {
      const ph = sp.userData.phase;
      sp.position.x = sp.userData.baseX + Math.sin(t * 0.7 + ph) * 0.07;
      sp.position.y = sp.userData.baseY + Math.cos(t * 0.9 + ph) * 0.04;
    });
    // Pre-strike charge buildup inside the cloud (0.42..0.68s) -> blazing bright during bolt & impact!
    const preCharge = localT >= 0.42 && localT < 0.68 ? ((localT - 0.42) / 0.26) * 0.48 : 0.0;
    const cloudCharge = Math.max(0.12, preCharge, mainOpacity * 0.88, impactFlash * 0.98);
    cloudGlowMats[0].opacity = cloudCharge * 0.95;
    cloudGlowMats[1].opacity = cloudCharge * 0.65;
    cloudGlowMats[2].opacity = cloudCharge * 0.65;

    uruMat.emissiveIntensity = 0.36 + impactFlash * 1.95;
    return impactFlash;
  };

  root.userData = { updateLightning };
  return root;
}

// ============================================================================
// WEATHERED & RUSTY IRON MAN HELMET MASK HALF-BURIED IN THE GOLD COINS!
// ============================================================================
function createRustyArmorTexture(baseHex, accentHex, seed = 3000, size = 512) {
  const rand = mulberry32(seed);
  const colC = document.createElement('canvas');
  colC.width = colC.height = size;
  const ctx = colC.getContext('2d');

  const bumpC = document.createElement('canvas');
  bumpC.width = bumpC.height = size;
  const bctx = bumpC.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle metallic shading gradient
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, 'rgba(255,255,255,0.14)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.0)');
  g.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Heavy sunken ocean rust patches, oxidized iron spots & verdigris corrosion
  for (let i = 0; i < 680; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 6 + rand() * 44;
    const mode = rand();
    let r, gg, b, a;
    if (mode < 0.54) {
      // Deep burnt rust orange-brown crust
      r = 122 + Math.floor(rand() * 58);
      gg = 40 + Math.floor(rand() * 24);
      b = 12 + Math.floor(rand() * 12);
      a = 0.42 + rand() * 0.42;
    } else if (mode < 0.80) {
      // Dark corroded iron & burnt soot
      r = 32 + Math.floor(rand() * 26);
      gg = 18 + Math.floor(rand() * 14);
      b = 12 + Math.floor(rand() * 10);
      a = 0.42 + rand() * 0.38;
    } else {
      // Sea-salt green-teal verdigris oxidation
      r = 38 + Math.floor(rand() * 28);
      gg = 82 + Math.floor(rand() * 34);
      b = 64 + Math.floor(rand() * 28);
      a = 0.30 + rand() * 0.32;
    }
    const rg = ctx.createRadialGradient(px, py, 0, px, py, rad);
    rg.addColorStop(0, `rgba(${r},${gg},${b},${a})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();

    const bv = mode < 0.8 ? 42 : 176;
    const bg = bctx.createRadialGradient(px, py, 0, px, py, rad * 0.8);
    bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.42)`);
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(px, py, rad * 0.8, 0, Math.PI * 2);
    bctx.fill();
  }

  // Sharp battle scratches exposing raw titanium steel
  ctx.strokeStyle = accentHex;
  bctx.strokeStyle = '#ececec';
  for (let i = 0; i < 42; i++) {
    const sx = rand() * size;
    const sy = rand() * size;
    const ex = sx + (rand() - 0.5) * 90;
    const ey = sy + (rand() - 0.5) * 65;
    ctx.lineWidth = 1.0 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    bctx.lineWidth = 2.0 + rand() * 2.0;
    bctx.beginPath();
    bctx.moveTo(sx, sy);
    bctx.lineTo(ex, ey);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(colC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.anisotropy = 8;
  return { map, bumpMap };
}

function createRustyIronManMask(isMobile = false) {
  const root = new THREE.Group();

  const texSz = isMobile ? 256 : 512;
  const redTex = createRustyArmorTexture('#631410', 'rgba(180, 155, 130, 0.42)', 3001, texSz);
  const goldTex = createRustyArmorTexture('#7d5a24', 'rgba(205, 168, 108, 0.44)', 3002, texSz);

  const redArmorMat = new THREE.MeshStandardMaterial({
    map: redTex.map,
    bumpMap: redTex.bumpMap,
    bumpScale: 0.048,
    metalness: 0.56,
    roughness: 0.64,
  });
  const goldFaceMat = new THREE.MeshStandardMaterial({
    map: goldTex.map,
    bumpMap: goldTex.bumpMap,
    bumpScale: 0.046,
    metalness: 0.60,
    roughness: 0.58,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x101318,
    metalness: 0.65,
    roughness: 0.65,
  });

  const makeBeveledPlate = (pts, depth, bevel, mat) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 3,
    });
    g.center();
    return new THREE.Mesh(g, mat);
  };

  // 1. Sculpted Crimson Cranial Helmet Shell (slightly elongated armored head dome)
  const skullGeo = new THREE.SphereGeometry(0.68, 28, 22);
  skullGeo.scale(0.86, 1.08, 0.96);
  const skull = new THREE.Mesh(skullGeo, redArmorMat);
  skull.position.set(0, 0.08, -0.10);
  root.add(skull);

  // Armored crimson forehead crown cap & center brow ridge
  const crown = makeBeveledPlate(
    [
      [-0.44, 0.36],
      [-0.22, 0.68],
      [0.22, 0.68],
      [0.44, 0.36],
      [0.34, 0.18],
      [0.14, 0.28],
      [-0.14, 0.28],
      [-0.34, 0.18],
    ],
    0.20,
    0.04,
    redArmorMat
  );
  crown.position.set(0, 0.36, 0.32);
  crown.rotation.x = -0.26;
  root.add(crown);

  // Side crimson armored cheek / jaw guards + iconic circular ear caps
  for (const sx of [-1, 1]) {
    const cheek = makeBeveledPlate(
      [
        [0.0, 0.38],
        [0.26, 0.22],
        [0.24, -0.34],
        [0.06, -0.58],
        [-0.08, -0.44],
        [-0.06, 0.14],
      ],
      0.16,
      0.035,
      redArmorMat
    );
    cheek.position.set(sx * 0.49, -0.06, 0.18);
    cheek.rotation.y = sx * 0.56;
    cheek.rotation.z = sx * 0.08;
    root.add(cheek);

    const earCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 16), redArmorMat);
    earCap.rotation.z = Math.PI / 2;
    earCap.position.set(sx * 0.57, -0.02, -0.04);
    root.add(earCap);
  }

  // Crimson armored chin guard frame underneath faceplate
  const chinFrame = makeBeveledPlate(
    [
      [-0.34, 0.08],
      [0.34, 0.08],
      [0.24, -0.24],
      [-0.24, -0.24],
    ],
    0.22,
    0.035,
    redArmorMat
  );
  chinFrame.position.set(0, -0.56, 0.26);
  chinFrame.rotation.x = 0.22;
  root.add(chinFrame);

  // 2. ICONIC SCULPTED RUSTY-GOLD IRON MAN FACEPLATE (forehead + angry angled brows + cheekbones + jaw!)
  const upperFace = makeBeveledPlate(
    [
      [-0.36, 0.44],
      [-0.16, 0.44],
      [-0.11, 0.33],
      [0.11, 0.33],
      [0.16, 0.44],
      [0.36, 0.44],
      [0.44, 0.16],
      [0.38, 0.02],
      [0.08, -0.06],
      [-0.08, -0.06],
      [-0.38, 0.02],
      [-0.44, 0.16],
    ],
    0.11,
    0.028,
    goldFaceMat
  );
  upperFace.position.set(0, 0.26, 0.48);
  upperFace.rotation.x = -0.14;
  root.add(upperFace);

  // Sculpted angled cheekbone & nose-bridge mid-faceplate
  const midFace = makeBeveledPlate(
    [
      [-0.42, 0.12],
      [-0.10, 0.06],
      [0.10, 0.06],
      [0.42, 0.12],
      [0.44, -0.08],
      [0.30, -0.44],
      [0.16, -0.44],
      [0.12, -0.34],
      [-0.12, -0.34],
      [-0.16, -0.44],
      [-0.30, -0.44],
      [-0.44, -0.08],
    ],
    0.12,
    0.028,
    goldFaceMat
  );
  midFace.position.set(0, -0.14, 0.46);
  midFace.rotation.x = 0.08;
  root.add(midFace);

  // Central sculpted nose-bridge wedge
  const nose = makeBeveledPlate(
    [
      [-0.085, 0.18],
      [0.085, 0.18],
      [0.06, -0.18],
      [-0.06, -0.18],
    ],
    0.10,
    0.022,
    goldFaceMat
  );
  nose.position.set(0, -0.02, 0.54);
  nose.rotation.x = -0.05;
  root.add(nose);

  // Lower rusty-gold chin block below the mouth slit
  const chinPlate = makeBeveledPlate(
    [
      [-0.20, 0.07],
      [0.20, 0.07],
      [0.15, -0.14],
      [-0.15, -0.14],
    ],
    0.12,
    0.024,
    goldFaceMat
  );
  chinPlate.position.set(0, -0.50, 0.43);
  chinPlate.rotation.x = 0.22;
  root.add(chinPlate);

  // Iconic horizontal dark recessed mouth-vent slit (clearly sitting in front of chin seam!)
  const mouthSlit = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.052, 0.12), darkRecessMat);
  mouthSlit.position.set(0, -0.37, 0.52);
  root.add(mouthSlit);

  // 3. SIGNATURE ANGLED TRAPEZOID GLOWING EYE SLITS (seated cleanly proud of the faceplate so BOTH eyes glow!)
  const leftEyeMat = new THREE.MeshStandardMaterial({
    color: 0xe6fdff,
    emissive: new THREE.Color(0x7cf0ff),
    emissiveIntensity: 2.6,
    roughness: 0.08,
  });
  const rightEyeMat = new THREE.MeshStandardMaterial({
    color: 0xe6fdff,
    emissive: new THREE.Color(0x7cf0ff),
    emissiveIntensity: 2.1,
    roughness: 0.08,
  });

  for (const sx of [-1, 1]) {
    const socket = makeBeveledPlate(
      [
        [-0.165, 0.068],
        [0.165, 0.014],
        [0.145, -0.064],
        [-0.145, -0.042],
      ],
      0.045,
      0.008,
      darkRecessMat
    );
    socket.position.set(sx * 0.215, 0.065, 0.568);
    socket.rotation.y = sx * 0.22;
    if (sx < 0) socket.scale.x = -1;
    root.add(socket);

    const lens = makeBeveledPlate(
      [
        [-0.135, 0.044],
        [0.135, 0.008],
        [0.12, -0.040],
        [-0.115, -0.024],
      ],
      0.03,
      0.006,
      sx < 0 ? leftEyeMat : rightEyeMat
    );
    lens.position.set(sx * 0.215, 0.065, 0.594);
    lens.rotation.y = sx * 0.22;
    if (sx < 0) lens.scale.x = -1;
    root.add(lens);
  }

  root.userData = { leftEyeMat, rightEyeMat };
  return root;
}

// ============================================================================
// CLASSIC CAST-IRON HEX GYM DUMBBELLS FOR THE SEABED (SHARED GEOMETRIES = LIGHTWEIGHT!)
// ============================================================================
function createDumbbellSharedAssets(plateTex) {
  const hexShape = new THREE.Shape();
  const r = 0.34;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
  }
  hexShape.closePath();

  const bellGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.038,
    bevelSegments: 2,
  });
  bellGeo.center();
  bellGeo.rotateY(Math.PI / 2);

  const handleGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.72, 12);
  handleGeo.rotateZ(Math.PI / 2);

  const collarGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.06, 10);
  collarGeo.rotateZ(Math.PI / 2);

  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x8f9aa6,
    bumpMap: plateTex.bumpMap,
    bumpScale: 0.015,
    metalness: 0.92,
    roughness: 0.28,
  });
  const ironMatDark = new THREE.MeshStandardMaterial({
    color: 0x2b3038,
    bumpMap: plateTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: plateTex.roughnessMap,
    metalness: 0.84,
    roughness: 0.50,
  });
  const ironMatRust = new THREE.MeshStandardMaterial({
    color: 0x3b2c25,
    bumpMap: plateTex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: plateTex.roughnessMap,
    metalness: 0.80,
    roughness: 0.54,
  });

  return { bellGeo, handleGeo, collarGeo, handleMat, ironMatDark, ironMatRust };
}

function createRustyDumbbell(shared, scale = 1.0, rusty = false) {
  const group = new THREE.Group();
  const bellMat = rusty ? shared.ironMatRust : shared.ironMatDark;

  const leftBell = new THREE.Mesh(shared.bellGeo, bellMat);
  leftBell.position.set(-0.46, 0, 0);
  group.add(leftBell);

  const rightBell = new THREE.Mesh(shared.bellGeo, bellMat);
  rightBell.position.set(0.46, 0, 0);
  group.add(rightBell);

  group.add(new THREE.Mesh(shared.handleGeo, shared.handleMat));

  for (const sx of [-1, 1]) {
    const collar = new THREE.Mesh(shared.collarGeo, bellMat);
    collar.position.set(sx * 0.30, 0, 0);
    group.add(collar);
  }

  group.scale.setScalar(scale);
  return group;
}

// ============================================================================
// MAIN 3D ENGINE CLASS
// ============================================================================
export class ChainHub3D {
  constructor(canvas, { onSelectChapter, onHoverChange, onActiveChange } = {}) {
    this.canvas = canvas;
    this.onSelectChapter = onSelectChapter || (() => {});
    this.onHoverChange = onHoverChange || (() => {});
    this.onActiveChange = onActiveChange || (() => {});

    this.scrollProgress = 0; // 0 (top plate) -> 1 (deepest seabed & bottom hanging plate!)
    this.pointer = new THREE.Vector2(99, 99);
    this.pointerUV = new THREE.Vector2(0.5, 0.5);
    this.lastPointerUV = new THREE.Vector2(0.5, 0.5);
    this.pointerNorm = { x: 0, y: 0 };
    this.dragYaw = 0;
    this.targetDragYaw = 0;
    this.isDragging = false;
    this.dragMoved = false;
    this.dragStartX = 0;

    this.hoveredId = null;
    this.activeCardId = HUB_CHAPTERS[0].id;
    this.paused = false;
    this.inView = true;
    this.needsRender = true;

    // Slow hypnotic 3D camera pull-in state when entering a card
    this.enteringCardMesh = null;
    this.enterLerp = 0;
    this.targetEnterLerp = 0;
    this.rippleDamp = 1.0;

    this.rippleSlots = Array.from({ length: 12 }, () => ({ x: -10, y: -10, age: 10, strength: 0 }));
    this.rippleCursor = 0;
    this.lastRippleTime = 0;

    this.cardMeshes = [];

    this._initRendererAndTargets();
    this._buildAtmosphereBackdrop();
    this._buildUnderwaterSculptureAndSeabed();
    this._buildColoredBokehParticles();
    this._buildGlassCards();
    this._bindEvents();

    this.timer = new THREE.Timer();
    this.timer.connect(document);

    this.renderer.setAnimationLoop(() => this._render());
  }

  _initRendererAndTargets() {
    this.isMobile = window.innerWidth < 768;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    // Mobile caps DPR at 1.5 with native AA (44% fewer shaded pixels than DPR 2 -> buttery 60fps even in Low Power Mode!)
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.isMobile ? 1.14 : 1.12;

    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);

    const rtW = Math.max(2, Math.floor(w * this.dpr));
    const rtH = Math.max(2, Math.floor(h * this.dpr));

    // Mobile: bgRT is ONLY used for frosted blurred refraction behind glass slabs -> 0.38x cuts GPU fill-rate by 4x!
    // Desktop PC stays 100% untouched with full HalfFloatType 3-pass underwater ripple post-process!
    this.bgRT = new THREE.WebGLRenderTarget(
      this.isMobile ? Math.max(2, Math.floor(rtW * 0.38)) : rtW,
      this.isMobile ? Math.max(2, Math.floor(rtH * 0.38)) : rtH,
      {
        type: this.isMobile ? THREE.UnsignedByteType : THREE.HalfFloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
      }
    );
    this._frameCount = 0;

    this.sceneRT = new THREE.WebGLRenderTarget(rtW, rtH, {
      type: this.isMobile ? THREE.UnsignedByteType : THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      samples: this.isMobile ? 0 : 4,
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020409);
    this.scene.fog = new THREE.FogExp2(0x020409, 0.068);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    this.scene.environmentIntensity = 0.52;
    room.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(w < 768 ? 50 : w < 860 ? 50 : 40, w / h, 0.1, 90);
    this.camera.position.set(0, 4.4, w < 768 ? 11.9 : 10.6);

    // Deep atmospheric underwater lights (on mobile: 3 punchy high-contrast lights instead of 8 -> 2.5x faster GPU shading!)
    this.hemiLight = new THREE.HemisphereLight(0x3696bd, 0x12060d, 0.62);
    this.scene.add(this.hemiLight);

    this.sunShaftLight = new THREE.DirectionalLight(0x7cd8ff, 2.5);
    this.sunShaftLight.position.set(5.5, 11.0, 5.0);
    this.scene.add(this.sunShaftLight);

    this.cyanGlow = new THREE.PointLight(0x28b8ee, 105, 24, 1.8);
    this.scene.add(this.cyanGlow);

    if (!this.isMobile) {
      this.violetGlow = new THREE.PointLight(0x6d35cc, 75, 22, 1.8);
      this.scene.add(this.violetGlow);

      this.crimsonGlow = new THREE.PointLight(0xc80804, 85, 22, 1.8);
      this.scene.add(this.crimsonGlow);

      this.abyssGlow = new THREE.PointLight(0x1e84a8, 95, 22, 1.6);
      this.abyssGlow.position.set(0, -14.8, 2.2);
      this.scene.add(this.abyssGlow);
    }

    this.treasureGlow = new THREE.PointLight(0xffb848, 135, 22, 1.55);
    this.treasureGlow.position.set(0.8, -16.2, 2.4);
    this.scene.add(this.treasureGlow);

    // Dynamic electric-blue Thor lightning flash PointLight (Desktop PC only!)
    if (!this.isMobile) {
      this.thorLight = new THREE.PointLight(0x3ec8ff, 95, 22, 1.45);
      this.thorLight.position.set(-3.2, -15.4, 0.9);
      this.scene.add(this.thorLight);
    }

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.postMat = createUnderwaterPostMaterial(this.sceneRT.texture);
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat));

    this.raycaster = new THREE.Raycaster();
  }

  // Deep midnight underwater abyss backdrop that progressively DARKENS with scroll depth!
  _buildAtmosphereBackdrop() {
    const mat = new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uDepth: { value: 0 }, // 0 = upper twilight zone, 1 = deep ocean floor!
        uMouse: { value: new THREE.Vector2(0, 0) },
        uDirectSRGB: { value: this.isMobile ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.9999, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uDepth;
        uniform vec2 uMouse;
        uniform float uDirectSRGB;
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;
          // Midnight obsidian underwater base -> rich deep abyss
          vec3 topBase = vec3(0.005, 0.011, 0.022);
          vec3 deepBase = vec3(0.002, 0.004, 0.008);
          vec3 col = mix(topBase, deepBase, uDepth);

          // Upper-right ocean surface light mist (fades naturally as you dive deeper!)
          float surfaceAtten = mix(1.0, 0.22, uDepth);
          vec2 c1 = vec2(0.86 + uMouse.x * 0.05 + sin(uTime * 0.22) * 0.03, 0.90 + uMouse.y * 0.04);
          float g1 = exp(-dot(uv - c1, uv - c1) * 4.4);
          col += vec3(0.028, 0.145, 0.23) * g1 * 0.70 * surfaceAtten;

          // Subtle deep midnight-indigo corner glow behind left nav
          vec2 c2 = vec2(0.08 - uMouse.x * 0.04, 0.10 - uMouse.y * 0.03);
          float g2 = exp(-dot(uv - c2, uv - c2) * 5.2);
          col += vec3(0.045, 0.018, 0.095) * g2 * mix(0.68, 0.38, uDepth);

          // Faint deep-sea caustic rays filtering down from surface
          float ray = sin((uv.x * 0.85 - uv.y * 0.55) * 24.0 + uTime * 0.4) * 0.5 + 0.5;
          float rayMask = smoothstep(0.25, 0.98, uv.y) * smoothstep(0.15, 0.95, uv.x);
          col += vec3(0.024, 0.11, 0.18) * pow(ray, 3.5) * rayMask * 0.18 * surfaceAtten;

          // Subtle warm golden treasure glow + abyssal horizon mist near the coin seabed at deepest scroll
          float bottomMist = exp(-pow((uv.y - 0.14) * 4.0, 2.0)) * smoothstep(0.58, 1.0, uDepth);
          col += vec3(0.048, 0.045, 0.028) * bottomMist * 0.72;
          col += vec3(0.016, 0.055, 0.082) * bottomMist * 0.45;

          // On Mobile direct render: apply the SAME deep cinema vignette & rich contrast as PC postMat
          // (fixes the washed-out milky-grey double-gamma backdrop!)
          if (uDirectSRGB > 0.5) {
            vec2 c = uv - 0.5;
            float vigInner = mix(0.32, 0.20, uDepth);
            float vigDark = mix(0.56, 0.32, uDepth);
            float vig = smoothstep(0.92, vigInner, length(c));
            col *= mix(vigDark, 1.0, vig);
            col = pow(max(col, vec3(0.0)), vec3(0.76));
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.backdropMat = mat;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -100;
    this.scene.add(mesh);
  }

  // Top Vertical Rusty Plate + 2 Swaying Underwater Chains + Bottom Hanging Rusty Plate + Abyssal Ocean Floor!
  _buildUnderwaterSculptureAndSeabed() {
    this.sculptureGroup = new THREE.Group();
    this.scene.add(this.sculptureGroup);

    const plateTexSize = this.isMobile ? 512 : 1024;
    const rustyTex = createRustyPlateTextures('20 KG', 'rust', 42065, plateTexSize);
    const linkGeo = createChainLinkGeometry(this.isMobile);
    const chainMat = new THREE.MeshStandardMaterial({
      color: 0x5c504a,
      bumpMap: rustyTex.bumpMap,
      bumpScale: 0.022,
      metalness: 0.86,
      roughness: 0.36,
    });

    // 1. TOP VERTICAL FLOATING RUSTY 20 KG PLATE
    this.topPlatePivot = new THREE.Group();
    this.topPlatePivot.position.set(0, 5.2, -0.35);
    this.topPlatePivot.add(createVerticalRustyPlate(rustyTex, 1.0));
    this.topPlatePivot.add(buildPlateWrapChains(linkGeo, chainMat, false, 1.0));
    this.sculptureGroup.add(this.topPlatePivot);

    // 2. BOTTOM HANGING VERTICAL RUSTY 20 KG PLATE SUSPENDED CLEANLY ABOVE THE TREASURE SEABED!
    this.mobileDepthShift = this.isMobile ? -3.4 : 0;
    this.bottomPlatePivot = new THREE.Group();
    this.bottomPlatePivot.position.set(0, -13.15 + this.mobileDepthShift, -0.35);
    this.bottomPlatePivot.add(createVerticalRustyPlate(rustyTex, 0.96));
    this.bottomPlatePivot.add(buildPlateWrapChains(linkGeo, chainMat, true, 0.96));
    this.sculptureGroup.add(this.bottomPlatePivot);

    // 3. TWO LONG CHAOTIC INTERTWINED SWAYING UNDERWATER CHAINS (TOP PLATE -> BOTTOM PLATE!)
    this.linksPerChain = this.isMobile ? 36 : 66;
    this.chainCount = 2;
    this._lastChainUpdate = -10;
    this.hangingChainsMesh = new THREE.InstancedMesh(linkGeo, chainMat, this.linksPerChain * this.chainCount);
    this.hangingChainsMesh.frustumCulled = false;
    this.sculptureGroup.add(this.hangingChainsMesh);

    this._chainDummy = new THREE.Object3D();
    this._tmpP0 = new THREE.Vector3();
    this._tmpP1 = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
    this._tmpQ = new THREE.Quaternion();
    this._tmpTwist = new THREE.Quaternion();
    this._upVec = new THREE.Vector3(0, 1, 0);

    // 4. SUNKEN TREASURE SEABED MADE OF GOLD COINS + HALF-BURIED RUSTY PLATES + LOOSE IRON CHAINS!
    const evalSeabedHeight = (fx, fz) => {
      const r = Math.hypot(fx, fz);
      const ridge =
        Math.sin(fx * 0.48) * Math.cos(fz * 0.44) * 0.58 +
        Math.sin(fx * 1.15 + fz * 0.95) * 0.22;
      // Rich raised coin-treasure mound right under the hanging plate & shark!
      const mound = Math.exp(-r * r * 0.055) * 0.95;
      const rimRise = Math.min(2.2, Math.pow(r * 0.075, 1.75));
      return ridge + mound + rimRise;
    };

    const floorSegs = this.isMobile ? 36 : 68;
    const floorGeo = new THREE.PlaneGeometry(40, 40, floorSegs, floorSegs);
    floorGeo.rotateX(-Math.PI / 2);
    const fPos = floorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fz = fPos.getZ(i);
      fPos.setY(i, evalSeabedHeight(fx, fz));
    }
    floorGeo.computeVertexNormals();

    this.seabedMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(mat3(modelMatrix) * normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec3 vNormal;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        // Organic jittered multi-layer scattered coin mosaic (zero regular polka-dot grid!)
        float coinLayer(vec2 p, float scale, out float hOut) {
          vec2 g = p * scale;
          vec2 id = floor(g);
          vec2 f = fract(g);
          float best = 0.0;
          hOut = 0.0;
          for (int y = -1; y <= 1; y++) {
            for (int x = -1; x <= 1; x++) {
              vec2 nb = id + vec2(float(x), float(y));
              vec2 rnd = vec2(hash2(nb), hash2(nb + vec2(37.2, 17.9)));
              vec2 center = vec2(float(x), float(y)) + 0.15 + rnd * 0.70;
              float d = length(f - center);
              float rad = 0.24 + hash2(nb + 5.1) * 0.16;
              float disc = smoothstep(rad, rad - 0.06, d);
              if (disc > best) {
                best = disc;
                hOut = hash2(nb + 91.7);
              }
            }
          }
          return best;
        }

        void main() {
          float r = length(vWorldPos.xz);
          vec3 N = normalize(vNormal);
          float lit = max(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0);

          float h1, h2;
          float c1 = coinLayer(vWorldPos.xz, 3.6, h1);
          float c2 = coinLayer(vWorldPos.xz + vec2(4.7, 9.3), 6.2, h2);
          float coinMask = max(c1, c2 * 0.72);
          float h = c1 > c2 * 0.72 ? h1 : h2;

          float glint = pow(sin(h * 31.0 + uTime * 2.1) * 0.5 + 0.5, 5.0) * coinMask;
          float caustic = sin(vWorldPos.x * 1.9 + uTime * 0.8) * cos(vWorldPos.z * 1.7 - uTime * 0.65);
          caustic = pow(caustic * 0.5 + 0.5, 3.2) * exp(-r * 0.10);

          float falloff = exp(-r * 0.14);
          vec3 darkGoldSand = vec3(0.028, 0.020, 0.008) * (0.35 + lit * 0.85);
          vec3 coinBed = mix(vec3(0.14, 0.095, 0.02), vec3(0.52, 0.36, 0.08), h) * coinMask * falloff;
          vec3 col = darkGoldSand + coinBed * (0.45 + lit * 0.85) + vec3(1.0, 0.84, 0.38) * glint * falloff * 0.65;
          col += vec3(0.08, 0.32, 0.48) * caustic * 0.36;

          float alpha = smoothstep(15.5, 3.5, r);
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const seabedY = -19.25 + this.mobileDepthShift;
    const seabedGroup = new THREE.Group();
    seabedGroup.position.set(0, seabedY, -0.35);
    this.seabedGroup = seabedGroup;
    this.sculptureGroup.add(seabedGroup);

    const seabed = new THREE.Mesh(floorGeo, this.seabedMat);
    seabedGroup.add(seabed);

    // 4B. THOUSANDS OF 3D GLEAMING GOLD COINS PILED ACROSS THE SEABED (1 single GPU InstancedMesh!)
    const coinCount = this.isMobile ? 540 : 1600;
    const coinRand = mulberry32(77720);
    const coinGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.028, this.isMobile ? 10 : 12);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xe6b438,
      metalness: 0.92,
      roughness: 0.24,
      emissive: 0x3a2404,
      emissiveIntensity: 0.32,
    });
    const coinsMesh = new THREE.InstancedMesh(coinGeo, coinMat, coinCount);
    const cDummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();

    for (let i = 0; i < coinCount; i++) {
      const r = Math.pow(coinRand(), 0.72) * 8.4;
      const ang = coinRand() * Math.PI * 2;
      const cx = Math.cos(ang) * r;
      const cz = Math.sin(ang) * r;
      const cy = evalSeabedHeight(cx, cz) + 0.02 + coinRand() * 0.11;

      cDummy.position.set(cx, cy, cz);
      cDummy.rotation.set(
        (coinRand() - 0.5) * 0.85,
        coinRand() * Math.PI * 2,
        (coinRand() - 0.5) * 0.85
      );
      const s = 0.78 + coinRand() * 0.58;
      cDummy.scale.set(s, s, s);
      cDummy.updateMatrix();
      coinsMesh.setMatrixAt(i, cDummy.matrix);

      tmpCol.setHSL(0.11 + (coinRand() - 0.5) * 0.028, 0.78 + coinRand() * 0.16, 0.46 + coinRand() * 0.18);
      coinsMesh.setColorAt(i, tmpCol);
    }
    coinsMesh.instanceMatrix.needsUpdate = true;
    if (coinsMesh.instanceColor) coinsMesh.instanceColor.needsUpdate = true;
    seabedGroup.add(coinsMesh);

    // 4C. VARIED GYM PLATES (25 KG, 20 KG, 15 KG, 10 KG, 5 KG) IN DIFFERENT NATURAL POSES ON THE COINS!
    const tex25 = createRustyPlateTextures('25 KG', 'heavyRust', 55101, plateTexSize);
    const tex15 = createRustyPlateTextures('15 KG', 'darkIron', 66202, plateTexSize);
    const tex10 = createRustyPlateTextures('10 KG', 'bronze', 77303, plateTexSize);
    const tex05 = createRustyPlateTextures('5 KG', 'darkIron', 88404, plateTexSize);

    const sunkenPlates = [
      { tex: tex25, rim: 0x6b321b, x: -4.8, z: -1.6, yOff: 0.24, rx: 0.34, ry: 0.65, rz: 0.28, s: 0.90 },
      { tex: tex15, rim: 0x383e47, x: -2.4, z: 3.4, yOff: 0.06, rx: 0.58, ry: 0.28, rz: -0.22, s: 0.68 },
      { tex: rustyTex, rim: 0x5c4132, x: 3.6, z: 1.6, yOff: 0.12, rx: 1.52, ry: -0.40, rz: 0.12, s: 0.80 },
      { tex: tex10, rim: 0x3b4d3f, x: 1.5, z: 3.8, yOff: 0.14, rx: 1.36, ry: -0.78, rz: -0.26, s: 0.56 },
      { tex: tex15, rim: 0x383e47, x: -2.2, z: -3.2, yOff: 0.18, rx: -0.45, ry: 0.95, rz: 0.22, s: 0.76 },
      { tex: tex25, rim: 0x6b321b, x: 2.9, z: -2.7, yOff: 0.16, rx: 0.52, ry: -0.58, rz: -0.30, s: 0.88 },
      { tex: tex05, rim: 0x444b55, x: -0.7, z: 4.1, yOff: 0.07, rx: 1.44, ry: 0.80, rz: 0.16, s: 0.46 },
    ];
    sunkenPlates.forEach((sp) => {
      const p = createVerticalRustyPlate(sp.tex, sp.s, sp.rim);
      const py = evalSeabedHeight(sp.x, sp.z) + sp.yOff;
      p.position.set(sp.x, py, sp.z);
      p.rotation.set(sp.rx, sp.ry, sp.rz);
      seabedGroup.add(p);
    });

    // 4E. MJÖLNIR (THOR'S HAMMER) ON A DARK MOUND ON THE LEFT WITH PROGRESSIVE TOP-TO-BOTTOM LIGHTNING!
    this._evalSeabedHeight = evalSeabedHeight;
    this.mjolnirGroup = createMjolnirWithMound(this.isMobile);
    this._positionMjolnirForViewport();
    seabedGroup.add(this.mjolnirGroup);

    // 4F. WEATHERED RUSTY IRON MAN MASK HALF-BURIED IN THE CENTER GOLD COINS (EXACT SKETCH SPOT!)
    this.ironManMask = createRustyIronManMask(this.isMobile);
    const imX = 0.85;
    const imZ = 1.15;
    const imY = evalSeabedHeight(imX, imZ) + 0.56;
    this.ironManMask.position.set(imX, imY, imZ);
    // Resting tilted back in the gold coins looking right up at the viewer!
    this.ironManMask.rotation.set(-0.34, 0.62, -0.15);
    this.ironManMask.scale.setScalar(1.26);
    seabedGroup.add(this.ironManMask);

    // 4G. 7 HEAVY CAST-IRON HEX GYM DUMBBELLS (SHARED GEOMETRY = LIGHTWEIGHT!)
    const dbShared = createDumbbellSharedAssets(rustyTex);
    const dumbbellPlacements = [
      { x: -0.65, z: 2.35, yOff: 0.28, rx: 0.12, ry: 0.48, rz: 0.14, s: 1.08, rusty: false },
      { x: 2.35, z: 2.25, yOff: 0.30, rx: -0.16, ry: -0.68, rz: -0.18, s: 1.16, rusty: true },
      { x: 2.15, z: 0.25, yOff: 0.32, rx: 0.14, ry: 0.92, rz: -0.16, s: 1.14, rusty: false },
      { x: -1.45, z: 0.35, yOff: 0.32, rx: 0.18, ry: 1.12, rz: 0.24, s: 1.02, rusty: false },
      { x: 2.75, z: -0.85, yOff: 0.28, rx: -0.12, ry: 0.25, rz: 0.15, s: 1.18, rusty: true },
      { x: -1.10, z: -1.75, yOff: 0.26, rx: 0.22, ry: -0.82, rz: -0.12, s: 0.96, rusty: false },
      { x: 0.35, z: 2.95, yOff: 0.26, rx: 0.08, ry: 1.42, rz: -0.16, s: 0.92, rusty: true },
    ];
    dumbbellPlacements.forEach((db) => {
      const mesh = createRustyDumbbell(dbShared, db.s, db.rusty);
      const dy = evalSeabedHeight(db.x, db.z) + db.yOff;
      mesh.position.set(db.x, dy, db.z);
      mesh.rotation.set(db.rx, db.ry, db.rz);
      seabedGroup.add(mesh);
    });

    // 4D. 7 HEAVY LOOSE RUSTY CHAINS SNAKING ACROSS THE GOLD COINS & DRAPED OVER THE FALLEN PLATES!
    const looseLinksPerStrand = this.isMobile ? 12 : 22;
    const strandConfigs = [
      { ang: 0.55, r0: 1.1, r1: 6.4, amp: 0.45, freq: 1.9, twist: 0.5 },
      { ang: 1.45, r0: 1.3, r1: 6.8, amp: 0.38, freq: 2.1, twist: -0.4 },
      { ang: 2.35, r0: 1.0, r1: 6.2, amp: 0.50, freq: 1.6, twist: 0.6 },
      { ang: 3.30, r0: 1.4, r1: 6.5, amp: 0.42, freq: 2.0, twist: -0.5 },
      { ang: 4.25, r0: 1.1, r1: 6.6, amp: 0.48, freq: 1.8, twist: 0.4 },
      { ang: 5.15, r0: 1.2, r1: 6.1, amp: 0.36, freq: 2.2, twist: -0.6 },
      { ang: 6.00, r0: 0.9, r1: 5.8, amp: 0.55, freq: 1.7, twist: 0.35 },
    ];
    const looseChainsMesh = new THREE.InstancedMesh(linkGeo, chainMat, looseLinksPerStrand * strandConfigs.length);
    const lDummy = new THREE.Object3D();
    const lP0 = new THREE.Vector3();
    const lP1 = new THREE.Vector3();
    const lDir = new THREE.Vector3();
    const lQ = new THREE.Quaternion();
    const lTwist = new THREE.Quaternion();
    const lUp = new THREE.Vector3(0, 1, 0);
    let lIdx = 0;

    const evalLooseStrand = (cfg, u, out) => {
      const rad = cfg.r0 + u * (cfg.r1 - cfg.r0);
      const theta = cfg.ang + Math.sin(u * Math.PI * cfg.freq) * cfg.amp + u * cfg.twist;
      const lx = Math.cos(theta) * rad;
      const lz = Math.sin(theta) * rad;
      const ly = evalSeabedHeight(lx, lz) + 0.13;
      out.set(lx, ly, lz);
    };

    strandConfigs.forEach((cfg) => {
      for (let i = 0; i < looseLinksPerStrand; i++) {
        const u = i / (looseLinksPerStrand - 1);
        const uNext = Math.min(1, u + 0.025);
        evalLooseStrand(cfg, u, lP0);
        evalLooseStrand(cfg, uNext, lP1);
        lDir.subVectors(lP1, lP0).normalize();
        lDummy.position.copy(lP0);
        lQ.setFromUnitVectors(lUp, lDir);
        lTwist.setFromAxisAngle(lUp, i % 2 === 0 ? 0.18 : Math.PI / 2 + 0.18);
        lDummy.quaternion.copy(lQ).multiply(lTwist);
        lDummy.scale.setScalar(0.98);
        lDummy.updateMatrix();
        looseChainsMesh.setMatrixAt(lIdx++, lDummy.matrix);
      }
    });
    looseChainsMesh.instanceMatrix.needsUpdate = true;
    seabedGroup.add(looseChainsMesh);
  }

  // Live underwater swaying chains with REAL pairwise collision separation & coiling (ZERO self-intersection!)
  _updateUnderwaterChains(t) {
    const yStart = this.topPlatePivot.position.y - 2.38;
    const yEnd = this.bottomPlatePivot.position.y + 2.28;
    const span = yStart - yEnd;
    const dummy = this._chainDummy;
    const up = this._upVec;
    const n = this.linksPerChain;

    if (!this._chainPts0 || this._chainPts0.length !== n) {
      this._chainPts0 = Array.from({ length: n }, () => new THREE.Vector3());
      this._chainPts1 = Array.from({ length: n }, () => new THREE.Vector3());
    }
    const pts0 = this._chainPts0;
    const pts1 = this._chainPts1;

    // 1. Evaluate both chains around a shared underwater current spine + independent sway & double-helix twist
    //    Then enforce HARD pairwise collision separation so links collide, bounce & wrap instead of ever clipping!
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const y = yStart - u * span;
      const env = Math.sin(u * Math.PI);
      const envSmooth = Math.min(1, Math.pow(env, 0.55));

      // Shared ocean-current drift carrying both chains smoothly together
      const spineX =
        Math.sin(t * 0.72 - u * 4.4) * 0.42 * env +
        Math.cos(t * 0.41 - u * 7.8) * 0.16 * env +
        this.pointerNorm.x * 0.30 * env;
      const spineZ =
        Math.cos(t * 0.60 - u * 3.9) * 0.34 * env +
        Math.sin(t * 0.48 - u * 7.1) * 0.14 * env -
        0.35;

      // Living twisted double-helix angle + per-chain sway that tries to bring them into gentle contact
      const helixAng = u * Math.PI * 4.2 + Math.sin(t * 0.36 + u * 2.8) * 0.58 + t * 0.14;
      const baseR = (0.05 + 0.34 * envSmooth) * (1.0 + 0.24 * Math.sin(t * 0.85 - u * 6.2));

      // Independent organic turbulence on each strand (will trigger physical rebound on contact!)
      const sway0X = Math.sin(t * 1.05 - u * 6.8) * 0.18 * env;
      const sway0Z = Math.cos(t * 0.92 - u * 5.9) * 0.16 * env;
      const sway1X = Math.cos(t * 0.98 - u * 6.1 + 1.4) * 0.18 * env;
      const sway1Z = Math.sin(t * 0.88 - u * 5.4 + 2.1) * 0.16 * env;

      let x0 = spineX + Math.cos(helixAng) * baseR + sway0X;
      let z0 = spineZ + Math.sin(helixAng) * baseR + sway0Z;
      let x1 = spineX - Math.cos(helixAng) * baseR + sway1X;
      let z1 = spineZ - Math.sin(helixAng) * baseR + sway1Z;

      // Hard physical collision guard: each link outer radius is ~0.21, so min center distance = 0.48 along body!
      const minSep = 0.08 + 0.44 * envSmooth;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const dist = Math.hypot(dx, dz);

      if (dist < minSep) {
        const nx = dist > 1e-4 ? dx / dist : Math.cos(helixAng);
        const nz = dist > 1e-4 ? dz / dist : Math.sin(helixAng);
        const overlap = minSep - dist;
        // Symmetrical normal push-apart + subtle tangential roll so colliding chains coil smoothly around each other!
        const push = overlap * 0.54;
        const roll = overlap * 0.22;
        x0 -= nx * push - nz * roll;
        z0 -= nz * push + nx * roll;
        x1 += nx * push - nz * roll;
        z1 += nz * push + nx * roll;
      }

      pts0[i].set(x0, y, z0);
      pts1[i].set(x1, y, z1);
    }

    // 2. Place instanced chain links cleanly along each collision-free 3D curve
    let idx = 0;
    const chains = [pts0, pts1];
    for (let c = 0; c < this.chainCount; c++) {
      const pts = chains[c];
      for (let i = 0; i < n; i++) {
        const pCurr = pts[i];
        const pPrev = pts[Math.max(0, i - 1)];
        const pNext = pts[Math.min(n - 1, i + 1)];
        this._tmpDir.subVectors(pPrev, pNext);
        if (this._tmpDir.lengthSq() < 1e-6) this._tmpDir.set(0, 1, 0);
        else this._tmpDir.normalize();

        dummy.position.copy(pCurr);
        this._tmpQ.setFromUnitVectors(up, this._tmpDir);

        const twistAng = (i % 2 === 0 ? 0 : Math.PI / 2) + Math.sin(t * 0.55 + i * 0.28 + c) * 0.24;
        this._tmpTwist.setFromAxisAngle(up, twistAng);
        dummy.quaternion.copy(this._tmpQ).multiply(this._tmpTwist);

        const s = 1.12 + Math.sin(i * 0.65 + c) * 0.05;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        this.hangingChainsMesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    this.hangingChainsMesh.instanceMatrix.needsUpdate = true;
  }

  // Multicolored glowing bokeh particles swirling densely around the chains (1300 on PC, 280 on Mobile for crisp 60fps!)
  _buildColoredBokehParticles() {
    const count = this.isMobile ? 280 : 1300;
    const rand = mulberry32(99042);

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = [
      new THREE.Color('#ff459e'), // magenta / rose
      new THREE.Color('#a855ff'), // deep electric violet
      new THREE.Color('#3ad8ff'), // underwater cyan
      new THREE.Color('#ff9632'), // rust amber / gold
      new THREE.Color('#ff3442'), // coral crimson
      new THREE.Color('#cfe8ff'), // bioluminescent white-blue
    ];

    for (let i = 0; i < count; i++) {
      const tight = rand() < 0.78;
      const r = tight ? 0.35 + Math.pow(rand(), 1.35) * 2.25 : 2.3 + rand() * 6.2;
      const ang = rand() * Math.PI * 2;
      const y = 7.2 - rand() * (this.isMobile ? 28.0 : 24.5); // spans top rusty plate (+7) all the way down to seabed!

      positions[i * 3] = Math.cos(ang) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(ang) * r - 0.35;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = tight ? 5.2 + Math.pow(rand(), 1.85) * 21.0 : 2.8 + rand() * 8.5;
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.bokehMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        attribute vec3 color;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          vec3 pos = position;
          float swirl = uTime * 0.26 + aPhase;
          pos.x += sin(swirl + pos.y * 0.42) * 0.24;
          pos.z += cos(swirl * 0.88 + pos.y * 0.38) * 0.24;
          pos.y += sin(uTime * 0.45 + aPhase) * 0.18;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          float dist = max(-mvPos.z, 1.2);
          gl_PointSize = aSize * uPixelRatio * (6.4 / dist);
          vAlpha = smoothstep(24.0, 4.5, dist) * (0.46 + 0.34 * sin(uTime * 1.3 + aPhase));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.12, d);
          float ring = smoothstep(0.5, 0.38, d) * smoothstep(0.24, 0.42, d) * 0.45;
          gl_FragColor = vec4(vColor, (core * 0.85 + ring) * vAlpha);
        }
      `,
    });

    this.bokehPoints = new THREE.Points(geo, this.bokehMat);
    this.bokehPoints.frustumCulled = false;
    this.scene.add(this.bokehPoints);
  }

  _getHelixAngle(indexFloat, abyssExtra = 0) {
    if (this.isMobile) {
      // Mobile: spacious vertical cascade with gentle rightward step (+16° per card) ending cleanly at seabed angle (+0.617 rad)!
      const step = 0.28;
      const start = 0.617 - (HUB_CHAPTERS.length - 1) * step;
      return start + indexFloat * step;
    }
    // Desktop PC: full 360° spiral around the chains across 6 cards (ends cleanly facing the seabed!)
    return indexFloat * 1.296 + abyssExtra * 0.42;
  }

  _getCardVerticalMetrics() {
    return this.isMobile
      ? { topY: 3.8, stepY: 3.15, bottomShift: -1.6 }
      : { topY: 3.6, stepY: 2.82, bottomShift: 0 };
  }

  _layoutGlassCards() {
    const orbitRadius = 4.15;
    const { topY, stepY, bottomShift } = this._getCardVerticalMetrics();
    this.mobileDepthShift = bottomShift;
    if (this.seabedGroup) this.seabedGroup.position.y = -19.25 + bottomShift;
    this.cardMeshes.forEach((mesh, i) => {
      const angle = this._getHelixAngle(i, 0);
      const y = topY - i * stepY;
      const x = Math.sin(angle) * orbitRadius;
      const z = Math.cos(angle) * orbitRadius - 0.35;
      mesh.userData.basePos.set(x, y, z);
      mesh.userData.baseAngle = angle;
      mesh.position.set(x, y, z);
      mesh.rotation.y = angle;
    });
  }

  // 7 FIXED-SPACE 3D Rounded Scratched-Glass Slabs further out from chains (orbitRadius = 4.15!)
  _buildGlassCards() {
    this.cardsGroup = new THREE.Group();
    this.scene.add(this.cardsGroup);

    const cardW = 3.25;
    const cardH = 2.02;
    const cardRadius = 0.16;
    const cardDepth = 0.145;
    const slabGeo = createRoundedGlassSlabGeometry(cardW, cardH, cardRadius, cardDepth);
    const scratchTex = createGlassScratchTexture();

    // Wider separation from the chains & generous vertical spacing (extra airy on Mobile!)
    const orbitRadius = 4.15;
    const { topY, stepY } = this._getCardVerticalMetrics();

    HUB_CHAPTERS.forEach((chapter, i) => {
      const angle = this._getHelixAngle(i, 0);
      const y = topY - i * stepY;
      const x = Math.sin(angle) * orbitRadius;
      const z = Math.cos(angle) * orbitRadius - 0.35;

      const mediaTex = buildGlassCardMediaTexture(chapter, null);
      const glassMat = createGlassCardMaterial(this.bgRT.texture, mediaTex, scratchTex, chapter.accent);

      const mesh = new THREE.Mesh(slabGeo, glassMat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = angle;
      mesh.userData = {
        chapter,
        index: i,
        basePos: new THREE.Vector3(x, y, z),
        baseAngle: angle,
        hoverLerp: 0,
      };

      this.cardsGroup.add(mesh);
      this.cardMeshes.push(mesh);

      if (chapter.image) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const upgraded = buildGlassCardMediaTexture(chapter, img);
          const old = glassMat.uniforms.uMediaTex.value;
          glassMat.uniforms.uMediaTex.value = upgraded;
          if (old) old.dispose();
        };
        img.src = chapter.image;
      }
    });
  }

  _spawnRipple(u, v, strength = 1.0) {
    const now = performance.now();
    if (now - this.lastRippleTime < 44) return;
    this.lastRippleTime = now;
    const slot = this.rippleSlots[this.rippleCursor];
    slot.x = u;
    slot.y = v;
    slot.age = 0.01;
    slot.strength = strength;
    this.rippleCursor = (this.rippleCursor + 1) % this.rippleSlots.length;
  }

  _setPointerFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const u = (e.clientX - rect.left) / rect.width;
    const v = 1.0 - (e.clientY - rect.top) / rect.height;
    this.pointerUV.set(u, v);
    this.pointer.set(u * 2 - 1, v * 2 - 1);
    this.pointerNorm.x = u * 2 - 1;
    this.pointerNorm.y = v * 2 - 1;
  }

  _bindEvents() {
    const el = this.canvas;

    el.addEventListener('pointerdown', (e) => {
      if (this.paused || this.enteringCardMesh) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this._setPointerFromEvent(e);
      if (!this.isMobile) {
        this._spawnRipple(this.pointerUV.x, this.pointerUV.y, 1.05);
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.paused) return;
      this._setPointerFromEvent(e);

      if (!this.isMobile) {
        const moveDist = this.pointerUV.distanceTo(this.lastPointerUV);
        if (moveDist > 0.009 && this.pointerUV.x >= 0 && this.pointerUV.x <= 1 && this.pointerUV.y >= 0 && this.pointerUV.y <= 1) {
          this._spawnRipple(this.pointerUV.x, this.pointerUV.y, Math.min(1.0, moveDist * 14.0));
          this.lastPointerUV.copy(this.pointerUV);
        }
      }

      if (this.isDragging) {
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - (this.dragStartY ?? e.clientY);
        const threshold = e.pointerType === 'touch' ? 14 : 6;
        if (Math.hypot(dx, dy) > threshold) this.dragMoved = true;

        // Desktop PC: free 360 spin around chains!
        // Mobile phone: NO sideways spin around chains — swiping always tracks along the glass cards!
        if (!this.isMobile && e.pointerType !== 'touch') {
          this.targetDragYaw += dx * 0.0042;
          this.dragStartX = e.clientX;
        }
      }
    });

    // Mobile directional swipe along the glass cards (Mark's exact red/green vector diagram!):
    // RED   (UP / LEFT / UP-LEFT):     -(dx + dy) > 0 -> scroll DOWN along cards (01 -> 02 -> ...)
    // GREEN (DOWN / RIGHT / DOWN-RIGHT): -(dx + dy) < 0 -> scroll UP along cards (... -> 02 -> 01)
    let mTouchLastX = 0;
    let mTouchLastY = 0;
    let mTouchStartX = 0;
    let mTouchStartY = 0;
    let mTouchAxis = null; // 'h' | 'v'
    let mHorizVel = 0;
    let mInertiaRaf = null;

    const stopMobileInertia = () => {
      if (mInertiaRaf) {
        cancelAnimationFrame(mInertiaRaf);
        mInertiaRaf = null;
      }
      mHorizVel = 0;
    };

    el.addEventListener(
      'touchstart',
      (e) => {
        if (!this.isMobile || this.paused || !e.touches.length) return;
        stopMobileInertia();
        const t = e.touches[0];
        mTouchStartX = mTouchLastX = t.clientX;
        mTouchStartY = mTouchLastY = t.clientY;
        mTouchAxis = null;
      },
      { passive: true }
    );

    el.addEventListener(
      'touchmove',
      (e) => {
        if (!this.isMobile || this.paused || !e.touches.length) return;
        const t = e.touches[0];
        const totalDx = t.clientX - mTouchStartX;
        const totalDy = t.clientY - mTouchStartY;

        if (!mTouchAxis && Math.hypot(totalDx, totalDy) > 8) {
          // If gesture has a clear horizontal component (left/right or diagonal), drive card scroll along -(dx + dy)!
          // Pure vertical swipe uses buttery native iOS scrolling directly!
          mTouchAxis = Math.abs(totalDx) > Math.abs(totalDy) * 0.72 ? 'h' : 'v';
        }

        if (mTouchAxis === 'h') {
          if (e.cancelable) e.preventDefault();
          const stepDx = t.clientX - mTouchLastX;
          const stepDy = t.clientY - mTouchLastY;
          // Exact Mark vector: LEFT (-x) & UP (-y) advance forward (+scrollY); RIGHT (+x) & DOWN (+y) go backward (-scrollY)!
          const deltaScroll = -(stepDx + stepDy * 0.85) * 1.45;
          window.scrollBy(0, deltaScroll);
          mHorizVel = deltaScroll;
        }

        mTouchLastX = t.clientX;
        mTouchLastY = t.clientY;
      },
      { passive: false }
    );

    el.addEventListener(
      'touchend',
      () => {
        if (!this.isMobile || mTouchAxis !== 'h') return;
        mTouchAxis = null;
        if (Math.abs(mHorizVel) > 1.5) {
          const glide = () => {
            if (Math.abs(mHorizVel) < 0.4 || this.paused) {
              mInertiaRaf = null;
              return;
            }
            window.scrollBy(0, mHorizVel);
            mHorizVel *= 0.91;
            mInertiaRaf = requestAnimationFrame(glide);
          };
          mInertiaRaf = requestAnimationFrame(glide);
        }
      },
      { passive: true }
    );

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.dragMoved && !this.paused && !this.enteringCardMesh) {
        this._setPointerFromEvent(e);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.cardMeshes, false);
        if (hits.length > 0) {
          this.triggerSlowCardPullIn(hits[0].object.userData.chapter.id);
        }
      }
    });

    el.addEventListener('pointerleave', () => {
      this.pointer.set(99, 99);
      this._updateHover(null);
    });

    window.addEventListener('resize', () => this.resize());
  }

  // Slow, hypnotic 680ms camera pull-in directly into the clicked glass card!
  triggerSlowCardPullIn(chapterId) {
    const mesh = this.cardMeshes.find((m) => m.userData.chapter.id === chapterId);
    if (!mesh) {
      this.onSelectChapter(chapterId);
      return;
    }
    this.enteringCardMesh = mesh;
    this.targetEnterLerp = 1.0;

    setTimeout(() => {
      this.onSelectChapter(chapterId);
    }, 640);
  }

  releaseCardPullIn() {
    this.targetEnterLerp = 0.0;
    setTimeout(() => {
      if (this.targetEnterLerp === 0.0) {
        this.enteringCardMesh = null;
      }
    }, 520);
  }

  // Sync 3D camera target & scroll depth immediately when switching chapters via NEXT/PREV inside modal!
  snapToChapter(chapterId) {
    const frac = this.getScrollFractionForChapter(chapterId);
    this.setScrollProgress(frac);
    const mesh = this.cardMeshes.find((m) => m.userData.chapter.id === chapterId);
    if (mesh) {
      this.enteringCardMesh = mesh;
      this.targetEnterLerp = 1.0;
    }
  }

  _updateHover(id) {
    if (this.hoveredId === id) return;
    this.hoveredId = id;
    this.canvas.style.cursor = id ? 'pointer' : this.isDragging ? 'grabbing' : 'grab';
    this.onHoverChange(id);
  }

  setScrollProgress(p) {
    this.scrollProgress = THREE.MathUtils.clamp(p, 0, 1);
    // Cards occupy 0..0.86 of scroll; final 0.86..1.0 descends to the Abyssal Seabed & Bottom Rusty Plate!
    const cardNorm = THREE.MathUtils.clamp(this.scrollProgress / 0.86, 0, 1);
    const idx = Math.round(cardNorm * (HUB_CHAPTERS.length - 1));
    const active = HUB_CHAPTERS[idx]?.id;
    if (active && active !== this.activeCardId) {
      this.activeCardId = active;
      this.onActiveChange(active);
    }
  }

  getScrollFractionForChapter(chapterId) {
    const idx = HUB_CHAPTERS.findIndex((c) => c.id === chapterId);
    if (idx <= 0) return 0;
    return (idx / (HUB_CHAPTERS.length - 1)) * 0.86;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) this.needsRender = true;
  }

  setInView(inView) {
    this.inView = Boolean(inView);
    if (this.inView) this.needsRender = true;
  }

  _positionMjolnirForViewport() {
    if (!this.mjolnirGroup || !this._evalSeabedHeight) return;
    // On portrait mobile (390px), pull Mjölnir + storm cloud cleanly inside the vertical frame!
    const mjX = this.isMobile ? -2.05 : -3.15;
    const mjZ = this.isMobile ? 0.68 : 1.25;
    const mjY = this._evalSeabedHeight(mjX, mjZ) - 0.12;
    this.mjolnirGroup.position.set(mjX, mjY, mjZ);
    this.mjolnirGroup.rotation.y = this.isMobile ? 0.72 : 0.88;
    this.mjolnirGroup.scale.setScalar(this.isMobile ? 0.94 : 1.06);
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (!w || !h) return;
    // Only ignore small mobile address-bar height changes (<160px) AFTER a valid full-screen height (>400px) is already set!
    if (
      w < 768 &&
      this._lastResizeW &&
      this._lastResizeH > 400 &&
      Math.abs(w - this._lastResizeW) < 2 &&
      Math.abs(h - this._lastResizeH) < 160
    ) {
      return;
    }
    this._lastResizeW = w;
    this._lastResizeH = h;
    this.isMobile = w < 768;
    this._positionMjolnirForViewport();
    this._layoutGlassCards();
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);

    const rtW = Math.max(2, Math.floor(w * this.dpr));
    const rtH = Math.max(2, Math.floor(h * this.dpr));
    const bgScale = this.isMobile ? 0.38 : 1.0;
    this.bgRT.setSize(Math.max(2, Math.floor(rtW * bgScale)), Math.max(2, Math.floor(rtH * bgScale)));
    this.sceneRT.setSize(rtW, rtH);

    this.camera.aspect = w / h;
    this.camera.fov = w < 768 ? 50 : w < 860 ? 50 : 40;
    this.camera.updateProjectionMatrix();
    this.renderer.toneMappingExposure = this.isMobile ? 1.14 : 1.12;

    this.cardMeshes.forEach((m) => {
      m.material.uniforms.uResolution.value.set(rtW, rtH);
    });
    this.postMat.uniforms.uAspect.value = w / h;
    this.needsRender = true;
  }

  _render() {
    this.timer.update();
    // Save 100% GPU when paused (inside chapter modal!) or when user is scrolled up at Hero!
    if ((this.paused || !this.inView) && !this.needsRender) return;
    this.needsRender = false;
    const dt = Math.min(this.timer.getDelta(), 0.05);
    const t = this.timer.getElapsed();

    const depth = this.scrollProgress; // 0 = near top, 1 = deepest dark ocean floor!

    // 1. Floating top & bottom rusty 20 KG plates + aggressive depth culling on Mobile (75% fewer draw calls while scrolling!)
    if (this.topPlatePivot) {
      this.topPlatePivot.visible = !this.isMobile || depth < 0.44;
      if (this.topPlatePivot.visible) {
        const topBaseYaw = this.isMobile ? this._getHelixAngle(0, 0) : 0;
        this.topPlatePivot.position.y = 5.2 + Math.sin(t * 0.85) * 0.16;
        this.topPlatePivot.rotation.y = topBaseYaw + Math.sin(t * 0.38) * 0.25 + this.pointerNorm.x * 0.12;
        this.topPlatePivot.rotation.z = Math.cos(t * 0.62) * 0.06;
      }
    }

    if (this.bottomPlatePivot) {
      this.bottomPlatePivot.visible = !this.isMobile || depth > 0.44;
      if (this.bottomPlatePivot.visible) {
        this.bottomPlatePivot.position.y = -13.15 + this.mobileDepthShift + Math.cos(t * 0.75) * 0.14;
        this.bottomPlatePivot.rotation.y = 0.72 - Math.sin(t * 0.34) * 0.22 - this.pointerNorm.x * 0.12;
        this.bottomPlatePivot.rotation.z = Math.sin(t * 0.55) * 0.05;
      }
    }

    if (this.seabedGroup) {
      this.seabedGroup.visible = !this.isMobile || depth > 0.54;
    }

    // Only animate bottom-seabed lightning & Iron Man eye flicker when near the seabed (saves CPU while browsing cards!)
    let lightningFlash = 0.0;
    if (depth > 0.72) {
      if (this.mjolnirGroup?.userData?.updateLightning) {
        lightningFlash = this.mjolnirGroup.userData.updateLightning(t);
      }
      if (this.ironManMask?.userData) {
        const { leftEyeMat, rightEyeMat } = this.ironManMask.userData;
        leftEyeMat.emissiveIntensity = 2.4 + Math.sin(t * 2.2) * 0.25;
        const flicker = Math.sin(t * 17.0) * Math.sin(t * 29.0);
        rightEyeMat.emissiveIntensity = flicker > 0.42 ? 0.22 : 2.1 + Math.sin(t * 4.5) * 0.28;
      }
    }

    // 2. Live chaotic intertwined swaying chains (on Mobile: update matrices at steady ~30Hz to cut CPU/GPU upload in half!)
    if (!this.isMobile || t - this._lastChainUpdate >= 0.032) {
      this._lastChainUpdate = t;
      this._updateUnderwaterChains(t);
    }

    // 3. Camera descends smoothly DOWN from Top Plate (0) -> 7 Fixed Cards (0..0.86) -> Abyssal Treasure Seabed (0.86..1.0)
    const maxIdx = HUB_CHAPTERS.length - 1;
    const cardFloat = THREE.MathUtils.clamp(depth / 0.86, 0, 1) * maxIdx;
    const abyssExtra = Math.max(0, (depth - 0.86) / 0.14); // 0 -> 1 over the final treasure seabed dive!

    const { topY, stepY } = this._getCardVerticalMetrics();
    const targetHelixAngle = this._getHelixAngle(cardFloat, abyssExtra);
    const targetFocusY = topY - cardFloat * stepY - abyssExtra * 4.25;

    if (!this.isDragging || this.isMobile) {
      this.targetDragYaw = this.isMobile ? 0 : THREE.MathUtils.damp(this.targetDragYaw, 0, 2.0, dt);
    }
    this.dragYaw = this.isMobile ? 0 : THREE.MathUtils.damp(this.dragYaw, this.targetDragYaw, 6.0, dt);

    // On mobile: close & bold on glass cards (11.8), then smoothly widen out (+2.4) at seabed so Mjölnir + Iron Man + dumbbells all fit!
    const camAngle = targetHelixAngle + this.dragYaw + (this.isMobile ? 0 : this.pointerNorm.x * 0.14);
    const baseOrbitDist = window.innerWidth < 768 ? 11.8 : window.innerWidth < 860 ? 11.6 : 10.6;
    const orbitDist = baseOrbitDist + abyssExtra * (this.isMobile ? 2.45 : 0.75);

    const baseCamPos = new THREE.Vector3(
      Math.sin(camAngle) * orbitDist,
      targetFocusY + 0.45 + (this.isMobile ? 0 : this.pointerNorm.y * 0.4) - abyssExtra * 0.1,
      Math.cos(camAngle) * orbitDist - 0.35
    );
    const baseLookAt = new THREE.Vector3(0, targetFocusY - 0.1 - abyssExtra * 0.65, -0.35);

    // Slow, weighted pull-in lerp directly toward the clicked glass card!
    this.enterLerp = THREE.MathUtils.damp(this.enterLerp, this.targetEnterLerp, 3.6, dt);

    if (this.enteringCardMesh && this.enterLerp > 0.002) {
      const m = this.enteringCardMesh;
      const a = m.userData.baseAngle;
      // Target point sitting right in front of the glass card face
      const pullPos = m.position
        .clone()
        .add(new THREE.Vector3(Math.sin(a) * 2.35, 0.05, Math.cos(a) * 2.35));
      baseCamPos.lerp(pullPos, this.enterLerp);
      baseLookAt.lerp(m.position, this.enterLerp);
    }

    this.camera.position.lerp(baseCamPos, 1 - Math.exp(-5.5 * dt));
    this.camera.lookAt(baseLookAt);

    // Progressive underwater depth lighting (rich obsidian contrast on BOTH PC and Mobile!)
    const mobLightBoost = this.isMobile ? 1.18 : 1.0;
    this.scene.fog.density = (this.isMobile ? 0.056 : 0.064) + depth * (this.isMobile ? 0.022 : 0.026);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.68, 0.30, depth) * mobLightBoost;
    this.sunShaftLight.intensity = THREE.MathUtils.lerp(2.6, 0.72, depth) * mobLightBoost;

    this.cyanGlow.intensity = THREE.MathUtils.lerp(115, 62, depth) * mobLightBoost;
    this.cyanGlow.position.set(Math.sin(camAngle + 0.8) * 5.6, targetFocusY + 2.8, Math.cos(camAngle + 0.8) * 5.6);

    if (this.violetGlow) {
      this.violetGlow.intensity = THREE.MathUtils.lerp(80, 40, depth);
      this.violetGlow.position.set(Math.sin(camAngle - 1.1) * 5.4, targetFocusY - 1.5, Math.cos(camAngle - 1.1) * 5.4);
    }
    if (this.crimsonGlow) {
      this.crimsonGlow.intensity = THREE.MathUtils.lerp(82, 100, depth);
      this.crimsonGlow.position.set(Math.sin(camAngle + 2.2) * 5.0, targetFocusY - 3.2, Math.cos(camAngle + 2.2) * 5.0);
    }

    if (this.treasureGlow) {
      this.treasureGlow.intensity = THREE.MathUtils.lerp(45, 165, abyssExtra) * mobLightBoost;
      this.treasureGlow.position.set(
        Math.sin(camAngle + 0.4) * 3.4,
        -16.2 + this.mobileDepthShift,
        Math.cos(camAngle + 0.4) * 3.4
      );
    }
    if (this.thorLight) {
      this.thorLight.intensity = (18 + lightningFlash * 260) * THREE.MathUtils.lerp(0.2, 1.0, abyssExtra) * mobLightBoost;
      const mx = this.mjolnirGroup ? this.mjolnirGroup.position.x : -3.15;
      const mz = this.mjolnirGroup ? this.mjolnirGroup.position.z : 1.25;
      this.thorLight.position.set(mx + 0.2, -15.0, mz - 0.2);
    }

    // Update shaders
    this.backdropMat.uniforms.uTime.value = t;
    this.backdropMat.uniforms.uDepth.value = depth;
    this.backdropMat.uniforms.uMouse.value.set(this.pointerNorm.x, this.pointerNorm.y);
    this.backdropMat.uniforms.uDirectSRGB.value = this.isMobile ? 1.0 : 0.0;
    this.bokehMat.uniforms.uTime.value = t;
    this.seabedMat.uniforms.uTime.value = t;

    // 4. Raycast hover on glass cards
    let hitId = null;
    if (!this.paused && !this.isDragging && !this.enteringCardMesh && Math.abs(this.pointer.x) <= 1 && Math.abs(this.pointer.y) <= 1) {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.cardMeshes, false);
      if (hits.length > 0) {
        hitId = hits[0].object.userData.chapter.id;
      }
    }
    this._updateHover(hitId);

    const targetDamp = this.hoveredId || this.paused || this.enteringCardMesh ? 0.12 : 1.0;
    this.rippleDamp = THREE.MathUtils.damp(this.rippleDamp, targetDamp, 6.5, dt);

    // 5. Update glass cards (anchored in fixed 3D space with micro-buoyancy!)
    const rtW = this.sceneRT.width;
    const rtH = this.sceneRT.height;
    this.cardMeshes.forEach((mesh) => {
      const d = mesh.userData;
      const isHovered = d.chapter.id === this.hoveredId;
      const isEntering = this.enteringCardMesh === mesh;
      d.hoverLerp = THREE.MathUtils.damp(d.hoverLerp, isHovered || isEntering ? 1 : 0, 7.5, dt);

      const distFromActive = Math.abs(d.index - cardFloat);
      const focusFactor = THREE.MathUtils.clamp(1.0 - distFromActive * 0.72, 0, 1);

      const lift = d.hoverLerp * 0.28;
      const bob = Math.sin(t * 0.95 + d.index * 1.4) * 0.05;
      mesh.position.set(
        d.basePos.x + Math.sin(d.baseAngle) * lift,
        d.basePos.y + bob,
        d.basePos.z + Math.cos(d.baseAngle) * lift
      );
      mesh.rotation.y = d.baseAngle;
      mesh.rotation.x = Math.cos(t * 0.75 + d.index) * 0.016;
      mesh.scale.setScalar(1.0 + d.hoverLerp * 0.04);

      const u = mesh.material.uniforms;
      u.uTime.value = t;
      u.uHover.value = d.hoverLerp;
      u.uFocus.value = focusFactor;
      u.uDepth.value = depth;
      // On mobile at -42M seabed, cleanly dim & hide upper cards so "07 ОПРОС" never peeks behind MARK BARTOSH!
      const seabedHide = this.isMobile ? THREE.MathUtils.smoothstep(abyssExtra, 0.25, 0.85) : 0.0;
      mesh.visible = seabedHide < 0.96;
      u.uDimOthers.value = isEntering ? 0.0 : Math.max(this.enterLerp, seabedHide);
      u.uMobileBoost.value = this.isMobile ? 1.12 : 1.0;
      u.uSimpleGlass.value = this.isMobile ? 1.0 : 0.0;
      u.uResolution.value.set(rtW, rtH);
    });

    // 6. Update underwater mouse ripples
    const rUniforms = this.postMat.uniforms.uRipples.value;
    for (let i = 0; i < this.rippleSlots.length; i++) {
      const s = this.rippleSlots[i];
      if (s.strength > 0.001) {
        s.age += dt * 1.2;
        if (s.age > 1.8) s.strength = 0;
      }
      rUniforms[i].set(s.x, s.y, s.age, s.strength);
    }
    this.postMat.uniforms.uTime.value = t;
    this.postMat.uniforms.uDepth.value = depth;
    this.postMat.uniforms.uRippleDamp.value = this.rippleDamp;
    this.postMat.uniforms.uZoomWarp.value = this.enterLerp;

    // Render pipeline:
    // - Mobile: TRUE SINGLE-PASS hardware AA render (ZERO mid-frame FBO switches -> zero Apple TBDR tile flushes -> silky smooth!)
    // - Desktop PC: Full 3-pass HalfFloat underwater ripple post-process (100% untouched!)
    if (this.isMobile) {
      this.cardsGroup.visible = true;
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
    } else {
      this.cardsGroup.visible = false;
      this.renderer.setRenderTarget(this.bgRT);
      this.renderer.render(this.scene, this.camera);

      this.cardsGroup.visible = true;
      this.renderer.setRenderTarget(this.sceneRT);
      this.renderer.render(this.scene, this.camera);

      this.renderer.setRenderTarget(null);
      this.renderer.render(this.postScene, this.postCamera);
    }
  }
}
