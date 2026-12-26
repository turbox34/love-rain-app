import * as THREE from '/vendor/three/three.module.min.js';
import { MusicController } from '/js/audio.js';

const params = new URLSearchParams(window.location.search);
const uuid = params.get('uuid');
const demoStyle = params.get('demo');
const musicCtrl = new MusicController();

let animData = null;
let scene, camera, renderer;
let fxCanvas, fxCtx;
let fallingItems = [];
let risingItems = [];
let tunnelRings = [];
let shootingStars = [];
let butterflies = [];
let textMaterials = [];
let galaxyGroup = null;
let orbitRingGroup = null;
let moonGroup = null;
let crystalGroup = null;
let morphSystem = null;
let fwSystem = null;
let bouquetSystem = null;
let softParticleTex = null;
let asciiAtlasTex = null;
let starsPoints = null;
let cleanupScene = null;

const camLookTarget = new THREE.Vector3(0, 0, 0);

// Interactive 3D camera orbit state (matches touch-drag 3D spin in video)
const initialDist = window.innerWidth < 640 ? 22 : 18;
const camState = {
  yaw: 0,
  pitch: 0.08,
  targetYaw: 0,
  targetPitch: 0.08,
  distance: initialDist,
  targetDistance: initialDist,
  dragging: false,
  idleTime: 0
};

// Typewriter state
let typewriterTimer = null;

const DEMO_FALLBACK = {
  uuid: 'demo',
  anim_type: 'love_rain',
  customer_name: 'Dear One',
  brandName: 'LoveCraft',
  texts: ['I Love You', 'Forever Yours', 'Be Mine', 'Soulmate', 'True Love', 'Always & Forever'],
  sequences: ['Every Moment With You', 'Is My Favorite Memory', 'Forever & Always'],
  letter_text: `প্রিয়,\n\nতোমাকে নিয়ে লিখতে গেলে শব্দ যেন কম পড়ে যায়। শুধু এতটুকুই বলতে চাই, তুমি আমার জীবনের খুব মূল্যবান একজন মানুষ। তোমার প্রতি আমার সর্বোচ্চ সম্মান আছে, আর তোমার সাথে কাটানো প্রতিটি মুহূর্ত আমার কাছে অমূল্য।`,
  matrix_word: 'ILOVEYOU',
  images: [],
  falling_images: [],
  youtube_id: '',
  heart_emojis: ['❤️', '💖', '🧡', '❤️‍🔥'],
  color: '#ff4fa3',
  speed: 'normal',
  custom: {
    year: '2027',
    finale_year: '2027',
    firework_year_text: 'HAPPY NEW YEAR',
    orbiting_text: 'I LOVE YOU',
    music_preset: 'romantic_pad'
  }
};

function getSpeedMultiplier(speed) {
  if (speed === 'slow') return 0.62;
  if (speed === 'fast') return 1.55;
  return 1.0;
}

function hexToHsl(hex) {
  const col = new THREE.Color(hex || '#ff4fa3');
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  return hsl;
}

function makeTextTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  let fontSize = 38;
  ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
  while (ctx.measureText(text).width > 450 && fontSize > 16) {
    fontSize -= 2;
    ctx.font = `700 ${fontSize}px Inter, -apple-system, sans-serif`;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // White neon halo (material.color will smoothly tint this in 3D!)
  ctx.shadowColor = 'rgba(255, 255, 255, 0.95)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  ctx.shadowBlur = 5;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function makeEmojiTexture(emoji) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  const rad = ctx.createRadialGradient(64, 64, 6, 64, 64, 56);
  rad.addColorStop(0, 'rgba(255, 110, 175, 0.48)');
  rad.addColorStop(0.55, 'rgba(255, 80, 140, 0.14)');
  rad.addColorStop(1, 'rgba(255, 80, 140, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 128, 128);

  ctx.font = '68px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255, 130, 180, 0.75)';
  ctx.shadowBlur = 10;
  ctx.fillText(emoji, 64, 68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function makeFallbackCardTexture(label, hueA, hueB) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(14, 14, 292, 292, 40);
  ctx.clip();

  const grad = ctx.createLinearGradient(0, 0, 320, 320);
  grad.addColorStop(0, hueA);
  grad.addColorStop(1, hueB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 320, 320);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.font = '100px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💖', 160, 140);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText(label, 160, 232);
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 14, 292, 292, 40);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function loadPhotoCardTexture(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 320;
      const ctx = canvas.getContext('2d');

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(14, 14, 292, 292, 40);
      ctx.clip();

      const scale = Math.max(292 / img.width, 292 / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (320 - w) / 2, (320 - h) / 2, w, h);
      ctx.restore();

      ctx.shadowColor = 'rgba(255, 120, 200, 0.85)';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = 'rgba(255, 220, 245, 0.78)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(14, 14, 292, 292, 40);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      resolve(tex);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function initThreeBase() {
  const canvas = document.getElementById('scene-canvas');
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x06030d, 0.022);

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 150);
  camera.position.set(0, 0, camState.distance);

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

  // Multi-hue cosmic starfield (single draw call)
  const starCount = 520;
  const positions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#f9a8d4'),
    new THREE.Color('#c4b5fd'),
    new THREE.Color('#fde68a'),
    new THREE.Color('#7dd3fc')
  ];
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 70;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    const c = starPalette[i % starPalette.length];
    starColors[i * 3] = c.r;
    starColors[i * 3 + 1] = c.g;
    starColors[i * 3 + 2] = c.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.21,
    vertexColors: true,
    transparent: true,
    opacity: 0.85
  });
  starsPoints = new THREE.Points(starGeo, starMat);
  scene.add(starsPoints);

  // Subtle shooting stars in deep sky
  const shootGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-2.6, 1.3, 0)
  ]);
  const shootMat = new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 2; i++) {
    const line = new THREE.Line(shootGeo, shootMat);
    line.position.set(16 + i * 14, 10 + i * 5, -18 - i * 6);
    scene.add(line);
    shootingStars.push({ line, delay: i * 4.5, timer: i * 2 });
  }

  // Pointer & multi-touch 3D orbit + pinch-to-zoom handlers (PC & mobile)
  const activePointers = new Map();
  let pinchPrevDist = 0;
  let tapStart = null;

  function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  canvas.addEventListener('pointerdown', (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    camState.dragging = activePointers.size > 0;
    if (activePointers.size === 1) {
      tapStart = { x: e.clientX, y: e.clientY, time: performance.now() };
    } else {
      tapStart = null;
    }
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {}
    if (activePointers.size >= 2) {
      pinchPrevDist = getPinchDistance();
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!activePointers.has(e.pointerId)) return;
    const prev = activePointers.get(e.pointerId);
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      camState.targetYaw -= dx * 0.0085;
      camState.targetPitch = Math.max(-0.95, Math.min(0.95, camState.targetPitch + dy * 0.0065));
      camState.idleTime = 0;
    } else if (activePointers.size >= 2) {
      const dist = getPinchDistance();
      if (pinchPrevDist > 0 && dist > 0) {
        const delta = dist - pinchPrevDist;
        camState.targetDistance = Math.max(7, Math.min(34, camState.targetDistance - delta * 0.06));
      }
      pinchPrevDist = dist;
      camState.idleTime = 0;
    }
  });

  function handlePointerEnd(e) {
    if (tapStart && activePointers.size === 1) {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      if (moved < 10 && performance.now() - tapStart.time < 320) {
        spawnTapSparkles(e.clientX, e.clientY);
      }
    }
    tapStart = null;
    activePointers.delete(e.pointerId);
    camState.dragging = activePointers.size > 0;
    if (activePointers.size < 2) {
      pinchPrevDist = 0;
    }
  }

  window.addEventListener('pointerup', handlePointerEnd);
  window.addEventListener('pointercancel', handlePointerEnd);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      camState.targetDistance = Math.max(7, Math.min(34, camState.targetDistance + e.deltaY * 0.01));
    },
    { passive: false }
  );

  // Prevent mobile/QR in-app browsers from intercepting 2-finger pinch gestures
  canvas.addEventListener('touchstart', (e) => { if (e.touches.length >= 2) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', (e) => { if (e.touches.length >= 2) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('dblclick', () => resetCamera());

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (fxCanvas) {
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
    }
  });
}

function createDoubleReadablePlane(geo, frontMat) {
  const group = new THREE.Group();
  const frontMesh = new THREE.Mesh(geo, frontMat);
  frontMesh.position.z = 0.005;
  const backMesh = new THREE.Mesh(geo, frontMat);
  backMesh.position.z = -0.005;
  backMesh.rotation.y = Math.PI;

  group.add(frontMesh, backMesh);
  return group;
}

async function buildLoveRainScene(data) {
  const speedMul = getSpeedMultiplier(data.speed);
  const texts = (data.texts && data.texts.length ? data.texts : DEMO_FALLBACK.texts);
  const emojis = (data.heart_emojis && data.heart_emojis.length ? data.heart_emojis : DEMO_FALLBACK.heart_emojis);

  const textGeo = new THREE.PlaneGeometry(5.8, 1.1);
  const photoGeo = new THREE.PlaneGeometry(2.7, 2.7);
  const emojiGeo = new THREE.PlaneGeometry(1.7, 1.7);

  const sharedTextMats = texts.map((t) => {
    const mat = new THREE.MeshBasicMaterial({
      map: makeTextTexture(t),
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      color: new THREE.Color(data.color || '#ff4fa3')
    });
    textMaterials.push(mat);
    return mat;
  });

  const sharedEmojiMats = emojis.map((e) => new THREE.MeshBasicMaterial({
    map: makeEmojiTexture(e),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  }));

  const imgList = [...(data.images || []), ...(data.falling_images || [])];
  let photoTextures = [];
  if (imgList.length) {
    const loaded = await Promise.all(imgList.map((url) => loadPhotoCardTexture(url)));
    photoTextures = loaded.filter(Boolean);
  }
  if (!photoTextures.length) {
    photoTextures = [
      makeFallbackCardTexture('Sweet Memories', '#ec4899', '#8b5cf6'),
      makeFallbackCardTexture('Forever Us', '#f43f5e', '#fb923c'),
      makeFallbackCardTexture('Always Yours', '#a855f7', '#3b82f6')
    ];
  }
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  const randRange = (min, max) => min + Math.random() * (max - min);
  const spawnItem = (obj, kind, baseScale) => {
    obj.position.set(randRange(-15, 15), randRange(-15, 15), randRange(-11, 8));
    obj.scale.setScalar(baseScale);
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind,
      fallSpeed: randRange(1.7, 3.3) * speedMul,
      swayAmp: randRange(0.18, 0.55),
      swayFreq: randRange(0.5, 1.3),
      phase: Math.random() * Math.PI * 2,
      baseX: obj.position.x,
      rotSpeed: randRange(-0.18, 0.18)
    });
  };

  // Text meshes (shared geometry + shared material per phrase, readable both sides)
  for (let i = 0; i < 20; i++) {
    const group = createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    spawnItem(group, 'text', randRange(0.75, 1.18));
  }

  // Rounded Photo Cards
  for (let i = 0; i < 10; i++) {
    const group = createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]);
    spawnItem(group, 'photo', randRange(0.8, 1.25));
  }

  // Glowing Heart & Emoji Sprites
  for (let i = 0; i < 18; i++) {
    const mesh = new THREE.Mesh(emojiGeo, sharedEmojiMats[i % sharedEmojiMats.length]);
    spawnItem(mesh, 'emoji', randRange(0.65, 1.55));
  }
}

function getAsciiAtlasTexture() {
  if (asciiAtlasTex) return asciiAtlasTex;
  const tokens = [...'abcdefghijklmnopqrstuvwxyz', '.', ':', '*', '+'];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 42px Consolas, "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < tokens.length; i++) {
    const col = i % 8;
    const row = Math.floor(i / 8);
    ctx.fillText(tokens[i], col * 64 + 32, row * 64 + 34);
  }
  asciiAtlasTex = new THREE.CanvasTexture(canvas);
  asciiAtlasTex.colorSpace = THREE.SRGBColorSpace;
  asciiAtlasTex.generateMipmaps = false;
  asciiAtlasTex.minFilter = THREE.LinearFilter;
  asciiAtlasTex.magFilter = THREE.LinearFilter;
  return asciiAtlasTex;
}

function makeGiftTagTexture(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 360;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 360, 128);

  ctx.fillStyle = 'rgba(12, 12, 16, 0.94)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 336, 104, 16);
  ctx.fill();

  ctx.strokeStyle = 'rgba(226, 220, 228, 0.9)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Eyelet circle
  ctx.beginPath();
  ctx.arc(46, 64, 9, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8f4f6';
  ctx.font = '600 32px Consolas, "Courier New", monospace';
  ctx.textBaseline = 'middle';
  const text = (label || 'for you').trim().toLowerCase().slice(0, 16);
  ctx.fillText(text, 76, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

async function buildAsciiRoseBouquetScene(data) {
  if (starsPoints) starsPoints.visible = false;
  shootingStars.forEach((s) => { s.line.visible = false; });

  const palettes = {
    pink: {
      shadow: new THREE.Color(124 / 255, 6 / 255, 56 / 255),
      core: new THREE.Color(255 / 255, 30 / 255, 112 / 255),
      mid: new THREE.Color(255 / 255, 126 / 255, 179 / 255),
      outer: new THREE.Color(255 / 255, 209 / 255, 227 / 255),
      rim: new THREE.Color(255 / 255, 72 / 255, 150 / 255),
      wrapHi: new THREE.Color(248 / 255, 220 / 255, 214 / 255),
      wrapLo: new THREE.Color(175 / 255, 138 / 255, 142 / 255),
      heart: '#ff2a7e',
      aura: 'rgba(255, 38, 126, 0.24)'
    },
    red: {
      shadow: new THREE.Color(70 / 255, 4 / 255, 18 / 255),
      core: new THREE.Color(216 / 255, 14 / 255, 46 / 255),
      mid: new THREE.Color(244 / 255, 52 / 255, 84 / 255),
      outer: new THREE.Color(255 / 255, 160 / 255, 182 / 255),
      rim: new THREE.Color(255 / 255, 65 / 255, 86 / 255),
      wrapHi: new THREE.Color(244 / 255, 232 / 255, 218 / 255),
      wrapLo: new THREE.Color(172 / 255, 150 / 255, 144 / 255),
      heart: '#f0244a',
      aura: 'rgba(220, 24, 62, 0.24)'
    },
    white: {
      shadow: new THREE.Color(124 / 255, 114 / 255, 122 / 255),
      core: new THREE.Color(224 / 255, 218 / 255, 218 / 255),
      mid: new THREE.Color(246 / 255, 238 / 255, 242 / 255),
      outer: new THREE.Color(255 / 255, 250 / 255, 252 / 255),
      rim: new THREE.Color(255 / 255, 240 / 255, 248 / 255),
      wrapHi: new THREE.Color(236 / 255, 230 / 255, 232 / 255),
      wrapLo: new THREE.Color(168 / 255, 156 / 255, 160 / 255),
      heart: '#f6e0ea',
      aura: 'rgba(230, 218, 230, 0.18)'
    }
  };

  const themeKey = (data.custom?.bouquet_theme || 'pink').toLowerCase();
  const theme = palettes[themeKey] || palettes.pink;
  document.body.style.background = `radial-gradient(circle at 50% 42%, ${theme.aura} 0%, transparent 56%), #000000`;

  const S = 1 / 46.0; // World scale mapping 3D coords cleanly to camera view
  const group = new THREE.Group();
  scene.add(group);

  const posArr = [];
  const ctrArr = [];
  const colArr = [];
  const charArr = [];
  const sizeArr = [];
  const unlockArr = [];
  const alphArr = [];
  const fracArr = [];

  const surfaceStr = 'roseblushpetalsofvelvetbloomforever';
  const charToIdx = (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 97 && code <= 122) return code - 97;
    if (ch === '.') return 26;
    if (ch === ':') return 27;
    if (ch === '*') return 28;
    return 29;
  };
  const matrixTokens = ['.', ':', '*', '+'];

  const keyL = new THREE.Vector3(0.36, 0.74, 0.56).normalize();
  const fillL = new THREE.Vector3(-0.55, 0.20, 0.81).normalize();
  const rimL = new THREE.Vector3(0.05, 0.45, -0.89).normalize();

  function addRose(centerArr, radius, tiltX, tiltY, unlockT, isHero, offsetSeed) {
    const nPetals = isHero ? 32 : 20;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const euler = new THREE.Euler(-tiltX, tiltY, 0, 'YXZ');
    const ox = centerArr[0];
    const oy = -centerArr[1]; // flip Y for Three.js Y-up
    const oz = centerArr[2];

    for (let k = 0; k < nPetals; k++) {
      const frac = k / Math.max(1, nPetals - 1);
      const phi = k * golden;
      const rRing = radius * (0.015 + 0.72 * Math.pow(frac, 0.85));
      const pH = radius * (0.28 + 0.48 * frac);
      const pW = radius * (0.22 + 0.34 * frac);
      const nu = isHero ? 8 : 5;
      const nv = isHero ? 10 : 7;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      for (let iu = 0; iu < nu; iu++) {
        const u = (iu + 0.5) / nu;
        const arcW = Math.pow(Math.sin(Math.PI * Math.min(0.95, 0.15 + 0.85 * u)), 0.65);
        const radPush = u * pH * (0.50 + 0.55 * frac);
        const cupZ = Math.pow(u, 0.78) * pH * (0.92 - 0.34 * frac) - Math.pow(u, 2.6) * pH * 0.25;

        for (let iv = 0; iv < nv; iv++) {
          const v = -1 + 2 * (iv + 0.35 + 0.3 * ((iu + k) % 2)) / nv;
          const localR = rRing + radPush - v * v * pH * 0.14;
          const localT = v * pW * arcW;
          const zLoc = cupZ + v * v * pH * 0.16 * (1 - 0.4 * u);

          const pVec = new THREE.Vector3(
            localR * cosP - localT * sinP,
            localR * sinP + localT * cosP,
            zLoc
          ).applyEuler(euler);

          const nVec = new THREE.Vector3(
            cosP * (0.35 + 0.5 * u) - sinP * v * 0.45,
            sinP * (0.35 + 0.5 * u) + cosP * v * 0.45,
            0.72 - 0.35 * u + (u > 0.72 ? 0.25 : 0)
          ).normalize().applyEuler(euler);

          const lnorm = 0.35 * frac + 0.65 * u;
          const ndK = Math.max(0, nVec.dot(keyL));
          const ndF = Math.max(0, nVec.dot(fillL));
          const ndR = Math.max(0, nVec.dot(rimL));
          const lit = Math.min(1, 0.18 + 0.62 * ndK + 0.30 * ndF + 0.35 * lnorm);
          const rimBoost = Math.pow(ndR, 2.2) * 0.45;

          const col = new THREE.Color();
          if (lit <= 0.36) col.copy(theme.shadow).lerp(theme.core, lit / 0.36);
          else if (lit <= 0.70) col.copy(theme.core).lerp(theme.mid, (lit - 0.36) / 0.34);
          else col.copy(theme.mid).lerp(theme.outer, (lit - 0.70) / 0.30);
          col.r = Math.min(1, col.r + theme.rim.r * rimBoost);
          col.g = Math.min(1, col.g + theme.rim.g * rimBoost);
          col.b = Math.min(1, col.b + theme.rim.b * rimBoost);

          posArr.push((ox + pVec.x) * S, (oy + pVec.y) * S, (oz + pVec.z) * S);
          ctrArr.push(ox * S, oy * S, oz * S);
          colArr.push(col.r, col.g, col.b);
          const ch = surfaceStr[(k * 13 + iu * 7 + iv + offsetSeed) % surfaceStr.length];
          charArr.push(charToIdx(ch));
          sizeArr.push(isHero ? 15.5 : 13.5);
          unlockArr.push(unlockT);
          alphArr.push(Math.min(0.98, 0.58 + 0.40 * lit));
          fracArr.push(frac);
        }
      }
    }
  }

  const roseSpecs = [
    [[0, -140, 48], 146, 0.56, 0.0, 0.0, true],
    [[-145, -210, 8], 104, 0.58, -0.35, 2.0, false],
    [[152, -205, 10], 102, 0.56, 0.36, 2.5, false],
    [[-42, -278, -28], 96, 0.65, -0.1, 3.2, false],
    [[95, -270, -20], 92, 0.62, 0.22, 3.8, false],
    [[-188, -95, 22], 86, 0.48, -0.45, 4.4, false],
    [[185, -90, 20], 88, 0.48, 0.46, 4.9, false],
    [[-120, -18, 52], 54, 0.45, -0.25, 5.4, false],
    [[118, -12, 54], 52, 0.45, 0.25, 5.8, false],
    [[-235, -185, -18], 46, 0.58, -0.52, 6.2, false]
  ];
  roseSpecs.forEach((sp, i) => addRose(sp[0], sp[1], sp[2], sp[3], sp[4], sp[5], i * 5));

  // Foliage leaves
  const stemDark = new THREE.Color(42 / 255, 88 / 255, 64 / 255);
  const stemLight = new THREE.Color(86 / 255, 154 / 255, 114 / 255);
  const leafClusters = [
    [-265, -155, -20, -0.55], [-225, -245, -25, -0.38], [-145, -310, -30, -0.18],
    [0, -335, -35, 0.0], [145, -305, -25, 0.2], [230, -245, -20, 0.4],
    [268, -150, -15, 0.55], [-278, -35, 5, -0.7], [282, -30, 5, 0.7],
    [-242, 75, 22, -0.6], [242, 80, 22, 0.6], [-190, 148, 35, -0.4],
    [195, 148, 35, 0.4], [-115, 178, 45, -0.25], [120, 178, 45, 0.25]
  ];
  leafClusters.forEach(([lx, ly, lz, ang], idx) => {
    for (const sub of [-0.35, 0, 0.35]) {
      const a = ang + sub;
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let i = 0; i < 36; i++) {
        const u = Math.random() * 2 - 1;
        const v = Math.random() * 2 - 1;
        if (u * u + v * v > 1) continue;
        const dx = u * 28, dy = v * 48 - 20;
        const wx = lx + dx * ca - dy * sa + sub * 32;
        const wy = -(ly + dx * sa + dy * ca);
        const wz = lz + (Math.random() * 24 - 10);
        const shade = 0.35 + 0.65 * (0.5 - 0.5 * v);
        const c = stemDark.clone().lerp(stemLight, shade);
        posArr.push(wx * S, wy * S, wz * S);
        ctrArr.push(wx * S, wy * S, wz * S);
        colArr.push(c.r, c.g, c.b);
        charArr.push(charToIdx(matrixTokens[(idx + i) % matrixTokens.length]));
        sizeArr.push(14.0);
        unlockArr.push(0.75 + 0.6 * (idx / leafClusters.length));
        alphArr.push(0.82);
        fracArr.push(-1.0); // non-rose static element
      }
    }
  });

  // Folded cone wrap paper
  for (let i = 0; i < 2400; i++) {
    const ty = -65 + Math.random() * 550;
    const halfW = ty < 235
      ? 58 + 258 * Math.pow((235 - ty) / 300, 0.85)
      : 58 + 78 * Math.pow((ty - 235) / 250, 0.9);
    const theta = (Math.random() * 2 - 1) * Math.PI;
    const x = halfW * Math.sin(theta);
    const z = halfW * 0.42 * Math.cos(theta);
    if (z > 0 && ty < 220) {
      const vCut = 130 * (1 - Math.min(1, Math.abs(x) / Math.max(40, halfW)));
      if (ty < 90 + vCut) continue;
    }
    const fold = 0.5 + 0.5 * Math.sin(theta * 5 + ty * 0.025);
    const frontBias = Math.min(1, Math.max(0.15, 0.35 + 0.65 * ((z / Math.max(20, halfW * 0.42)) * 0.5 + 0.5)));
    const shade = 0.55 * frontBias + 0.45 * fold;
    const c = theme.wrapLo.clone().lerp(theme.wrapHi, shade);
    posArr.push(x * S, -ty * S, z * S);
    ctrArr.push(x * S, -ty * S, z * S);
    colArr.push(c.r, c.g, c.b);
    charArr.push(charToIdx(matrixTokens[i % matrixTokens.length]));
    sizeArr.push(13.0);
    unlockArr.push(0.55 + 0.7 * Math.max(0, (235 - ty) / 300));
    alphArr.push(0.45 + 0.5 * frontBias);
    fracArr.push(-1.0);
  }

  // Cream silk ribbon bow & flowing tails
  const ribCream = new THREE.Color(1, 243 / 255, 235 / 255);
  const ribShade = new THREE.Color(182 / 255, 155 / 255, 152 / 255);
  const bowY = 248;
  for (const side of [-1, 1]) {
    for (let it = 0; it < 130; it++) {
      const ang = -Math.PI * 0.48 + (it / 129) * Math.PI * 0.96;
      const loopR = 128 * (0.45 + 0.55 * Math.abs(Math.cos(ang)));
      const cxl = side * loopR * Math.cos(ang) * 0.98;
      const cyl = bowY - loopR * Math.sin(ang) * 0.42;
      for (let ws = -1; ws <= 1; ws += 0.5) {
        const y = -(cyl + ws * 18 * (0.4 + 0.6 * Math.abs(Math.cos(ang))));
        const z = 68 + 18 * Math.cos(ang) - Math.abs(ws) * 4;
        const shade = 0.65 + 0.35 * (1 - Math.abs(ws));
        const c = ribShade.clone().lerp(ribCream, shade);
        posArr.push(cxl * S, y * S, z * S);
        ctrArr.push(cxl * S, y * S, z * S);
        colArr.push(c.r, c.g, c.b);
        charArr.push(charToIdx(matrixTokens[it % 3]));
        sizeArr.push(13.5);
        unlockArr.push(0.95);
        alphArr.push(0.92);
        fracArr.push(-1.0);
      }
    }
    for (let is = 0; is < 55; is++) {
      const u = is / 54;
      const cxt = side * (16 + 78 * Math.pow(u, 1.15)) + Math.sin(u * 4.5) * 6 * side;
      const cyt = -(bowY + 12 + u * 215);
      for (let ws = -1; ws <= 1; ws += 0.5) {
        const x = cxt + ws * (15 + 7 * u);
        const z = 72 - u * 16 + Math.sin(u * 6) * 6;
        const shade = 0.65 + 0.35 * (1 - Math.abs(ws));
        const c = ribShade.clone().lerp(ribCream, shade);
        posArr.push(x * S, cyt * S, z * S);
        ctrArr.push(x * S, cyt * S, z * S);
        colArr.push(c.r, c.g, c.b);
        charArr.push(charToIdx(matrixTokens[is % 3]));
        sizeArr.push(13.0);
        unlockArr.push(0.95);
        alphArr.push(0.86);
        fracArr.push(-1.0);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('aCenter', new THREE.Float32BufferAttribute(ctrArr, 3));
  geo.setAttribute('aColor', new THREE.Float32BufferAttribute(colArr, 3));
  geo.setAttribute('aChar', new THREE.Float32BufferAttribute(charArr, 1));
  geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizeArr, 1));
  geo.setAttribute('aUnlock', new THREE.Float32BufferAttribute(unlockArr, 1));
  geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphArr, 1));
  geo.setAttribute('aPetalFrac', new THREE.Float32BufferAttribute(fracArr, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
    uAtlas: { value: getAsciiAtlasTexture() }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aCenter;
      attribute vec3 aColor;
      attribute float aChar;
      attribute float aSize;
      attribute float aUnlock;
      attribute float aAlpha;
      attribute float aPetalFrac;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vChar;

      float sstep(float e0, float e1, float x) {
        float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
        return t * t * (3.0 - 2.0 * t);
      }

      void main() {
        vec3 p = position;
        float vis = 1.0;

        if (aPetalFrac >= 0.0) {
          float bloom = (aUnlock < 0.1)
            ? (0.72 + 0.28 * sstep(0.0, 1.8, uTime))
            : sstep(aUnlock, aUnlock + 2.2, uTime);
          float fade = (aUnlock < 0.1)
            ? 1.0
            : sstep(aUnlock - 0.1, aUnlock + 0.6, uTime);
          p = mix(aCenter, position, 0.28 + 0.72 * bloom);
          vis = clamp((bloom * 1.25 - aPetalFrac * 0.45) * 2.5, 0.0, 1.0) * fade;
        } else {
          vis = sstep(aUnlock, aUnlock + 0.8, uTime);
        }

        vColor = aColor;
        vAlpha = aAlpha * vis;
        vChar = aChar;

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = aSize * uPixelRatio * (19.0 / max(1.0, -mvPosition.z));
      }
    `,
    fragmentShader: `
      uniform sampler2D uAtlas;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vChar;

      void main() {
        if (vAlpha < 0.03) discard;
        float col = mod(floor(vChar + 0.5), 8.0);
        float row = floor(floor(vChar + 0.5) / 8.0);
        vec2 uv = vec2(
          (col + gl_PointCoord.x) / 8.0,
          1.0 - (row + gl_PointCoord.y) / 4.0
        );
        float gAlpha = texture2D(uAtlas, uv).a;
        if (gAlpha < 0.08) discard;
        gl_FragColor = vec4(vColor, gAlpha * vAlpha);
      }
    `
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);

  // Hanging 3D gift tag ("o for you") attached to bow knot
  const tagName = data.custom?.tag_name || data.customer_name || 'for you';
  const tagMat = new THREE.MeshBasicMaterial({
    map: makeGiftTagTexture(tagName),
    transparent: true,
    side: THREE.DoubleSide
  });
  const tagMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), tagMat);
  tagMesh.position.set(2.3, -6.4, 1.78);
  tagMesh.rotation.z = -0.33;
  tagMesh.visible = false;
  group.add(tagMesh);

  const cordGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -5.38, 1.75),
    new THREE.Vector3(1.1, -6.0, 1.78)
  ]);
  const cordLine = new THREE.Line(cordGeo, new THREE.LineBasicMaterial({ color: 0xe2dce4, transparent: true, opacity: 0.9 }));
  cordLine.visible = false;
  group.add(cordLine);

  // Detached drifting ASCII petals
  const petalGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const petalTex = makePetalTexture('#fbcfe8', '#f472b6', themeKey === 'red');
  const petalMat = new THREE.MeshBasicMaterial({
    map: petalTex,
    color: theme.mid,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 14; i++) {
    const pm = new THREE.Mesh(petalGeo, petalMat);
    pm.position.set(-10 + Math.random() * 20, -10 + Math.random() * 20, -4 + Math.random() * 6);
    pm.scale.setScalar(0.55 + Math.random() * 0.6);
    scene.add(pm);
    fallingItems.push({
      mesh: pm,
      kind: 'petal',
      fallSpeed: 0.7 + Math.random() * 0.8,
      swayAmp: 0.5,
      swayFreq: 0.8,
      phase: i,
      baseX: pm.position.x,
      rotSpeed: 0.6
    });
  }

  // Start camera zoomed in macro on hero rose
  camState.distance = 6.8;
  camState.targetDistance = 6.8;
  camLookTarget.set(0, 3.05, 1.0);

  bouquetSystem = {
    uniforms,
    tagMesh,
    cordLine,
    elapsed: 0,
    started: false,
    pullbackDone: false,
    openingText: data.custom?.opening_text || "Real flowers die. These don't.",
    closingText: data.custom?.closing_text || 'Yours, forever.',
    heartColor: theme.heart
  };
}

function getSoftParticleTexture() {
  if (softParticleTex) return softParticleTex;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(255, 230, 250, 0.85)');
  g.addColorStop(0.65, 'rgba(255, 180, 235, 0.22)');
  g.addColorStop(1, 'rgba(255, 180, 235, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  softParticleTex = new THREE.CanvasTexture(canvas);
  softParticleTex.colorSpace = THREE.SRGBColorSpace;
  softParticleTex.generateMipmaps = false;
  softParticleTex.minFilter = THREE.LinearFilter;
  return softParticleTex;
}

async function attachOrbitingPhotos(group, data, fallbackLabels, radius = 8.4, yAmp = 1.4) {
  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : fallbackLabels.map(([lbl, a, b]) => makeFallbackCardTexture(lbl, a, b));
  const photoGeo = new THREE.PlaneGeometry(2.35, 2.35);
  const sharedMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));
  const orbCount = Math.max(6, sharedMats.length * 2);
  for (let i = 0; i < orbCount; i++) {
    const angle = (i / orbCount) * Math.PI * 2;
    const card = createDoubleReadablePlane(photoGeo, sharedMats[i % sharedMats.length]);
    card.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * yAmp, Math.sin(angle) * radius);
    card.lookAt(0, card.position.y, 0);
    card.rotateY(Math.PI);
    group.add(card);
  }
}

async function buildLoveGalaxyScene(data) {
  galaxyGroup = new THREE.Group();
  scene.add(galaxyGroup);

  const count = 2600;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const baseCol = new THREE.Color(data.color || '#ff4fa3');
  const altCol = new THREE.Color('#8b5cf6');

  for (let i = 0; i < count; i++) {
    let x, y, z;
    if (i < count * 0.72) {
      // Parametric 3D heart volume
      const t = Math.random() * Math.PI * 2;
      const fill = Math.pow(Math.random(), 0.5);
      x = 16 * Math.pow(Math.sin(t), 3) * 0.34 * fill;
      y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.34 * fill;
      z = (Math.random() - 0.5) * 4.2 * (1 - fill * 0.4);
    } else {
      // Spiral galaxy ring
      const angle = Math.random() * Math.PI * 2;
      const radius = 6.5 + Math.random() * 10;
      x = Math.cos(angle) * radius;
      y = (Math.random() - 0.5) * 2.5 - 3.5;
      z = Math.sin(angle) * radius;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const mixed = baseCol.clone().lerp(altCol, Math.random());
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.36,
    map: getSoftParticleTexture(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.95
  });
  galaxyGroup.add(new THREE.Points(geo, mat));

  await attachOrbitingPhotos(
    galaxyGroup,
    data,
    [
      ['Love Galaxy', '#ec4899', '#8b5cf6'],
      ['Forever Us', '#f43f5e', '#9333ea']
    ],
    8.4,
    1.4
  );

  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');
  const orbText = data.custom?.orbiting_text || 'I LOVE YOU';
  const seqs = [orbText, ...(data.sequences || [])];
  let idx = 0;
  banner.classList.add('visible');
  titleEl.textContent = seqs[0];
  const timer = setInterval(() => {
    idx = (idx + 1) % seqs.length;
    titleEl.textContent = seqs[idx];
  }, 3500);
  cleanupScene = () => clearInterval(timer);
}

function setup2DOverlayModes(data) {
  fxCanvas = document.getElementById('fx-canvas');
  fxCanvas.width = window.innerWidth;
  fxCanvas.height = window.innerHeight;
  fxCtx = fxCanvas.getContext('2d');

  const type = data.anim_type;
  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');

  // Show sequence / New Year / Birthday headline
  const lines = [];
  if (type === 'new_year_celebration') {
    lines.push(`🎆 ${data.custom?.year || '2027'} 🎆`);
    if (data.custom?.firework_year_text) lines.push(data.custom.firework_year_text);
    if (data.custom?.finale_year && data.custom.finale_year !== data.custom.year) {
      lines.push(`✨ ${data.custom.finale_year} ✨`);
    }
  } else {
    lines.push(...(data.sequences || []));
  }
  if (lines.length) {
    banner.classList.add('visible');
    let idx = 0;
    titleEl.textContent = lines[0];
    const seqTimer = setInterval(() => {
      idx = (idx + 1) % lines.length;
      titleEl.textContent = lines[idx];
    }, 3400);
    cleanupScene = () => clearInterval(seqTimer);
  }

  // Matrix Rain columns (Birthday Countdown)
  const word = (data.matrix_word || 'HAPPYBIRTHDAY').replace(/\s+/g, '') || 'LOVE';
  const colSize = 22;
  const cols = Math.ceil(window.innerWidth / colSize);
  const drops = Array.from({ length: cols }, () => Math.random() * -40);

  // Fireworks particles (Birthday Countdown & New Year)
  const sparks = [];
  function spawnFirework() {
    const cx = Math.random() * fxCanvas.width * 0.8 + fxCanvas.width * 0.1;
    const cy = Math.random() * fxCanvas.height * 0.45 + fxCanvas.height * 0.12;
    const hue = Math.random() * 360;
    for (let i = 0; i < 48; i++) {
      const a = (Math.PI * 2 * i) / 48;
      const sp = 1.6 + Math.random() * 3.8;
      sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        alpha: 1,
        hue
      });
    }
  }

  let frameCount = 0;
  function drawOverlay() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

    if (type === 'birthday_countdown') {
      fxCtx.font = '700 15px monospace';
      fxCtx.fillStyle = `${data.color || '#ff4fa3'}55`;
      for (let i = 0; i < drops.length; i++) {
        const ch = word[(Math.floor(drops[i]) + i) % word.length];
        fxCtx.fillText(ch, i * colSize, drops[i] * colSize);
        drops[i] += 0.36;
        if (drops[i] * colSize > fxCanvas.height && Math.random() > 0.96) {
          drops[i] = 0;
        }
      }
    }

    if (type === 'new_year_celebration' || type === 'birthday_countdown' || type === 'birthday_celebration') {
      if (frameCount % 55 === 0) spawnFirework();
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.alpha -= 0.015;
        if (p.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        fxCtx.fillStyle = `hsla(${p.hue}, 95%, 65%, ${p.alpha})`;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
        fxCtx.fill();
      }
    }
    frameCount++;
    requestAnimationFrame(drawOverlay);
  }
  drawOverlay();
}

async function buildNeonTunnelScene(data) {
  const speedMul = getSpeedMultiplier(data.speed);
  const shape = data.custom?.tunnel_shape || 'heart';
  const texts = data.texts?.length ? data.texts : DEMO_FALLBACK.texts;
  const baseCol = new THREE.Color(data.color || '#ff4fa3');

  // Parametric heart or ring loop geometry shared across all tunnel frames
  const pts = [];
  const segs = 64;
  for (let i = 0; i < segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    if (shape === 'ring') {
      pts.push(new THREE.Vector3(Math.cos(t) * 6, Math.sin(t) * 6, 0));
    } else {
      const x = 16 * Math.pow(Math.sin(t), 3) * 0.38;
      const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.38;
      pts.push(new THREE.Vector3(x, y, 0));
    }
  }
  const loopGeo = new THREE.BufferGeometry().setFromPoints(pts);

  const ringCount = 18;
  for (let i = 0; i < ringCount; i++) {
    const mat = new THREE.LineBasicMaterial({
      color: baseCol.clone(),
      transparent: true,
      opacity: 0.85
    });
    textMaterials.push(mat);
    const loop = new THREE.LineLoop(loopGeo, mat);
    const z = -48 + (i / ringCount) * 58;
    loop.position.z = z;
    scene.add(loop);
    tunnelRings.push({ mesh: loop, speed: 9.5 * speedMul, baseRot: i * 0.14 });
  }

  // Floating neon phrases & photos flying out of the tunnel
  const textGeo = new THREE.PlaneGeometry(5.2, 1.0);
  const photoGeo = new THREE.PlaneGeometry(2.6, 2.6);
  const sharedTextMats = texts.map((t) => {
    const mat = new THREE.MeshBasicMaterial({
      map: makeTextTexture(t),
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      color: baseCol.clone()
    });
    textMaterials.push(mat);
    return mat;
  });

  const imgList = data.images || [];
  let photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [
        makeFallbackCardTexture('Neon Dreams', '#ec4899', '#8b5cf6'),
        makeFallbackCardTexture('Forever Us', '#3b82f6', '#ec4899')
      ];
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  for (let i = 0; i < 12; i++) {
    const isPhoto = i % 3 === 0;
    const obj = isPhoto
      ? createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length])
      : createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    const angle = (i / 12) * Math.PI * 2;
    const radius = 3.2 + (i % 3) * 1.4;
    obj.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, -45 + i * 4.5);
    scene.add(obj);
    tunnelRings.push({
      mesh: obj,
      speed: 7.5 * speedMul,
      isCard: true,
      angle,
      radius
    });
  }
}

function makeLanternTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');

  // Outer warm glow
  const glow = ctx.createRadialGradient(80, 110, 10, 80, 110, 92);
  glow.addColorStop(0, 'rgba(255, 190, 70, 0.55)');
  glow.addColorStop(1, 'rgba(255, 120, 20, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 160, 220);

  // Paper lantern silhouette
  ctx.beginPath();
  ctx.moveTo(42, 42);
  ctx.quadraticCurveTo(80, 28, 118, 42);
  ctx.lineTo(104, 152);
  ctx.quadraticCurveTo(80, 162, 56, 152);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(80, 36, 80, 160);
  bodyGrad.addColorStop(0, '#f59e0b');
  bodyGrad.addColorStop(0.55, '#fb923c');
  bodyGrad.addColorStop(1, '#fef08a');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner bright flame
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(80, 142, 8, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

async function buildLanternsScene(data) {
  const speedMul = getSpeedMultiplier(data.speed);
  const texts = data.texts?.length ? data.texts : DEMO_FALLBACK.texts;
  const lanternTex = makeLanternTexture();
  const lanternGeo = new THREE.PlaneGeometry(2.1, 2.9);
  const lanternMat = new THREE.MeshBasicMaterial({
    map: lanternTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const textGeo = new THREE.PlaneGeometry(5.2, 1.0);
  const sharedTextMats = texts.map((t) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(t),
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    color: new THREE.Color('#fde68a')
  }));

  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [makeFallbackCardTexture('Sky Wishes', '#f59e0b', '#ec4899')];
  const photoGeo = new THREE.PlaneGeometry(2.4, 2.4);
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  const randRange = (min, max) => min + Math.random() * (max - min);
  const spawnRising = (obj, kind, baseScale) => {
    obj.position.set(randRange(-16, 16), randRange(-16, 16), randRange(-13, 7));
    obj.scale.setScalar(baseScale);
    scene.add(obj);
    risingItems.push({
      mesh: obj,
      kind,
      riseSpeed: randRange(1.2, 2.4) * speedMul,
      swayAmp: randRange(0.25, 0.7),
      swayFreq: randRange(0.4, 1.0),
      phase: Math.random() * Math.PI * 2,
      baseX: obj.position.x
    });
  };

  for (let i = 0; i < 24; i++) {
    spawnRising(new THREE.Mesh(lanternGeo, lanternMat), 'lantern', randRange(0.6, 1.35));
  }
  for (let i = 0; i < 12; i++) {
    spawnRising(createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]), 'text', randRange(0.75, 1.1));
  }
  for (let i = 0; i < 8; i++) {
    spawnRising(createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]), 'photo', randRange(0.75, 1.1));
  }

  if (data.sequences?.length) {
    const banner = document.getElementById('center-banner');
    const titleEl = document.getElementById('center-banner-title');
    banner.classList.add('visible');
    let idx = 0;
    titleEl.textContent = data.sequences[0];
    const timer = setInterval(() => {
      idx = (idx + 1) % data.sequences.length;
      titleEl.textContent = data.sequences[idx];
    }, 3600);
    cleanupScene = () => clearInterval(timer);
  }
}

async function buildAuroraOrbitScene(data) {
  orbitRingGroup = new THREE.Group();
  scene.add(orbitRingGroup);

  // Glowing 3D wireframe crystal heart core
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 1.5);
  heartShape.bezierCurveTo(1.8, 3.3, 4.4, 1.0, 0, -2.5);
  heartShape.bezierCurveTo(-4.4, 1.0, -1.8, 3.3, 0, 1.5);
  const coreGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.25, bevelSegments: 3 });
  coreGeo.center();
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(data.color || '#38bdf8'),
    wireframe: true,
    transparent: true,
    opacity: 0.72
  });
  textMaterials.push(coreMat);
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  orbitRingGroup.add(coreMesh);

  // Carousel ring of rounded photo cards
  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [
        makeFallbackCardTexture('Aurora Glow', '#38bdf8', '#a855f7'),
        makeFallbackCardTexture('Forever Us', '#ec4899', '#6366f1'),
        makeFallbackCardTexture('Endless Love', '#10b981', '#3b82f6')
      ];
  const photoGeo = new THREE.PlaneGeometry(2.8, 2.8);
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  const cardSlots = Math.max(8, photoTextures.length * 2);
  const radius = 8.2;
  for (let i = 0; i < cardSlots; i++) {
    const a = (i / cardSlots) * Math.PI * 2;
    const card = createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]);
    card.position.set(Math.cos(a) * radius, Math.sin(a * 2) * 0.9, Math.sin(a) * radius);
    card.lookAt(0, card.position.y, 0);
    card.rotateY(Math.PI);
    orbitRingGroup.add(card);
  }

  // Orbiting glowing wishes above & below
  const texts = data.texts?.length ? data.texts : DEMO_FALLBACK.texts;
  const textGeo = new THREE.PlaneGeometry(4.8, 0.95);
  const sharedTextMats = texts.map((t) => {
    const mat = new THREE.MeshBasicMaterial({
      map: makeTextTexture(t),
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      color: new THREE.Color(data.color || '#38bdf8')
    });
    textMaterials.push(mat);
    return mat;
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const tObj = createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    tObj.position.set(Math.cos(a) * 6.2, i % 2 === 0 ? 3.8 : -3.8, Math.sin(a) * 6.2);
    tObj.lookAt(0, tObj.position.y, 0);
    tObj.rotateY(Math.PI);
    orbitRingGroup.add(tObj);
  }

  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');
  const headlines = [data.custom?.orbiting_text || 'FOREVER US', ...(data.sequences || [])];
  let idx = 0;
  banner.classList.add('visible');
  titleEl.textContent = headlines[0];
  const timer = setInterval(() => {
    idx = (idx + 1) % headlines.length;
    titleEl.textContent = headlines[idx];
  }, 3500);
  cleanupScene = () => clearInterval(timer);
}

function spawnTapSparkles(clientX, clientY) {
  const paletteByType = {
    sakura_dream: ['🌸', '🌷', '✨', '💗'],
    fairy_garden: ['🦋', '✨', '💫', '🌿'],
    velvet_rose: ['🌹', '✨', '❤️', '🥂'],
    celestial_moon: ['🌙', '✨', '⭐', '💜']
  };
  const icons = paletteByType[animData?.anim_type] || ['✨', '💖', '💕', '⭐'];
  for (let i = 0; i < 6; i++) {
    const el = document.createElement('span');
    el.className = 'floating-heart-burst';
    el.textContent = icons[i % icons.length];
    el.style.fontSize = `${16 + Math.random() * 12}px`;
    el.style.left = `${clientX + (Math.random() - 0.5) * 60}px`;
    el.style.top = `${clientY + (Math.random() - 0.5) * 40}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }
}

function applySceneAtmosphere(type) {
  const atmospheres = {
    sakura_dream:
      'radial-gradient(circle at 22% 20%, rgba(244, 114, 182, 0.24) 0%, transparent 52%), radial-gradient(circle at 80% 78%, rgba(251, 207, 232, 0.16) 0%, transparent 50%), #18091a',
    fairy_garden:
      'radial-gradient(circle at 20% 25%, rgba(16, 185, 129, 0.18) 0%, transparent 48%), radial-gradient(circle at 80% 75%, rgba(192, 132, 252, 0.2) 0%, transparent 52%), #07131a',
    velvet_rose:
      'radial-gradient(circle at 25% 25%, rgba(190, 18, 60, 0.25) 0%, transparent 50%), radial-gradient(circle at 75% 75%, rgba(245, 158, 11, 0.14) 0%, transparent 50%), #13040a',
    celestial_moon:
      'radial-gradient(circle at 50% 22%, rgba(167, 139, 250, 0.24) 0%, transparent 52%), radial-gradient(circle at 20% 80%, rgba(56, 189, 248, 0.15) 0%, transparent 50%), #070b1f',
    ascii_rose_bouquet: '#000000'
  };
  if (atmospheres[type]) {
    document.body.style.background = atmospheres[type];
  }
}

function makePetalTexture(colorInner, colorOuter, isRose = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.translate(64, 64);
  ctx.shadowColor = colorOuter;
  ctx.shadowBlur = 12;

  ctx.beginPath();
  if (isRose) {
    ctx.moveTo(0, -44);
    ctx.bezierCurveTo(38, -36, 44, 18, 0, 44);
    ctx.bezierCurveTo(-44, 18, -38, -36, 0, -44);
  } else {
    // Sakura petal with delicate notch at tip
    ctx.moveTo(0, 42);
    ctx.bezierCurveTo(-36, 14, -34, -32, -8, -40);
    ctx.lineTo(0, -28);
    ctx.lineTo(8, -40);
    ctx.bezierCurveTo(34, -32, 36, 14, 0, 42);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -44, 0, 44);
  grad.addColorStop(0, colorOuter);
  grad.addColorStop(1, colorInner);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function makeBokehTexture(rgbaCore) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 44);
  g.addColorStop(0, rgbaCore);
  g.addColorStop(0.5, rgbaCore.replace(/[\d.]+\)$/, '0.28)'));
  g.addColorStop(1, rgbaCore.replace(/[\d.]+\)$/, '0)'));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function makeWingTexture(colorA, colorB) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.shadowColor = colorA;
  ctx.shadowBlur = 12;

  // Upper butterfly wing (anchored along left edge x=6)
  ctx.beginPath();
  ctx.moveTo(6, 90);
  ctx.bezierCurveTo(38, 12, 118, 10, 112, 64);
  ctx.bezierCurveTo(106, 94, 58, 98, 6, 96);
  ctx.closePath();

  // Lower butterfly wing
  ctx.moveTo(6, 98);
  ctx.bezierCurveTo(64, 104, 102, 134, 82, 174);
  ctx.bezierCurveTo(54, 184, 18, 146, 6, 106);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 20, 115, 170);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Luminous dots on wing
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(76, 56, 5, 0, Math.PI * 2);
  ctx.arc(54, 138, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

async function buildSakuraDreamScene(data) {
  const speedMul = getSpeedMultiplier(data.speed);
  const texts = data.texts?.length ? data.texts : ['Dream With You', 'Soft Like Spring', 'Forever Yours', 'My Favorite Person', 'Always & Forever'];
  const petalGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const bokehGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const textGeo = new THREE.PlaneGeometry(5.4, 1.0);
  const photoGeo = new THREE.PlaneGeometry(2.6, 2.6);

  const petalMats = [
    makePetalTexture('#fbcfe8', '#f472b6', false),
    makePetalTexture('#fce7f3', '#fda4af', false),
    makePetalTexture('#fdf2f8', '#f9a8d4', false)
  ].map((tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));

  const bokehMat = new THREE.MeshBasicMaterial({
    map: makeBokehTexture('rgba(253, 164, 175, 0.65)'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const sharedTextMats = texts.map((t) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(t),
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    color: new THREE.Color('#fbcfe8')
  }));

  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [
        makeFallbackCardTexture('Sakura Wishes', '#f472b6', '#fda4af'),
        makeFallbackCardTexture('Spring Memories', '#ec4899', '#c084fc')
      ];
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  const randRange = (min, max) => min + Math.random() * (max - min);
  const spawnItem = (obj, kind, baseScale, slowFactor = 1) => {
    obj.position.set(randRange(-16, 16), randRange(-16, 16), randRange(-12, 8));
    obj.scale.setScalar(baseScale);
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind,
      fallSpeed: randRange(1.0, 2.0) * speedMul * slowFactor,
      swayAmp: randRange(0.4, 1.15),
      swayFreq: randRange(0.35, 0.85),
      phase: Math.random() * Math.PI * 2,
      baseX: obj.position.x,
      rotSpeed: randRange(-0.45, 0.45)
    });
  };

  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(petalGeo, petalMats[i % petalMats.length]);
    m.rotation.set(randRange(0, 3), randRange(0, 3), randRange(0, 3));
    spawnItem(m, 'petal', randRange(0.65, 1.3), 0.9);
  }
  for (let i = 0; i < 12; i++) {
    spawnItem(new THREE.Mesh(bokehGeo, bokehMat), 'bokeh', randRange(0.8, 1.9), 0.55);
  }
  for (let i = 0; i < 14; i++) {
    spawnItem(createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]), 'text', randRange(0.75, 1.1), 0.85);
  }
  for (let i = 0; i < 8; i++) {
    spawnItem(createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]), 'photo', randRange(0.8, 1.15), 0.8);
  }

  if (data.sequences?.length) {
    const banner = document.getElementById('center-banner');
    const titleEl = document.getElementById('center-banner-title');
    banner.classList.add('visible');
    let idx = 0;
    titleEl.textContent = data.sequences[0];
    const t = setInterval(() => {
      idx = (idx + 1) % data.sequences.length;
      titleEl.textContent = data.sequences[idx];
    }, 3800);
    cleanupScene = () => clearInterval(t);
  }
}

async function buildFairyGardenScene(data) {
  const speedMul = getSpeedMultiplier(data.speed);
  const texts = data.texts?.length ? data.texts : ['Magical Like You', 'Butterflies Forever', 'Dreamy Moments', 'My Safe Place'];
  const wingGeo = new THREE.PlaneGeometry(1.1, 1.6);
  // Shift wing pivot to x=0 inner spine
  wingGeo.translate(0.55, 0, 0);

  const butterflyMats = [
    makeWingTexture('#f472b6', '#c084fc'),
    makeWingTexture('#6ee7b7', '#38bdf8'),
    makeWingTexture('#fde68a', '#f9a8d4')
  ].map((tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));

  const randRange = (min, max) => min + Math.random() * (max - min);
  for (let i = 0; i < 16; i++) {
    const mat = butterflyMats[i % butterflyMats.length];
    const root = new THREE.Group();
    const leftWing = new THREE.Mesh(wingGeo, mat);
    leftWing.scale.x = -1;
    const rightWing = new THREE.Mesh(wingGeo, mat);
    root.add(leftWing, rightWing);

    const scale = randRange(0.55, 1.15);
    root.scale.setScalar(scale);
    root.position.set(randRange(-14, 14), randRange(-11, 11), randRange(-10, 7));
    root.rotation.x = 0.45;
    scene.add(root);

    butterflies.push({
      root,
      leftWing,
      rightWing,
      flapSpeed: randRange(7, 11),
      phase: Math.random() * Math.PI * 2,
      baseX: root.position.x,
      baseY: root.position.y,
      baseZ: root.position.z,
      speed: randRange(0.7, 1.3) * speedMul
    });
  }

  // Golden fireflies / fairy bokeh rising gently
  const fireflyGeo = new THREE.PlaneGeometry(1.0, 1.0);
  const fireflyMat = new THREE.MeshBasicMaterial({
    map: makeBokehTexture('rgba(253, 224, 71, 0.78)'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(fireflyGeo, fireflyMat);
    m.position.set(randRange(-15, 15), randRange(-15, 15), randRange(-11, 7));
    m.scale.setScalar(randRange(0.45, 1.1));
    scene.add(m);
    risingItems.push({
      mesh: m,
      kind: 'firefly',
      riseSpeed: randRange(0.6, 1.4) * speedMul,
      swayAmp: randRange(0.35, 0.9),
      swayFreq: randRange(0.5, 1.2),
      phase: Math.random() * Math.PI * 2,
      baseX: m.position.x
    });
  }

  // Floating glowing wishes & photo memories
  const textGeo = new THREE.PlaneGeometry(5.2, 1.0);
  const sharedTextMats = texts.map((t) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(t),
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    color: new THREE.Color('#a7f3d0')
  }));
  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [makeFallbackCardTexture('Fairy Garden', '#34d399', '#a855f7')];
  const photoGeo = new THREE.PlaneGeometry(2.5, 2.5);
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  for (let i = 0; i < 10; i++) {
    const obj = createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    obj.position.set(randRange(-14, 14), randRange(-14, 14), randRange(-10, 6));
    scene.add(obj);
    risingItems.push({
      mesh: obj,
      kind: 'text',
      riseSpeed: randRange(0.8, 1.5) * speedMul,
      swayAmp: 0.45,
      swayFreq: 0.6,
      phase: i,
      baseX: obj.position.x
    });
  }
  for (let i = 0; i < 6; i++) {
    const obj = createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]);
    obj.position.set(randRange(-13, 13), randRange(-13, 13), randRange(-9, 6));
    scene.add(obj);
    risingItems.push({
      mesh: obj,
      kind: 'photo',
      riseSpeed: randRange(0.7, 1.3) * speedMul,
      swayAmp: 0.35,
      swayFreq: 0.5,
      phase: i * 1.3,
      baseX: obj.position.x
    });
  }
}

async function buildVelvetRoseScene(data) {
  const speedMul = getSpeedMultiplier(data.speed);
  const texts = data.texts?.length ? data.texts : ['Always My Queen', 'Deeply Loved', 'Timeless Romance', 'Forever Yours'];
  const petalGeo = new THREE.PlaneGeometry(1.1, 1.1);
  const emberGeo = new THREE.PlaneGeometry(1.3, 1.3);
  const textGeo = new THREE.PlaneGeometry(5.4, 1.0);
  const photoGeo = new THREE.PlaneGeometry(2.6, 2.6);

  const roseMats = [
    makePetalTexture('#9f1239', '#fb7185', true),
    makePetalTexture('#881337', '#fda4af', true),
    makePetalTexture('#be123c', '#f43f5e', true)
  ].map((tex) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));

  const goldEmberMat = new THREE.MeshBasicMaterial({
    map: makeBokehTexture('rgba(251, 191, 36, 0.72)'),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const sharedTextMats = texts.map((t) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(t),
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    color: new THREE.Color('#fde68a')
  }));

  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [
        makeFallbackCardTexture('Velvet Romance', '#be123c', '#f59e0b'),
        makeFallbackCardTexture('Crimson Love', '#881337', '#fb7185')
      ];
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  const randRange = (min, max) => min + Math.random() * (max - min);
  // Crimson rose petals swirling gracefully upward
  for (let i = 0; i < 34; i++) {
    const m = new THREE.Mesh(petalGeo, roseMats[i % roseMats.length]);
    m.rotation.set(randRange(0, 3), randRange(0, 3), randRange(0, 3));
    m.position.set(randRange(-15, 15), randRange(-15, 15), randRange(-11, 7));
    m.scale.setScalar(randRange(0.7, 1.35));
    scene.add(m);
    risingItems.push({
      mesh: m,
      kind: 'petal',
      riseSpeed: randRange(1.0, 2.1) * speedMul,
      swayAmp: randRange(0.45, 1.1),
      swayFreq: randRange(0.4, 0.9),
      phase: Math.random() * Math.PI * 2,
      baseX: m.position.x,
      rotSpeed: randRange(-0.5, 0.5)
    });
  }
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(emberGeo, goldEmberMat);
    m.position.set(randRange(-15, 15), randRange(-15, 15), randRange(-10, 6));
    m.scale.setScalar(randRange(0.55, 1.3));
    scene.add(m);
    risingItems.push({
      mesh: m,
      kind: 'ember',
      riseSpeed: randRange(0.8, 1.6) * speedMul,
      swayAmp: 0.4,
      swayFreq: 0.6,
      phase: i,
      baseX: m.position.x
    });
  }
  for (let i = 0; i < 12; i++) {
    const obj = createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    obj.position.set(randRange(-14, 14), randRange(-14, 14), randRange(-10, 7));
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind: 'text',
      fallSpeed: randRange(1.1, 1.9) * speedMul,
      swayAmp: 0.3,
      swayFreq: 0.5,
      phase: i,
      baseX: obj.position.x,
      rotSpeed: 0
    });
  }
  for (let i = 0; i < 8; i++) {
    const obj = createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]);
    obj.position.set(randRange(-14, 14), randRange(-14, 14), randRange(-10, 7));
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind: 'photo',
      fallSpeed: randRange(1.0, 1.8) * speedMul,
      swayAmp: 0.28,
      swayFreq: 0.45,
      phase: i,
      baseX: obj.position.x,
      rotSpeed: randRange(-0.15, 0.15)
    });
  }
}

function makeCrescentMoonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const glow = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
  glow.addColorStop(0, 'rgba(221, 214, 254, 0.55)');
  glow.addColorStop(0.6, 'rgba(167, 139, 250, 0.16)');
  glow.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 70, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.shadowColor = '#fde68a';
  ctx.shadowBlur = 24;
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(156, 110, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

async function buildCelestialMoonScene(data) {
  moonGroup = new THREE.Group();
  scene.add(moonGroup);

  const moonMat = new THREE.MeshBasicMaterial({
    map: makeCrescentMoonTexture(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const moonMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), moonMat);
  moonGroup.add(moonMesh);

  // Subtle pastel celestial halo rings
  const ringPts = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 0));
  }
  const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const ringMat = new THREE.LineBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.45 });
  const ringA = new THREE.LineLoop(ringGeo, ringMat);
  ringA.rotation.x = 1.15;
  ringA.rotation.y = 0.35;
  moonGroup.add(ringA);

  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [
        makeFallbackCardTexture('Moonlight', '#818cf8', '#f472b6'),
        makeFallbackCardTexture('Sweet Dreams', '#a78bfa', '#38bdf8')
      ];
  const photoGeo = new THREE.PlaneGeometry(2.5, 2.5);
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  const slots = Math.max(6, photoTextures.length * 2);
  for (let i = 0; i < slots; i++) {
    const a = (i / slots) * Math.PI * 2;
    const card = createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]);
    card.position.set(Math.cos(a) * 8.2, Math.sin(a * 2) * 1.1, Math.sin(a) * 8.2);
    card.lookAt(0, card.position.y, 0);
    card.rotateY(Math.PI);
    moonGroup.add(card);
  }

  const texts = data.texts?.length ? data.texts : ['You Are My Moon', 'Sweetest Dreams', 'Written In Stars'];
  const textGeo = new THREE.PlaneGeometry(5.0, 0.95);
  const sharedTextMats = texts.map((t) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(t),
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    color: new THREE.Color('#ddd6fe')
  }));
  for (let i = 0; i < 10; i++) {
    const obj = createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    obj.position.set(-14 + Math.random() * 28, -14 + Math.random() * 28, -10 + Math.random() * 14);
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind: 'text',
      fallSpeed: 1.1 + Math.random() * 0.8,
      swayAmp: 0.4,
      swayFreq: 0.5,
      phase: i,
      baseX: obj.position.x,
      rotSpeed: 0
    });
  }

  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');
  const headlines = [data.custom?.orbiting_text || 'YOU ARE MY MOON', ...(data.sequences || [])];
  let idx = 0;
  banner.classList.add('visible');
  titleEl.textContent = headlines[0];
  const timer = setInterval(() => {
    idx = (idx + 1) % headlines.length;
    titleEl.textContent = headlines[idx];
  }, 3600);
  cleanupScene = () => clearInterval(timer);
}

async function buildParticleMorphScene(data) {
  const group = new THREE.Group();
  scene.add(group);
  galaxyGroup = group;

  const count = 2200;
  const shapes = [
    new Float32Array(count * 3), // 0: 3D Heart
    new Float32Array(count * 3), // 1: Spiral Saturn Ring + Planet Core
    new Float32Array(count * 3), // 2: 3D Infinity Ribbon
    new Float32Array(count * 3)  // 3: Rose Lotus Sphere
  ];
  const colors = new Float32Array(count * 3);
  const colA = new THREE.Color(data.color || '#ff4fa3');
  const colB = new THREE.Color('#38bdf8');
  const colC = new THREE.Color('#fbbf24');

  for (let i = 0; i < count; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI * 2;
    const rFill = Math.pow(Math.random(), 0.55);

    // Shape 0: 3D Heart
    shapes[0][i * 3] = 16 * Math.pow(Math.sin(u), 3) * 0.32 * rFill;
    shapes[0][i * 3 + 1] = (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * 0.32 * rFill;
    shapes[0][i * 3 + 2] = (Math.random() - 0.5) * 3.8 * (1 - rFill * 0.45);

    // Shape 1: Saturn Planet & Tilted Spiral Rings
    if (i < count * 0.36) {
      const phi = Math.acos(2 * Math.random() - 1);
      const rad = 2.2 * Math.cbrt(Math.random());
      shapes[1][i * 3] = rad * Math.sin(phi) * Math.cos(u);
      shapes[1][i * 3 + 1] = rad * Math.cos(phi);
      shapes[1][i * 3 + 2] = rad * Math.sin(phi) * Math.sin(u);
    } else {
      const rad = 4.2 + Math.random() * 4.5;
      const rx = Math.cos(u) * rad;
      const rz = Math.sin(u) * rad;
      shapes[1][i * 3] = rx;
      shapes[1][i * 3 + 1] = rx * 0.25 + rz * 0.55 + (Math.random() - 0.5) * 0.25;
      shapes[1][i * 3 + 2] = rz;
    }

    // Shape 2: 3D Infinity Ribbon (Lemniscate)
    const denom = 1 + Math.sin(u) * Math.sin(u);
    const lx = (7.2 * Math.cos(u)) / denom;
    const ly = (7.2 * Math.sin(u) * Math.cos(u)) / denom;
    const tube = 0.9 * Math.sqrt(Math.random());
    shapes[2][i * 3] = lx + Math.cos(v) * tube * 0.6;
    shapes[2][i * 3 + 1] = ly * 1.45 + Math.sin(v) * tube;
    shapes[2][i * 3 + 2] = Math.sin(u * 2) * 1.8 + Math.cos(v) * tube;

    // Shape 3: 3D Rose Spiral Blossom
    const petalR = 4.6 * (0.45 + 0.55 * Math.abs(Math.sin(u * 3))) * Math.sqrt(Math.random());
    shapes[3][i * 3] = Math.cos(u) * petalR;
    shapes[3][i * 3 + 1] = Math.sin(petalR * 0.7) * 2.1 - 0.6;
    shapes[3][i * 3 + 2] = Math.sin(u) * petalR;

    const c = i % 3 === 0 ? colA : i % 3 === 1 ? colB : colC;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const currentPos = new Float32Array(shapes[0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(currentPos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.36,
    map: getSoftParticleTexture(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.95
  });
  group.add(new THREE.Points(geo, mat));

  morphSystem = { geo, shapes, shapeIdx: 0, timer: 0 };

  await attachOrbitingPhotos(
    group,
    data,
    [
      ['My Universe', '#ec4899', '#38bdf8'],
      ['Cosmic Love', '#a855f7', '#fbbf24']
    ],
    9.2,
    1.2
  );

  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');
  const lines = [data.custom?.orbiting_text || 'MY UNIVERSE', ...(data.sequences || [])];
  let idx = 0;
  banner.classList.add('visible');
  titleEl.textContent = lines[0];
  const timer = setInterval(() => {
    idx = (idx + 1) % lines.length;
    titleEl.textContent = lines[idx];
  }, 3600);
  cleanupScene = () => clearInterval(timer);
}

async function buildInfinityAuroraScene(data) {
  const group = new THREE.Group();
  scene.add(group);
  galaxyGroup = group;

  const count = 2000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const colGold = new THREE.Color('#fde047');
  const colRose = new THREE.Color(data.color || '#f472b6');
  const colCyan = new THREE.Color('#38bdf8');

  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const denom = 1 + Math.sin(t) * Math.sin(t);
    const spread = 0.85 * (Math.random() - 0.5);
    const x = (7.4 * Math.cos(t)) / denom + spread;
    const y = (7.4 * Math.sin(t) * Math.cos(t)) / denom * 1.55 + (Math.random() - 0.5) * 0.7;
    const z = Math.sin(t * 2) * 2.1 + (Math.random() - 0.5) * 0.8;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const mixed = colRose.clone().lerp(i % 2 === 0 ? colGold : colCyan, (Math.sin(t * 3) + 1) * 0.5);
    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.4,
    map: getSoftParticleTexture(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.96
  });
  group.add(new THREE.Points(geo, mat));

  await attachOrbitingPhotos(
    group,
    data,
    [
      ['Infinity Love', '#f472b6', '#f59e0b'],
      ['Endless Us', '#38bdf8', '#c084fc']
    ],
    9.0,
    1.5
  );

  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');
  const lines = [data.custom?.orbiting_text || 'ENDLESS LOVE ∞', ...(data.sequences || [])];
  let idx = 0;
  banner.classList.add('visible');
  titleEl.textContent = lines[0];
  const timer = setInterval(() => {
    idx = (idx + 1) % lines.length;
    titleEl.textContent = lines[idx];
  }, 3600);
  cleanupScene = () => clearInterval(timer);
}

async function buildCrystalSnowglobeScene(data) {
  crystalGroup = new THREE.Group();
  scene.add(crystalGroup);

  // Outer faceted crystal wireframe orb
  const orbGeo = new THREE.IcosahedronGeometry(5.6, 2);
  const orbMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#a5f3fc'),
    wireframe: true,
    transparent: true,
    opacity: 0.2
  });
  crystalGroup.add(new THREE.Mesh(orbGeo, orbMat));

  // Inner glowing beating heart + swirling snowglobe stardust
  const count = 1300;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cHeart = new THREE.Color(data.color || '#ff4fa3');
  const cSnow = new THREE.Color('#fef9c3');

  for (let i = 0; i < count; i++) {
    if (i < count * 0.52) {
      const t = Math.random() * Math.PI * 2;
      const fill = Math.pow(Math.random(), 0.5);
      positions[i * 3] = 16 * Math.pow(Math.sin(t), 3) * 0.16 * fill;
      positions[i * 3 + 1] = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.16 * fill;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
      colors[i * 3] = cHeart.r;
      colors[i * 3 + 1] = cHeart.g;
      colors[i * 3 + 2] = cHeart.b;
    } else {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const r = 2.8 + Math.random() * 2.5;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      colors[i * 3] = cSnow.r;
      colors[i * 3 + 1] = cSnow.g;
      colors[i * 3 + 2] = cSnow.b;
    }
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.34,
    map: getSoftParticleTexture(),
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.94
  });
  crystalGroup.add(new THREE.Points(pGeo, pMat));

  await attachOrbitingPhotos(
    crystalGroup,
    data,
    [
      ['Pure Magic', '#38bdf8', '#f472b6'],
      ['Dream Globe', '#a855f7', '#fde047']
    ],
    8.6,
    1.1
  );

  const banner = document.getElementById('center-banner');
  const titleEl = document.getElementById('center-banner-title');
  const lines = [data.custom?.orbiting_text || 'PURE MAGIC', ...(data.sequences || [])];
  let idx = 0;
  banner.classList.add('visible');
  titleEl.textContent = lines[0];
  const timer = setInterval(() => {
    idx = (idx + 1) % lines.length;
    titleEl.textContent = lines[idx];
  }, 3600);
  cleanupScene = () => clearInterval(timer);
}

async function buildStarlightFireworksScene(data) {
  const bursts = [];
  const pTex = getSoftParticleTexture();
  const speedMul = getSpeedMultiplier(data.speed);

  function launchBurst() {
    const pCount = 130;
    const pos = new Float32Array(pCount * 3);
    const vel = [];
    const cx = (Math.random() - 0.5) * 18;
    const cy = 1 + Math.random() * 7;
    const cz = (Math.random() - 0.5) * 10;
    const isHeartBurst = Math.random() > 0.45;
    const hue = Math.random();
    const col = new THREE.Color().setHSL(hue, 0.95, 0.68);

    for (let i = 0; i < pCount; i++) {
      pos[i * 3] = cx;
      pos[i * 3 + 1] = cy;
      pos[i * 3 + 2] = cz;
      if (isHeartBurst) {
        const t = (i / pCount) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) * 0.04;
        const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.04;
        vel.push(new THREE.Vector3(hx * 7 * speedMul, hy * 7 * speedMul, (Math.random() - 0.5) * 1.4));
      } else {
        const phi = Math.acos(2 * Math.random() - 1);
        const theta = Math.random() * Math.PI * 2;
        const sp = (2.8 + Math.random() * 3.2) * speedMul;
        vel.push(new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * sp,
          Math.cos(phi) * sp,
          Math.sin(phi) * Math.sin(theta) * sp
        ));
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.45,
      color: col,
      map: pTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 1
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    bursts.push({ points, geo, mat, vel, life: 0, maxLife: 2.3 });
  }

  // Launch initial bursts immediately
  launchBurst();
  launchBurst();

  fwSystem = { bursts, timer: 0, launchBurst };

  // Floating romantic wishes & photo cards
  const texts = data.texts?.length ? data.texts : ['Shine Bright', 'Every Wish For You', 'Under The Stars'];
  const textGeo = new THREE.PlaneGeometry(5.2, 1.0);
  const sharedTextMats = texts.map((t) => new THREE.MeshBasicMaterial({
    map: makeTextTexture(t),
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    color: new THREE.Color('#fde68a')
  }));
  const imgList = data.images || [];
  const photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [makeFallbackCardTexture('Starlight Night', '#6366f1', '#ec4899')];
  const photoGeo = new THREE.PlaneGeometry(2.5, 2.5);
  const sharedPhotoMats = photoTextures.map((tex) => new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.02,
    side: THREE.FrontSide
  }));

  for (let i = 0; i < 10; i++) {
    const obj = createDoubleReadablePlane(textGeo, sharedTextMats[i % sharedTextMats.length]);
    obj.position.set(-14 + Math.random() * 28, -14 + Math.random() * 28, -10 + Math.random() * 14);
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind: 'text',
      fallSpeed: 1.0 + Math.random() * 0.8,
      swayAmp: 0.35,
      swayFreq: 0.5,
      phase: i,
      baseX: obj.position.x,
      rotSpeed: 0
    });
  }
  for (let i = 0; i < 6; i++) {
    const obj = createDoubleReadablePlane(photoGeo, sharedPhotoMats[i % sharedPhotoMats.length]);
    obj.position.set(-14 + Math.random() * 28, -14 + Math.random() * 28, -10 + Math.random() * 14);
    scene.add(obj);
    fallingItems.push({
      mesh: obj,
      kind: 'photo',
      fallSpeed: 0.9 + Math.random() * 0.7,
      swayAmp: 0.3,
      swayFreq: 0.45,
      phase: i,
      baseX: obj.position.x,
      rotSpeed: 0.1
    });
  }
}

function animateLoop() {
  const clock = new THREE.Clock();
  const baseHsl = hexToHsl(animData?.color || '#ff4fa3');
  const neonCol = new THREE.Color();

  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Gentle auto-drift when user is not actively dragging
    if (!camState.dragging) {
      camState.idleTime += dt;
      if (camState.idleTime > 2.2) {
        camState.targetYaw += Math.sin(elapsed * 0.35) * 0.0012;
      }
    }
    camState.yaw += (camState.targetYaw - camState.yaw) * 0.08;
    camState.pitch += (camState.targetPitch - camState.pitch) * 0.08;
    camState.distance += (camState.targetDistance - camState.distance) * 0.08;

    if (bouquetSystem) {
      if (bouquetSystem.started) {
        bouquetSystem.elapsed += dt;
      }
      const bt = bouquetSystem.elapsed;
      bouquetSystem.uniforms.uTime.value = bt;

      // Smooth macro pullback over first 2.4s after clicking START EXPERIENCE
      if (bouquetSystem.started && !bouquetSystem.pullbackDone) {
        const u = Math.min(1, bt / 2.4);
        const pull = u * u * (3 - 2 * u);
        camState.targetDistance = 6.8 * (1 - pull) + initialDist * pull;
        camLookTarget.set(0, 3.05 * (1 - pull) - 0.6 * pull, 1.0 * (1 - pull));
        if (u >= 1) bouquetSystem.pullbackDone = true;
      }

      if (bt > 0.9) {
        bouquetSystem.tagMesh.visible = true;
        bouquetSystem.cordLine.visible = true;
      }

      const topEl = document.getElementById('bouquet-top-line');
      const botEl = document.getElementById('bouquet-bottom-line');
      if (bouquetSystem.started && bt >= 1.1 && bt <= 5.4 && bouquetSystem.openingText) {
        topEl.classList.add('visible');
        const visChars = Math.min(bouquetSystem.openingText.length, Math.floor((bt - 1.1) * 18));
        topEl.textContent = bouquetSystem.openingText.slice(0, visChars);
      } else {
        topEl.classList.remove('visible');
      }

      if (bouquetSystem.started && bt >= 8.6 && bouquetSystem.closingText) {
        botEl.classList.add('visible');
        const fullLen = bouquetSystem.closingText.length;
        const visChars = Math.min(fullLen, Math.floor((bt - 8.6) * 16));
        const shown = bouquetSystem.closingText.slice(0, visChars);
        if (visChars < fullLen) {
          botEl.textContent = shown + (Math.floor(bt * 3) % 2 === 0 ? '|' : '');
        } else {
          botEl.textContent = `${shown} `;
          const heartSpan = document.createElement('span');
          heartSpan.style.color = bouquetSystem.heartColor;
          heartSpan.textContent = '♥';
          botEl.appendChild(heartSpan);
        }
      }
    }

    camera.position.x = camLookTarget.x + Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
    camera.position.y = camLookTarget.y + Math.sin(camState.pitch) * camState.distance;
    camera.position.z = camLookTarget.z + Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
    camera.lookAt(camLookTarget);

    // Smooth color transitions like the video (pink -> cyan -> magenta -> rose)
    if (textMaterials.length) {
      const shiftedHue = (baseHsl.h + Math.sin(elapsed * 0.25) * 0.18 + 1) % 1;
      neonCol.setHSL(shiftedHue, 0.92, 0.68);
      for (const m of textMaterials) {
        m.color.copy(neonCol);
      }
    }

    // Update falling 3D items
    for (const item of fallingItems) {
      item.mesh.position.y -= item.fallSpeed * dt;
      item.mesh.position.x = item.baseX + Math.sin(elapsed * item.swayFreq + item.phase) * item.swayAmp;
      if (item.kind !== 'text') {
        item.mesh.rotation.y += item.rotSpeed * dt;
      }
      if (item.mesh.position.y < -17) {
        item.mesh.position.y = 17;
        item.baseX = -15 + Math.random() * 30;
      }
    }

    // Update rising lanterns / wishes / velvet petals / fireflies
    for (const item of risingItems) {
      item.mesh.position.y += item.riseSpeed * dt;
      item.mesh.position.x = item.baseX + Math.sin(elapsed * item.swayFreq + item.phase) * item.swayAmp;
      if (item.rotSpeed) {
        item.mesh.rotation.y += item.rotSpeed * dt;
        item.mesh.rotation.z += item.rotSpeed * 0.6 * dt;
      }
      if (item.mesh.position.y > 17) {
        item.mesh.position.y = -17;
        item.baseX = -16 + Math.random() * 32;
      }
    }

    // Update 3D flapping butterflies in Fairy Garden
    for (const b of butterflies) {
      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.95;
      b.leftWing.rotation.y = -flap;
      b.rightWing.rotation.y = flap;
      b.root.position.x = b.baseX + Math.sin(elapsed * 0.55 * b.speed + b.phase) * 2.8;
      b.root.position.y = b.baseY + Math.cos(elapsed * 0.7 * b.speed + b.phase) * 1.6;
      b.root.position.z = b.baseZ + Math.sin(elapsed * 0.4 * b.speed + b.phase) * 1.8;
      b.root.rotation.y = Math.sin(elapsed * 0.55 * b.speed + b.phase) * 0.5;
    }

    // Update 3D Neon Warp Tunnel rings & cards
    for (const ring of tunnelRings) {
      ring.mesh.position.z += ring.speed * dt;
      if (!ring.isCard) {
        ring.mesh.rotation.z = Math.sin(elapsed * 0.4 + ring.baseRot) * 0.25;
      }
      if (ring.mesh.position.z > 14) {
        ring.mesh.position.z = -48;
      }
    }

    // Shooting stars sweep
    for (const s of shootingStars) {
      s.timer += dt;
      if (s.timer > s.delay) {
        s.line.position.x -= 22 * dt;
        s.line.position.y -= 11 * dt;
        if (s.line.position.x < -30) {
          s.line.position.set(20 + Math.random() * 14, 10 + Math.random() * 10, -16 - Math.random() * 12);
          s.timer = 0;
          s.delay = 3.5 + Math.random() * 5;
        }
      }
    }

    if (galaxyGroup) {
      galaxyGroup.rotation.y += dt * 0.25;
    }

    if (morphSystem) {
      morphSystem.timer += dt;
      if (morphSystem.timer > 4.2) {
        morphSystem.timer = 0;
        morphSystem.shapeIdx = (morphSystem.shapeIdx + 1) % morphSystem.shapes.length;
      }
      const posAttr = morphSystem.geo.attributes.position;
      const arr = posAttr.array;
      const target = morphSystem.shapes[morphSystem.shapeIdx];
      const lerpAlpha = Math.min(1, dt * 2.4);
      for (let i = 0; i < arr.length; i++) {
        arr[i] += (target[i] - arr[i]) * lerpAlpha;
      }
      posAttr.needsUpdate = true;
    }

    if (crystalGroup) {
      crystalGroup.rotation.y += dt * 0.26;
      const pulse = 1 + Math.sin(elapsed * 2.8) * 0.04;
      crystalGroup.scale.setScalar(pulse);
    }

    if (fwSystem) {
      fwSystem.timer += dt;
      if (fwSystem.timer > 1.15 && fwSystem.bursts.length < 7) {
        fwSystem.timer = 0;
        fwSystem.launchBurst();
      }
      for (let bIdx = fwSystem.bursts.length - 1; bIdx >= 0; bIdx--) {
        const b = fwSystem.bursts[bIdx];
        b.life += dt;
        const posAttr = b.geo.attributes.position;
        const arr = posAttr.array;
        for (let i = 0; i < b.vel.length; i++) {
          b.vel[i].y -= 2.2 * dt;
          b.vel[i].multiplyScalar(0.985);
          arr[i * 3] += b.vel[i].x * dt;
          arr[i * 3 + 1] += b.vel[i].y * dt;
          arr[i * 3 + 2] += b.vel[i].z * dt;
        }
        posAttr.needsUpdate = true;
        b.mat.opacity = Math.max(0, 1 - b.life / b.maxLife);
        if (b.life >= b.maxLife) {
          scene.remove(b.points);
          b.geo.dispose();
          b.mat.dispose();
          fwSystem.bursts.splice(bIdx, 1);
        }
      }
    }

    if (orbitRingGroup) {
      orbitRingGroup.rotation.y += dt * 0.28;
    }

    if (moonGroup) {
      moonGroup.rotation.y += dt * 0.22;
    }

    if (starsPoints) {
      starsPoints.rotation.y += dt * 0.015;
    }

    renderer.render(scene, camera);
  }
  tick();
}

/* Love Letter Typewriter Modal (00:27-00:32 in video) */
function openLetterModal() {
  const modal = document.getElementById('letter-modal');
  modal.classList.add('open');
  runLetterTypewriter();
}

function closeLetterModal() {
  if (typewriterTimer) {
    clearInterval(typewriterTimer);
    typewriterTimer = null;
  }
  document.getElementById('letter-modal').classList.remove('open');
}

function runLetterTypewriter() {
  if (typewriterTimer) {
    clearInterval(typewriterTimer);
    typewriterTimer = null;
  }
  const text = animData?.letter_text || DEMO_FALLBACK.letter_text;
  const bodyEl = document.getElementById('letter-body');
  const signEl = document.getElementById('letter-sign');
  signEl.classList.remove('visible');
  bodyEl.innerHTML = '<span id="typed-content"></span><span class="typing-cursor"></span>';

  const contentSpan = document.getElementById('typed-content');
  const chars = Array.from(text);
  let i = 0;

  typewriterTimer = setInterval(() => {
    if (i >= chars.length) {
      clearInterval(typewriterTimer);
      typewriterTimer = null;
      signEl.classList.add('visible');
      return;
    }
    contentSpan.textContent += chars[i];
    i++;
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }, 24);
}

function triggerSendLove() {
  const emojis = ['❤️', '💖', '💕', '💘', '💛', '✨'];
  for (let i = 0; i < 18; i++) {
    setTimeout(() => {
      const span = document.createElement('span');
      span.className = 'floating-heart-burst';
      span.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      span.style.left = `${15 + Math.random() * 70}vw`;
      span.style.bottom = `${10 + Math.random() * 25}vh`;
      document.body.appendChild(span);
      setTimeout(() => span.remove(), 1900);
    }, i * 55);
  }
}

/* Bootstrapping */
async function loadAnimationData() {
  if (!uuid) {
    const customTitles = {
      aurora_orbit: 'FOREVER US',
      celestial_moon: 'YOU ARE MY MOON',
      particle_morph: 'MY UNIVERSE',
      infinity_aurora: 'ENDLESS LOVE ∞',
      crystal_snowglobe: 'PURE MAGIC'
    };
    animData = {
      ...DEMO_FALLBACK,
      anim_type: demoStyle || DEMO_FALLBACK.anim_type,
      custom: {
        ...DEMO_FALLBACK.custom,
        orbiting_text: customTitles[demoStyle] || DEMO_FALLBACK.custom.orbiting_text
      }
    };
    prepareExperience();
    return;
  }

  const savedToken = sessionStorage.getItem(`unlock_${uuid}`) || '';
  const res = await fetch(`/api/animations/${encodeURIComponent(uuid)}`, {
    headers: savedToken ? { 'x-unlock-token': savedToken } : {}
  });
  const json = await res.json();

  if (!res.ok || !json.success) {
    document.getElementById('splash-title').textContent = 'Animation Not Found';
    document.getElementById('splash-sub').textContent = 'This link may have expired or been removed.';
    document.getElementById('start-btn').style.display = 'none';
    return;
  }

  if (json.locked) {
    showLockScreen(json);
    return;
  }

  animData = json.data;
  prepareExperience();
}

function showLockScreen(meta) {
  const lockScreen = document.getElementById('lock-screen');
  lockScreen.classList.add('visible');
  if (meta.hint) {
    document.getElementById('lock-hint').textContent = `💡 Hint: ${meta.hint}`;
  }
  document.getElementById('lock-brand').textContent = `Protected by ${meta.brandName || 'LoveCraft'}`;
}

async function submitUnlock() {
  const pass = document.getElementById('lock-input').value;
  const errEl = document.getElementById('lock-error');
  errEl.textContent = '';

  const res = await fetch(`/api/animations/${encodeURIComponent(uuid)}/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: pass })
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    errEl.textContent = data.error || 'Incorrect password.';
    return;
  }
  sessionStorage.setItem(`unlock_${uuid}`, data.token);
  document.getElementById('lock-screen').classList.remove('visible');
  await loadAnimationData();
}

async function prepareExperience() {
  document.title = `${animData.customer_name || 'Animation'} — ${animData.brandName || 'LoveCraft'}`;
  document.getElementById('brand-watermark').textContent = `Developed by ${animData.brandName || 'LoveCraft'}`;
  applySceneAtmosphere(animData.anim_type);

  initThreeBase();

  if (animData.anim_type === 'love_galaxy') {
    await buildLoveGalaxyScene(animData);
  } else if (animData.anim_type === 'particle_morph') {
    await buildParticleMorphScene(animData);
  } else if (animData.anim_type === 'infinity_aurora') {
    await buildInfinityAuroraScene(animData);
  } else if (animData.anim_type === 'crystal_snowglobe') {
    await buildCrystalSnowglobeScene(animData);
  } else if (animData.anim_type === 'starlight_fireworks') {
    await buildStarlightFireworksScene(animData);
  } else if (animData.anim_type === 'neon_tunnel') {
    await buildNeonTunnelScene(animData);
  } else if (animData.anim_type === 'floating_lanterns') {
    await buildLanternsScene(animData);
  } else if (animData.anim_type === 'aurora_orbit') {
    await buildAuroraOrbitScene(animData);
  } else if (animData.anim_type === 'sakura_dream') {
    await buildSakuraDreamScene(animData);
  } else if (animData.anim_type === 'fairy_garden') {
    await buildFairyGardenScene(animData);
  } else if (animData.anim_type === 'velvet_rose') {
    await buildVelvetRoseScene(animData);
  } else if (animData.anim_type === 'celestial_moon') {
    await buildCelestialMoonScene(animData);
  } else if (animData.anim_type === 'ascii_rose_bouquet') {
    await buildAsciiRoseBouquetScene(animData);
  } else {
    await buildLoveRainScene(animData);
    if (animData.anim_type !== 'love_rain') {
      setup2DOverlayModes(animData);
    }
  }

  musicCtrl.init({
    youtubeId: animData.youtube_id,
    preset: animData.custom?.music_preset || (animData.anim_type === 'birthday_celebration' ? 'happy_birthday' : 'romantic_pad'),
    onChange: (playing) => {
      const btn = document.getElementById('music-btn');
      btn.textContent = playing ? '🎵 MUSIC ON' : '🔇 MUSIC OFF';
    }
  });

  animateLoop();
}

function startExperience() {
  if (morphSystem) {
    morphSystem.shapeIdx = 0;
    morphSystem.timer = 0;
  }
  if (bouquetSystem) {
    bouquetSystem.elapsed = 0;
    bouquetSystem.started = true;
    bouquetSystem.pullbackDone = false;
  }
  document.getElementById('splash-screen').classList.add('hidden');
  document.getElementById('hud-layer').classList.add('visible');
  musicCtrl.start();
}

function zoomCamera(delta) {
  camState.targetDistance = Math.max(7, Math.min(34, camState.targetDistance + delta));
}

function resetCamera() {
  camState.targetYaw = 0;
  camState.targetPitch = 0.08;
  camState.targetDistance = initialDist;
  if (bouquetSystem) {
    bouquetSystem.pullbackDone = true;
    camLookTarget.set(0, -0.6, 0);
  } else {
    camLookTarget.set(0, 0, 0);
  }
}

// Bind globals for inline buttons
window.startExperience = startExperience;
window.submitUnlock = submitUnlock;
window.toggleMusic = () => musicCtrl.toggle();
window.zoomCamera = zoomCamera;
window.resetCamera = resetCamera;
window.openLetterModal = openLetterModal;
window.closeLetterModal = closeLetterModal;
window.replayLetter = runLetterTypewriter;
window.triggerSendLove = triggerSendLove;

loadAnimationData();
