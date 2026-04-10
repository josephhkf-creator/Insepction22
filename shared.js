/* ============================================================
   INSPECTION APP — SHARED UTILITIES
   ============================================================ */

'use strict';

/* ---- Storage ---- */
const Storage = {
  getMeta() {
    try { return JSON.parse(localStorage.getItem('audit_meta') || 'null'); }
    catch { return null; }
  },
  setMeta(obj) {
    localStorage.setItem('audit_meta', JSON.stringify(obj));
  },
  getFiches() {
    try { return JSON.parse(localStorage.getItem('audit_fiches') || '[]'); }
    catch { return []; }
  },
  setFiches(arr) {
    try {
      localStorage.setItem('audit_fiches', JSON.stringify(arr));
    } catch (e) {
      if (e.name === 'QuotaExceededError' || e.code === 22) {
        showToast('Stockage saturé — compressez vos photos / Storage full', 'err');
      } else {
        throw e;
      }
    }
  },
  clear() {
    localStorage.removeItem('audit_meta');
    localStorage.removeItem('audit_fiches');
  }
};

/* ---- Unique ID ---- */
function genId() {
  return 'fiche_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

/* ---- Date Formatting ---- */
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/* ---- Image Resize (canvas) ---- */
function resizeImage(file, maxW = 900, maxH = 700) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width: w, height: h } = img;
      const ratio = Math.min(maxW / w, maxH / h, 1);
      w = Math.round(w * ratio);
      h = Math.round(h * ratio);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image load failed')); };
    img.src = url;
  });
}

/* ---- HTML Escaping ---- */
function escapeHTML(str) {
  return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---- Severity Badge HTML ---- */
const SEV_MAP = {
  'Sans impact': 'sev-sans',
  'Faible':      'sev-faible',
  'Moyen':       'sev-moyen',
  'Sévère':      'sev-severe',
};

function badgeHTML(sev) {
  const cls = SEV_MAP[sev] || 'sev-sans';
  return `<span class="badge ${cls}">${escapeHTML(sev)}</span>`;
}

/* ---- Toast Notification ---- */
let toastTimer = null;
function showToast(msg, type = 'ok') {
  let toast = document.getElementById('app-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'app-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.className = `toast toast-${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 2800);
}

/* ---- Custom Confirm Dialog ---- */
function showConfirm(title, msg, yesLabel = 'Confirmer', noLabel = 'Annuler') {
  return new Promise(resolve => {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML = `
      <div class="dialog-box">
        <h3>${escapeHTML(title)}</h3>
        <p>${escapeHTML(msg)}</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost btn-no">${escapeHTML(noLabel)}</button>
          <button class="btn btn-primary btn-yes">${escapeHTML(yesLabel)}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('.btn-yes').onclick = () => { overlay.remove(); resolve(true); };
    overlay.querySelector('.btn-no').onclick  = () => { overlay.remove(); resolve(false); };
    overlay.addEventListener('click', e => { if (e.target === overlay) { overlay.remove(); resolve(false); } });
  });
}

/* ---- Print: swap <select> → <span> ---- */
function beforePrint() {
  document.querySelectorAll('.statut-select').forEach(sel => {
    const val = sel.value || 'Nouveau';
    const span = document.createElement('span');
    const cls = 'statut-' + val.toLowerCase().replace(/\s+/g, '-')
                                              .replace(/é/g, 'e')
                                              .replace(/è/g, 'e');
    span.className = `statut-text ${cls}`;
    span.textContent = val;
    span.dataset.restoreId = sel.dataset.id || '';
    sel.insertAdjacentElement('beforebegin', span);
    sel.style.display = 'none';
  });
}

function afterPrint() {
  document.querySelectorAll('.statut-select').forEach(sel => { sel.style.display = ''; });
  document.querySelectorAll('.statut-text').forEach(span => span.remove());
}

/* Attach print hooks globally */
window.addEventListener('beforeprint', beforePrint);
window.addEventListener('afterprint',  afterPrint);

/* ---- PDF Export (survey & cover) ---- */
function exportPDF() {
  window.print();
}
