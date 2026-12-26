let animationsData = {};
let defaultsData = {
  texts: ['I Love You', 'Forever Yours', 'Be Mine', 'Soulmate', 'True Love', 'Always & Forever'],
  emojis: ['❤️', '💖', '🧡', '❤️‍🔥', '🌸', '⭐'],
  letter: ''
};
let selectedQRPresetColors = ['#000000'];

const allFields = ['text', 'sequence', 'letter_text', 'matrix_word', 'images', 'music', 'heart_emoji', 'falling_image'];
const fieldLabels = {
  text: '📝 Text',
  sequence: '🎬 Sequence',
  letter_text: '💌 Letter',
  matrix_word: '🔤 Matrix',
  images: '🖼️ Images',
  music: '🎵 Music',
  heart_emoji: '❤️ Emoji',
  falling_image: '🍂 Falling'
};

function escHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function initAdminPage() {
  const errBanner = document.getElementById('error-banner');
  try {
    const res = await fetch('/api/config');
    const cfg = await res.json().catch(() => ({}));
    if (!res.ok || !cfg.success) {
      throw new Error(cfg.error || `Failed to load config (HTTP ${res.status})`);
    }

    animationsData = cfg.animations || {};
    defaultsData = cfg.defaults || defaultsData;

    document.getElementById('brand-pill').textContent = `✨ ${cfg.brandName}`;
    document.getElementById('site-title').textContent = `✨ ${cfg.siteTitle}`;
    document.getElementById('set-brand-name').value = cfg.brandName;
    document.getElementById('set-site-title').value = cfg.siteTitle;

    const count = Object.keys(animationsData).length;
    document.getElementById('anim-count-subtitle').textContent = `${count} animation types available`;
    document.getElementById('form-footer').textContent = `${cfg.brandName} • ${count} animation types available`;

    const select = document.getElementById('anim-type');
    select.innerHTML = Object.entries(animationsData)
      .map(([key, meta]) => `<option value="${escHtml(key)}">${escHtml(meta.name)}</option>`)
      .join('');

    updateFormFields();
    updateColorPreview();
    refreshQRColorUI();
  } catch (err) {
    if (errBanner) {
      errBanner.textContent = `API error: ${err.message || 'Unable to reach /api/config'}. If deployed on Netlify, check Functions logs.`;
      errBanner.style.display = 'block';
    }
    const sub = document.getElementById('anim-count-subtitle');
    if (sub) sub.textContent = 'Failed to load animation types';
  }
}

function updateFormFields() {
  const animType = document.getElementById('anim-type').value;
  const animData = animationsData[animType];
  if (!animData) return;

  document.getElementById('type-description').textContent = animData.description;
  const previewBtn = document.getElementById('preview-demo-btn');
  if (previewBtn) {
    previewBtn.href = `/view?demo=${encodeURIComponent(animType)}`;
  }
  document.getElementById('field-badges').innerHTML = allFields
    .map((field) => {
      const active = animData.fields.includes(field);
      return `<span class="field-badge ${active ? '' : 'inactive'}">${fieldLabels[field] || field}</span>`;
    })
    .join('');

  allFields.forEach((field) => {
    const el = document.getElementById(`field-${field}`);
    if (!el) return;
    el.classList.toggle('hidden', !animData.fields.includes(field));
  });

  renderCustomFields(animData.custom_fields || []);
}

function renderCustomFields(customFields) {
  const section = document.getElementById('custom-fields-section');
  const container = document.getElementById('custom-fields-container');
  if (!customFields.length) {
    section.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  section.style.display = 'block';
  container.innerHTML = customFields
    .map((cf) => {
      const req = cf.required ? 'required' : '';
      let inputHtml = '';
      if (cf.type === 'select') {
        const opts = (cf.options || [])
          .map((o) => `<option value="${escHtml(o.value)}" ${o.value === cf.default ? 'selected' : ''}>${escHtml(o.label)}</option>`)
          .join('');
        inputHtml = `<select data-custom-key="${escHtml(cf.key)}" class="form-select custom-field-input" ${req}>${opts}</select>`;
      } else {
        inputHtml = `<input type="${escHtml(cf.type || 'text')}" data-custom-key="${escHtml(cf.key)}" class="form-input custom-field-input" value="${escHtml(cf.default || '')}" placeholder="${escHtml(cf.default || '')}" ${req} />`;
      }
      return `
        <div class="form-group">
          <label class="form-label">${escHtml(cf.label)}${cf.required ? ' <span style="color:#f87171">*</span>' : ''}</label>
          ${inputHtml}
          ${cf.hint ? `<span class="form-hint">${escHtml(cf.hint)}</span>` : ''}
        </div>
      `;
    })
    .join('');
}

function animAppendDefaultText() {
  const ta = document.getElementById('text-input');
  const defaults = defaultsData.texts.join(', ');
  if (!ta.value.trim()) {
    ta.value = defaults;
  } else {
    ta.value = `${defaults}, ${ta.value.replace(/^\+\s*,?\s*/, '')}`;
  }
}

function animAppendDefaultEmoji() {
  const inp = document.getElementById('heart-emoji-input');
  const defaults = defaultsData.emojis.join(', ');
  if (!inp.value.trim()) {
    inp.value = defaults;
  } else {
    inp.value = `${defaults}, ${inp.value.replace(/^\+\s*,?\s*/, '')}`;
  }
}

function animAppendDefaultLetter() {
  const ta = document.getElementById('letter-text-input');
  if (!ta.value.trim()) {
    ta.value = defaultsData.letter;
  } else {
    const extra = ta.value.replace(/^\+\s*/, '').trim();
    ta.value = extra ? `${defaultsData.letter}\n\n${extra}` : defaultsData.letter;
  }
}

function insertSequenceHelper(type) {
  const ta = document.getElementById('sequence-input');
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const insertText = type === 'scene' ? (ta.value.trim() ? ' | ' : '') : '\n';
  ta.value = ta.value.slice(0, start) + insertText + ta.value.slice(end);
  ta.focus();
  ta.setSelectionRange(start + insertText.length, start + insertText.length);
  updateSceneCount();
}

function updateSceneCount() {
  const ta = document.getElementById('sequence-input');
  const countEl = document.getElementById('seq-scene-count');
  const val = ta.value.trim();
  if (!val) {
    countEl.textContent = '0 Scene';
    return;
  }
  const cnt = val.split('|').filter((s) => s.trim()).length;
  countEl.textContent = `${cnt} ${cnt === 1 ? 'Scene' : 'Scenes'}`;
}

function insertNewLine(id) {
  const ta = document.getElementById(id);
  const start = ta.selectionStart;
  ta.value = ta.value.slice(0, start) + '\n' + ta.value.slice(ta.selectionEnd);
  ta.focus();
  ta.setSelectionRange(start + 1, start + 1);
}

function updateColorPreview() {
  const color = document.getElementById('color-input').value;
  const preview = document.getElementById('color-preview');
  preview.style.background = color;
  preview.textContent = color.toUpperCase();
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  preview.style.color = (r * 299 + g * 587 + b * 114) / 1000 > 128 ? '#000' : '#fff';
}

function setQRColorPreset(btn) {
  const color = btn.getAttribute('data-color');
  const idx = selectedQRPresetColors.indexOf(color);
  if (idx !== -1) {
    selectedQRPresetColors.splice(idx, 1);
    btn.classList.remove('active');
  } else {
    selectedQRPresetColors.push(color);
    btn.classList.add('active');
  }
  refreshQRColorUI();
}

function syncQRColorFromPicker(color) {
  document.getElementById('qr-color-hex').value = color.toUpperCase();
  refreshQRColorUI();
}

function syncQRColorFromHex(hex) {
  let clean = hex.trim();
  if (!clean.startsWith('#')) clean = '#' + clean;
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
    document.getElementById('qr-color-input').value = clean;
  }
  refreshQRColorUI();
}

function getAllSelectedQRColors() {
  if (selectedQRPresetColors.length > 0) {
    return [...new Set(selectedQRPresetColors.map((c) => c.toUpperCase()))];
  }
  return [(document.getElementById('qr-color-input').value || '#000000').toUpperCase()];
}

function refreshQRColorUI() {
  const colors = getAllSelectedQRColors();
  document.getElementById('qr-presets-count').textContent = `${colors.length} ${colors.length === 1 ? 'Color' : 'Colors'} Selected`;
  document.getElementById('qr-selected-preview').innerHTML = colors
    .map((c) => `<span class="qr-selected-swatch"><span class="qr-selected-swatch-dot" style="background:${c};"></span>${c}</span>`)
    .join('');
}

function animConfigTogglePassword(cb) {
  const fields = document.getElementById('anim-pw-fields');
  const text = document.getElementById('anim-pw-toggle-text');
  const label = document.getElementById('anim-pw-toggle-label');
  if (cb.checked) {
    fields.style.display = 'block';
    text.textContent = '🔒 Protection Enabled';
    text.style.color = '#fbbf24';
    label.style.borderColor = '#f59e0b';
    label.style.background = 'rgba(245,158,11,0.12)';
  } else {
    fields.style.display = 'none';
    text.textContent = '🔓 Enable Password Lock';
    text.style.color = '#a8a29e';
    label.style.borderColor = '#3f3a36';
    label.style.background = '#292524';
    document.getElementById('anim-pw-input').value = '';
    document.getElementById('anim-pw-hint').value = '';
  }
}

function toggleAdminPassVisibility() {
  const input = document.getElementById('admin-pass');
  const eye = document.getElementById('admin-pass-eye');
  if (input.type === 'password') {
    input.type = 'text';
    input.style.letterSpacing = 'normal';
    eye.textContent = '🙈';
  } else {
    input.type = 'password';
    input.style.letterSpacing = '2px';
    eye.textContent = '👁️';
  }
}

function previewSelectedImages(input, previewId) {
  const box = document.getElementById(previewId);
  box.innerHTML = '';
  Array.from(input.files || []).slice(0, 12).forEach((file) => {
    const img = document.createElement('img');
    img.className = 'image-preview-thumb';
    img.src = URL.createObjectURL(file);
    box.appendChild(img);
  });
}

function resizeImageFile(file, maxDim = 640) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          name: file.name,
          dataUrl: canvas.toDataURL('image/jpeg', 0.82)
        });
      };
      img.onerror = () => resolve(null);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function uploadFilesIndividually(inputId, prefix, batchId, adminPass, onProgress) {
  const input = document.getElementById(inputId);
  if (!input || !input.files || !input.files.length) return [];
  const files = Array.from(input.files).slice(0, 20);
  const uploadedUrls = [];

  for (let i = 0; i < files.length; i++) {
    onProgress?.(i + 1, files.length);
    const resized = await resizeImageFile(files[i]);
    if (!resized) continue;
    const res = await fetch('/api/upload-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        admin_pass: adminPass,
        batchId,
        prefix,
        dataUrl: resized.dataUrl
      })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) {
      // Fallback for an older local server instance still running in memory
      uploadedUrls.push({ name: files[i].name, dataUrl: resized.dataUrl });
      continue;
    }
    if (!res.ok || !data.success) {
      throw new Error(data.error || `Failed to upload image ${i + 1}`);
    }
    uploadedUrls.push(data.url);
  }
  return uploadedUrls;
}

async function submitAnimation() {
  const btn = document.getElementById('submit-btn');
  const loading = document.getElementById('loading-text');
  const errBanner = document.getElementById('error-banner');
  const adminPass = document.getElementById('admin-pass').value;
  const customerName = document.getElementById('customer-name').value.trim();
  const orderId = document.getElementById('order-id').value.trim();

  errBanner.style.display = 'none';

  if (!customerName || !orderId) {
    errBanner.textContent = 'Please enter Customer Name and Order ID.';
    errBanner.style.display = 'block';
    return;
  }
  if (!adminPass.trim()) {
    errBanner.textContent = 'Please enter the Admin Password.';
    errBanner.style.display = 'block';
    document.getElementById('admin-pass').focus();
    return;
  }

  const pwEnabled = document.getElementById('anim-pw-enable').checked;
  const pwVal = document.getElementById('anim-pw-input').value.trim();
  if (pwEnabled && pwVal.length < 4) {
    errBanner.textContent = 'Visitor password must be at least 4 characters.';
    errBanner.style.display = 'block';
    return;
  }

  btn.disabled = true;
  btn.textContent = '⏳ Processing...';
  loading.textContent = '⏳ Creating your animation... Please wait.';
  loading.style.display = 'block';

  try {
    const batchId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const images = await uploadFilesIndividually('images-input', 'img', batchId, adminPass, (cur, tot) => {
      loading.textContent = `⏳ Uploading photo ${cur} of ${tot}...`;
    });
    const fallingImages = await uploadFilesIndividually('falling-image-input', 'fall', batchId, adminPass, (cur, tot) => {
      loading.textContent = `⏳ Uploading falling photo ${cur} of ${tot}...`;
    });
    loading.textContent = '⏳ Saving animation...';

    const custom = {};
    document.querySelectorAll('.custom-field-input').forEach((el) => {
      const k = el.getAttribute('data-custom-key');
      if (k) custom[k] = el.value;
    });

    const qrColors = getAllSelectedQRColors();
    const payload = {
      anim_type: document.getElementById('anim-type').value,
      customer_name: customerName,
      order_id: orderId,
      text: document.getElementById('text-input').value,
      sequence: document.getElementById('sequence-input').value,
      letter_text: document.getElementById('letter-text-input').value,
      matrix_word: document.getElementById('matrix-word-input').value,
      images,
      falling_images: fallingImages,
      music: document.getElementById('music-input').value,
      heart_emoji: document.getElementById('heart-emoji-input').value,
      color: document.getElementById('color-input').value,
      speed: document.getElementById('speed-input').value,
      qr_color: qrColors[0],
      qr_colors: qrColors,
      custom,
      anim_pw_enable: pwEnabled,
      anim_password: pwVal,
      anim_password_hint: document.getElementById('anim-pw-hint').value,
      admin_pass: adminPass
    };

    const res = await fetch('/api/animations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok || !data.success) {
      throw new Error(data.error || `Failed to generate animation (HTTP ${res.status}).`);
    }

    showResultPanel(data);
  } catch (err) {
    errBanner.textContent = err.message || 'Something went wrong.';
    errBanner.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.textContent = '✨ Generate Animation';
    loading.style.display = 'none';
  }
}

function showResultPanel(data) {
  const panel = document.getElementById('result-panel');
  document.getElementById('result-url').value = data.url;
  document.getElementById('open-anim-link').href = data.url;
  document.getElementById('open-gift-link').href = data.giftCardUrl;

  const gallery = document.getElementById('qr-gallery');
  gallery.innerHTML = (data.qrColors || ['#000000'])
    .map((color) => {
      const hexClean = color.replace('#', '');
      const qrSrc = `/api/qr?url=${encodeURIComponent(data.url)}&color=${encodeURIComponent(color)}`;
      const dlSrc = `${qrSrc}&download=1&filename=qr-${data.uuid}-${hexClean}.png`;
      return `
        <div class="qr-card-item">
          <img src="${qrSrc}" alt="QR ${escHtml(color)}" />
          <div style="font-size:11px;font-family:monospace;color:#d6d3d1;margin-bottom:6px;">${escHtml(color)}</div>
          <a href="${dlSrc}" class="action-btn" style="padding:5px 10px;font-size:11px;">⬇ PNG</a>
        </div>
      `;
    })
    .join('');

  panel.style.display = 'block';
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function copyResultUrl() {
  const inp = document.getElementById('result-url');
  inp.select();
  navigator.clipboard?.writeText(inp.value);
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

async function openHistoryModal() {
  const modal = document.getElementById('history-modal');
  const body = document.getElementById('history-body');
  const adminPass = document.getElementById('admin-pass').value;
  modal.classList.add('open');

  if (!adminPass.trim()) {
    body.innerHTML = '<p style="color:#fca5a5;font-size:13px;">Please enter your Admin Password in the Authorization field first.</p>';
    return;
  }

  body.innerHTML = '<p style="color:#f59e0b;font-size:13px;">Loading...</p>';
  try {
    const res = await fetch('/api/animations', {
      headers: { 'x-admin-pass': adminPass }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      body.innerHTML = `<p style="color:#fca5a5;font-size:13px;">${escHtml(data.error || `Unauthorized (HTTP ${res.status})`)}</p>`;
      return;
    }

    if (!data.items.length) {
      body.innerHTML = '<p style="color:#a8a29e;font-size:13px;">No animations created yet.</p>';
      return;
    }

    body.innerHTML = data.items
      .map((item) => {
        const meta = animationsData[item.anim_type];
        const label = meta ? meta.name : item.anim_type;
        const viewUrl = `/view?uuid=${item.uuid}`;
        const giftUrl = `/gift-card?uuid=${item.uuid}`;
        return `
          <div class="history-item">
            <div class="history-meta">
              <strong>${escHtml(item.customer_name)} (#${escHtml(item.order_id)}) ${item.passwordProtected ? '🔒' : ''}</strong>
              <span>${escHtml(label)} • ${new Date(item.createdAt).toLocaleString()}</span>
            </div>
            <div style="display:flex;gap:6px;">
              <a href="${viewUrl}" target="_blank" class="action-btn" style="padding:6px 10px;">▶ View</a>
              <a href="${giftUrl}" target="_blank" class="action-btn" style="padding:6px 10px;">🎁 Card</a>
              <button type="button" class="action-btn" style="padding:6px 10px;border-color:#7f1d1d;color:#fca5a5;" onclick="deleteHistoryItem('${escHtml(item.uuid)}')">🗑</button>
            </div>
          </div>
        `;
      })
      .join('');
  } catch (err) {
    body.innerHTML = `<p style="color:#fca5a5;font-size:13px;">${escHtml(err.message || 'Network error')}</p>`;
  }
}

async function deleteHistoryItem(uuid) {
  const adminPass = document.getElementById('admin-pass').value;
  const res = await fetch(`/api/animations/${uuid}`, {
    method: 'DELETE',
    headers: { 'x-admin-pass': adminPass }
  });
  if (res.ok) {
    openHistoryModal();
  }
}

function openSettingsModal() {
  document.getElementById('settings-msg').textContent = '';
  document.getElementById('settings-modal').classList.add('open');
}

async function saveAdminSettings() {
  const msg = document.getElementById('settings-msg');
  const payload = {
    brandName: document.getElementById('set-brand-name').value.trim(),
    siteTitle: document.getElementById('set-site-title').value.trim(),
    admin_pass: document.getElementById('set-current-pass').value,
    newAdminPassword: document.getElementById('set-new-pass').value
  };
  try {
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      msg.style.color = '#fca5a5';
      msg.textContent = data.error || `Failed to save settings (HTTP ${res.status}).`;
      return;
    }
    msg.style.color = '#86efac';
    msg.textContent = 'Settings updated! Reloading...';
    setTimeout(() => location.reload(), 800);
  } catch (err) {
    msg.style.color = '#fca5a5';
    msg.textContent = err.message || 'Network error while saving settings.';
  }
}

document.addEventListener('DOMContentLoaded', initAdminPage);
