import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ROOT_DIR,
  ANIMATIONS_DIR,
  UPLOADS_DIR,
  CONFIG_FILE,
  getAppConfig
} from './config.js';
import {
  ANIMATIONS_METADATA,
  DEFAULT_EMOJIS,
  DEFAULT_LETTER,
  DEFAULT_TEXTS,
  buildAnimationRecord,
  generateQrPngBuffer,
  isValidUuid,
  parseBase64Image,
  parseCookies,
  sanitizePublicAnimation,
  signUnlockToken,
  verifyAdminPassword,
  verifyUnlockToken,
  verifyVisitorPassword
} from './lib/core.js';

const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const THREE_BUILD_DIR = path.join(ROOT_DIR, 'node_modules', 'three', 'build');
const MAX_BODY_BYTES = 35 * 1024 * 1024;

const TOKEN_SECRET_FILE = path.join(ROOT_DIR, 'data', '.token_secret');
let TOKEN_SECRET;
if (fs.existsSync(TOKEN_SECRET_FILE)) {
  TOKEN_SECRET = fs.readFileSync(TOKEN_SECRET_FILE, 'utf8').trim();
} else {
  TOKEN_SECRET = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(TOKEN_SECRET_FILE, TOKEN_SECRET, 'utf8');
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { success: false, error: message });
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large (max 35MB).'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

async function saveImageLocally(folderKey, dataUrl, prefix) {
  const parsed = parseBase64Image(dataUrl);
  if (!parsed) return null;
  const targetDir = path.join(UPLOADS_DIR, folderKey);
  fs.mkdirSync(targetDir, { recursive: true });
  const filename = `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${parsed.ext}`;
  fs.writeFileSync(path.join(targetDir, filename), parsed.buffer);
  return `/uploads/${folderKey}/${filename}`;
}

function serveStaticFile(res, baseDir, relPath) {
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.resolve(baseDir, safePath);
  if (!fullPath.startsWith(path.resolve(baseDir))) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(fullPath).toLowerCase();
  const isMutableAsset = ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.css';
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': isMutableAsset ? 'no-cache, no-store, must-revalidate' : 'public, max-age=3600'
  });
  fs.createReadStream(fullPath).pipe(res);
}

function loadAnimationRecord(uuid) {
  if (!isValidUuid(uuid)) return null;
  const filePath = path.join(ANIMATIONS_DIR, `${uuid}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    // 1. Public config
    if (req.method === 'GET' && pathname === '/api/config') {
      const cfg = getAppConfig();
      return sendJson(res, 200, {
        success: true,
        brandName: cfg.brandName,
        siteTitle: cfg.siteTitle,
        animations: ANIMATIONS_METADATA,
        defaults: {
          texts: DEFAULT_TEXTS,
          emojis: DEFAULT_EMOJIS,
          letter: DEFAULT_LETTER
        }
      });
    }

    // 2. Update config (Admin only)
    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody(req);
      const current = getAppConfig();
      if (!verifyAdminPassword(body.admin_pass, current.adminPassword)) {
        return sendError(res, 401, 'Invalid admin password.');
      }
      const updated = {
        brandName: String(body.brandName || current.brandName).trim().slice(0, 40),
        siteTitle: String(body.siteTitle || current.siteTitle).trim().slice(0, 60),
        adminPassword:
          typeof body.newAdminPassword === 'string' && body.newAdminPassword.trim().length >= 4
            ? body.newAdminPassword.trim()
            : current.adminPassword
      };
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2), 'utf8');
      return sendJson(res, 200, {
        success: true,
        brandName: updated.brandName,
        siteTitle: updated.siteTitle
      });
    }

    // 3. Generate QR PNG
    if (req.method === 'GET' && pathname === '/api/qr') {
      const targetUrl = urlObj.searchParams.get('url');
      if (!targetUrl || targetUrl.length > 1000) {
        return sendError(res, 400, 'Valid url query parameter is required.');
      }
      const rawColor = urlObj.searchParams.get('color') || '#000000';
      const buffer = await generateQrPngBuffer(targetUrl, rawColor);
      const headers = {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600'
      };
      if (urlObj.searchParams.get('download') === '1') {
        const nameParam = (urlObj.searchParams.get('filename') || 'animation-qr.png').replace(/[^a-zA-Z0-9._-]/g, '_');
        headers['Content-Disposition'] = `attachment; filename="${nameParam}"`;
      }
      res.writeHead(200, headers);
      res.end(buffer);
      return;
    }

    // 4. Upload single image (matches Netlify endpoint)
    if (req.method === 'POST' && pathname === '/api/upload-image') {
      const body = await readJsonBody(req);
      if (!verifyAdminPassword(body.admin_pass, getAppConfig().adminPassword)) {
        return sendError(res, 401, 'Incorrect Admin Password!');
      }
      const folder = String(body.batchId || 'media').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'media';
      const prefix = String(body.prefix || 'img').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'img';
      const url = await saveImageLocally(folder, body.dataUrl, prefix);
      if (!url) return sendError(res, 400, 'Invalid or oversized image (max 4MB).');
      return sendJson(res, 201, { success: true, url });
    }

    // 5. List animations (Admin only)
    if (req.method === 'GET' && pathname === '/api/animations') {
      const pass = req.headers['x-admin-pass'];
      if (!verifyAdminPassword(pass, getAppConfig().adminPassword)) {
        return sendError(res, 401, 'Invalid admin password.');
      }
      const files = fs.readdirSync(ANIMATIONS_DIR).filter((f) => f.endsWith('.json'));
      const items = [];
      for (const file of files) {
        try {
          const rec = JSON.parse(fs.readFileSync(path.join(ANIMATIONS_DIR, file), 'utf8'));
          items.push({
            uuid: rec.uuid,
            customer_name: rec.customer_name,
            order_id: rec.order_id,
            anim_type: rec.anim_type,
            passwordProtected: Boolean(rec.passwordProtected),
            createdAt: rec.createdAt,
            qrColors: rec.qr_colors || [rec.qr_color || '#000000']
          });
        } catch {
          // ignore malformed files
        }
      }
      items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return sendJson(res, 200, { success: true, items });
    }

    // 6. Create animation (Admin only)
    if (req.method === 'POST' && pathname === '/api/animations') {
      const body = await readJsonBody(req);
      if (!verifyAdminPassword(body.admin_pass, getAppConfig().adminPassword)) {
        return sendError(res, 401, 'Incorrect Admin Password!');
      }

      let record;
      try {
        record = await buildAnimationRecord(body, saveImageLocally);
      } catch (err) {
        return sendError(res, 400, err.message || 'Invalid animation input.');
      }

      fs.writeFileSync(path.join(ANIMATIONS_DIR, `${record.uuid}.json`), JSON.stringify(record, null, 2), 'utf8');

      const proto = req.headers['x-forwarded-proto'] || 'http';
      const host = req.headers.host || `localhost:${getAppConfig().port}`;
      return sendJson(res, 201, {
        success: true,
        uuid: record.uuid,
        url: `${proto}://${host}/view?uuid=${record.uuid}`,
        giftCardUrl: `${proto}://${host}/gift-card?uuid=${record.uuid}`,
        qrColors: record.qr_colors
      });
    }

    // 7. Fetch / Delete single animation
    const animMatch = pathname.match(/^\/api\/animations\/([a-zA-Z0-9_-]+)$/);
    if (animMatch) {
      const uuid = animMatch[1];
      if (!isValidUuid(uuid)) return sendError(res, 400, 'Invalid ID.');

      if (req.method === 'GET') {
        const record = loadAnimationRecord(uuid);
        if (!record) return sendError(res, 404, 'Animation not found.');
        const cfg = getAppConfig();
        if (record.passwordProtected) {
          const cookies = parseCookies(req.headers.cookie);
          const token = req.headers['x-unlock-token'] || cookies[`anim_unlock_${uuid}`];
          if (!verifyUnlockToken(token, uuid, TOKEN_SECRET)) {
            return sendJson(res, 200, {
              success: true,
              locked: true,
              uuid: record.uuid,
              anim_type: record.anim_type,
              customer_name: record.customer_name,
              hint: record.passwordHint || '',
              brandName: cfg.brandName
            });
          }
        }
        return sendJson(res, 200, {
          success: true,
          locked: false,
          data: sanitizePublicAnimation(record, cfg.brandName)
        });
      }

      if (req.method === 'DELETE') {
        const pass = req.headers['x-admin-pass'];
        if (!verifyAdminPassword(pass, getAppConfig().adminPassword)) {
          return sendError(res, 401, 'Invalid admin password.');
        }
        const filePath = path.join(ANIMATIONS_DIR, `${uuid}.json`);
        if (!fs.existsSync(filePath)) return sendError(res, 404, 'Animation not found.');
        fs.unlinkSync(filePath);
        const uploadDir = path.join(UPLOADS_DIR, uuid);
        if (fs.existsSync(uploadDir)) {
          fs.rmSync(uploadDir, { recursive: true, force: true });
        }
        return sendJson(res, 200, { success: true });
      }
    }

    // 8. Unlock visitor password
    const unlockMatch = pathname.match(/^\/api\/animations\/([a-zA-Z0-9_-]+)\/unlock$/);
    if (req.method === 'POST' && unlockMatch) {
      const uuid = unlockMatch[1];
      const record = loadAnimationRecord(uuid);
      if (!record) return sendError(res, 404, 'Animation not found.');
      const body = await readJsonBody(req);
      if (!verifyVisitorPassword(body.password, record.passwordHash)) {
        return sendError(res, 401, 'Wrong password. Please try again.');
      }
      const token = signUnlockToken(uuid, TOKEN_SECRET);
      return sendJson(
        res,
        200,
        { success: true, token },
        {
          'Set-Cookie': `anim_unlock_${uuid}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
        }
      );
    }

    // 9. Static vendor Three.js files (fallback to node_modules if not yet copied)
    if (req.method === 'GET' && pathname.startsWith('/vendor/three/')) {
      const rel = pathname.slice('/vendor/three/'.length);
      const staticVendor = path.join(PUBLIC_DIR, 'vendor', 'three', rel);
      if (fs.existsSync(staticVendor)) {
        return serveStaticFile(res, path.join(PUBLIC_DIR, 'vendor', 'three'), rel);
      }
      return serveStaticFile(res, THREE_BUILD_DIR, rel);
    }

    // 10. Static uploaded images
    if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
      const rel = pathname.slice('/uploads/'.length);
      return serveStaticFile(res, UPLOADS_DIR, rel);
    }

    // 11. Pages routing
    if (req.method === 'GET') {
      if (pathname === '/' && urlObj.searchParams.has('uuid')) {
        return serveStaticFile(res, PUBLIC_DIR, 'view.html');
      }
      if (pathname === '/' || pathname === '/create') {
        return serveStaticFile(res, PUBLIC_DIR, 'index.html');
      }
      if (pathname === '/view') {
        return serveStaticFile(res, PUBLIC_DIR, 'view.html');
      }
      if (pathname === '/gift-card') {
        return serveStaticFile(res, PUBLIC_DIR, 'gift-card.html');
      }
      return serveStaticFile(res, PUBLIC_DIR, pathname.slice(1));
    }

    res.writeHead(404);
    res.end('Not Found');
  } catch (err) {
    console.error('Server error:', err);
    sendError(res, 500, err.message || 'Internal Server Error');
  }
});

const { port, brandName } = getAppConfig();
server.listen(port, () => {
  console.log(`[${brandName}] Animation Generator running at http://localhost:${port}`);
});
