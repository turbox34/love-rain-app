import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';
import {
  ANIMATIONS_METADATA,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_BRAND_NAME,
  DEFAULT_EMOJIS,
  DEFAULT_LETTER,
  DEFAULT_SITE_TITLE,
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
} from '../../lib/core.js';

function jsonRes(status, data, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

function errRes(status, message) {
  return jsonRes(status, { success: false, error: message });
}

async function getNetlifyConfig() {
  let stored = {};
  try {
    const cfgStore = getStore('config');
    stored = (await cfgStore.get('app-config', { type: 'json' })) || {};
  } catch {
    stored = {};
  }
  return {
    brandName: process.env.BRAND_NAME || stored.brandName || DEFAULT_BRAND_NAME,
    siteTitle: process.env.SITE_TITLE || stored.siteTitle || DEFAULT_SITE_TITLE,
    adminPassword: process.env.ADMIN_PASSWORD || stored.adminPassword || DEFAULT_ADMIN_PASSWORD
  };
}

async function getTokenSecret() {
  if (process.env.TOKEN_SECRET) return process.env.TOKEN_SECRET;
  const cfgStore = getStore('config');
  let secret = await cfgStore.get('token-secret', { type: 'text' });
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
    await cfgStore.set('token-secret', secret);
  }
  return secret;
}

async function saveImageToBlobs(folderKey, dataUrl, prefix) {
  const parsed = parseBase64Image(dataUrl);
  if (!parsed) return null;
  const uploadStore = getStore('uploads');
  const blobKey = `${folderKey}/${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${parsed.ext}`;
  const arrayBuf = parsed.buffer.buffer.slice(
    parsed.buffer.byteOffset,
    parsed.buffer.byteOffset + parsed.buffer.byteLength
  );
  await uploadStore.set(blobKey, arrayBuf, {
    metadata: { contentType: parsed.mime }
  });
  return `/uploads/${blobKey}`;
}

export default async (req) => {
  try {
    const urlObj = new URL(req.url);
    const pathname = urlObj.pathname;

    // 1. Public Config
    if (req.method === 'GET' && pathname === '/api/config') {
      const cfg = await getNetlifyConfig();
      return jsonRes(200, {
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

    // 2. Update Config (Admin only)
    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await req.json().catch(() => null);
      if (!body) return errRes(400, 'Invalid JSON.');
      const cfg = await getNetlifyConfig();
      if (!verifyAdminPassword(body.admin_pass, cfg.adminPassword)) {
        return errRes(401, 'Invalid admin password.');
      }
      const updated = {
        brandName: String(body.brandName || cfg.brandName).trim().slice(0, 40),
        siteTitle: String(body.siteTitle || cfg.siteTitle).trim().slice(0, 60),
        adminPassword:
          typeof body.newAdminPassword === 'string' && body.newAdminPassword.trim().length >= 4
            ? body.newAdminPassword.trim()
            : cfg.adminPassword
      };
      const cfgStore = getStore('config');
      await cfgStore.setJSON('app-config', updated);
      return jsonRes(200, {
        success: true,
        brandName: updated.brandName,
        siteTitle: updated.siteTitle
      });
    }

    // 3. Generate QR Code PNG
    if (req.method === 'GET' && pathname === '/api/qr') {
      const targetUrl = urlObj.searchParams.get('url');
      if (!targetUrl || targetUrl.length > 1000) {
        return errRes(400, 'Valid url query parameter is required.');
      }
      const rawColor = urlObj.searchParams.get('color') || '#000000';
      const pngBuffer = await generateQrPngBuffer(targetUrl, rawColor);
      const headers = {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400'
      };
      if (urlObj.searchParams.get('download') === '1') {
        const nameParam = (urlObj.searchParams.get('filename') || 'animation-qr.png').replace(/[^a-zA-Z0-9._-]/g, '_');
        headers['Content-Disposition'] = `attachment; filename="${nameParam}"`;
      }
      return new Response(new Uint8Array(pngBuffer), { status: 200, headers });
    }

    // 4. Upload single image to Netlify Blobs (avoids 6MB multi-image function limit)
    if (req.method === 'POST' && pathname === '/api/upload-image') {
      const body = await req.json().catch(() => null);
      if (!body) return errRes(400, 'Invalid JSON.');
      const cfg = await getNetlifyConfig();
      if (!verifyAdminPassword(body.admin_pass, cfg.adminPassword)) {
        return errRes(401, 'Incorrect Admin Password!');
      }
      const folder = String(body.batchId || 'media').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'media';
      const prefix = String(body.prefix || 'img').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'img';
      const url = await saveImageToBlobs(folder, body.dataUrl, prefix);
      if (!url) return errRes(400, 'Invalid or oversized image (max 4MB).');
      return jsonRes(201, { success: true, url });
    }

    // 5. Serve uploaded image from Netlify Blobs
    if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
      const blobKey = pathname.slice('/uploads/'.length);
      if (!blobKey || blobKey.includes('..') || !/^[a-zA-Z0-9_./-]{4,120}$/.test(blobKey)) {
        return new Response('Invalid key', { status: 400 });
      }
      const uploadStore = getStore('uploads');
      const entry = await uploadStore.getWithMetadata(blobKey, { type: 'stream' });
      if (!entry || !entry.data) {
        return new Response('Not Found', { status: 404 });
      }
      return new Response(entry.data, {
        status: 200,
        headers: {
          'Content-Type': entry.metadata?.contentType || 'image/jpeg',
          'Cache-Control': 'public, max-age=31536000, immutable'
        }
      });
    }

    // 6. List animations (Admin only)
    if (req.method === 'GET' && pathname === '/api/animations') {
      const cfg = await getNetlifyConfig();
      const pass = req.headers.get('x-admin-pass');
      if (!verifyAdminPassword(pass, cfg.adminPassword)) {
        return errRes(401, 'Invalid admin password.');
      }
      const animStore = getStore('animations');
      const { blobs } = await animStore.list();
      const records = await Promise.all(
        blobs.map(async (b) => {
          try {
            return await animStore.get(b.key, { type: 'json' });
          } catch {
            return null;
          }
        })
      );
      const items = records
        .filter(Boolean)
        .map((rec) => ({
          uuid: rec.uuid,
          customer_name: rec.customer_name,
          order_id: rec.order_id,
          anim_type: rec.anim_type,
          passwordProtected: Boolean(rec.passwordProtected),
          createdAt: rec.createdAt,
          qrColors: rec.qr_colors || [rec.qr_color || '#000000']
        }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      return jsonRes(200, { success: true, items });
    }

    // 7. Create animation (Admin only)
    if (req.method === 'POST' && pathname === '/api/animations') {
      const body = await req.json().catch(() => null);
      if (!body) return errRes(400, 'Invalid JSON.');
      const cfg = await getNetlifyConfig();
      if (!verifyAdminPassword(body.admin_pass, cfg.adminPassword)) {
        return errRes(401, 'Incorrect Admin Password!');
      }

      let record;
      try {
        record = await buildAnimationRecord(body, saveImageToBlobs);
      } catch (err) {
        return errRes(400, err.message || 'Invalid animation input.');
      }

      const animStore = getStore('animations');
      await animStore.setJSON(record.uuid, record);

      const origin = `${urlObj.protocol}//${urlObj.host}`;
      return jsonRes(201, {
        success: true,
        uuid: record.uuid,
        url: `${origin}/view?uuid=${record.uuid}`,
        giftCardUrl: `${origin}/gift-card?uuid=${record.uuid}`,
        qrColors: record.qr_colors
      });
    }

    // 8. Get / Delete single animation
    const animMatch = pathname.match(/^\/api\/animations\/([a-zA-Z0-9_-]+)$/);
    if (animMatch) {
      const uuid = animMatch[1];
      if (!isValidUuid(uuid)) return errRes(400, 'Invalid ID.');
      const animStore = getStore('animations');

      if (req.method === 'GET') {
        const record = await animStore.get(uuid, { type: 'json' });
        if (!record) return errRes(404, 'Animation not found.');
        const cfg = await getNetlifyConfig();

        if (record.passwordProtected) {
          const cookies = parseCookies(req.headers.get('cookie'));
          const token = req.headers.get('x-unlock-token') || cookies[`anim_unlock_${uuid}`];
          const secret = await getTokenSecret();
          if (!verifyUnlockToken(token, uuid, secret)) {
            return jsonRes(200, {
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
        return jsonRes(200, {
          success: true,
          locked: false,
          data: sanitizePublicAnimation(record, cfg.brandName)
        });
      }

      if (req.method === 'DELETE') {
        const cfg = await getNetlifyConfig();
        const pass = req.headers.get('x-admin-pass');
        if (!verifyAdminPassword(pass, cfg.adminPassword)) {
          return errRes(401, 'Invalid admin password.');
        }
        const existing = await animStore.get(uuid, { type: 'json' }).catch(() => null);
        if (existing) {
          const uploadStore = getStore('uploads');
          for (const imgUrl of [...(existing.images || []), ...(existing.falling_images || [])]) {
            if (typeof imgUrl === 'string' && imgUrl.startsWith('/uploads/')) {
              await uploadStore.delete(imgUrl.slice('/uploads/'.length)).catch(() => {});
            }
          }
        }
        await animStore.delete(uuid);
        return jsonRes(200, { success: true });
      }
    }

    // 9. Unlock visitor password
    const unlockMatch = pathname.match(/^\/api\/animations\/([a-zA-Z0-9_-]+)\/unlock$/);
    if (req.method === 'POST' && unlockMatch) {
      const uuid = unlockMatch[1];
      if (!isValidUuid(uuid)) return errRes(400, 'Invalid ID.');
      const animStore = getStore('animations');
      const record = await animStore.get(uuid, { type: 'json' });
      if (!record) return errRes(404, 'Animation not found.');
      const body = await req.json().catch(() => null);
      if (!body || !verifyVisitorPassword(body.password, record.passwordHash)) {
        return errRes(401, 'Wrong password. Please try again.');
      }
      const secret = await getTokenSecret();
      const token = signUnlockToken(uuid, secret);
      return jsonRes(
        200,
        { success: true, token },
        {
          'Set-Cookie': `anim_unlock_${uuid}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
        }
      );
    }

    return errRes(404, 'Endpoint not found.');
  } catch (err) {
    console.error('Netlify function error:', err);
    return errRes(500, err.message || 'Internal Server Error');
  }
};

export const config = {
  path: ['/api/*', '/uploads/*']
};
