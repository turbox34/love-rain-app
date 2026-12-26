import crypto from 'node:crypto';
import QRCode from 'qrcode';

export const DEFAULT_BRAND_NAME = 'LoveCraft';
export const DEFAULT_SITE_TITLE = 'Create Animation';
export const DEFAULT_ADMIN_PASSWORD = 'admin1234';

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGES_PER_GROUP = 20;

export const DEFAULT_TEXTS = [
  'I Love You',
  'Forever Yours',
  'Be Mine',
  'Soulmate',
  'True Love',
  'Always & Forever'
];

export const DEFAULT_EMOJIS = ['❤️', '💖', '🧡', '❤️‍🔥', '🌸', '⭐'];

export const DEFAULT_LETTER = `প্রিয়,

তোমাকে নিয়ে লিখতে গেলে শব্দ যেন কম পড়ে যায়। শুধু এতটুকুই বলতে চাই, তুমি আমার জীবনের খুব মূল্যবান একজন মানুষ। তোমার প্রতি আমার সর্বোচ্চ সম্মান আছে, আর তোমার সাথে কাটানো প্রতিটি মুহূর্ত আমার কাছে অমূল্য।

আজীবন এভাবেই পাশে থেকো।`;

export const IMAGE_EXT_MAP = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

export const ANIMATIONS_METADATA = {
  love_rain: {
    name: '💖 Love Rain',
    description: 'Romantic 3D falling hearts, glowing text & photos with smooth color transitions',
    fields: ['text', 'images', 'music', 'heart_emoji', 'letter_text'],
    custom_fields: []
  },
  birthday_countdown: {
    name: '🎂 Birthday Countdown',
    description: 'Animated birthday message with countdown, matrix rain, hearts & fireworks',
    fields: ['sequence', 'letter_text', 'matrix_word', 'music', 'falling_image'],
    custom_fields: []
  },
  new_year_celebration: {
    name: '🎆 New Year Celebration',
    description: 'Festive New Year celebration animation with countdown & fireworks',
    fields: ['text', 'letter_text', 'images', 'music', 'year', 'finale_year', 'firework_year_text'],
    custom_fields: [
      { key: 'year', label: 'Year', type: 'text', hint: '', default: '2027', required: true },
      { key: 'finale_year', label: 'Finale Year', type: 'text', hint: 'Displayed during finale burst', default: '2027', required: true },
      { key: 'firework_year_text', label: 'Firework Text', type: 'text', hint: 'Shown across firework finale', default: 'HAPPY NEW YEAR', required: true }
    ]
  },
  love_galaxy: {
    name: '🌌 Love Galaxy',
    description: 'Cinematic 3D Love Galaxy with WebGL particle heart, orbiting images & morphing text',
    fields: ['sequence', 'letter_text', 'images', 'music', 'orbiting_text'],
    custom_fields: [
      { key: 'orbiting_text', label: 'Orbiting Text', type: 'text', hint: 'Text orbiting around the 3D particle heart', default: 'I LOVE YOU', required: true }
    ]
  },
  birthday_celebration: {
    name: '🍰 Birthday Celebration',
    description: 'Beautiful romantic Birthday Celebration with floating wishes, gallery & music',
    fields: ['text', 'sequence', 'letter_text', 'images', 'music_preset'],
    custom_fields: [
      {
        key: 'music_preset',
        label: 'Built-in Melody',
        type: 'select',
        hint: 'Optional built-in celebration melody (plays via Web Audio)',
        default: 'happy_birthday',
        required: false,
        options: [
          { label: '🎂 Happy Birthday Chime Melody', value: 'happy_birthday' },
          { label: '💖 Romantic Piano Pad', value: 'romantic_pad' },
          { label: '🔇 Use YouTube URL / Silent', value: 'none' }
        ]
      }
    ]
  },
  neon_tunnel: {
    name: '🌀 Neon Love Tunnel',
    description: '3D neon warp tunnel of glowing hearts & rings flying through space with floating photos & quotes',
    fields: ['text', 'images', 'music', 'heart_emoji', 'letter_text'],
    custom_fields: [
      {
        key: 'tunnel_shape',
        label: 'Tunnel Shape',
        type: 'select',
        hint: '3D geometry of the glowing neon warp tunnel',
        default: 'heart',
        required: false,
        options: [
          { label: '💖 Neon Hearts Tunnel', value: 'heart' },
          { label: '⭕ Neon Halo Rings', value: 'ring' }
        ]
      }
    ]
  },
  floating_lanterns: {
    name: '🏮 Sky Lanterns Night',
    description: 'Dreamy moonlit night sky with glowing floating lanterns, golden embers, wishes & rising photos',
    fields: ['text', 'sequence', 'images', 'music', 'letter_text'],
    custom_fields: []
  },
  aurora_orbit: {
    name: '✨ Aurora Orbit Ring',
    description: 'Cinematic Aurora night with a rotating 3D photo gallery carousel, crystal heart & glowing wishes',
    fields: ['sequence', 'text', 'images', 'music', 'letter_text', 'orbiting_text'],
    custom_fields: [
      { key: 'orbiting_text', label: 'Center Title', type: 'text', hint: 'Glowing headline displayed above the 3D gallery ring', default: 'FOREVER US', required: true }
    ]
  },
  sakura_dream: {
    name: '🌸 Sakura Dream',
    description: 'Dreamy pastel cherry blossom petals drifting in slow spring breeze with soft bokeh & romantic quotes',
    fields: ['text', 'sequence', 'images', 'music', 'letter_text'],
    custom_fields: []
  },
  fairy_garden: {
    name: '🦋 Fairy Garden',
    description: 'Enchanted midnight garden with 3D flapping glowing butterflies, golden fireflies & fairy dust',
    fields: ['text', 'sequence', 'images', 'music', 'letter_text'],
    custom_fields: []
  },
  velvet_rose: {
    name: '🌹 Velvet Rose Petals',
    description: 'Luxury crimson & dusty rose petals swirling gently with champagne gold sparkles & candlelight glow',
    fields: ['text', 'sequence', 'images', 'music', 'letter_text'],
    custom_fields: []
  },
  celestial_moon: {
    name: '🌙 Celestial Moonbeam',
    description: 'Whimsical pastel lavender moonlight with a 3D glowing crescent moon, stardust & orbiting memories',
    fields: ['sequence', 'text', 'images', 'music', 'letter_text', 'orbiting_text'],
    custom_fields: [
      { key: 'orbiting_text', label: 'Moonlit Title', type: 'text', hint: 'Dreamy message beneath the crescent moon', default: 'YOU ARE MY MOON', required: true }
    ]
  },
  particle_morph: {
    name: '💫 Cosmic Morphing Galaxy',
    description: '2,200 glowing WebGL particles smoothly morphing between 3D Heart, Spiral Saturn & Infinity Ribbon',
    fields: ['sequence', 'images', 'music', 'letter_text', 'orbiting_text'],
    custom_fields: [
      { key: 'orbiting_text', label: 'Galaxy Title', type: 'text', hint: 'Glowing headline shown with the morphing galaxy', default: 'MY UNIVERSE', required: true }
    ]
  },
  infinity_aurora: {
    name: '♾️ Golden Infinity Aurora',
    description: 'Luminous 3D Infinity (∞) stardust ribbon pulsing with golden-rose light & orbiting photo memories',
    fields: ['sequence', 'text', 'images', 'music', 'letter_text', 'orbiting_text'],
    custom_fields: [
      { key: 'orbiting_text', label: 'Infinity Title', type: 'text', hint: 'Promise headline shown in the center', default: 'ENDLESS LOVE ∞', required: true }
    ]
  },
  crystal_snowglobe: {
    name: '🔮 Enchanted Crystal Orb',
    description: 'Glowing 3D crystal glass orb with swirling stardust snow, beating particle heart & orbiting photos',
    fields: ['sequence', 'text', 'images', 'music', 'letter_text', 'orbiting_text'],
    custom_fields: [
      { key: 'orbiting_text', label: 'Orb Title', type: 'text', hint: 'Dreamy title floating above the crystal orb', default: 'PURE MAGIC', required: true }
    ]
  },
  starlight_fireworks: {
    name: '🎆 Starlight Fireworks',
    description: 'Real 3D WebGL firework rockets launching & bursting into glowing spheres across a starry night sky',
    fields: ['text', 'sequence', 'images', 'music', 'letter_text'],
    custom_fields: []
  },
  ascii_rose_bouquet: {
    name: '🌹 3D ASCII Rose Bouquet',
    description: 'Macro zoom pullback into a blooming 3D ASCII & dot-matrix rose bouquet with ribbon tag & typewriter wishes',
    fields: ['music', 'letter_text'],
    custom_fields: [
      {
        key: 'bouquet_theme',
        label: 'Bouquet Color Theme',
        type: 'select',
        hint: 'Velvet color palette for the 3D ASCII roses',
        default: 'pink',
        required: false,
        options: [
          { label: '🌸 Velvet Pink', value: 'pink' },
          { label: '🌹 Crimson Red', value: 'red' },
          { label: '🤍 Ivory White', value: 'white' }
        ]
      },
      { key: 'tag_name', label: 'Gift Tag Text', type: 'text', hint: 'Printed on the hanging ribbon tag (e.g. for you)', default: 'for you', required: true },
      { key: 'opening_text', label: 'Opening Line', type: 'text', hint: 'Typewriter line shown at the top', default: "Real flowers die. These don't.", required: false },
      { key: 'closing_text', label: 'Closing Line', type: 'text', hint: 'Typewriter line shown at the bottom with heart', default: 'Yours, forever.', required: false }
    ]
  }
};

export function isValidUuid(uuid) {
  return typeof uuid === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(uuid);
}

export function sha256(str) {
  return crypto.createHash('sha256').update(String(str || '')).digest();
}

export function verifyAdminPassword(candidate, expectedPassword) {
  if (typeof candidate !== 'string' || !candidate.trim()) return false;
  return crypto.timingSafeEqual(sha256(candidate), sha256(expectedPassword));
}

export function hashVisitorPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyVisitorPassword(password, stored) {
  if (!stored || !stored.salt || !stored.hash || typeof password !== 'string') return false;
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signUnlockToken(uuid, secret) {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payload = `${uuid}.${exp}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

export function verifyUnlockToken(token, uuid, secret) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [tokUuid, expStr, sig] = parts;
  if (tokUuid !== uuid) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = crypto.createHmac('sha256', secret).update(`${tokUuid}.${expStr}`).digest('hex');
  const a = Buffer.from(sig, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    cookies[key] = val;
  }
  return cookies;
}

export function parseBase64Image(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const ext = IMAGE_EXT_MAP[mime];
  if (!ext) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null;
  return { mime, ext, buffer };
}

export function resolvePlusList(rawValue, defaults) {
  const val = String(rawValue || '').trim();
  if (!val) return [...defaults];
  if (val.startsWith('+')) {
    const extra = val
      .slice(1)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return [...defaults, ...extra];
  }
  const items = val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length ? items : [...defaults];
}

export function resolveLetterText(rawValue) {
  const val = String(rawValue || '').trim();
  if (!val) return DEFAULT_LETTER;
  if (val.startsWith('+')) {
    const extra = val.slice(1).trim();
    return extra ? `${DEFAULT_LETTER}\n\n${extra}` : DEFAULT_LETTER;
  }
  return val;
}

export function extractYouTubeId(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /^[a-zA-Z0-9_-]{11}$/
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1] || m[0];
  }
  return '';
}

export function sanitizePublicAnimation(record, brandName) {
  const { passwordHash, ...safe } = record;
  return {
    ...safe,
    brandName
  };
}

export async function generateQrPngBuffer(targetUrl, rawColor) {
  const darkColor = /^#[0-9a-fA-F]{6}$/.test(rawColor || '') ? rawColor : '#000000';
  return QRCode.toBuffer(targetUrl, {
    type: 'png',
    width: 512,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: { dark: darkColor, light: '#ffffff' }
  });
}

export async function buildAnimationRecord(body, saveImageFn) {
  const animType = String(body.anim_type || 'love_rain');
  if (!ANIMATIONS_METADATA[animType]) {
    throw new Error('Unsupported animation type.');
  }

  const customerName = String(body.customer_name || '').trim().slice(0, 80);
  const orderId = String(body.order_id || '').trim().slice(0, 40);
  if (!customerName || !orderId) {
    throw new Error('Customer Name and Order ID are required.');
  }

  const uuid = crypto.randomBytes(5).toString('hex');

  async function resolveImages(items, prefix) {
    if (!Array.isArray(items) || !items.length) return [];
    const urls = [];
    for (const item of items.slice(0, MAX_IMAGES_PER_GROUP)) {
      if (typeof item === 'string' && item.startsWith('/uploads/')) {
        urls.push(item);
      } else if (item && typeof item.dataUrl === 'string') {
        const savedUrl = await saveImageFn(uuid, item.dataUrl, prefix);
        if (savedUrl) urls.push(savedUrl);
      }
    }
    return urls;
  }

  const uploadedImages = await resolveImages(body.images, 'img');
  const fallingImages = await resolveImages(body.falling_images, 'fall');

  const sequences = String(body.sequence || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const pwEnabled = Boolean(body.anim_pw_enable && String(body.anim_password || '').trim().length >= 4);
  const passwordHash = pwEnabled ? hashVisitorPassword(String(body.anim_password).trim()) : null;

  const qrColors =
    Array.isArray(body.qr_colors) && body.qr_colors.length
      ? body.qr_colors.filter((c) => /^#[0-9a-fA-F]{6}$/.test(c))
      : [/^#[0-9a-fA-F]{6}$/.test(body.qr_color) ? body.qr_color : '#000000'];

  const customFields = {};
  for (const cf of ANIMATIONS_METADATA[animType].custom_fields || []) {
    const val = body.custom?.[cf.key];
    customFields[cf.key] = val !== undefined && String(val).trim() !== '' ? String(val).trim() : cf.default || '';
  }

  return {
    uuid,
    anim_type: animType,
    customer_name: customerName,
    order_id: orderId,
    texts: resolvePlusList(body.text, DEFAULT_TEXTS),
    sequences: sequences.length ? sequences : ['Happy Moments', 'Made With Love', 'Forever Together'],
    letter_text: resolveLetterText(body.letter_text),
    matrix_word:
      String(body.matrix_word || 'ILOVEYOU')
        .toUpperCase()
        .replace(/[^A-Z0-9 ]/g, '')
        .slice(0, 24) || 'ILOVEYOU',
    images: uploadedImages,
    falling_images: fallingImages,
    music_url: String(body.music || '').trim(),
    youtube_id: extractYouTubeId(body.music),
    heart_emojis: resolvePlusList(body.heart_emoji, DEFAULT_EMOJIS),
    color: /^#[0-9a-fA-F]{6}$/.test(body.color) ? body.color : '#ff4fa3',
    speed: ['slow', 'normal', 'fast'].includes(body.speed) ? body.speed : 'normal',
    qr_color: qrColors[0] || '#000000',
    qr_colors: qrColors.length ? qrColors : ['#000000'],
    custom: customFields,
    passwordProtected: pwEnabled,
    passwordHint: pwEnabled ? String(body.anim_password_hint || '').trim().slice(0, 120) : '',
    passwordHash,
    createdAt: new Date().toISOString()
  };
}
