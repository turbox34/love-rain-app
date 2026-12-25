import * as THREE from '/vendor/three/three.module.min.js';
import { MusicController } from '/js/audio.js';

const params = new URLSearchParams(window.location.search);
const uuid = params.get('uuid');
const musicCtrl = new MusicController();

let animData = null;
let scene, camera, renderer;
let fxCanvas, fxCtx;
let fallingItems = [];
let textMaterials = [];
let galaxyGroup = null;
let starsPoints = null;
let cleanupScene = null;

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

  // Starry cosmic background
  const starCount = 500;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 70;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.18,
    transparent: true,
    opacity: 0.75
  });
  starsPoints = new THREE.Points(starGeo, starMat);
  scene.add(starsPoints);

  // Pointer & multi-touch 3D orbit + pinch-to-zoom handlers (PC & mobile)
  const activePointers = new Map();
  let pinchPrevDist = 0;

  function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  canvas.addEventListener('pointerdown', (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    camState.dragging = activePointers.size > 0;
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

async function buildLoveGalaxyScene(data) {
  galaxyGroup = new THREE.Group();
  scene.add(galaxyGroup);

  const count = 2800;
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
    size: 0.17,
    vertexColors: true,
    transparent: true,
    opacity: 0.92
  });
  galaxyGroup.add(new THREE.Points(geo, mat));

  // Orbiting photos
  const imgList = data.images || [];
  let photoTextures = imgList.length
    ? (await Promise.all(imgList.map((u) => loadPhotoCardTexture(u)))).filter(Boolean)
    : [
        makeFallbackCardTexture('Love Galaxy', '#ec4899', '#8b5cf6'),
        makeFallbackCardTexture('Forever Us', '#f43f5e', '#9333ea')
      ];

  const orbCount = Math.max(6, photoTextures.length * 2);
  for (let i = 0; i < orbCount; i++) {
    const angle = (i / orbCount) * Math.PI * 2;
    const radius = 8.4;
    const pMat = new THREE.MeshBasicMaterial({
      map: photoTextures[i % photoTextures.length],
      transparent: true,
      alphaTest: 0.02,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), pMat);
    mesh.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * 1.4, Math.sin(angle) * radius);
    mesh.lookAt(0, 0, 0);
    galaxyGroup.add(mesh);
  }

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

    camera.position.x = Math.sin(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
    camera.position.y = Math.sin(camState.pitch) * camState.distance;
    camera.position.z = Math.cos(camState.yaw) * Math.cos(camState.pitch) * camState.distance;
    camera.lookAt(0, 0, 0);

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

    if (galaxyGroup) {
      galaxyGroup.rotation.y += dt * 0.25;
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
    animData = DEMO_FALLBACK;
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

  initThreeBase();

  if (animData.anim_type === 'love_galaxy') {
    await buildLoveGalaxyScene(animData);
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
  document.getElementById('splash-screen').classList.add('hidden');
  document.getElementById('hud-layer').classList.add('visible');
  musicCtrl.start();
}

// Bind globals for inline buttons
window.startExperience = startExperience;
window.submitUnlock = submitUnlock;
window.toggleMusic = () => musicCtrl.toggle();
window.openLetterModal = openLetterModal;
window.closeLetterModal = closeLetterModal;
window.replayLetter = runLetterTypewriter;
window.triggerSendLove = triggerSendLove;

loadAnimationData();
