/**
 * cuaderno.js — Cuaderno de Laboratorio (Bitácora Científica OAH)
 * ────────────────────────────────────────────────────────────────
 * Panel transversal de escritura estructurada con las secciones:
 *  1. Pregunta de investigación
 *  2. Hipótesis
 *  3. Registro de datos (tabla personalizable + generador de gráficos)
 *  4. Conclusiones basadas en evidencia
 *
 * El cuaderno también gestiona el panel lateral de bitácora
 * que es persistente en todas las vistas.
 *
 * Referencias: Gowin & Alvarez (2005). The art of educating with V diagrams.
 *              Bases Curriculares MINEDUC 7° Básico: Objetivos de Aprendizaje de Habilidad.
 */

import state from '../../state.js';
import { bitacoraAPI } from '../../utils/api.js';
import { drawScatterChart, drawBarChart } from '../../utils/miniCharts.js';

// ── Estado del módulo ─────────────────────────────────────
const nb = { mounted: false, chartType: 'scatter' };

// ── Templates de preguntas científicas ───────────────────
const QUESTION_TEMPLATES = [
  '¿Cómo afecta la temperatura al volumen de un gas ideal a presión constante?',
  '¿Qué método de separación es más eficiente para una mezcla heterogénea de agua y tierra?',
  '¿Cómo se relacionan la masa de un objeto y su aceleración cuando se aplica la misma fuerza?',
  '¿Por qué la subducción de la Placa de Nazca genera volcanes en Chile?',
  '¿Cómo impide la barrera primaria del sistema inmune el ingreso de patógenos?',
];

const HYPOTHESIS_TEMPLATES = [
  'Si la temperatura aumenta, entonces el volumen del gas también aumenta (Ley de Charles), porque...',
  'Si aplico filtración a la mezcla de agua y tierra, entonces podré separar el sólido del líquido, porque...',
  'Si aumento la masa del bloque manteniendo la misma fuerza, entonces la aceleración disminuirá, porque...',
  'Si la Placa de Nazca subduce más rápido, entonces la actividad volcánica aumentará, porque...',
];

// ── Renderizado de la UI del módulo completo ──────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-4xl mx-auto space-y-6">

      <div>
        <h2 class="text-xl font-semibold text-carbon">Cuaderno de Laboratorio</h2>
        <p class="text-sm text-muted mt-1">
          Registra tu investigación científica siguiendo la metodología de la bitácora.
          Todas las entradas se guardan automáticamente.
        </p>
      </div>

      <!-- Selector de módulo para la entrada -->
      <div class="bg-white rounded-xl border border-border shadow-card p-4">
        <label for="nb-modulo" class="text-xs font-semibold text-carbon-lt uppercase tracking-wide block mb-2">
          Experimento relacionado
        </label>
        <select id="nb-modulo"
          class="w-full sm:w-auto px-3 py-2 text-sm border border-border rounded-lg bg-panel
                 focus:outline-none focus:ring-2 focus:ring-slate-acc text-carbon"
          aria-label="Seleccionar módulo o experimento al que corresponde esta entrada"
        >
          <option value="general">General</option>
          <option value="quimica/gases">Química — Gases Ideales</option>
          <option value="quimica/mezclas">Química — Mesa de Separación</option>
          <option value="fisica/fuerzas">Física — Laboratorio de Fuerzas</option>
          <option value="fisica/tectonico">Física — Visor Tectónico</option>
          <option value="biologia/lupa">Biología — Lupa Inmunológica</option>
          <option value="biologia/defensas">Biología — Defensas del Cuerpo</option>
        </select>
      </div>

      <!-- SECCIÓN 1: Pregunta -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-5 py-4 border-b border-border flex items-center gap-3">
          <span class="w-6 h-6 rounded-full bg-carbon text-cream text-xs font-bold flex items-center justify-center shrink-0">1</span>
          <div>
            <h3 class="text-sm font-semibold text-carbon">Pregunta de Investigación</h3>
            <p class="text-xs text-muted">Formula una pregunta clara, específica y verificable.</p>
          </div>
        </div>
        <div class="p-5 space-y-3">
          <textarea
            id="nb-pregunta"
            rows="3"
            class="bitacora-textarea"
            placeholder="¿Cómo afecta [variable independiente] a [variable dependiente] cuando [condición]?"
            maxlength="500"
            aria-label="Pregunta de investigación científica. Máximo 500 caracteres."
            aria-describedby="nb-pregunta-help"
          ></textarea>
          <p id="nb-pregunta-help" class="text-xs text-muted">
            Una buena pregunta científica es <strong>específica</strong>, <strong>medible</strong> y tiene una <strong>variable independiente</strong> y una <strong>dependiente</strong>.
          </p>
          <!-- Templates -->
          <div class="flex flex-wrap gap-1.5">
            <span class="text-xs text-muted">Ejemplos:</span>
            ${QUESTION_TEMPLATES.slice(0, 2).map(q => `
              <button class="nb-template-q text-xs text-slate-acc hover:text-carbon border border-slate-lt/50
                             rounded-full px-2 py-0.5 hover:bg-panel transition-colors truncate max-w-xs"
                data-text="${q.replace(/"/g, '&quot;')}"
                title="${q}"
                aria-label="Usar como plantilla: ${q}"
              >${q.slice(0, 45)}…</button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- SECCIÓN 2: Hipótesis -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-5 py-4 border-b border-border flex items-center gap-3">
          <span class="w-6 h-6 rounded-full bg-carbon text-cream text-xs font-bold flex items-center justify-center shrink-0">2</span>
          <div>
            <h3 class="text-sm font-semibold text-carbon">Hipótesis</h3>
            <p class="text-xs text-muted">Propón una respuesta tentativa, verificable mediante experimento.</p>
          </div>
        </div>
        <div class="p-5 space-y-3">
          <textarea
            id="nb-hipotesis"
            rows="3"
            class="bitacora-textarea"
            placeholder="Si [acción/variable independiente], entonces [resultado esperado/variable dependiente], porque [justificación teórica]."
            maxlength="500"
            aria-label="Hipótesis científica con estructura Si-entonces-porque. Máximo 500 caracteres."
          ></textarea>
          <p class="text-xs text-muted">
            Estructura: <strong>Si [causa] → entonces [efecto] → porque [teoría]</strong>.
          </p>
          <div class="flex flex-wrap gap-1.5">
            <span class="text-xs text-muted">Ejemplo:</span>
            <button class="nb-template-h text-xs text-slate-acc hover:text-carbon border border-slate-lt/50
                           rounded-full px-2 py-0.5 hover:bg-panel transition-colors"
              data-text="${HYPOTHESIS_TEMPLATES[0].replace(/"/g, '&quot;')}"
              aria-label="Usar plantilla de hipótesis"
            >Usar plantilla…</button>
          </div>
        </div>
      </div>

      <!-- SECCIÓN 3: Datos -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-5 py-4 border-b border-border flex items-center gap-3">
          <span class="w-6 h-6 rounded-full bg-carbon text-cream text-xs font-bold flex items-center justify-center shrink-0">3</span>
          <div>
            <h3 class="text-sm font-semibold text-carbon">Registro de Datos</h3>
            <p class="text-xs text-muted">Tabula tus observaciones y genera gráficos para analizar tendencias.</p>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <textarea
            id="nb-datos"
            rows="4"
            class="bitacora-textarea"
            placeholder="Registra tus observaciones, mediciones y valores aquí...
Ejemplo: T=100K → P=0.37atm  |  T=200K → P=0.73atm  |  T=300K → P=1.10atm"
            maxlength="1000"
            aria-label="Registro de datos cualitativos y cuantitativos. Máximo 1000 caracteres."
          ></textarea>

          <!-- Generador de gráficos -->
          <div class="border border-border rounded-xl p-4 bg-panel/50">
            <p class="text-xs font-semibold text-carbon-lt mb-3">Generador de Gráficos</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
              <div>
                <label class="text-xs font-medium text-carbon block mb-1">Eje X (etiqueta · valores separados por coma)</label>
                <input type="text" id="nb-chart-x-label" placeholder="Temperatura (K)" value=""
                  class="w-full px-2 py-1.5 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-acc mb-1"
                  aria-label="Etiqueta para el eje X del gráfico"/>
                <input type="text" id="nb-chart-x-values" placeholder="100, 200, 300, 400, 500"
                  class="w-full px-2 py-1.5 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-acc"
                  aria-label="Valores del eje X separados por coma"/>
              </div>
              <div>
                <label class="text-xs font-medium text-carbon block mb-1">Eje Y (etiqueta · valores separados por coma)</label>
                <input type="text" id="nb-chart-y-label" placeholder="Presión (atm)" value=""
                  class="w-full px-2 py-1.5 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-acc mb-1"
                  aria-label="Etiqueta para el eje Y del gráfico"/>
                <input type="text" id="nb-chart-y-values" placeholder="0.37, 0.73, 1.10, 1.47, 1.83"
                  class="w-full px-2 py-1.5 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-acc"
                  aria-label="Valores del eje Y separados por coma"/>
              </div>
            </div>

            <div class="flex items-center gap-2 mb-3 flex-wrap">
              <div class="flex rounded-lg overflow-hidden border border-border" role="group" aria-label="Tipo de gráfico">
                <button class="chart-type-btn px-3 py-1.5 text-xs font-medium bg-carbon text-cream"
                  data-type="scatter" aria-pressed="true">Dispersión</button>
                <button class="chart-type-btn px-3 py-1.5 text-xs font-medium text-muted hover:bg-panel"
                  data-type="bar" aria-pressed="false">Barras</button>
              </div>
              <button id="btn-gen-chart"
                class="px-3 py-1.5 bg-slate-acc text-white text-xs font-semibold rounded-lg
                       hover:bg-slate-600 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-acc"
                aria-label="Generar gráfico con los datos ingresados">
                Generar gráfico
              </button>
              <button id="btn-load-sim-data"
                class="px-3 py-1.5 border border-border text-xs font-medium text-muted rounded-lg
                       hover:text-carbon hover:border-slate-lt transition-colors"
                aria-label="Cargar datos del último simulador usado">
                ↓ Cargar datos del simulador
              </button>
            </div>

            <!-- Canvas del gráfico generado -->
            <div class="bg-white rounded-lg border border-border p-2">
              <canvas id="nb-chart-canvas" width="480" height="180"
                class="w-full h-auto"
                aria-label="Gráfico generado con los datos ingresados en la bitácora"
                role="img"></canvas>
            </div>
            <p id="nb-chart-error" class="hidden text-xs text-danger mt-1"></p>
          </div>
        </div>
      </div>

      <!-- SECCIÓN 4: Conclusión -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-5 py-4 border-b border-border flex items-center gap-3">
          <span class="w-6 h-6 rounded-full bg-carbon text-cream text-xs font-bold flex items-center justify-center shrink-0">4</span>
          <div>
            <h3 class="text-sm font-semibold text-carbon">Conclusiones</h3>
            <p class="text-xs text-muted">Redacta tus conclusiones basadas en la evidencia observada.</p>
          </div>
        </div>
        <div class="p-5 space-y-3">
          <textarea
            id="nb-conclusion"
            rows="4"
            class="bitacora-textarea"
            placeholder="Basado en los datos obtenidos, puedo concluir que [resultado]. Esto confirma/refuta la hipótesis porque [evidencia]. Las fuentes de error pudieron ser [limitaciones]."
            maxlength="500"
            aria-label="Conclusiones del experimento basadas en evidencia. Máximo 500 caracteres."
          ></textarea>
          <div class="formula-block text-xs">
            Guía: Responde directamente la pregunta de investigación · Cita datos específicos · Relaciona con la teoría (ej: Ley de Boyle, F=ma) · Menciona limitaciones del experimento
          </div>
        </div>
      </div>

      <!-- Botones de acción -->
      <div class="flex flex-col sm:flex-row gap-3">
        <button id="btn-save-entry"
          class="flex-1 py-3 bg-carbon text-cream rounded-xl text-sm font-semibold
                 hover:bg-carbon-lt transition-colors focus:outline-none focus:ring-2 focus:ring-slate-acc"
          aria-label="Guardar entrada en la bitácora científica"
        >
          Guardar entrada en la Bitácora
        </button>
        <button id="btn-clear-entry"
          class="px-4 py-3 border border-border rounded-xl text-sm font-medium text-muted
                 hover:text-carbon hover:border-slate-lt transition-colors"
          aria-label="Limpiar todos los campos del formulario"
        >
          Limpiar
        </button>
        <button id="btn-export-pdf"
          class="px-4 py-3 border border-border rounded-xl text-sm font-medium text-muted
                 hover:text-carbon hover:border-slate-lt transition-colors"
          aria-label="Exportar la bitácora como texto para imprimir"
        >
          Exportar texto
        </button>
      </div>

      <!-- Entradas guardadas -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-5 py-4 border-b border-border flex items-center justify-between">
          <span class="text-sm font-semibold text-carbon">Entradas guardadas</span>
          <span id="nb-entry-count" class="text-xs text-muted">0 entradas</span>
        </div>
        <div id="nb-entries-list" class="divide-y divide-border max-h-96 overflow-y-auto">
          <p class="px-5 py-6 text-sm text-muted text-center">No hay entradas guardadas aún.</p>
        </div>
      </div>

    </div>
  `;
}

// ── Guardar entrada ───────────────────────────────────────
function saveEntry() {
  const modulo     = document.getElementById('nb-modulo')?.value ?? 'general';
  const pregunta   = document.getElementById('nb-pregunta')?.value.trim() ?? '';
  const hipotesis  = document.getElementById('nb-hipotesis')?.value.trim() ?? '';
  const datos      = document.getElementById('nb-datos')?.value.trim() ?? '';
  const conclusion = document.getElementById('nb-conclusion')?.value.trim() ?? '';

  if (!pregunta && !hipotesis && !datos && !conclusion) {
    window.Lab7Modal?.show({
      title: 'Entrada vacía',
      body: 'Por favor, completa al menos uno de los campos antes de guardar.',
      type: 'warning',
    });
    return;
  }

  // Guardar en state local
  const entry = state.saveBitacoraEntry({ modulo, pregunta, hipotesis, datos, conclusion });

  // Enviar al backend (async, no bloquea)
  bitacoraAPI.save(state.session.student_id, entry).catch(() => { /* offline */ });

  // Feedback
  const btn = document.getElementById('btn-save-entry');
  if (btn) {
    btn.textContent = '✓ Guardado';
    btn.classList.add('bg-sage-dk');
    setTimeout(() => {
      btn.textContent = 'Guardar entrada en la Bitácora';
      btn.classList.remove('bg-sage-dk');
    }, 1800);
  }

  // Actualizar lista de entradas en este módulo y en el panel lateral
  renderEntriesList();
  renderBitacoraPanel();
}

// ── Renderizar lista de entradas ──────────────────────────
function renderEntriesList() {
  const entries = state.bitacoraEntries;
  const listEl  = document.getElementById('nb-entries-list');
  const countEl = document.getElementById('nb-entry-count');
  if (countEl) countEl.textContent = `${entries.length} entrada${entries.length !== 1 ? 's' : ''}`;
  if (!listEl) return;

  if (!entries.length) {
    listEl.innerHTML = '<p class="px-5 py-6 text-sm text-muted text-center">No hay entradas guardadas aún.</p>';
    return;
  }

  listEl.innerHTML = entries.map(e => `
    <details class="group">
      <summary class="flex items-center gap-3 px-5 py-3 cursor-pointer list-none hover:bg-panel/50 transition-colors">
        <svg class="w-3.5 h-3.5 text-muted transition-transform group-open:rotate-90 shrink-0"
          fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
        </svg>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-carbon truncate">${e.pregunta || '(Sin pregunta)'}</p>
          <p class="text-xs text-muted">${e.modulo} · ${new Date(e.fecha).toLocaleString('es-CL')}</p>
        </div>
      </summary>
      <div class="px-5 pb-4 pt-2 space-y-2 text-sm">
        ${e.hipotesis ? `<div><p class="text-xs font-semibold text-muted uppercase tracking-wide">Hipótesis</p><p class="text-carbon-lt">${e.hipotesis}</p></div>` : ''}
        ${e.datos ? `<div><p class="text-xs font-semibold text-muted uppercase tracking-wide">Datos</p><p class="text-carbon-lt whitespace-pre-wrap text-xs">${e.datos}</p></div>` : ''}
        ${e.conclusion ? `<div><p class="text-xs font-semibold text-muted uppercase tracking-wide">Conclusión</p><p class="text-carbon-lt">${e.conclusion}</p></div>` : ''}
      </div>
    </details>
  `).join('');
}

// ── Panel lateral de bitácora (persistente) ───────────────
function renderBitacoraPanel() {
  const formEl = document.getElementById('bitacora-form');
  if (!formEl) return;

  formEl.innerHTML = `
    <div class="space-y-3">
      <div>
        <label class="block text-xs font-semibold text-carbon-lt mb-1">Módulo activo</label>
        <p class="text-xs text-muted bg-panel rounded px-2 py-1">${state.currentModule || 'general'}</p>
      </div>
      <div>
        <label for="quick-pregunta" class="block text-xs font-semibold text-carbon-lt mb-1">Pregunta</label>
        <textarea id="quick-pregunta" rows="2" class="bitacora-textarea" placeholder="¿Qué quiero investigar?"
          aria-label="Pregunta rápida de investigación"></textarea>
      </div>
      <div>
        <label for="quick-hipotesis" class="block text-xs font-semibold text-carbon-lt mb-1">Hipótesis</label>
        <textarea id="quick-hipotesis" rows="2" class="bitacora-textarea" placeholder="Si… entonces…"
          aria-label="Hipótesis rápida"></textarea>
      </div>
      <div>
        <label for="quick-datos" class="block text-xs font-semibold text-carbon-lt mb-1">Datos</label>
        <textarea id="quick-datos" rows="3" class="bitacora-textarea" placeholder="Observaciones..."
          aria-label="Datos y observaciones rápidas"></textarea>
      </div>
      <div>
        <label for="quick-conclusion" class="block text-xs font-semibold text-carbon-lt mb-1">Conclusión</label>
        <textarea id="quick-conclusion" rows="2" class="bitacora-textarea" placeholder="Concluyo que..."
          aria-label="Conclusión rápida"></textarea>
      </div>
      <button id="btn-quick-save"
        class="w-full py-2 bg-carbon text-cream rounded-lg text-xs font-semibold
               hover:bg-carbon-lt transition-colors focus:outline-none focus:ring-2 focus:ring-slate-acc"
        aria-label="Guardar nota rápida en la bitácora">
        Guardar nota
      </button>
    </div>
  `;

  // Renderizar entradas en el panel lateral
  const entriesEl = document.getElementById('bitacora-entries');
  const entries   = state.bitacoraEntries.slice(0, 5); // últimas 5
  if (entriesEl) {
    entriesEl.innerHTML = entries.length
      ? entries.map(e => `
        <div class="bg-panel rounded-lg px-3 py-2">
          <p class="text-xs font-medium text-carbon truncate">${e.pregunta || '(Sin pregunta)'}</p>
          <p class="text-xs text-muted">${e.modulo} · ${new Date(e.fecha).toLocaleString('es-CL', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' })}</p>
        </div>
      `).join('')
      : '<p class="text-xs text-muted text-center py-2">Sin entradas</p>';
  }

  // Bind "Guardar nota"
  document.getElementById('btn-quick-save')?.addEventListener('click', () => {
    const qp = document.getElementById('quick-pregunta')?.value.trim() ?? '';
    const qh = document.getElementById('quick-hipotesis')?.value.trim() ?? '';
    const qd = document.getElementById('quick-datos')?.value.trim() ?? '';
    const qc = document.getElementById('quick-conclusion')?.value.trim() ?? '';
    if (!qp && !qh && !qd && !qc) return;

    state.saveBitacoraEntry({
      modulo: state.currentModule,
      pregunta: qp, hipotesis: qh, datos: qd, conclusion: qc,
    });

    // Limpiar campos
    ['quick-pregunta','quick-hipotesis','quick-datos','quick-conclusion'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    renderBitacoraPanel();
  });

  // Mostrar/ocultar entradas
  document.getElementById('btn-show-entries')?.addEventListener('click', () => {
    entriesEl?.classList.toggle('hidden');
  });
}

// ── Generador de gráficos ─────────────────────────────────
function generateChart() {
  const xValStr = document.getElementById('nb-chart-x-values')?.value ?? '';
  const yValStr = document.getElementById('nb-chart-y-values')?.value ?? '';
  const xLabel  = document.getElementById('nb-chart-x-label')?.value  || 'X';
  const yLabel  = document.getElementById('nb-chart-y-label')?.value  || 'Y';
  const errorEl = document.getElementById('nb-chart-error');
  const canvas  = document.getElementById('nb-chart-canvas');

  if (!canvas) return;

  // Parsear valores
  const xs = xValStr.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));
  const ys = yValStr.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n));

  if (!xs.length || !ys.length) {
    if (errorEl) {
      errorEl.textContent = 'Ingresa valores numéricos separados por coma en ambos ejes.';
      errorEl.classList.remove('hidden');
    }
    return;
  }

  if (errorEl) errorEl.classList.add('hidden');

  const len = Math.min(xs.length, ys.length);

  if (nb.chartType === 'scatter') {
    const points = Array.from({ length: len }, (_, i) => ({ x: xs[i], y: ys[i] }));
    canvas.width  = canvas.parentElement?.clientWidth - 16 || 480;
    canvas.height = 180;
    drawScatterChart(canvas, points, xLabel, yLabel, `${xLabel} vs ${yLabel}`);
  } else {
    const data = Array.from({ length: len }, (_, i) => ({ label: String(xs[i]), value: ys[i] }));
    canvas.width  = canvas.parentElement?.clientWidth - 16 || 480;
    canvas.height = 180;
    drawBarChart(canvas, data, `${xLabel} vs ${yLabel}`);
  }
}

// ── Cargar datos del simulador ────────────────────────────
function loadSimulatorData() {
  const mod  = state.currentModule;
  let key    = 'gases';
  if (mod.includes('fuerzas')) key = 'fuerzas';
  else if (mod.includes('mezclas')) key = 'mezclas';
  else if (mod.includes('defensas')) key = 'defensas';

  const points = state.getDataPoints(key);
  if (!points.length) {
    window.Lab7Modal?.show({
      title: 'Sin datos del simulador',
      body: `No hay datos registrados del módulo "${mod}". Primero usa el simulador correspondiente y registra puntos.`,
      type: 'info',
    });
    return;
  }

  // Autodetectar pares de variables
  let xs = [], ys = [], xLabel = 'Variable X', yLabel = 'Variable Y';
  if (key === 'gases' && points[0].t !== undefined && points[0].v !== undefined) {
    xs = points.map(p => p.t);
    ys = points.map(p => p.v);
    xLabel = 'T (K)'; yLabel = 'V (L)';
  } else if (key === 'fuerzas') {
    xs = points.map(p => p.m);
    ys = points.map(p => p.a);
    xLabel = 'Masa (kg)'; yLabel = 'Aceleración (m/s²)';
  }

  if (xs.length) {
    document.getElementById('nb-chart-x-values').value = xs.join(', ');
    document.getElementById('nb-chart-y-values').value = ys.map(v => v.toFixed(3)).join(', ');
    document.getElementById('nb-chart-x-label').value  = xLabel;
    document.getElementById('nb-chart-y-label').value  = yLabel;

    document.getElementById('nb-datos').value +=
      `\n\n[Importado de ${key}]\n` +
      points.map(p => JSON.stringify(p)).join('\n');
  }
}

// ── Exportar texto ────────────────────────────────────────
function exportText() {
  const entries = state.bitacoraEntries;
  if (!entries.length) return;

  const lines = [
    'BITÁCORA CIENTÍFICA — Lab7 Ciencias Naturales 7° Básico',
    `Estudiante: ${state.studentName}`,
    `Exportado: ${new Date().toLocaleString('es-CL')}`,
    '='.repeat(60),
    '',
    ...entries.flatMap((e, i) => [
      `ENTRADA ${i + 1} — ${e.modulo} · ${new Date(e.fecha).toLocaleString('es-CL')}`,
      '-'.repeat(40),
      e.pregunta   ? `1. Pregunta: ${e.pregunta}` : '',
      e.hipotesis  ? `2. Hipótesis: ${e.hipotesis}` : '',
      e.datos      ? `3. Datos: ${e.datos}` : '',
      e.conclusion ? `4. Conclusión: ${e.conclusion}` : '',
      '',
    ]).filter(Boolean),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), {
    href: url, download: 'lab7_bitacora.txt',
  });
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

// ── Listeners ─────────────────────────────────────────────
function bindEvents(viewEl) {
  // Templates de preguntas
  viewEl.querySelectorAll('.nb-template-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const ta = document.getElementById('nb-pregunta');
      if (ta) ta.value = btn.dataset.text;
    });
  });
  viewEl.querySelectorAll('.nb-template-h').forEach(btn => {
    btn.addEventListener('click', () => {
      const ta = document.getElementById('nb-hipotesis');
      if (ta) ta.value = btn.dataset.text;
    });
  });

  // Tipo de gráfico
  viewEl.querySelectorAll('.chart-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      nb.chartType = btn.dataset.type;
      viewEl.querySelectorAll('.chart-type-btn').forEach(b => {
        const isActive = b.dataset.type === nb.chartType;
        b.classList.toggle('bg-carbon', isActive);
        b.classList.toggle('text-cream', isActive);
        b.classList.toggle('text-muted', !isActive);
        b.setAttribute('aria-pressed', String(isActive));
      });
    });
  });

  document.getElementById('btn-gen-chart')?.addEventListener('click', generateChart);
  document.getElementById('btn-load-sim-data')?.addEventListener('click', loadSimulatorData);
  document.getElementById('btn-save-entry')?.addEventListener('click', saveEntry);
  document.getElementById('btn-export-pdf')?.addEventListener('click', exportText);
  document.getElementById('btn-clear-entry')?.addEventListener('click', () => {
    ['nb-pregunta','nb-hipotesis','nb-datos','nb-conclusion'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const canvas = document.getElementById('nb-chart-canvas');
    if (canvas) { const ctx = canvas.getContext('2d'); ctx.clearRect(0,0,canvas.width,canvas.height); }
  });
}

// ── Escuchar apertura del panel lateral ──────────────────
document.addEventListener('bitacora:open', () => {
  renderBitacoraPanel();
});

// ── Init del módulo completo ──────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || nb.mounted) return;

  renderUI(viewEl);
  nb.mounted = true;
  bindEvents(viewEl);
  renderEntriesList();
}

function destroy() { nb.mounted = false; }

document.addEventListener('init:cuaderno', e => {
  if (nb.mounted) return;
  init(e.detail);
});

document.addEventListener('hashchange', () => {
  if (nb.mounted && !window.location.hash.includes('cuaderno')) destroy();
});

export { init, destroy, renderBitacoraPanel };
