/**
 * router.js — Enrutador hash-based para Lab7
 * Gestiona la navegación entre módulos sin recarga de página.
 * Ejemplo: index.html#quimica/gases
 */
import state from './state.js';

// ── Mapa de rutas ──────────────────────────────────────────
// Cada ruta define: viewId, label, navKey (para resaltar en sidebar), moduleInit
const ROUTES = {
  '':                    { viewId: 'view-home',               label: 'Inicio',               navKey: null },
  'home':                { viewId: 'view-home',               label: 'Inicio',               navKey: null },
  'quimica/gases':       { viewId: 'view-quimica-gases',      label: 'Gases Ideales',        navKey: 'quimica/gases',    moduleEvent: 'init:gases' },
  'quimica/mezclas':     { viewId: 'view-quimica-mezclas',    label: 'Mesa de Separación',   navKey: 'quimica/mezclas',  moduleEvent: 'init:mezclas' },
  'fisica/fuerzas':      { viewId: 'view-fisica-fuerzas',     label: 'Lab. de Fuerzas',      navKey: 'fisica/fuerzas',   moduleEvent: 'init:fuerzas' },
  'fisica/tectonico':    { viewId: 'view-fisica-tectonico',   label: 'Visor Tectónico',      navKey: 'fisica/tectonico', moduleEvent: 'init:tectonico' },
  'biologia/lupa':       { viewId: 'view-biologia-lupa',      label: 'Lupa Inmunológica',    navKey: 'biologia/lupa',    moduleEvent: 'init:lupa' },
  'biologia/defensas':   { viewId: 'view-biologia-defensas',  label: 'Defensas del Cuerpo',  navKey: 'biologia/defensas',moduleEvent: 'init:defensas' },
  'bitacora/cuaderno':   { viewId: 'view-bitacora-cuaderno',  label: 'Cuaderno de Lab.',     navKey: 'bitacora/cuaderno',moduleEvent: 'init:cuaderno' },
  'estudiar':            { viewId: 'view-estudiar',           label: 'Modo Estudio',         navKey: 'estudiar',         moduleEvent: 'init:estudiar' },
};

// ── Router ─────────────────────────────────────────────────
class Router {
  constructor() {
    this._current = null;
    this._onRouteCallbacks = [];
  }

  /** Inicializa el router y escucha cambios de hash */
  init() {
    window.addEventListener('hashchange', () => this._handleRoute());
    this._handleRoute(); // carga la ruta inicial
  }

  _handleRoute() {
    const hash = window.location.hash.replace('#', '').trim();
    const route = ROUTES[hash] ?? ROUTES[''];
    this._current = hash;

    // Actualiza estado global
    state.currentModule = hash || 'home';

    // Oculta todas las vistas
    document.querySelectorAll('.module-view').forEach(el => {
      el.classList.add('hidden');
      el.setAttribute('aria-hidden', 'true');
    });

    // Muestra la vista activa
    const view = document.getElementById(route.viewId);
    if (view) {
      view.classList.remove('hidden');
      view.removeAttribute('aria-hidden');
      // Scroll al tope del canvas
      const canvas = document.getElementById('module-canvas');
      if (canvas) canvas.scrollTop = 0;
    }

    // Actualiza breadcrumb
    const bc = document.getElementById('breadcrumb-module');
    if (bc) bc.textContent = route.label;

    // Actualiza estado activo en sidebar
    this._updateNavActive(route.navKey);

    // Dispara evento de inicialización del módulo
    if (route.moduleEvent) {
      document.dispatchEvent(new CustomEvent(route.moduleEvent, {
        detail: { viewId: route.viewId }
      }));
    }

    // Callback externos
    this._onRouteCallbacks.forEach(cb => cb(hash, route));
  }

  /** Navega a una ruta */
  navigate(hash) {
    window.location.hash = hash;
  }

  /** Registra callback para cambios de ruta */
  onRoute(cb) {
    this._onRouteCallbacks.push(cb);
    return () => {
      this._onRouteCallbacks = this._onRouteCallbacks.filter(f => f !== cb);
    };
  }

  get currentRoute() { return this._current; }

  _updateNavActive(navKey) {
    // Quita active de todos los links
    document.querySelectorAll('.nav-link').forEach(a => a.classList.remove('active'));
    if (!navKey) return;
    const activeLink = document.querySelector(`.nav-link[data-module="${navKey}"]`);
    if (!activeLink) return;
    activeLink.classList.add('active');

    // Asegura que el grupo padre esté expandido
    const parentUl = activeLink.closest('ul');
    if (parentUl?.classList.contains('hidden')) {
      parentUl.classList.remove('hidden');
      const toggle = parentUl.previousElementSibling;
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'true');
        toggle.classList.add('open');
        const chevron = toggle.querySelector('.chevron');
        if (chevron) chevron.style.transform = 'rotate(180deg)';
      }
    }
  }
}

export const router = new Router();
export default router;
