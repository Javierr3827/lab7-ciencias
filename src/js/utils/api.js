/**
 * api.js — Cliente HTTP para comunicarse con el backend Python (FastAPI)
 * Todas las llamadas al servidor pasan por este módulo.
 * Incluye manejo de errores, validación de respuestas y retry básico.
 */

// ── Configuración ──────────────────────────────────────────
const API_BASE = 'http://127.0.0.1:8000/api/v1';
const TIMEOUT_MS = 8000;
const MAX_RETRIES = 2;

// ── Helper: fetch con timeout y retry ─────────────────────
async function fetchWithTimeout(url, options = {}, retries = MAX_RETRIES) {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers ?? {}),
      },
    });
    clearTimeout(timerId);
    return response;
  } catch (err) {
    clearTimeout(timerId);
    if (retries > 0 && err.name !== 'AbortError') {
      await new Promise(r => setTimeout(r, 300));
      return fetchWithTimeout(url, options, retries - 1);
    }
    throw err;
  }
}

// ── Helper: procesar respuesta ─────────────────────────────
async function processResponse(response) {
  if (!response.ok) {
    let errBody = {};
    try { errBody = await response.json(); } catch { /* ignore */ }
    throw new ApiError(
      errBody.detail ?? `HTTP ${response.status}`,
      response.status,
      errBody
    );
  }
  // 204 No Content
  if (response.status === 204) return null;
  return response.json();
}

// ── Error personalizado ────────────────────────────────────
export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {Object} body
   */
  constructor(message, status, body = {}) {
    super(message);
    this.name  = 'ApiError';
    this.status = status;
    this.body   = body;
  }
}

// ── Operaciones seguras (no lanzan, retornan {data, error}) ─
async function safeCall(fn) {
  try {
    const data = await fn();
    return { data, error: null };
  } catch (err) {
    console.warn('[Lab7 API]', err.message);
    return { data: null, error: err };
  }
}

// ══════════════════════════════════════════════════════════
//  RUTAS DE LA API
// ══════════════════════════════════════════════════════════

// ── Sesiones ───────────────────────────────────────────────
export const sesionesAPI = {
  /**
   * Crea o actualiza la sesión del estudiante en el backend.
   * @param {Object} session - UserSession serializable
   */
  async upsert(session) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(`${API_BASE}/sesiones`, {
        method: 'POST',
        body: JSON.stringify(session),
      });
      return processResponse(res);
    });
  },

  async get(studentId) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(`${API_BASE}/sesiones/${encodeURIComponent(studentId)}`);
      return processResponse(res);
    });
  },
};

// ── Bitácora ───────────────────────────────────────────────
export const bitacoraAPI = {
  /**
   * Guarda una entrada de la bitácora en el servidor.
   * El backend valida y parsea los campos usando string slicing.
   * @param {string} studentId
   * @param {Object} entry - { pregunta, hipotesis, datos, conclusion, modulo }
   */
  async save(studentId, entry) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(`${API_BASE}/bitacora`, {
        method: 'POST',
        body: JSON.stringify({ student_id: studentId, entry }),
      });
      return processResponse(res);
    });
  },

  async list(studentId) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(
        `${API_BASE}/bitacora/${encodeURIComponent(studentId)}`
      );
      return processResponse(res);
    });
  },
};

// ── Experimentos ───────────────────────────────────────────
export const experimentosAPI = {
  /**
   * Envía datos de un experimento al backend para cálculos complejos y persistencia.
   *
   * Para gases: data = { experiment: "Boyle", data_points: [{p, v}...] }
   * Para fuerzas: data = { masa, coef_roce, fuerzas: [{fx, fy}...] }
   *
   * El backend Python valida que p > 0, v > 0, t > 0, m > 0 antes de HTTP 200.
   */
  async guardar(studentId, moduleKey, data) {
    return safeCall(async () => {
      const payload = {
        student_id: studentId,
        module: moduleKey,      // string: "gases" | "mezclas" | "fuerzas" ...
        experiment_data: data,
      };
      const res = await fetchWithTimeout(`${API_BASE}/experimentos`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return processResponse(res);
    });
  },

  /**
   * Solicita al backend el cálculo de la variable faltante para gases ideales.
   * PV = nRT  → el servidor retorna el valor calculado.
   * @param {'p'|'v'|'t'} solve_for - Variable a despejar
   * @param {Object} known  - { p?, v?, t?, n?, R? }
   */
  async calcularGas(solve_for, known) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(`${API_BASE}/experimentos/calcular-gas`, {
        method: 'POST',
        body: JSON.stringify({ solve_for, ...known }),
      });
      return processResponse(res);
    });
  },

  /**
   * Solicita cálculo de fuerzas vectoriales en el backend.
   * @param {Object} params - { masa, coef_roce, fuerzas: [{fx, fy}] }
   */
  async calcularFuerzas(params) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(`${API_BASE}/experimentos/calcular-fuerzas`, {
        method: 'POST',
        body: JSON.stringify(params),
      });
      return processResponse(res);
    });
  },

  /**
   * Registra el resultado del mini-juego de defensas inmunológicas.
   * @param {Object} resultado - { student_id, tiempo_ms, errores, score }
   */
  async guardarDefensas(resultado) {
    return safeCall(async () => {
      const res = await fetchWithTimeout(`${API_BASE}/experimentos/defensas`, {
        method: 'POST',
        body: JSON.stringify(resultado),
      });
      return processResponse(res);
    });
  },
};

// ── Exportar todos los módulos de API ─────────────────────
export default {
  sesiones:    sesionesAPI,
  bitacora:    bitacoraAPI,
  experimentos: experimentosAPI,
};
