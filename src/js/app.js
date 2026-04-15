/**
 * app.js — Inicialización principal de Lab7
 * Orquesta el router, la UI global (sidebar, modal, timer, bitácora)
 * y delega el comportamiento de cada módulo a sus respectivos archivos.
 */
import state from './state.js';
import router from './router.js';

// ── Inicializar App ─────────────────────────────────────────
function initApp() {
  updateStudentUI();
  initSidebar();
  initNavGroups();
  initModuleCards();
  initModal();
  initBitacoraToggle();
  initSessionTimer();
  initProgressUI();
  initSaveIndicator();
  initDarkMode();

  // Iniciar router (carga módulo según hash actual)
  router.init();

  // Escuchar cambios de ruta para actualizar breadcrumb y estado
  router.onRoute((hash, route) => {
    updateStudentUI();
  });

  console.log('%cLab7 · Ciencias Naturales', 'color:#64748B;font-weight:600;font-size:14px');
  console.log('%cSesión iniciada:', 'color:#6B7280', state.session.student_id);
}

// ── Nombre del estudiante ───────────────────────────────────
function updateStudentUI() {
  const el = document.getElementById('student-name');
  if (el) el.textContent = state.studentName;
  const avatar = document.querySelector('#sidebar .rounded-full');
  if (avatar) avatar.textContent = state.studentName.charAt(0).toUpperCase();
}

// ── Sidebar colapsar/expandir ──────────────────────────────
function initSidebar() {
  const sidebar       = document.getElementById('sidebar');
  const btnCollapse   = document.getElementById('btn-collapse-sidebar');
  const btnExpand     = document.getElementById('btn-expand-sidebar');

  if (btnCollapse) {
    btnCollapse.addEventListener('click', () => {
      if (window.innerWidth < 768) {
        sidebar.classList.remove('open');
      } else {
        sidebar.classList.add('sidebar-collapsed');
        btnCollapse.classList.add('hidden');
        btnExpand?.classList.remove('hidden');
      }
    });
  }

  if (btnExpand) {
    btnExpand.addEventListener('click', () => {
      sidebar.classList.remove('sidebar-collapsed');
      btnExpand.classList.add('hidden');
      btnCollapse?.classList.remove('hidden');
    });
  }

  // En móvil: botón expandir en topbar abre sidebar
  if (window.innerWidth < 768) {
    btnExpand?.classList.remove('hidden');
    btnExpand?.addEventListener('click', () => sidebar.classList.add('open'));
    // Cerrar al hacer clic fuera
    document.addEventListener('click', e => {
      if (!sidebar.contains(e.target) && !btnExpand?.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }
}

// ── Grupos colapsables del sidebar ────────────────────────
function initNavGroups() {
  document.querySelectorAll('.nav-group-toggle').forEach(toggle => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.getAttribute('aria-controls');
      const target = document.getElementById(targetId);
      if (!target) return;

      const isOpen = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!isOpen));
      target.classList.toggle('hidden', isOpen);

      // Girar chevron
      const chevron = toggle.querySelector('.chevron');
      if (chevron) chevron.style.transform = isOpen ? '' : 'rotate(180deg)';
      toggle.classList.toggle('open', !isOpen);
    });
  });
}

// ── Tarjetas de inicio ─────────────────────────────────────
function initModuleCards() {
  document.querySelectorAll('[data-nav]').forEach(card => {
    card.addEventListener('click', () => {
      router.navigate(card.dataset.nav);
    });
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        router.navigate(card.dataset.nav);
      }
    });
    card.setAttribute('tabindex', '0');
    card.setAttribute('role', 'button');
  });
}

// ── Modal global ───────────────────────────────────────────
function initModal() {
  const overlay   = document.getElementById('modal-overlay');
  const closeBtn  = document.getElementById('modal-close');

  if (closeBtn) closeBtn.addEventListener('click', window.Lab7Modal?.close ?? hideModal);
  if (overlay) overlay.addEventListener('click', e => {
    if (e.target === overlay) hideModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') hideModal();
  });
}

function hideModal() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.add('hidden');
}

/**
 * Muestra el modal global.
 * @param {Object} opts
 * @param {string} opts.title
 * @param {string} opts.body
 * @param {'info'|'success'|'error'|'warning'} opts.type
 */
window.Lab7Modal = {
  show({ title = '', body = '', type = 'info' } = {}) {
    const overlay  = document.getElementById('modal-overlay');
    const iconEl   = document.getElementById('modal-icon');
    const titleEl  = document.getElementById('modal-title');
    const bodyEl   = document.getElementById('modal-body');

    const configs = {
      info:    { bg: 'bg-blue-50',    text: 'text-slate-acc', icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
      success: { bg: 'bg-sage-bg',    text: 'text-sage-dk',   icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
      error:   { bg: 'bg-danger-bg',  text: 'text-danger',    icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
      warning: { bg: 'bg-amber-bg',   text: 'text-amber',     icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
    };
    const cfg = configs[type] ?? configs.info;

    iconEl.className  = `w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${cfg.bg}`;
    iconEl.innerHTML  = `<svg class="w-4 h-4 ${cfg.text}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${cfg.icon}"/></svg>`;
    titleEl.textContent = title;
    bodyEl.textContent  = body;

    overlay?.classList.remove('hidden');
    document.getElementById('modal-close')?.focus();
  },

  close: hideModal,
};

// ── Bitácora: abrir/cerrar panel lateral ───────────────────
function initBitacoraToggle() {
  const panel    = document.getElementById('bitacora-panel');
  const btnOpen  = document.getElementById('btn-toggle-bitacora');
  const btnClose = document.getElementById('btn-close-bitacora');

  function openPanel() {
    panel?.classList.add('open');
    btnOpen?.setAttribute('aria-expanded', 'true');
    // Renderiza el formulario de bitácora
    document.dispatchEvent(new CustomEvent('bitacora:open', {
      detail: { module: state.currentModule }
    }));
  }

  function closePanel() {
    panel?.classList.remove('open');
    btnOpen?.setAttribute('aria-expanded', 'false');
  }

  btnOpen?.addEventListener('click', openPanel);
  btnClose?.addEventListener('click', closePanel);

  // Actualizar badge de entradas
  state.on('bitacoraEntry', () => updateBitacoraBadge());
  updateBitacoraBadge();
}

function updateBitacoraBadge() {
  const badge = document.getElementById('bitacora-badge');
  if (!badge) return;
  const count = state.bitacoraEntries.length;
  badge.textContent = String(count);
  badge.classList.toggle('hidden', count === 0);
}

// ── Timer de sesión ────────────────────────────────────────
function initSessionTimer() {
  const el = document.getElementById('session-timer');
  state.startTimer();
  state.on('tick', seconds => {
    if (el) el.textContent = AppState_formatTime(seconds);
  });
}

function AppState_formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ── Barra de progreso ──────────────────────────────────────
function initProgressUI() {
  const bar = document.getElementById('progress-bar');
  const pct = document.getElementById('progress-pct');

  function update(percent) {
    if (bar) bar.style.width = `${percent}%`;
    if (pct) pct.textContent = `${percent}%`;
    bar?.closest('[role="progressbar"]')?.setAttribute('aria-valuenow', percent);
  }

  update(state.progressPercent);
  state.on('progress', update);
}

// ── Indicador de guardado ──────────────────────────────────
function initSaveIndicator() {
  const indicator = document.getElementById('save-indicator');
  if (!indicator) return;
  let hideTimeout;

  state.on('saved', () => {
    indicator.classList.remove('hidden');
    clearTimeout(hideTimeout);
    hideTimeout = setTimeout(() => indicator.classList.add('hidden'), 2500);
  });
}

// ── Modo oscuro ────────────────────────────────────────────
function initDarkMode() {
  const html       = document.documentElement;
  const btnToggle  = document.getElementById('btn-dark-toggle');
  const iconMoon   = document.getElementById('icon-moon');
  const iconSun    = document.getElementById('icon-sun');

  function applyDark(dark) {
    html.classList.toggle('dark', dark);
    iconMoon?.classList.toggle('hidden',  dark);
    iconSun?.classList.toggle('hidden',  !dark);
    localStorage.setItem('lab7_dark', dark ? 'true' : 'false');
  }

  // Restaurar preferencia guardada (también aplicada inline en <head>)
  const saved = localStorage.getItem('lab7_dark') === 'true';
  applyDark(saved);

  btnToggle?.addEventListener('click', () => {
    applyDark(!html.classList.contains('dark'));
  });
}

// ── DOMContentLoaded ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', initApp);
