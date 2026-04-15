/**
 * state.js — Estado global de la aplicación Lab7
 * Gestiona la sesión del estudiante, el progreso y los datos de experimentos.
 * Expone métodos reactivos para actualizar la UI automáticamente.
 */

// ── Constantes ─────────────────────────────────────────────
const STORAGE_KEY = 'lab7_session';
const SESSION_VERSION = '1.0.0';

/**
 * @typedef {Object} UserSession
 * @property {string} student_id       - ID único del estudiante (generado en cliente)
 * @property {string} student_name     - Nombre del estudiante
 * @property {string} current_module   - Hash del módulo activo
 * @property {number} time_spent       - Segundos acumulados en la sesión
 * @property {string[]} completed_experiments - IDs de experimentos completados
 * @property {Object} experiment_data  - Datos de cada simulador
 * @property {Object[]} bitacora       - Entradas del cuaderno de laboratorio
 * @property {string} session_start    - ISO timestamp del inicio
 * @property {string} version          - Versión del esquema
 */

/**
 * @typedef {Object} ExperimentData
 * @property {string} experiment - Nombre de la ley (Boyle | Charles | Gay-Lussac | Fuerzas | Inmunidad)
 * @property {Object[]} data_points  - Array de puntos registrados
 * @property {number} score         - Puntuación 0-100
 * @property {number} errors        - Cantidad de errores cometidos
 * @property {number} time_ms       - Tiempo en milisegundos
 */

// ── Estado inicial ─────────────────────────────────────────
function createInitialSession() {
  return {
    student_id: crypto.randomUUID?.() ?? `stu_${Date.now()}`,
    student_name: 'Estudiante',
    current_module: 'home',
    time_spent: 0,
    completed_experiments: [],
    experiment_data: {
      gases: { experiment: 'Gases Ideales', data_points: [], score: 0, errors: 0, time_ms: 0 },
      mezclas: { experiment: 'Mezclas', data_points: [], score: 0, errors: 0, time_ms: 0 },
      fuerzas: { experiment: 'Fuerzas', data_points: [], score: 0, errors: 0, time_ms: 0 },
      tectonico: { experiment: 'Tectónico', data_points: [], score: 0, errors: 0, time_ms: 0 },
      lupa: { experiment: 'Lupa Inmunológica', data_points: [], score: 0, errors: 0, time_ms: 0 },
      defensas: { experiment: 'Defensas', data_points: [], score: 0, errors: 0, time_ms: 0 },
    },
    bitacora: [],
    session_start: new Date().toISOString(),
    version: SESSION_VERSION,
  };
}

// ── AppState: singleton de estado ─────────────────────────
class AppState {
  constructor() {
    this._session  = this._load();
    this._listeners = new Map(); // eventName → Set<callback>
    this._timerInt  = null;
  }

  // ── Persistencia ───────────────────────────────────────
  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialSession();
      const parsed = JSON.parse(raw);
      // Migración de versión
      if (parsed.version !== SESSION_VERSION) return createInitialSession();
      return parsed;
    } catch {
      return createInitialSession();
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._session));
      this.emit('saved');
    } catch (err) {
      console.warn('Lab7 State: error al guardar sesión', err);
    }
  }

  reset() {
    this._session = createInitialSession();
    this.save();
    this.emit('reset');
  }

  // ── Getters / Setters ───────────────────────────────────
  get session() { return this._session; }

  get studentName() { return this._session.student_name; }
  set studentName(name) {
    this._session.student_name = String(name).trim().slice(0, 80) || 'Estudiante';
    this.save();
    this.emit('studentName', this._session.student_name);
  }

  get currentModule() { return this._session.current_module; }
  set currentModule(mod) {
    this._session.current_module = mod;
    this.save();
    this.emit('moduleChange', mod);
  }

  get completedExperiments() { return this._session.completed_experiments; }

  /** Marca un experimento como completado y actualiza el progreso */
  completeExperiment(id) {
    if (!this._session.completed_experiments.includes(id)) {
      this._session.completed_experiments.push(id);
      this.save();
      this.emit('progress', this.progressPercent);
    }
  }

  /** Retorna el porcentaje de progreso general (0-100) */
  get progressPercent() {
    const TOTAL = 7; // 7 simuladores/interactivos
    return Math.round((this._session.completed_experiments.length / TOTAL) * 100);
  }

  // ── Datos de experimento ────────────────────────────────
  /**
   * Registra un punto de datos en el experimento indicado.
   * Valida que magnitudes físicas no sean negativas.
   * @param {string} key - Clave del experimento (gases | mezclas | fuerzas...)
   * @param {Object} point - Punto de datos { p?, v?, t?, f?, ... }
   */
  addDataPoint(key, point) {
    // Validación: no permite valores negativos para magnitudes físicas
    const physicalKeys = ['p', 'v', 't', 'f', 'm', 'k', 'x', 'rho'];
    for (const pk of physicalKeys) {
      if (pk in point && point[pk] < 0) {
        console.warn(`Lab7 State: valor negativo para '${pk}' rechazado.`);
        return false;
      }
    }
    if (!this._session.experiment_data[key]) return false;
    this._session.experiment_data[key].data_points.push({
      ...point,
      ts: Date.now(),
    });
    this.save();
    this.emit('dataPoint', { key, point });
    return true;
  }

  getDataPoints(key) {
    return this._session.experiment_data[key]?.data_points ?? [];
  }

  updateScore(key, score, errors = 0) {
    if (!this._session.experiment_data[key]) return;
    this._session.experiment_data[key].score  = Math.max(0, Math.min(100, score));
    this._session.experiment_data[key].errors = errors;
    this.save();
  }

  // ── Bitácora ────────────────────────────────────────────
  /**
   * Guarda una entrada en la bitácora científica.
   * @param {Object} entry - { pregunta, hipotesis, datos, conclusion, modulo }
   */
  saveBitacoraEntry(entry) {
    const sanitized = {
      id: crypto.randomUUID?.() ?? `entry_${Date.now()}`,
      modulo: String(entry.modulo ?? 'general').slice(0, 60),
      pregunta:   String(entry.pregunta   ?? '').slice(0, 500),
      hipotesis:  String(entry.hipotesis  ?? '').slice(0, 500),
      datos:      String(entry.datos      ?? '').slice(0, 1000),
      conclusion: String(entry.conclusion ?? '').slice(0, 500),
      fecha: new Date().toISOString(),
    };
    this._session.bitacora.unshift(sanitized); // más reciente primero
    this.save();
    this.emit('bitacoraEntry', sanitized);
    return sanitized;
  }

  get bitacoraEntries() { return this._session.bitacora; }

  // ── Temporizador de sesión ──────────────────────────────
  startTimer() {
    if (this._timerInt) return;
    this._timerInt = setInterval(() => {
      this._session.time_spent++;
      this.emit('tick', this._session.time_spent);
    }, 1000);
  }

  stopTimer() {
    clearInterval(this._timerInt);
    this._timerInt = null;
  }

  /** Formatea segundos a mm:ss */
  static formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  // ── Pub/Sub ─────────────────────────────────────────────
  on(event, callback) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(callback);
    return () => this._listeners.get(event)?.delete(callback); // unsubscribe
  }

  emit(event, data) {
    this._listeners.get(event)?.forEach(cb => cb(data));
  }

  // ── Exportar sesión como JSON (para enviar al backend) ──
  toJSON() {
    return JSON.parse(JSON.stringify(this._session));
  }
}

// Exportar instancia singleton
export const state = new AppState();
export default state;
