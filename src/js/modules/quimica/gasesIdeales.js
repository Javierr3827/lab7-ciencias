/**
 * gasesIdeales.js — Simulador de Gases Ideales
 * ─────────────────────────────────────────────
 * Implementa la ecuación PV = nRT con:
 *   • Canvas animado: partículas que rebotan (teoría cinético-molecular)
 *   • Sliders para P, V, T con recálculo en tiempo real
 *   • 3 mini-gráficos: Boyle (isoterma), Charles (isobara), Gay-Lussac (isocora)
 *   • Modos de ley bloqueados: isotérmico / isobárico / isocórico
 *   • Registro de datos en la bitácora con state.addDataPoint()
 *
 * Fórmulas implementadas (Chang & Goldsby, Química 11a ed.):
 *   PV = nRT        (Ecuación general del gas ideal)
 *   P₁V₁/T₁ = P₂V₂/T₂  (Ley combinada)
 *   Boyle:     P₁V₁ = P₂V₂  (T = cte)
 *   Charles:   V₁/T₁ = V₂/T₂ (P = cte)
 *   Gay-Lussac: P₁/T₁ = P₂/T₂ (V = cte)
 */

import state from '../../state.js';
import { drawBoyleChart, drawCharlesChart, drawGayLussacChart } from '../../utils/miniCharts.js';
import { experimentosAPI } from '../../utils/api.js';

// ── Constante de los gases ideales ─────────────────────────
const R = 0.0821;   // L·atm / (mol·K)
const N_MOLES = 1;  // 1 mol para simplicidad pedagógica

// ── Estado interno del simulador ───────────────────────────
const sim = {
  // Variables de estado del gas
  P: 1.0,    // atm
  V: 22.4,   // L   (volumen molar a 0°C ≈ 22.4 L)
  T: 273,    // K   (0°C = 273 K)

  // Modo de ley activa
  mode: 'libre',  // 'libre' | 'boyle' | 'charles' | 'gayLussac'

  // Referencias de referencia (P₀V₀/T₀ para calcular la variable dependiente)
  P0: 1.0, V0: 22.4, T0: 273,

  // Canvas de partículas
  particles: [],
  animFrame: null,
  container: { w: 300, h: 220 },

  // Referencia al canvas principal
  canvasMain: null,
  ctxMain: null,

  // Mini-canvas de gráficos
  canvasBoyle: null,
  canvasCharles: null,
  canvasGayLussac: null,

  // Estado del componente
  mounted: false,
};

// ── Partícula ──────────────────────────────────────────────
class Particle {
  constructor(w, h, speed) {
    this.reset(w, h, speed);
  }

  reset(w, h, speed) {
    this.x  = Math.random() * (w - 16) + 8;
    this.y  = Math.random() * (h - 16) + 8;
    const angle = Math.random() * Math.PI * 2;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.r  = 4 + Math.random() * 2;
  }

  /**
   * Calcula el speed medio basado en temperatura (proporcional a √T — distribución Maxwell-Boltzmann simplificada)
   */
  static speedFromT(T) {
    return 0.5 + (Math.sqrt(T) / 30);
  }

  update(w, h) {
    this.x += this.vx;
    this.y += this.vy;

    // Colisiones con paredes (rebote elástico)
    if (this.x - this.r <= 0)  { this.x = this.r;      this.vx = Math.abs(this.vx); }
    if (this.x + this.r >= w)  { this.x = w - this.r;  this.vx = -Math.abs(this.vx); }
    if (this.y - this.r <= 0)  { this.y = this.r;      this.vy = Math.abs(this.vy); }
    if (this.y + this.r >= h)  { this.y = h - this.r;  this.vy = -Math.abs(this.vy); }
  }

  draw(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(100,116,139,0.75)'; // slate-acc
    ctx.fill();
  }
}

// ── Cálculos ───────────────────────────────────────────────
/**
 * Dado el modo activo, recalcula la variable dependiente.
 * Valida que los valores sean positivos (requisito backend también).
 *
 * @param {'P'|'V'|'T'} changed - Variable que el usuario acabó de mover
 * @param {number} value        - Nuevo valor
 */
function recalculate(changed, value) {
  // Guardar referencia inicial de la otra corrida
  if (sim.mode === 'boyle') {
    // Ley de Boyle: P₁V₁ = P₂V₂  (T constante)
    if (changed === 'P') {
      sim.P = value;
      sim.V = Math.max(0.1, (sim.P0 * sim.V0) / sim.P);
    } else {
      sim.V = value;
      sim.P = Math.max(0.01, (sim.P0 * sim.V0) / sim.V);
    }
    sim.T = sim.T0; // temperatura bloqueada

  } else if (sim.mode === 'charles') {
    // Ley de Charles: V₁/T₁ = V₂/T₂  (P constante)
    if (changed === 'V') {
      sim.V = value;
      sim.T = Math.max(1, (sim.T0 * sim.V) / sim.V0);
    } else {
      sim.T = value;
      sim.V = Math.max(0.1, (sim.V0 * sim.T) / sim.T0);
    }
    sim.P = sim.P0; // presión bloqueada

  } else if (sim.mode === 'gayLussac') {
    // Ley de Gay-Lussac: P₁/T₁ = P₂/T₂  (V constante)
    if (changed === 'P') {
      sim.P = value;
      sim.T = Math.max(1, (sim.T0 * sim.P) / sim.P0);
    } else {
      sim.T = value;
      sim.P = Math.max(0.01, (sim.P0 * sim.T) / sim.T0);
    }
    sim.V = sim.V0; // volumen bloqueado

  } else {
    // Modo libre: PV = nRT → calcular T cuando se mueve P o V
    sim[changed] = value;
    // Recalcular T a partir de P y V: T = PV / (nR)
    if (changed !== 'T') {
      sim.T = Math.max(1, (sim.P * sim.V) / (N_MOLES * R));
    }
  }
}

/**
 * Sincroniza la velocidad de las partículas con T actual.
 */
function syncParticleSpeed() {
  if (!sim.particles.length) return;
  const speed = Particle.speedFromT(sim.T);
  // Escalar velocidades manteniendo dirección
  sim.particles.forEach(p => {
    const mag = Math.sqrt(p.vx ** 2 + p.vy ** 2) || 1;
    p.vx = (p.vx / mag) * speed;
    p.vy = (p.vy / mag) * speed;
  });
}

/**
 * Calcula cuántas partículas mostrar según V (densidad visual).
 * A menor volumen → más densidad → más partículas.
 */
function particleCount() {
  return Math.round(mapRange(sim.V, 1, 30, 50, 12));
}

function mapRange(v, a, b, c, d) {
  return ((v - a) / (b - a)) * (d - c) + c;
}

// ── Loop de animación ─────────────────────────────────────
function animationLoop() {
  if (!sim.mounted || !sim.ctxMain) return;
  const ctx = sim.ctxMain;
  const { w, h } = sim.container;

  // Fondo degradado sutil
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#F9FAFB';
  ctx.fillRect(0, 0, w, h);

  // Dibujar "paredes" del contenedor con grosor proporcional a P
  const wallThick = Math.max(2, Math.min(8, sim.P * 2));
  ctx.strokeStyle = `rgba(100,116,139,${Math.min(1, sim.P / 4)})`;
  ctx.lineWidth = wallThick;
  ctx.strokeRect(wallThick / 2, wallThick / 2, w - wallThick, h - wallThick);

  // Ajustar cantidad de partículas
  const target = particleCount();
  while (sim.particles.length < target) {
    sim.particles.push(new Particle(w, h, Particle.speedFromT(sim.T)));
  }
  while (sim.particles.length > target) {
    sim.particles.pop();
  }

  // Actualizar y dibujar partículas
  sim.particles.forEach(p => {
    p.update(w, h);
    p.draw(ctx);
  });

  // Etiqueta de temperatura (color semafórico)
  const tempColor = sim.T < 200 ? '#64748B' : sim.T < 400 ? '#D97706' : '#DC2626';
  ctx.fillStyle = tempColor;
  ctx.font = '600 11px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`T = ${sim.T.toFixed(0)} K`, w - 8, h - 8);

  sim.animFrame = requestAnimationFrame(animationLoop);
}

// ── Renderizar la UI del módulo ────────────────────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      <!-- Encabezado del módulo -->
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-xl font-semibold text-carbon">Simulador de Gases Ideales</h2>
          <p class="text-sm text-muted mt-1">
            Explora las leyes de <strong>Boyle</strong>, <strong>Charles</strong> y
            <strong>Gay-Lussac</strong> manipulando las variables del gas.
          </p>
        </div>
        <div class="formula-block shrink-0 hidden sm:block text-xs">
          <span>$PV = nRT$</span><br>
          <span class="text-muted">R = 0.0821 L·atm/mol·K · n = 1 mol</span>
        </div>
      </div>

      <!-- Selector de modo (Ley activa) -->
      <div class="bg-white rounded-xl border border-border shadow-card p-4">
        <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-3">Modo de simulación</p>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Seleccionar ley de gases">
          <button class="mode-btn px-3 py-1.5 rounded-lg text-xs font-medium border border-border text-muted
                         hover:border-slate-acc hover:text-slate-acc transition-colors"
            data-mode="libre" aria-pressed="true">
            Libre (PV=nRT)
          </button>
          <button class="mode-btn px-3 py-1.5 rounded-lg text-xs font-medium border border-border text-muted
                         hover:border-slate-acc hover:text-slate-acc transition-colors"
            data-mode="boyle" aria-pressed="false">
            Boyle (T = cte)
          </button>
          <button class="mode-btn px-3 py-1.5 rounded-lg text-xs font-medium border border-border text-muted
                         hover:border-slate-acc hover:text-slate-acc transition-colors"
            data-mode="charles" aria-pressed="false">
            Charles (P = cte)
          </button>
          <button class="mode-btn px-3 py-1.5 rounded-lg text-xs font-medium border border-border text-muted
                         hover:border-slate-acc hover:text-slate-acc transition-colors"
            data-mode="gayLussac" aria-pressed="false">
            Gay-Lussac (V = cte)
          </button>
        </div>
      </div>

      <!-- Layout principal: Canvas + Controles + Gráficos -->
      <div class="grid grid-cols-1 lg:grid-cols-5 gap-4">

        <!-- Canvas de partículas -->
        <div class="lg:col-span-2 bg-white rounded-xl border border-border shadow-card overflow-hidden">
          <div class="px-4 py-3 border-b border-border flex items-center justify-between">
            <span class="text-xs font-semibold text-carbon-lt">Vista molecular</span>
            <span class="text-xs text-muted" id="particle-info">— partículas</span>
          </div>
          <div class="canvas-wrapper m-3" style="border:none; background:transparent;">
            <canvas
              id="canvas-gas"
              width="300"
              height="220"
              aria-label="Contenedor con partículas de gas que rebotan. Las partículas se mueven más rápido con mayor temperatura y el contenedor se comprime con menor volumen."
              role="img"
              class="w-full h-auto rounded-lg"
            ></canvas>
          </div>
          <!-- Leyenda semafórica de temperatura -->
          <div class="px-4 pb-3 flex items-center gap-3 text-xs text-muted">
            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-slate-acc inline-block"></span>Frío (&lt;200K)</span>
            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber inline-block"></span>Templado</span>
            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-danger inline-block"></span>Caliente (&gt;400K)</span>
          </div>
        </div>

        <!-- Controles (sliders) -->
        <div class="lg:col-span-1 bg-white rounded-xl border border-border shadow-card p-4 space-y-6">
          <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide">Variables</p>

          <!-- Presión -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label for="slider-P" class="text-sm font-medium text-carbon flex items-center gap-1">
                P
                <span class="text-xs text-muted font-normal">(atm)</span>
              </label>
              <span id="val-P" class="font-mono text-sm font-semibold text-slate-acc" aria-live="polite">1.00</span>
            </div>
            <input type="range" id="slider-P"
              min="0.1" max="5" step="0.05" value="1.0"
              aria-label="Presión del gas en atmósferas. Rango: 0.1 a 5 atm."
              aria-describedby="desc-P"
              class="w-full"
            />
            <p id="desc-P" class="text-xs text-muted leading-relaxed">
              Fuerza que ejercen las partículas sobre las paredes por unidad de área.
            </p>
          </div>

          <!-- Volumen -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label for="slider-V" class="text-sm font-medium text-carbon flex items-center gap-1">
                V
                <span class="text-xs text-muted font-normal">(L)</span>
              </label>
              <span id="val-V" class="font-mono text-sm font-semibold text-slate-acc" aria-live="polite">22.4</span>
            </div>
            <input type="range" id="slider-V"
              min="1" max="30" step="0.2" value="22.4"
              aria-label="Volumen del gas en litros. Rango: 1 a 30 litros."
              aria-describedby="desc-V"
              class="w-full"
            />
            <p id="desc-V" class="text-xs text-muted leading-relaxed">
              Espacio disponible para las partículas del gas.
            </p>
          </div>

          <!-- Temperatura -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <label for="slider-T" class="text-sm font-medium text-carbon flex items-center gap-1">
                T
                <span class="text-xs text-muted font-normal">(K)</span>
              </label>
              <span id="val-T" class="font-mono text-sm font-semibold text-slate-acc" aria-live="polite">273</span>
            </div>
            <input type="range" id="slider-T"
              min="100" max="600" step="1" value="273"
              aria-label="Temperatura del gas en Kelvin. Rango: 100 a 600 K."
              aria-describedby="desc-T"
              class="w-full"
            />
            <p id="desc-T" class="text-xs text-muted leading-relaxed">
              Energía cinética promedio de las partículas. 0°C = 273 K.
            </p>
          </div>

          <!-- Botón registrar punto -->
          <button id="btn-record-point"
            class="w-full py-2 px-3 bg-panel border border-border rounded-lg text-xs font-medium
                   text-carbon-lt hover:bg-border hover:text-carbon transition-colors
                   focus:outline-none focus:ring-2 focus:ring-slate-acc"
            aria-label="Registrar el punto de datos actual en la tabla de resultados"
          >
            + Registrar punto
          </button>
        </div>

        <!-- Mini-gráficos -->
        <div class="lg:col-span-2 space-y-3">

          <!-- Gráfico Boyle -->
          <div class="bg-white rounded-xl border border-border shadow-card p-3">
            <div class="flex items-center gap-2 mb-2">
              <span class="w-2 h-2 rounded-full bg-slate-acc" aria-hidden="true"></span>
              <span class="text-xs font-semibold text-carbon-lt">Isoterma (Boyle)</span>
              <span class="ml-auto text-xs text-muted formula-badge">$P_1V_1=P_2V_2$</span>
            </div>
            <canvas id="chart-boyle" width="280" height="100"
              class="mini-chart-canvas"
              aria-label="Gráfico de la isoterma de Boyle: hipérbola que muestra la relación inversa entre presión y volumen a temperatura constante"
              role="img"></canvas>
          </div>

          <!-- Gráfico Charles -->
          <div class="bg-white rounded-xl border border-border shadow-card p-3">
            <div class="flex items-center gap-2 mb-2">
              <span class="w-2 h-2 rounded-full bg-sage" aria-hidden="true"></span>
              <span class="text-xs font-semibold text-carbon-lt">Isobara (Charles)</span>
              <span class="ml-auto text-xs text-muted formula-badge">$V/T=k$</span>
            </div>
            <canvas id="chart-charles" width="280" height="100"
              class="mini-chart-canvas"
              aria-label="Gráfico isobara de Charles: línea recta que muestra la relación directamente proporcional entre volumen y temperatura a presión constante"
              role="img"></canvas>
          </div>

          <!-- Gráfico Gay-Lussac -->
          <div class="bg-white rounded-xl border border-border shadow-card p-3">
            <div class="flex items-center gap-2 mb-2">
              <span class="w-2 h-2 rounded-full bg-amber" aria-hidden="true"></span>
              <span class="text-xs font-semibold text-carbon-lt">Isocora (Gay-Lussac)</span>
              <span class="ml-auto text-xs text-muted formula-badge">$P/T=k$</span>
            </div>
            <canvas id="chart-gayLussac" width="280" height="100"
              class="mini-chart-canvas"
              aria-label="Gráfico isocora de Gay-Lussac: línea recta que muestra la relación directamente proporcional entre presión y temperatura a volumen constante"
              role="img"></canvas>
          </div>
        </div>
      </div>

      <!-- Tabla de datos registrados -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-4 py-3 border-b border-border flex items-center justify-between">
          <span class="text-sm font-semibold text-carbon">Tabla de datos</span>
          <div class="flex items-center gap-2">
            <button id="btn-export-data" class="text-xs text-muted hover:text-carbon transition-colors
              px-2 py-1 rounded border border-border hover:border-slate-lt">
              Exportar CSV
            </button>
            <button id="btn-clear-table" class="text-xs text-muted hover:text-danger transition-colors">
              Limpiar
            </button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="data-table" aria-label="Tabla de puntos de datos del experimento de gases">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">P (atm)</th>
                <th scope="col">V (L)</th>
                <th scope="col">T (K)</th>
                <th scope="col">P·V (L·atm)</th>
                <th scope="col">V/T (L/K)</th>
                <th scope="col">Ley aplicada</th>
              </tr>
            </thead>
            <tbody id="data-table-body">
              <tr class="text-center">
                <td colspan="7" class="py-6 text-xs text-muted">
                  Mueve los sliders y haz clic en <strong>+ Registrar punto</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Concepto expandible -->
      <details class="bg-white rounded-xl border border-border shadow-card">
        <summary class="px-4 py-3 cursor-pointer text-sm font-medium text-carbon flex items-center gap-2 list-none select-none">
          <svg class="w-4 h-4 text-slate-acc" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
          </svg>
          Teoría Cinético-Molecular
        </summary>
        <div class="px-4 pb-4 border-t border-border mt-0 text-sm text-carbon-lt leading-relaxed space-y-2">
          <p class="pt-3">La <strong>Teoría Cinético-Molecular</strong> postula que los gases ideales están formados por
          partículas en movimiento continuo y aleatorio. Las colisiones entre partículas y las paredes del
          contenedor son perfectamente elásticas, lo que genera la presión observada.</p>
          <p>Al <strong>aumentar la temperatura</strong>, las partículas ganan energía cinética
          y se mueven más rápido ($E_k = \frac{3}{2}k_BT$), lo que incrementa la frecuencia y fuerza de los choques,
          elevando la presión si el volumen es constante.</p>
          <p>Al <strong>reducir el volumen</strong>, las partículas colisionan con más frecuencia entre sí y con las paredes,
          aumentando también la presión (Ley de Boyle).</p>
        </div>
      </details>

    </div>
  `;
}

// ── Registrar fila en tabla de datos ──────────────────────
let dataRows = [];

function recordDataPoint() {
  const lawMap = {
    libre: 'Libre',
    boyle: 'Boyle (T cte)',
    charles: 'Charles (P cte)',
    gayLussac: 'Gay-Lussac (V cte)',
  };

  const point = {
    p: parseFloat(sim.P.toFixed(3)),
    v: parseFloat(sim.V.toFixed(3)),
    t: parseFloat(sim.T.toFixed(1)),
    pv: parseFloat((sim.P * sim.V).toFixed(3)),
    vt: parseFloat((sim.V / sim.T).toFixed(4)),
    law: lawMap[sim.mode],
  };

  // Guardar en state (valida que p, v, t sean positivos)
  const ok = state.addDataPoint('gases', { p: point.p, v: point.v, t: point.t });
  if (!ok) return;

  dataRows.push(point);
  renderTableRow(point, dataRows.length);

  // Feedback sutil
  const btn = document.getElementById('btn-record-point');
  if (btn) {
    btn.textContent = '✓ Registrado';
    btn.classList.add('text-sage-dk');
    setTimeout(() => {
      btn.textContent = '+ Registrar punto';
      btn.classList.remove('text-sage-dk');
    }, 1200);
  }
}

function renderTableRow(point, idx) {
  const tbody = document.getElementById('data-table-body');
  if (!tbody) return;

  // Quitar fila de "vacío" si existe
  const emptyRow = tbody.querySelector('tr td[colspan]');
  if (emptyRow) emptyRow.closest('tr').remove();

  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="text-muted text-center">${idx}</td>
    <td class="font-mono text-center">${point.p.toFixed(3)}</td>
    <td class="font-mono text-center">${point.v.toFixed(3)}</td>
    <td class="font-mono text-center">${point.t.toFixed(1)}</td>
    <td class="font-mono text-center text-slate-acc">${point.pv.toFixed(3)}</td>
    <td class="font-mono text-center text-sage-dk">${point.vt.toFixed(4)}</td>
    <td class="text-center text-xs text-muted">${point.law}</td>
  `;
  tbody.appendChild(tr);
}

// ── Exportar CSV ──────────────────────────────────────────
function exportCSV() {
  if (!dataRows.length) return;
  const headers = ['#', 'P (atm)', 'V (L)', 'T (K)', 'P*V', 'V/T', 'Ley'];
  const rows = dataRows.map((d, i) =>
    [i + 1, d.p, d.v, d.t, d.pv, d.vt, d.law].join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url, download: 'lab7_gases_ideales.csv'
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ── Actualizar UI tras cambio de variable ─────────────────
function updateUI() {
  // Actualizar labels de sliders
  const fmtP = sim.P.toFixed(2);
  const fmtV = sim.V.toFixed(1);
  const fmtT = sim.T.toFixed(0);

  const valP = document.getElementById('val-P');
  const valV = document.getElementById('val-V');
  const valT = document.getElementById('val-T');
  if (valP) valP.textContent = fmtP;
  if (valV) valV.textContent = fmtV;
  if (valT) valT.textContent = fmtT;

  // Sincronizar sliders con valores calculados (para los modos bloqueados)
  const sP = document.getElementById('slider-P');
  const sV = document.getElementById('slider-V');
  const sT = document.getElementById('slider-T');
  if (sP && parseFloat(sP.value) !== sim.P) sP.value = sim.P.toFixed(2);
  if (sV && parseFloat(sV.value) !== sim.V) sV.value = sim.V.toFixed(1);
  if (sT && parseFloat(sT.value) !== sim.T) sT.value = sim.T.toFixed(0);

  // Deshabilitar sliders según el modo
  if (sP) sP.disabled = (sim.mode === 'charles');
  if (sV) sV.disabled = (sim.mode === 'gayLussac');
  if (sT) sT.disabled = (sim.mode === 'boyle');

  // Actualizar partículas
  syncParticleSpeed();

  // Contador de partículas
  const pInfo = document.getElementById('particle-info');
  if (pInfo) pInfo.textContent = `${particleCount()} partículas · n=${N_MOLES} mol`;

  // Redibujar mini-gráficos
  redrawCharts();
}

function redrawCharts() {
  if (sim.canvasBoyle)
    drawBoyleChart(sim.canvasBoyle, sim.P, sim.V, sim.T, N_MOLES);
  if (sim.canvasCharles)
    drawCharlesChart(sim.canvasCharles, sim.V, sim.T, sim.P, N_MOLES);
  if (sim.canvasGayLussac)
    drawGayLussacChart(sim.canvasGayLussac, sim.P, sim.T, sim.V, N_MOLES);
}

// ── Modo de simulación ────────────────────────────────────
function setMode(mode) {
  sim.mode = mode;
  // Guardar estado de referencia
  sim.P0 = sim.P; sim.V0 = sim.V; sim.T0 = sim.T;

  // Actualizar botones
  document.querySelectorAll('.mode-btn').forEach(btn => {
    const isActive = btn.dataset.mode === mode;
    btn.classList.toggle('bg-carbon', isActive);
    btn.classList.toggle('text-cream', isActive);
    btn.classList.toggle('border-carbon', isActive);
    btn.classList.toggle('text-muted', !isActive);
    btn.classList.toggle('border-border', !isActive);
    btn.setAttribute('aria-pressed', String(isActive));
  });

  updateUI();
}

// ── Inicialización del módulo ─────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || sim.mounted) return;

  renderUI(viewEl);
  sim.mounted = true;

  // Referencias a canvas
  sim.canvasMain     = document.getElementById('canvas-gas');
  sim.canvasBoyle    = document.getElementById('chart-boyle');
  sim.canvasCharles  = document.getElementById('chart-charles');
  sim.canvasGayLussac= document.getElementById('chart-gayLussac');

  if (sim.canvasMain) sim.ctxMain = sim.canvasMain.getContext('2d');

  // Crear partículas iniciales
  const target = particleCount();
  for (let i = 0; i < target; i++) {
    sim.particles.push(new Particle(sim.container.w, sim.container.h, Particle.speedFromT(sim.T)));
  }

  // Iniciar animación
  animationLoop();

  // Dibujar gráficos iniciales
  redrawCharts();

  // Event listeners: sliders
  ['P', 'V', 'T'].forEach(varName => {
    const slider = document.getElementById(`slider-${varName}`);
    if (!slider) return;
    slider.addEventListener('input', () => {
      const val = parseFloat(slider.value);
      recalculate(varName, val);
      updateUI();
    });
  });

  // Botones de modo
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
    btn.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMode(btn.dataset.mode); }
    });
  });

  // Registrar punto
  document.getElementById('btn-record-point')?.addEventListener('click', recordDataPoint);

  // Exportar CSV
  document.getElementById('btn-export-data')?.addEventListener('click', exportCSV);

  // Limpiar tabla
  document.getElementById('btn-clear-table')?.addEventListener('click', () => {
    dataRows = [];
    const tbody = document.getElementById('data-table-body');
    if (tbody) tbody.innerHTML = `<tr class="text-center"><td colspan="7" class="py-6 text-xs text-muted">
      Mueve los sliders y haz clic en <strong>+ Registrar punto</strong></td></tr>`;
  });

  // Renderizar KaTeX inline
  if (window.renderMathInElement) {
    window.renderMathInElement(viewEl, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
      ],
    });
  }

  // Estado inicial activo
  setMode('libre');

  // Marcar como completado tras interacción
  viewEl.addEventListener('input', () => {
    state.completeExperiment('gases');
  }, { once: true });

  // Redimensionar canvas al cambiar tamaño ventana
  const resizeObs = new ResizeObserver(() => {
    const wrapper = sim.canvasMain?.parentElement;
    if (!wrapper) return;
    const w = Math.min(wrapper.clientWidth - 24, 400);
    const h = Math.round(w * (220 / 300));
    sim.canvasMain.width  = w;
    sim.canvasMain.height = h;
    sim.container.w = w;
    sim.container.h = h;
  });
  if (sim.canvasMain?.parentElement) resizeObs.observe(sim.canvasMain.parentElement);
}

// ── Cleanup al abandonar la vista ─────────────────────────
function destroy() {
  if (sim.animFrame) { cancelAnimationFrame(sim.animFrame); sim.animFrame = null; }
  sim.mounted = false;
  sim.particles = [];
}

// ── Escuchar eventos del router ────────────────────────────
document.addEventListener('init:gases', e => {
  if (sim.mounted) {
    // Ya montado: solo reiniciar animación si fue destruida
    if (!sim.animFrame) animationLoop();
    return;
  }
  init(e.detail);
});

// Cleanup al navegar fuera
document.addEventListener('hashchange', () => {
  const hash = window.location.hash;
  if (sim.mounted && !hash.includes('gases')) {
    destroy();
  }
});

export { init, destroy };
