import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = __dirname;
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const ANIMATIONS_DIR = path.join(DATA_DIR, 'animations');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const CONFIG_FILE = path.join(DATA_DIR, 'config.json');

fs.mkdirSync(ANIMATIONS_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const defaultConfig = {
  brandName: process.env.BRAND_NAME || 'LoveCraft',
  siteTitle: process.env.SITE_TITLE || 'Create Animation',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin1234'
};

if (!fs.existsSync(CONFIG_FILE)) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2), 'utf8');
}

export function getAppConfig() {
  let fileCfg = {};
  try {
    fileCfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch {
    fileCfg = {};
  }
  return {
    port: Number(process.env.PORT || 3000),
    brandName: process.env.BRAND_NAME || fileCfg.brandName || defaultConfig.brandName,
    siteTitle: process.env.SITE_TITLE || fileCfg.siteTitle || defaultConfig.siteTitle,
    adminPassword: process.env.ADMIN_PASSWORD || fileCfg.adminPassword || defaultConfig.adminPassword
  };
}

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
  }
};
