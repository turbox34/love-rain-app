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
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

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
  canvas.width = 512;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 180);

  ctx.fillStyle = 'rgba(14, 8, 14, 0.94)';
  ctx.beginPath();
  ctx.roundRect(16, 16, 480, 148, 22);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 222, 230, 0.88)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Eyelet circle
  ctx.beginPath();
  ctx.arc(64, 90, 12, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#faf5f8';
  ctx.font = '600 44px Consolas, "Courier New", monospace';
  ctx.textBaseline = 'middle';
  const text = (label || 'for you').trim().toLowerCase().slice(0, 16);
  ctx.fillText(text, 106, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

let asciiPetalTex = null;
function getPetalAsciiStripTexture() {
  if (asciiPetalTex) return asciiPetalTex;
  const rows = 6;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 512);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 68px Consolas, "Courier New", monospace';
  ctx.textBaseline = 'middle';
  const phrase = 'besorynoeptfosmoolbhsulroseblushpeonybloomvelvetpetals';
  const rowH = canvas.height / rows;
  const cols = 24;
  const step = canvas.width / cols;
  for (let r = 0; r < rows; r++) {
    const shift = (r * 11) % phrase.length;
    const y = (r + 0.5) * rowH;
    for (let c = 0; c < cols; c++) {
      ctx.fillText(phrase[(shift + c) % phrase.length], c * step + 2, y);
    }
  }
  asciiPetalTex = new THREE.CanvasTexture(canvas);
  asciiPetalTex.wrapS = THREE.RepeatWrapping;
  asciiPetalTex.wrapT = THREE.RepeatWrapping;
  asciiPetalTex.colorSpace = THREE.SRGBColorSpace;
  asciiPetalTex.generateMipmaps = true;
  asciiPetalTex.minFilter = THREE.LinearMipmapLinearFilter;
  asciiPetalTex.magFilter = THREE.LinearFilter;
  return asciiPetalTex;
}

function makeBouquetHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 2, 128, 128, 126);
  g.addColorStop(0.0, 'rgba(255, 224, 238, 0.72)');
  g.addColorStop(0.28, 'rgba(225, 45, 110, 0.42)');
  g.addColorStop(0.62, 'rgba(130, 14, 56, 0.14)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

async function buildAsciiRoseBouquetScene(data) {
  if (starsPoints) starsPoints.visible = false;
  shootingStars.forEach((s) => { s.line.visible = false; });

  const palettes = {
    pink: {
      shadow: new THREE.Color(0.05, 0.002, 0.022),
      core: new THREE.Color(0.50, 0.022, 0.185),
      mid: new THREE.Color(0.76, 0.095, 0.335),
      outer: new THREE.Color(0.89, 0.35, 0.54),
      rim: new THREE.Color(0.97, 0.64, 0.77),
      bud: new THREE.Color(0.58, 0.02, 0.18),
      innerWrapDark: new THREE.Color(0.11, 0.012, 0.045),
      innerWrapLit: new THREE.Color(0.42, 0.075, 0.205),
      leafDark: new THREE.Color(0.012, 0.088, 0.042),
      leafMid: new THREE.Color(0.038, 0.225, 0.110),
      leafBright: new THREE.Color(0.085, 0.375, 0.195),
      wrapHi: new THREE.Color(0.76, 0.75, 0.80),
      wrapLo: new THREE.Color(0.15, 0.14, 0.18),
      ribHi: new THREE.Color(0.84, 0.83, 0.88),
      ribLo: new THREE.Color(0.17, 0.16, 0.20),
      heart: '#e83874',
      bg: 'radial-gradient(circle at 50% 42%, rgba(98, 8, 38, 0.40) 0%, rgba(30, 2, 12, 0.68) 44%, rgba(9, 1, 4, 0.96) 74%, #020001 100%)',
      fogHex: 0x090104,
      glowHex: 0xc2255c
    },
    red: {
      shadow: new THREE.Color(0.035, 0.002, 0.008),
      core: new THREE.Color(0.46, 0.015, 0.058),
      mid: new THREE.Color(0.74, 0.058, 0.145),
      outer: new THREE.Color(0.90, 0.28, 0.36),
      rim: new THREE.Color(0.98, 0.58, 0.66),
      bud: new THREE.Color(0.36, 0.012, 0.045),
      innerWrapDark: new THREE.Color(0.11, 0.010, 0.024),
      innerWrapLit: new THREE.Color(0.38, 0.05, 0.11),
      leafDark: new THREE.Color(0.012, 0.085, 0.040),
      leafMid: new THREE.Color(0.036, 0.215, 0.105),
      leafBright: new THREE.Color(0.082, 0.355, 0.185),
      wrapHi: new THREE.Color(0.80, 0.77, 0.76),
      wrapLo: new THREE.Color(0.15, 0.13, 0.14),
      ribHi: new THREE.Color(0.88, 0.85, 0.84),
      ribLo: new THREE.Color(0.18, 0.16, 0.17),
      heart: '#f0244a',
      bg: 'radial-gradient(circle at 50% 42%, rgba(105, 6, 20, 0.38) 0%, rgba(34, 2, 7, 0.66) 44%, rgba(9, 1, 3, 0.96) 74%, #020001 100%)',
      fogHex: 0x090103,
      glowHex: 0xc81c3a
    },
    white: {
      shadow: new THREE.Color(0.11, 0.10, 0.13),
      core: new THREE.Color(0.42, 0.38, 0.44),
      mid: new THREE.Color(0.72, 0.69, 0.74),
      outer: new THREE.Color(0.92, 0.90, 0.94),
      rim: new THREE.Color(1.0, 0.98, 1.0),
      bud: new THREE.Color(0.36, 0.32, 0.38),
      innerWrapDark: new THREE.Color(0.15, 0.13, 0.17),
      innerWrapLit: new THREE.Color(0.38, 0.35, 0.40),
      leafDark: new THREE.Color(0.016, 0.095, 0.050),
      leafMid: new THREE.Color(0.045, 0.23, 0.12),
      leafBright: new THREE.Color(0.095, 0.37, 0.20),
      wrapHi: new THREE.Color(0.84, 0.83, 0.86),
      wrapLo: new THREE.Color(0.18, 0.17, 0.21),
      ribHi: new THREE.Color(0.92, 0.91, 0.94),
      ribLo: new THREE.Color(0.22, 0.21, 0.25),
      heart: '#f6e0ea',
      bg: 'radial-gradient(circle at 50% 42%, rgba(110, 98, 124, 0.28) 0%, rgba(28, 22, 34, 0.60) 44%, rgba(9, 7, 13, 0.96) 74%, #020104 100%)',
      fogHex: 0x08070b,
      glowHex: 0xead8e8
    }
  };

  const themeKey = (data.custom?.bouquet_theme || 'pink').toLowerCase();
  const theme = palettes[themeKey] || palettes.pink;
  document.body.style.background = theme.bg;
  scene.fog = new THREE.FogExp2(theme.fogHex, 0.011);

  const group = new THREE.Group();
  scene.add(group);

  const uniforms = {
    uTime: { value: 0 },
    uGlow: { value: 0 },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uAtlas: { value: getAsciiAtlasTexture() },
    uPetalTex: { value: getPetalAsciiStripTexture() },
    uShadow: { value: theme.shadow },
    uCore: { value: theme.core },
    uMid: { value: theme.mid },
    uOuter: { value: theme.outer },
    uRim: { value: theme.rim },
    uBud: { value: theme.bud }
  };

  // ------------------------------------------------------------------
  // 1. SMOOTH SCULPTED 3D ROSE PETAL MESHES (Silky Beaded Velvet)
  // ------------------------------------------------------------------
  const rPos = [];
  const rNorm = [];
  const rBudNorm = [];
  const rUv = [];
  const rRowMeta = []; // x=cols, y=rows, z=rowShift, w=whorlFrac
  const rTiming = [];  // x=unlock, y=bloomDur, z=isHero(1/0), w=petalOrder
  const rOrigin = [];  // bud coordinates
  const rIndices = [];
  const roseCores = [];

  let vOffset = 0;

  function computeSmoothGridNormals(grid, segU, segV) {
    const stride = segV + 1;
    const acc = Array.from({ length: grid.length }, () => new THREE.Vector3());
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    const fn = new THREE.Vector3();
    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = iu * stride + iv;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        e1.subVectors(grid[b], grid[a]);
        e2.subVectors(grid[c], grid[a]);
        fn.crossVectors(e1, e2);
        acc[a].add(fn); acc[b].add(fn); acc[c].add(fn);
        e1.subVectors(grid[d], grid[b]);
        e2.subVectors(grid[c], grid[b]);
        fn.crossVectors(e1, e2);
        acc[b].add(fn); acc[d].add(fn); acc[c].add(fn);
      }
    }
    for (let i = 0; i < acc.length; i++) {
      if (acc[i].lengthSq() > 1e-10) acc[i].normalize();
      else acc[i].set(0, 0, 1);
    }
    return acc;
  }

  function appendPetal(centerVec, roseEuler, radius, ringR, phi, pWidth, pHeight, openTilt, budTilt, whorlFrac, unlockT, isHero, petalSeed, segU = 16, segV = 20) {
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    const qRose = new THREE.Quaternion().setFromEuler(roseEuler);

    const zBase = whorlFrac < 0.15 ? radius * 0.04 : -radius * (0.16 * (1 - whorlFrac) * 0.20 + 0.06 * whorlFrac);
    const baseLocal = new THREE.Vector3(ringR * cosP, ringR * sinP, zBase);
    const qSpin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), phi - Math.PI * 0.5);
    const qOpen = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), openTilt);
    const qBud = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), budTilt);

    const gridOpen = [];
    const gridBud = [];
    // Crisp silky crystal micro-beads matching the smooth embroidered rose texture
    const cols = Math.max(18.0, pWidth * 24.0);
    const rows = Math.max(14.0, pHeight * 24.0);
    const rowShift = (petalSeed * 0.173) % 1.0;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      // Broad cupped rose petal with soft organic edge ruffle
      const envW = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.86, 0.12 + 0.74 * u))), 0.42);
      const ruffle = Math.pow(u, 2.0) * 0.022 * pHeight;

      for (let iv = 0; iv <= segV; iv++) {
        const v = -1 + 2 * (iv / segV);
        const topCurve = -Math.pow(v * v, 1.4) * 0.15 * pHeight * u;
        const lipWave = Math.sin(v * Math.PI * 2.5 + petalSeed * 2.3) * ruffle + topCurve;
        const x = v * pWidth * 0.5 * envW;
        const y = u * pHeight + lipWave;

        // Deep inner bowl + generous curled outer lip so every petal edge separates clearly
        const cupZOpen = (v * v) * pWidth * (0.22 + 0.14 * (1 - whorlFrac)) * Math.sin(u * Math.PI * 0.85)
          - Math.pow(Math.max(0, u - 0.56) / 0.44, 1.85) * pHeight * (0.25 + 0.22 * whorlFrac);
        const cupZBud = (v * v) * pWidth * 0.30 * Math.sin(u * Math.PI * 0.90)
          + Math.pow(Math.max(0, u), 1.65) * pHeight * 0.24;

        const pO = new THREE.Vector3(x * 0.98, y, cupZOpen).applyQuaternion(qOpen).applyQuaternion(qSpin).add(baseLocal).applyQuaternion(qRose);
        const pB = new THREE.Vector3(x * 0.54, y * 0.64, cupZBud).applyQuaternion(qBud).applyQuaternion(qSpin).add(baseLocal.clone().multiplyScalar(0.34)).applyQuaternion(qRose);

        gridOpen.push(pO);
        gridBud.push(pB);

        rPos.push(centerVec.x + pO.x, centerVec.y + pO.y, centerVec.z + pO.z);
        rOrigin.push(centerVec.x + pB.x, centerVec.y + pB.y, centerVec.z + pB.z);
        rUv.push(iv / segV, u);
        rRowMeta.push(cols, rows, rowShift, whorlFrac);
        rTiming.push(unlockT, isHero ? 1.5 : 1.4, isHero ? 1.0 : 0.0, petalSeed % 1);
      }
    }

    const normOpen = computeSmoothGridNormals(gridOpen, segU, segV);
    const normBud = computeSmoothGridNormals(gridBud, segU, segV);
    for (let i = 0; i < normOpen.length; i++) {
      rNorm.push(normOpen[i].x, normOpen[i].y, normOpen[i].z);
      rBudNorm.push(normBud[i].x, normBud[i].y, normBud[i].z);
    }

    const stride = segV + 1;
    for (let iu = 0; iu < segU; iu++) {
      for (let iv = 0; iv < segV; iv++) {
        const a = iu * stride + iv;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        rIndices.push(vOffset + a, vOffset + b, vOffset + c);
        rIndices.push(vOffset + b, vOffset + d, vOffset + c);
      }
    }
    vOffset += gridOpen.length;
  }

  function addLayeredRose(centerVec, radius, pitchX, yawY, unlockT, isHero, seedBase, isBud = false) {
    const roseEuler = new THREE.Euler(-pitchX, yawY, 0, 'YXZ');

    // Small rich ruby inner heart tucked behind central spiral petals (never poking out as a black hole!)
    const coreGeo = new THREE.SphereGeometry(radius * (isBud ? 0.16 : 0.09), 16, 14);
    const coreMat = new THREE.MeshBasicMaterial({ color: theme.core });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.copy(centerVec);
    coreMesh.visible = true;
    group.add(coreMesh);
    roseCores.push({ mesh: coreMesh, unlockT });

    let whorls;
    if (isBud) {
      whorls = [
        { count: 3, r: 0.01, w: 0.44, h: 0.54, open: 1.50, bud: 1.56, wf: 0.06 },
        { count: 4, r: 0.07, w: 0.62, h: 0.68, open: 1.32, bud: 1.48, wf: 0.28 },
        { count: 5, r: 0.15, w: 0.78, h: 0.78, open: 1.12, bud: 1.40, wf: 0.58 },
        { count: 5, r: 0.22, w: 0.86, h: 0.82, open: 0.94, bud: 1.32, wf: 0.86 }
      ];
    } else if (isHero) {
      // Bold, distinct sculpted rose whorls (clear layered petals + tight spiral center!)
      whorls = [
        { count: 3, r: 0.002, w: 0.34, h: 0.38, open: 1.54, bud: 1.58, wf: 0.02 },
        { count: 4, r: 0.028, w: 0.48, h: 0.50, open: 1.38, bud: 1.52, wf: 0.12 },
        { count: 5, r: 0.085, w: 0.66, h: 0.62, open: 1.18, bud: 1.44, wf: 0.28 },
        { count: 5, r: 0.165, w: 0.86, h: 0.74, open: 0.94, bud: 1.34, wf: 0.48 },
        { count: 6, r: 0.265, w: 1.04, h: 0.84, open: 0.68, bud: 1.24, wf: 0.70 },
        { count: 6, r: 0.385, w: 1.22, h: 0.94, open: 0.40, bud: 1.12, wf: 0.92 }
      ];
    } else {
      whorls = [
        { count: 3, r: 0.004, w: 0.36, h: 0.40, open: 1.54, bud: 1.58, wf: 0.03 },
        { count: 4, r: 0.035, w: 0.52, h: 0.52, open: 1.36, bud: 1.50, wf: 0.16 },
        { count: 5, r: 0.105, w: 0.72, h: 0.64, open: 1.12, bud: 1.42, wf: 0.38 },
        { count: 5, r: 0.20, w: 0.92, h: 0.76, open: 0.82, bud: 1.32, wf: 0.66 },
        { count: 6, r: 0.33, w: 1.16, h: 0.88, open: 0.48, bud: 1.18, wf: 0.94 }
      ];
    }

    let pCounter = seedBase;
    whorls.forEach((wl, wi) => {
      const angOffset = wi * 0.72 + seedBase * 0.3;
      const segU = isHero ? 18 : (isBud ? 12 : 14);
      const segV = isHero ? 24 : (isBud ? 16 : 18);
      for (let i = 0; i < wl.count; i++) {
        const phi = angOffset + (i / wl.count) * Math.PI * 2 + Math.sin(pCounter * 1.7) * 0.06;
        const sizeJit = 0.95 + 0.10 * ((pCounter * 0.37) % 1);
        appendPetal(
          centerVec,
          roseEuler,
          radius,
          radius * wl.r,
          phi,
          radius * wl.w * sizeJit,
          radius * wl.h * sizeJit,
          wl.open,
          wl.bud,
          wl.wf,
          unlockT + wi * 0.05,
          isHero,
          pCounter * 0.137,
          segU,
          segV
        );
        pCounter++;
      }
    });
  }

  // Exact 6-rose dome + clearly visible lower-center ruby rosebud matching reference screenshot
  const roseDefs = [
    { pos: new THREE.Vector3(0.0, 2.22, 1.24), r: 1.46, px: 0.56, py: 0.0, t: -10.0, hero: true, bud: false },
    { pos: new THREE.Vector3(-1.54, 3.46, -0.05), r: 1.16, px: 0.74, py: -0.28, t: 0.15, hero: false, bud: false },
    { pos: new THREE.Vector3(1.54, 3.44, -0.05), r: 1.16, px: 0.74, py: 0.28, t: 0.35, hero: false, bud: false },
    { pos: new THREE.Vector3(0.0, 4.18, -0.58), r: 1.06, px: 0.86, py: 0.0, t: 0.55, hero: false, bud: false },
    { pos: new THREE.Vector3(-2.02, 1.98, 0.22), r: 1.08, px: 0.68, py: -0.40, t: 0.75, hero: false, bud: false },
    { pos: new THREE.Vector3(2.02, 1.96, 0.22), r: 1.08, px: 0.68, py: 0.40, t: 0.95, hero: false, bud: false },
    { pos: new THREE.Vector3(0.0, 0.16, 1.46), r: 0.52, px: 0.54, py: 0.0, t: 1.15, hero: false, bud: true }
  ];
  roseDefs.forEach((rd, idx) => addLayeredRose(rd.pos, rd.r, rd.px, rd.py, rd.t, rd.hero, idx * 17 + 3, rd.bud));

  const roseGeo = new THREE.BufferGeometry();
  roseGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  roseGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rNorm, 3));
  roseGeo.setAttribute('aBudNormal', new THREE.Float32BufferAttribute(rBudNorm, 3));
  roseGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  roseGeo.setAttribute('aRowMeta', new THREE.Float32BufferAttribute(rRowMeta, 4));
  roseGeo.setAttribute('aTiming', new THREE.Float32BufferAttribute(rTiming, 4));
  roseGeo.setAttribute('aBudPos', new THREE.Float32BufferAttribute(rOrigin, 3));
  roseGeo.setIndex(rIndices);

  const roseMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    depthTest: true,
    depthWrite: true,
    transparent: false,
    vertexShader: `
      attribute vec3 aBudNormal;
      attribute vec4 aRowMeta;
      attribute vec4 aTiming;
      attribute vec3 aBudPos;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec4 vMeta;
      varying float vVisible;
      varying float vBloom;
      varying float vCamDist;

      float sstep(float e0, float e1, float x) {
        float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
        return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
      }

      void main() {
        float unlockT = aTiming.x;
        float dur = aTiming.y;
        float isHero = aTiming.z;
        float bloom = isHero > 0.5
          ? (0.86 + 0.14 * sstep(0.0, 1.6, uTime))
          : sstep(unlockT, unlockT + dur, uTime);
        float vis = isHero > 0.5 ? 1.0 : (0.72 + 0.28 * sstep(0.0, unlockT + 0.4, uTime));

        vec3 p = mix(aBudPos, position, bloom);
        if (isHero < 0.5 && bloom < 0.05) {
          p = mix(aBudPos, p, 0.85 + 0.15 * vis);
        }

        // Ultra-gentle breathing breeze
        p.x += sin(uTime * 0.75 + position.y * 0.36) * 0.02;
        p.z += cos(uTime * 0.65 + position.x * 0.32) * 0.015;

        vec3 n = normalize(mix(aBudNormal, normal, bloom));
        vec4 worldPos = modelMatrix * vec4(p, 1.0);
        vUv = uv;
        vNormalW = normalize(mat3(modelMatrix) * n);
        vec3 toCam = cameraPosition - worldPos.xyz;
        vCamDist = length(toCam);
        vViewDir = toCam / max(0.0001, vCamDist);
        vMeta = aRowMeta;
        vVisible = vis;
        vBloom = bloom;

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uShadow;
      uniform vec3 uCore;
      uniform vec3 uMid;
      uniform vec3 uOuter;
      uniform vec3 uRim;
      uniform vec3 uBud;
      uniform float uGlow;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec4 vMeta;
      varying float vVisible;
      varying float vBloom;
      varying float vCamDist;

      void main() {
        if (vVisible < 0.04) discard;

        float u = vUv.y;
        float v = vUv.x;
        float wf = vMeta.w;

        vec3 N = normalize(vNormalW);
        if (!gl_FrontFacing) N = -N;

        vec3 keyDir = normalize(vec3(0.24, 0.76, 0.60));
        vec3 fillDir = normalize(vec3(-0.48, 0.22, 0.84));
        float ndK = max(0.0, dot(N, keyDir));
        float ndF = max(0.0, dot(N, fillDir));
        float fresnel = pow(1.0 - max(0.0, dot(N, normalize(vViewDir))), 2.4);

        // Strong per-petal depth gradient: deep wine crevices at base (u=0) -> luminous rose curl at tip (u=1)
        float ao = smoothstep(0.06, 0.88, u);
        float tipRim = smoothstep(0.74, 0.99, u);
        float sideRim = smoothstep(0.84, 1.0, abs(v * 2.0 - 1.0));
        // Deep jewel-ruby hearts transitioning into dusty-rose curled outer petals
        float whorlRich = mix(0.58, 1.0, smoothstep(0.0, 0.85, wf));
        float lit = clamp(0.04 + 0.26 * ndK + 0.08 * ndF + 0.50 * ao + 0.16 * wf, 0.0, 1.0);

        // Rich velvety burgundy -> ruby crimson -> rose pink palette
        vec3 baseCol = mix(uShadow, uCore, smoothstep(0.05, 0.44, lit));
        baseCol = mix(baseCol, uMid, smoothstep(0.42, 0.76, lit));
        baseCol = mix(baseCol, uOuter, smoothstep(0.74, 1.0, lit) * whorlRich);
        baseCol = mix(uBud, baseCol, 0.35 + 0.65 * vBloom);

        // Soft, luminous silky crystal micro-bead rows over velvety ruby-crimson cushion
        float widthProfile = mix(0.52, 1.0, smoothstep(0.0, 0.55, u)) * (1.0 - 0.16 * smoothstep(0.80, 1.0, u));
        float gx = (v - 0.5) * vMeta.x * widthProfile;
        float gy = u * vMeta.y;
        float rowIdx = floor(gy);
        float gxStagger = gx + 0.5 * mod(rowIdx, 2.0);
        vec2 cell = vec2(fract(gxStagger) - 0.5, fract(gy) - 0.5);
        float dBead = length(cell);

        float aa = clamp(vCamDist * 0.011, 0.08, 0.26);
        float bead = 1.0 - smoothstep(0.38 - aa, 0.38 + aa, dBead);
        float beadPearl = exp(-dBead * dBead * 11.0);

        // Rich velvet crimson backing (silky gradient, no harsh black zebra contrast)
        float edgeGlow = clamp(tipRim * 0.95 + sideRim * 0.30, 0.0, 1.0);
        vec3 backing = mix(uShadow * 0.95, baseCol * (0.32 + 0.30 * ao), 0.25 + 0.75 * ao);
        vec3 beadCol = mix(uCore * 1.04, baseCol * 1.08, 0.24 + 0.76 * lit);
        beadCol = mix(beadCol, uOuter, (0.12 + 0.58 * edgeGlow) * whorlRich);
        beadCol += uRim * (beadPearl * (0.12 + 0.34 * edgeGlow * whorlRich) + fresnel * 0.20 * whorlRich);

        // Luminous pearl-rose rim along the curled petal lip
        float lipLine = smoothstep(0.90, 0.98, u);
        beadCol = mix(beadCol, uRim, lipLine * 0.40 * whorlRich);

        vec3 col = mix(backing, beadCol, bead * (0.68 + 0.32 * edgeGlow));
        col += uRim * (tipRim * 0.11 + fresnel * 0.06);

        // Gentle velvety bloom pulse without blowing out highlights
        col += mix(uMid, uRim, 0.40) * (bead * uGlow * 0.26 + uGlow * 0.05);
        col *= (0.48 + 0.52 * vVisible);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const roseMesh = new THREE.Mesh(roseGeo, roseMat);
  group.add(roseMesh);

  // ------------------------------------------------------------------
  // 2. SOLID VELVET OCCLUSION LINER (tucked cleanly inside chalice silhouette)
  // ------------------------------------------------------------------
  const waistY = -3.12;
  const topCupY = 0.65;
  const botFlareY = -4.55;
  function wrapHalfWidthAt(y) {
    if (y >= waistY) {
      const u = Math.max(0, Math.min(1, (y - waistY) / (topCupY - waistY)));
      // Smooth rounded goblet curve tapering gently to hug the emerald leaves (zero stiff wings!)
      const bell = Math.sin(u * Math.PI * 0.66);
      return 0.54 + 2.02 * Math.pow(bell, 0.78);
    }
    const u = Math.max(0, Math.min(1, (waistY - y) / (waistY - botFlareY)));
    return 0.54 + 0.40 * Math.pow(u, 0.85);
  }
  function wrapVEdgeAt(x) {
    return waistY + 0.62 + 0.58 * Math.pow(Math.abs(x), 1.42);
  }

  const coneSegY = 32;
  const coneSegX = 48;
  const occPos = [];
  const occIdx = [];
  for (let iy = 0; iy <= coneSegY; iy++) {
    const v = iy / coneSegY;
    const y = topCupY - v * (topCupY - botFlareY);
    const halfW = wrapHalfWidthAt(y) * 0.90;
    for (let ix = 0; ix <= coneSegX; ix++) {
      const theta = (ix / coneSegX) * Math.PI * 2;
      const x = halfW * Math.sin(theta);
      const z = halfW * 0.42 * Math.cos(theta);
      const vEdgeY = wrapVEdgeAt(x);
      if (z > 0.02 && y > waistY + 0.35 && y > vEdgeY) {
        occPos.push(x, vEdgeY, z);
      } else {
        occPos.push(x, y, z);
      }
    }
  }
  for (let iy = 0; iy < coneSegY; iy++) {
    for (let ix = 0; ix < coneSegX; ix++) {
      const a = iy * (coneSegX + 1) + ix;
      const b = a + 1;
      const c = a + coneSegX + 1;
      const d = c + 1;
      occIdx.push(a, c, b, b, c, d);
    }
  }
  const occGeo = new THREE.BufferGeometry();
  occGeo.setAttribute('position', new THREE.Float32BufferAttribute(occPos, 3));
  occGeo.setIndex(occIdx);
  const occMat = new THREE.MeshBasicMaterial({
    color: 0x090105,
    side: THREE.DoubleSide
  });
  group.add(new THREE.Mesh(occGeo, occMat));

  const bowY = -3.08;
  const bowZ = 0.78;

  // ------------------------------------------------------------------
  // 3. HIGH-DENSITY BEADED CHALICE WRAP, BURGUNDY CUP, LEAVES & BOW
  // ------------------------------------------------------------------
  const pPos = [];
  const pCol = [];
  const pSize = [];
  const pUnlock = [];
  const pAlpha = [];

  function addDot(x, y, z, col, sz, unl, alp) {
    pPos.push(x, y, z);
    pCol.push(col.r, col.g, col.b);
    pSize.push(sz);
    pUnlock.push(unl);
    pAlpha.push(alp);
  }

  // A. Deep Burgundy-Garnet Inner Bouquet Cup (fills entire upper cup smoothly out to the leaves!)
  const collarRows = 42;
  for (let ir = 0; ir < collarRows; ir++) {
    const u = ir / (collarRows - 1);
    const y = -2.35 + u * 3.85; // -2.35 up to +1.50
    const radX = Math.max(0.45, (y >= waistY ? wrapHalfWidthAt(Math.min(topCupY, y)) * 0.96 : 0.55));
    const radZ = 0.34 + 0.68 * Math.pow(u, 0.78);
    const nDots = Math.max(24, Math.round(radX * 32));
    for (let ic = 0; ic < nDots; ic++) {
      const jit = ((ir * 17 + ic * 31) % 11) * 0.03 - 0.15;
      const stagger = (ir % 2) * (0.5 / nDots);
      const ang = -Math.PI * 0.85 + ((ic / (nDots - 1)) + stagger) * Math.PI * 1.70 + jit * 0.03;
      const x = Math.sin(ang) * radX;
      const z = Math.cos(ang) * radZ - 0.02;
      if (z < -0.45) continue;
      const shade = 0.18 + 0.56 * u + 0.18 * Math.sin(ang * 5.0 + ir * 0.4);
      const col = theme.innerWrapDark.clone().lerp(theme.innerWrapLit, shade);
      addDot(x, y, z, col, 6.2, 0.08 + 0.15 * u, 0.90);
    }
  }

  // B. Smoothly Blended Chalice Silver-Pearl Wrapper (even bead spacing, zero zipper edge stripes!)
  const nConeRows = 112;
  for (let iy = 0; iy < nConeRows; iy++) {
    const v = iy / (nConeRows - 1);
    const y = topCupY - v * (topCupY - botFlareY);
    const halfW = wrapHalfWidthAt(y);
    const isLowerFlare = y < waistY;
    // Uniform arc-length bead density across front face so edges never look striped
    const colsCount = Math.max(48, Math.round(halfW * 38));
    for (let ic = 0; ic < colsCount; ic++) {
      const stagger = (iy % 2) * 0.5;
      const jit = ((iy * 13 + ic * 29) % 9) * 0.04 - 0.16;
      const sNorm = -1 + 2 * ((ic + stagger + jit * 0.25) / colsCount);
      const theta = Math.asin(Math.max(-0.995, Math.min(0.995, sNorm)));
      const foldWave = Math.sin(theta * 8.0 + y * 0.42);
      const pleatR = 1.0 + 0.022 * foldWave;
      const x = halfW * pleatR * Math.sin(theta);
      const z = halfW * 0.42 * pleatR * Math.cos(theta);

      const vEdgeY = wrapVEdgeAt(x);
      if (z > 0.02 && y > waistY + 0.35 && y > vEdgeY) continue;

      const frontBias = Math.min(1, Math.max(0.18, 0.44 + 0.56 * Math.cos(theta)));
      const fold = 0.5 + 0.5 * foldWave;
      const shade = 0.56 * frontBias + 0.44 * fold;

      let c;
      let alp;
      if (isLowerFlare) {
        const fadeDown = 1.0 - Math.max(0, (waistY - y) / (waistY - botFlareY)) * 0.65;
        c = theme.wrapLo.clone().lerp(theme.wrapHi, shade * 0.44 * fadeDown);
        alp = (0.48 + 0.28 * frontBias) * fadeDown;
      } else {
        // Smooth vertical & rim blend from deep burgundy upper cup into luminous silver-pearl wrap
        const hNorm = Math.min(1.0, Math.max(0.0, (topCupY - y) / (topCupY - waistY)));
        const silverFrac = Math.pow(hNorm, 0.72);
        const silverCol = theme.wrapLo.clone().lerp(theme.wrapHi, shade);
        const rimTint = theme.innerWrapDark.clone().lerp(theme.innerWrapLit, 0.45 + 0.40 * shade);
        c = rimTint.lerp(silverCol, silverFrac);
        alp = (0.62 + 0.28 * frontBias) * (0.45 + 0.55 * silverFrac);
      }
      const isVEdge = !isLowerFlare && z > 0.02 && y > waistY + 0.35 && Math.abs(y - vEdgeY) < 0.13;
      addDot(
        x,
        y,
        z,
        isVEdge ? theme.wrapHi : c,
        isVEdge ? 6.2 : 5.4,
        0.10 + 0.16 * Math.max(0, (y - waistY) / 3.8),
        isVEdge ? 0.86 : alp
      );
    }
  }

  // C. Compact Emerald Serrated Rose Foliage tucked naturally around the rose dome & chalice rim
  function addLeafBlade(bx, by, bz, ang, len, wid, tiltZ, unl) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const rowsU = 13;
    for (let iu = 0; iu < rowsU; iu++) {
      const u = (iu + 0.35) / rowsU;
      const serrate = 1.0 + 0.12 * Math.sin(u * Math.PI * 10.0);
      const halfSpan = Math.pow(Math.sin(u * Math.PI), 0.72) * wid * serrate;
      const nv = Math.max(4, Math.round(halfSpan * 20));
      for (let iv = 0; iv < nv; iv++) {
        const v = nv === 1 ? 0 : -1 + 2 * (iv / (nv - 1));
        const lx = v * halfSpan;
        const ly = u * len;
        const wx = bx + lx * ca - ly * sa;
        const wy = by + lx * sa + ly * ca;
        const wz = bz + (1 - v * v) * 0.12 + u * tiltZ;
        const vein = Math.exp(-v * v * 12.0) * 0.22;
        const shade = Math.min(1.0, 0.16 + 0.52 * u + 0.24 * (1 - Math.abs(v)) + vein);
        const c = theme.leafDark.clone().lerp(theme.leafMid, Math.min(1, shade * 1.15));
        const cLit = c.lerp(theme.leafBright, Math.max(0, shade - 0.45) * 1.35);
        addDot(wx, wy, wz, cLit, 5.5, unl, 0.94);
      }
    }
  }

  // Natural emerald leaves peeking gracefully out around left/right roses & cradling the lower dome
  const leafDefs = [
    [-1.78, 0.22, 0.62, 0.98, 0.96, 0.35, 0.06],
    [-2.25, 0.75, 0.42, 0.82, 1.02, 0.36, 0.0],
    [-2.62, 1.38, 0.18, 0.64, 0.96, 0.34, -0.06],
    [-2.74, 2.08, -0.06, 0.46, 0.92, 0.33, -0.10],
    [-2.42, 2.86, -0.22, 0.30, 0.86, 0.31, -0.14],
    [-1.82, 3.68, -0.35, 0.20, 0.78, 0.28, -0.16],
    [-1.18, 0.28, 0.88, 0.86, 0.80, 0.30, 0.10],
    [-0.78, -0.16, 0.88, 1.14, 0.76, 0.29, 0.10],
    [1.78, 0.22, 0.62, -0.98, 0.96, 0.35, 0.06],
    [2.25, 0.75, 0.42, -0.82, 1.02, 0.36, 0.0],
    [2.62, 1.38, 0.18, -0.64, 0.96, 0.34, -0.06],
    [2.74, 2.08, -0.06, -0.46, 0.92, 0.33, -0.10],
    [2.42, 2.86, -0.22, -0.30, 0.86, 0.31, -0.14],
    [1.82, 3.68, -0.35, -0.20, 0.78, 0.28, -0.16],
    [1.18, 0.28, 0.88, -0.86, 0.80, 0.30, 0.10],
    [0.78, -0.16, 0.88, -1.14, 0.76, 0.29, 0.10],
    [-0.48, 0.22, 1.10, 0.60, 0.66, 0.26, 0.12],
    [0.48, 0.22, 1.10, -0.60, 0.66, 0.26, 0.12]
  ];
  leafDefs.forEach(([x, y, z, a, len, wid, tz], idx) => {
    addLeafBlade(x, y, z, a, len, wid, tz, 0.10 + 0.14 * (idx / leafDefs.length));
  });

  // D. Delicate Translucent-Dark & Pearl-Silver Beaded Ribbon Bow + Short Soft Tails
  for (const side of [-1, 1]) {
    const steps = 170;
    for (let it = 0; it < steps; it++) {
      const u = it / (steps - 1);
      const tAng = u * Math.PI * 2;
      const lx = side * (0.12 + 1.48 * Math.pow(Math.sin(tAng * 0.5), 0.86));
      const ly = bowY - 0.08 * Math.sin(tAng * 0.5) + Math.sin(tAng) * (0.40 + 0.08 * Math.sin(tAng * 0.5));
      const isFront = Math.cos(tAng) > -0.10;
      const lz = bowZ + (isFront ? 0.18 : 0.02) + Math.sin(tAng * 0.5) * 0.08;
      const bandW = 0.07 + 0.13 * Math.pow(Math.sin(tAng * 0.5), 0.72);
      for (let ws = -4; ws <= 4; ws++) {
        const wf = (ws + ((it % 2) * 0.35 - 0.175)) / 4;
        const innerFold = isFront ? 1.0 : 0.30;
        const isEdge = Math.abs(wf) > 0.74;
        const edgeBead = isEdge ? 0.96 : (0.20 + 0.18 * (1.0 - Math.abs(wf)));
        const shade = Math.min(1, innerFold * edgeBead);
        const rc = theme.ribLo.clone().lerp(theme.ribHi, shade);
        addDot(
          lx,
          ly + wf * bandW,
          lz - Math.abs(wf) * 0.04,
          rc,
          isEdge ? 5.6 : 4.6,
          0.18,
          isFront ? (isEdge ? 0.92 : 0.54) : 0.34
        );
      }
    }
    const tailSteps = 72;
    for (let is = 0; is < tailSteps; is++) {
      const u = is / (tailSteps - 1);
      const cxT = side * (0.14 + 0.62 * Math.pow(u, 1.05)) + Math.sin(u * 3.0) * 0.04 * side;
      const cyT = bowY - 0.10 - u * 1.48;
      const halfTail = 0.12 + 0.08 * u;
      for (let ws = -3; ws <= 3; ws++) {
        const wf = (ws + ((is % 2) * 0.3 - 0.15)) / 3;
        const x = cxT + wf * halfTail;
        const z = bowZ + 0.16 - u * 0.10;
        const isEdge = Math.abs(wf) > 0.66;
        const rc = theme.ribLo.clone().lerp(theme.ribHi, isEdge ? 0.62 : 0.16);
        addDot(x, cyT, z, rc, isEdge ? 5.0 : 4.3, 0.22, (isEdge ? 0.70 : 0.40) * (1 - 0.42 * u));
      }
    }
  }
  for (let kx = -4; kx <= 4; kx++) {
    for (let ky = -3; ky <= 3; ky++) {
      const r2 = (kx * kx) / 17 + (ky * ky) / 10;
      if (r2 > 1.0) continue;
      const kShade = 0.42 + 0.48 * (1.0 - r2);
      const kc = theme.ribLo.clone().lerp(theme.ribHi, kShade);
      addDot(kx * 0.048, bowY + ky * 0.048, bowZ + 0.24 - r2 * 0.04, kc, 5.4, 0.18, 0.92);
    }
  }

  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
  ptsGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(pCol, 3));
  ptsGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(pSize, 1));
  ptsGeo.setAttribute('aUnlock', new THREE.Float32BufferAttribute(pUnlock, 1));
  ptsGeo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(pAlpha, 1));

  const ptsMat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aUnlock;
      attribute float aAlpha;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      float sstep(float e0, float e1, float x) {
        float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
        return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
      }

      void main() {
        float vis = sstep(aUnlock, aUnlock + 0.85, uTime);
        vColor = aColor;
        vAlpha = aAlpha * vis;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = aSize * uPixelRatio * (17.0 / max(1.0, -mvPos.z));
      }
    `,
    fragmentShader: `
      uniform float uGlow;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        if (vAlpha < 0.02) discard;
        vec2 p = gl_PointCoord - vec2(0.5);
        float r = length(p);
        if (r > 0.5) discard;
        // Smooth silky 3D pearl/crystal bead falloff with soft top-left specular
        float soft = smoothstep(0.50, 0.14, r);
        float spec = smoothstep(0.24, 0.0, length(p - vec2(-0.10, -0.10))) * 0.22;
        vec3 colOut = vColor + vec3(spec) + vColor * uGlow * 0.24;
        gl_FragColor = vec4(colOut, soft * vAlpha);
      }
    `
  });

  const bouquetPoints = new THREE.Points(ptsGeo, ptsMat);
  group.add(bouquetPoints);

  // ------------------------------------------------------------------
  // 4. SOFT ADDITIVE BLOOM HALOS
  // ------------------------------------------------------------------
  const haloTex = makeBouquetHaloTexture();
  const bouquetGlowMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: theme.glowHex,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const bouquetGlow = new THREE.Sprite(bouquetGlowMat);
  bouquetGlow.position.set(0, 2.25, -1.8);
  bouquetGlow.scale.set(14.0, 13.0, 1);
  group.add(bouquetGlow);

  const bowGlowMat = new THREE.SpriteMaterial({
    map: haloTex,
    color: 0xffeef6,
    transparent: true,
    opacity: 0.10,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const bowGlow = new THREE.Sprite(bowGlowMat);
  bowGlow.position.set(0, bowY, bowZ + 0.45);
  bowGlow.scale.set(4.0, 2.6, 1);
  group.add(bowGlow);

  // ------------------------------------------------------------------
  // 5. HANGING 3D GIFT TAG ("o  for you") attached to bow knot
  // ------------------------------------------------------------------
  const tagName = data.custom?.tag_name || (data.uuid === 'demo' ? 'for you' : data.customer_name) || 'for you';
  const tagMat = new THREE.MeshBasicMaterial({
    map: makeGiftTagTexture(tagName),
    transparent: true,
    side: THREE.DoubleSide
  });
  const tagMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.76), tagMat);
  tagMesh.position.set(1.85, -4.15, bowZ + 0.34);
  tagMesh.rotation.z = -0.32;
  tagMesh.visible = false;
  group.add(tagMesh);

  const cordGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.05, bowY - 0.05, bowZ + 0.28),
    new THREE.Vector3(0.95, -3.84, bowZ + 0.30)
  ]);
  const cordLine = new THREE.Line(cordGeo, new THREE.LineBasicMaterial({ color: 0xe6e0ea, transparent: true, opacity: 0.90 }));
  cordLine.visible = false;
  group.add(cordLine);

  // ------------------------------------------------------------------
  // 6. SILKY CURVED 3D FLOATING ROSE PETALS
  // ------------------------------------------------------------------
  const chipGeo = new THREE.PlaneGeometry(0.60, 0.76, 10, 12);
  const cAttr = chipGeo.attributes.position;
  for (let i = 0; i < cAttr.count; i++) {
    const px = cAttr.getX(i);
    const py = cAttr.getY(i);
    const u = Math.max(0, Math.min(1, (py + 0.38) / 0.76));
    const v = px / 0.30;
    const wEnv = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(0.92, 0.14 + 0.78 * u))), 0.50);
    cAttr.setX(i, px * wEnv);
    cAttr.setZ(i, (v * v) * 0.12 * Math.sin(u * Math.PI) - Math.pow(u, 2.1) * 0.09);
  }
  chipGeo.computeVertexNormals();
  const chipMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uShadow;
      uniform vec3 uCore;
      uniform vec3 uMid;
      uniform vec3 uOuter;
      uniform vec3 uRim;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - vec2(0.5);
        float d = length(vec2(c.x * 1.16, c.y));
        float edge = smoothstep(0.49, 0.34, d);
        if (edge < 0.01) discard;
        vec3 base = mix(uShadow, uCore, smoothstep(0.05, 0.52, vUv.y));
        base = mix(base, uMid, smoothstep(0.45, 0.88, vUv.y));
        float rim = smoothstep(0.28, 0.46, d);
        vec3 col = base + mix(uOuter, uRim, 0.5) * rim * 0.38;
        gl_FragColor = vec4(col, edge * 0.82);
      }
    `
  });
  for (let i = 0; i < 16; i++) {
    const pm = new THREE.Mesh(chipGeo, chipMat);
    const px = (i % 2 ? 1 : -1) * (2.8 + Math.random() * 4.2);
    const py = -5.0 + Math.random() * 11.5;
    const pz = -2.5 + Math.random() * 4.5;
    pm.position.set(px, py, pz);
    pm.scale.setScalar(0.65 + Math.random() * 0.45);
    pm.rotation.set(Math.random() * 2, Math.random() * 2, Math.random() * 3);
    scene.add(pm);
    fallingItems.push({
      mesh: pm,
      kind: 'petal',
      fallSpeed: 0.34 + Math.random() * 0.38,
      swayAmp: 0.55,
      swayFreq: 0.65,
      phase: i * 1.3,
      baseX: pm.position.x,
      rotSpeed: 0.42 + Math.random() * 0.38
    });
  }

  camState.distance = 5.0;
  camState.targetDistance = 5.0;
  camState.pitch = 0.05;
  camState.targetPitch = 0.05;
  camLookTarget.set(0, 2.22, 1.24);

  bouquetSystem = {
    uniforms,
    roseCores,
    tagMesh,
    cordLine,
    bouquetGlowMat,
    bowGlowMat,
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

    // Gentle auto-drift when user is not actively dragging (frame-rate independent)
    if (!camState.dragging) {
      camState.idleTime += dt;
      if (camState.idleTime > 2.2) {
        camState.targetYaw += Math.sin(elapsed * 0.35) * 0.072 * dt;
      }
    }
    const camSmooth = 1.0 - Math.exp(-7.5 * dt);
    camState.yaw += (camState.targetYaw - camState.yaw) * camSmooth;
    camState.pitch += (camState.targetPitch - camState.pitch) * camSmooth;
    camState.distance += (camState.targetDistance - camState.distance) * camSmooth;

    if (bouquetSystem) {
      if (bouquetSystem.started) {
        const bMult = animData?.speed === 'slow' ? 0.78 : animData?.speed === 'fast' ? 1.28 : 1.0;
        bouquetSystem.elapsed += dt * bMult;
      }
      const bt = bouquetSystem.elapsed;
      bouquetSystem.uniforms.uTime.value = bt;
      for (const rc of bouquetSystem.roseCores) {
        rc.mesh.visible = bt >= rc.unlockT - 0.12;
      }

      // Smooth velvety glow pulse around ~9.5s-12s
      const rise = Math.max(0, Math.min(1, (bt - 9.2) / 1.05));
      const riseSmooth = rise * rise * rise * (rise * (rise * 6 - 15) + 10);
      const settle = Math.max(0, Math.min(1, (bt - 10.4) / 1.6));
      const settleSmooth = settle * settle * settle * (settle * (settle * 6 - 15) + 10);
      const glowPulse = bt < 9.2 ? 0 : riseSmooth * (1 - settleSmooth * 0.85);
      bouquetSystem.uniforms.uGlow.value = glowPulse;
      bouquetSystem.bouquetGlowMat.opacity = 0.20 + glowPulse * 0.48;
      bouquetSystem.bowGlowMat.opacity = 0.10 + glowPulse * 0.42;

      // Smooth quintic macro pullback over first 2.2s after clicking START EXPERIENCE
      if (bouquetSystem.started && !bouquetSystem.pullbackDone) {
        const u = Math.min(1, bt / 2.2);
        const pull = u * u * u * (u * (u * 6 - 15) + 10);
        const endDist = window.innerWidth < 640 ? 17.5 : 14.2;
        camState.targetDistance = 5.0 * (1 - pull) + endDist * pull;
        camLookTarget.set(0, 2.22 * (1 - pull) + 0.05 * pull, 1.24 * (1 - pull));
        if (u >= 1) bouquetSystem.pullbackDone = true;
      }

      if (bt > 0.8) {
        bouquetSystem.tagMesh.visible = true;
        bouquetSystem.cordLine.visible = true;
      }

      const topEl = document.getElementById('bouquet-top-line');
      const botEl = document.getElementById('bouquet-bottom-line');
      if (bouquetSystem.started && bt >= 1.3 && bt <= 5.6 && bouquetSystem.openingText) {
        topEl.classList.add('visible');
        const visChars = Math.min(bouquetSystem.openingText.length, Math.floor((bt - 1.3) * 18));
        topEl.textContent = bouquetSystem.openingText.slice(0, visChars);
      } else {
        topEl.classList.remove('visible');
      }

      if (bouquetSystem.started && bt >= 10.5 && bouquetSystem.closingText) {
        botEl.classList.add('visible');
        const fullLen = bouquetSystem.closingText.length;
        const visChars = Math.min(fullLen, Math.floor((bt - 10.5) * 14));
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
  camState.targetDistance = Math.max(4.5, Math.min(34, camState.targetDistance + delta));
}

function resetCamera() {
  camState.targetYaw = 0;
  camState.targetPitch = bouquetSystem ? 0.05 : 0.08;
  camState.targetDistance = bouquetSystem ? (window.innerWidth < 640 ? 17.5 : 14.2) : initialDist;
  if (bouquetSystem) {
    bouquetSystem.pullbackDone = true;
    camLookTarget.set(0, 0.05, 0);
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
