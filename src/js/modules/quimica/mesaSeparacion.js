/**
 * mesaSeparacion.js — Mesa de Separación de Mezclas
 * ────────────────────────────────────────────────────
 * UI de Drag & Drop para clasificar mezclas y aplicar el método
 * de separación correcto. Incluye lógica de validación con feedback
 * pedagógico en modal. (Chang & Goldsby, Química 11a ed. Cap.1)
 *
 * Mezclas disponibles:
 *  1. Agua + tierra       → mezcla heterogénea → Filtración
 *  2. Agua + aceite       → mezcla heterogénea → Decantación
 *  3. Agua + sal (NaCl)   → mezcla homogénea   → Destilación / Evaporación
 *  4. Agua + hierro (polvo) → mezcla heterogénea → Imantación
 *  5. Alcohol + agua      → mezcla homogénea   → Destilación fraccionada
 */

import state from '../../state.js';

// ── Datos de mezclas ──────────────────────────────────────
const MIXTURES = [
  {
    id: 'agua-tierra',
    label: 'Agua + Tierra',
    type: 'heterogénea',
    color1: '#87CEEB', color2: '#8B6914',
    icon: '🧪',
    correctMethod: 'filtracion',
    description: 'Suspensión de partículas de tierra en agua.',
    explanation: 'Las partículas de tierra no se disuelven en agua; forman una suspensión visible. La filtración retiene las partículas sólidas en el filtro y deja pasar el líquido.',
    wrongFeedback: {
      decantacion: 'La decantación funciona con líquidos de diferente densidad que no se mezclan. Aquí la tierra se mezcla con el agua como suspensión. Prueba con filtración.',
      destilacion: 'La destilación separa componentes por diferencia de puntos de ebullición. Las partículas de tierra son sólidas y no tienen punto de ebullición. Intenta con filtración.',
      imantacion: 'La imantación requiere que uno de los componentes sea magnético. La tierra no es magnética en este caso.',
    }
  },
  {
    id: 'agua-aceite',
    label: 'Agua + Aceite',
    type: 'heterogénea',
    color1: '#87CEEB', color2: '#F5CBA7',
    icon: '⚗️',
    correctMethod: 'decantacion',
    description: 'Mezcla heterogénea de dos líquidos inmiscibles.',
    explanation: 'El agua y el aceite son inmiscibles: no se disuelven entre sí. Como el aceite es menos denso, forma una capa sobre el agua. La decantación aprovecha esta diferencia de densidades para separarlos usando un embudo de decantación.',
    wrongFeedback: {
      filtracion: 'La filtración separa sólidos de líquidos, no dos líquidos inmiscibles. Aquí ambos componentes son líquidos. Usa la decantación aprovechando que el aceite flota.',
      destilacion: 'La destilación podría funcionar, pero no es el método más eficiente ni el primero a aplicar para dos líquidos inmiscibles. La decantación es más directa.',
      imantacion: 'Ninguno de los dos componentes (agua ni aceite) es magnético.',
    }
  },
  {
    id: 'agua-sal',
    label: 'Agua + Sal (NaCl)',
    type: 'homogénea',
    color1: '#87CEEB', color2: '#E8E8E8',
    icon: '🧂',
    correctMethod: 'destilacion',
    description: 'Solución acuosa — mezcla homogénea.',
    explanation: 'La sal se disuelve completamente en el agua formando una solución (mezcla homogénea). No puedes ver las partículas. La destilación hierve el agua, que se evapora y condensa por separado, dejando la sal como residuo.',
    wrongFeedback: {
      filtracion: 'La filtración no puede separar una solución. La sal está disuelta a nivel molecular (iones Na⁺ y Cl⁻) y pasa junto con el agua a través del filtro. Esta es una mezcla homogénea.',
      decantacion: 'La decantación separa líquidos de diferente densidad. En esta solución, sal y agua forman un líquido uniforme: no hay dos capas visibles.',
      imantacion: 'La sal de mesa (NaCl) no es magnética.',
    }
  },
  {
    id: 'agua-hierro',
    label: 'Agua + Polvo de Hierro',
    type: 'heterogénea',
    color1: '#87CEEB', color2: '#9E9E9E',
    icon: '🧲',
    correctMethod: 'imantacion',
    description: 'Suspensión de partículas de hierro en agua.',
    explanation: 'Las partículas de hierro son magnéticas. Acercando un imán a la mezcla, las partículas de hierro son atraídas y se separan del agua. Este método es específico para sustancias ferromagnéticas.',
    wrongFeedback: {
      filtracion: 'La filtración podría funcionar si las partículas son grandes, pero la imantación es el método más eficiente y específico para separar materiales magnéticos.',
      decantacion: 'Las partículas de hierro se mezclan con el agua, no forman una capa separada por densidad.',
      destilacion: 'La destilación no es práctica ni necesaria aquí; el hierro no tiene punto de ebullición accesible.',
    }
  },
];

// ── Métodos de separación disponibles ─────────────────────
const METHODS = [
  {
    id: 'filtracion',
    label: 'Filtración',
    icon: '▽',
    description: 'Para mezclas heterogéneas con sólidos en líquido.',
    color: 'bg-blue-50 border-slate-lt text-slate-acc',
    activeColor: 'bg-slate-acc text-white border-slate-acc',
  },
  {
    id: 'decantacion',
    label: 'Decantación',
    icon: '◈',
    description: 'Para dos líquidos inmiscibles de diferente densidad.',
    color: 'bg-amber-50 border-amber/50 text-amber',
    activeColor: 'bg-amber text-white border-amber',
  },
  {
    id: 'destilacion',
    label: 'Destilación',
    icon: '△',
    description: 'Para mezclas homogéneas (soluciones) por diferencia de T° ebullición.',
    color: 'bg-red-50 border-red-200 text-red-500',
    activeColor: 'bg-red-500 text-white border-red-500',
  },
  {
    id: 'imantacion',
    label: 'Imantación',
    icon: '⊕',
    description: 'Para sustancias magnéticas (hierro, níquel, cobalto).',
    color: 'bg-sage-bg border-sage text-sage-dk',
    activeColor: 'bg-sage-dk text-white border-sage-dk',
  },
];

// ── Estado del módulo ─────────────────────────────────────
const ms = {
  selectedMixture: null,
  selectedMethod: null,
  attempts: 0,
  correct: 0,
  mounted: false,
};

// ── Renderizado de la UI ──────────────────────────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-4xl mx-auto space-y-6">

      <!-- Encabezado -->
      <div>
        <h2 class="text-xl font-semibold text-carbon">Mesa de Separación de Mezclas</h2>
        <p class="text-sm text-muted mt-1">
          Identifica el tipo de mezcla y arrastra el método de separación correcto.
        </p>
      </div>

      <!-- Puntuación -->
      <div class="flex items-center gap-4 text-sm">
        <div class="bg-white border border-border rounded-lg px-3 py-2 flex items-center gap-2">
          <span class="text-muted">Intentos:</span>
          <span id="ms-attempts" class="font-semibold text-carbon">0</span>
        </div>
        <div class="bg-white border border-border rounded-lg px-3 py-2 flex items-center gap-2">
          <span class="text-muted">Correctos:</span>
          <span id="ms-correct" class="font-semibold text-sage-dk">0</span>
        </div>
        <div class="ml-auto">
          <button id="ms-reset" class="text-xs text-muted hover:text-carbon border border-border rounded-lg px-3 py-1.5 hover:border-slate-lt transition-colors">
            Reiniciar
          </button>
        </div>
      </div>

      <!-- Clasificación de la materia (diagrama) -->
      <details class="bg-white rounded-xl border border-border shadow-card">
        <summary class="px-4 py-3 cursor-pointer text-sm font-medium text-carbon list-none select-none flex items-center gap-2">
          <svg class="w-4 h-4 text-slate-acc" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
          </svg>
          Diagrama: Clasificación de la Materia
        </summary>
        <div class="px-4 pb-4 border-t border-border text-xs text-carbon-lt leading-relaxed">
          <div class="mt-3 flex flex-col items-center gap-0">
            <!-- Árbol de clasificación CSS -->
            <div class="px-3 py-1.5 bg-carbon text-cream rounded-lg font-semibold">Materia</div>
            <div class="h-4 w-px bg-border"></div>
            <div class="flex gap-8">
              <div class="flex flex-col items-center gap-0">
                <div class="px-3 py-1.5 bg-panel border border-border rounded-lg font-medium">Sustancia Pura</div>
                <div class="h-4 w-px bg-border"></div>
                <div class="flex gap-3">
                  <div class="px-2 py-1 bg-blue-50 border border-slate-lt rounded text-slate-acc">Elemento</div>
                  <div class="px-2 py-1 bg-blue-50 border border-slate-lt rounded text-slate-acc">Compuesto</div>
                </div>
              </div>
              <div class="flex flex-col items-center gap-0">
                <div class="px-3 py-1.5 bg-panel border border-border rounded-lg font-medium">Mezcla</div>
                <div class="h-4 w-px bg-border"></div>
                <div class="flex gap-3">
                  <div class="px-2 py-1 bg-sage-bg border border-sage rounded text-sage-dk">Homogénea<br><span class="font-normal text-muted">(solución)</span></div>
                  <div class="px-2 py-1 bg-amber-50 border border-amber/40 rounded text-amber">Heterogénea<br><span class="font-normal text-muted">(suspensión)</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </details>

      <!-- Área de trabajo principal -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">

        <!-- Panel 1: Matraces / Mezclas disponibles -->
        <div class="bg-white rounded-xl border border-border shadow-card p-4">
          <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-3">1. Selecciona la mezcla</p>
          <div class="grid grid-cols-2 gap-3" id="mixture-grid">
            ${MIXTURES.map(m => `
              <button
                class="mixture-card flex flex-col items-center gap-2 p-3 rounded-xl border-2 border-border
                       hover:border-slate-lt transition-all text-center cursor-pointer group"
                data-mixture="${m.id}"
                aria-label="Mezcla: ${m.label}. Tipo: mezcla ${m.type}"
                aria-pressed="false"
              >
                <!-- Matraz visual -->
                <div class="relative w-14 h-16" aria-hidden="true">
                  <svg viewBox="0 0 56 64" class="w-full h-full" fill="none">
                    <!-- Cuello del matraz -->
                    <rect x="22" y="2" width="12" height="14" rx="2" fill="#E5E7EB"/>
                    <!-- Cuerpo -->
                    <path d="M14,16 L42,16 L50,52 Q50,62 28,62 Q6,62 6,52 Z" fill="${m.color1}" opacity="0.6"/>
                    <!-- Capa de componente 2 -->
                    <path d="M10,42 Q8,58 28,60 Q48,58 46,42 Z" fill="${m.color2}" opacity="0.7"/>
                    <!-- Borde del matraz -->
                    <path d="M14,16 L42,16 L50,52 Q50,62 28,62 Q6,62 6,52 Z" stroke="#D1D5DB" stroke-width="1.5" fill="none"/>
                    <rect x="22" y="2" width="12" height="14" rx="2" stroke="#D1D5DB" stroke-width="1.5"/>
                  </svg>
                </div>
                <span class="text-xs font-medium text-carbon leading-tight">${m.label}</span>
                <span class="text-xs px-2 py-0.5 rounded-full font-medium
                  ${m.type === 'homogénea' ? 'bg-sage-bg text-sage-dk' : 'bg-amber-50 text-amber'}">
                  ${m.type}
                </span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Panel 2: Herramientas (métodos de separación) -->
        <div class="bg-white rounded-xl border border-border shadow-card p-4">
          <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-3">2. Elige el método de separación</p>
          <div class="space-y-2" id="method-grid">
            ${METHODS.map(m => `
              <button
                class="method-card w-full flex items-start gap-3 p-3 rounded-xl border-2
                       ${m.color} border-opacity-60 hover:opacity-90 transition-all text-left cursor-pointer"
                data-method="${m.id}"
                aria-label="Método: ${m.label}. ${m.description}"
                aria-pressed="false"
              >
                <span class="text-lg leading-none mt-0.5 shrink-0" aria-hidden="true">${m.icon}</span>
                <div>
                  <p class="font-semibold text-sm">${m.label}</p>
                  <p class="text-xs opacity-75 mt-0.5 leading-relaxed">${m.description}</p>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Zona de arrastre / Aplicar separación -->
      <div class="bg-white rounded-xl border-2 border-dashed border-border shadow-card p-6">
        <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-3 text-center">
          3. Aplica la separación
        </p>
        <!-- Estado previo a la selección -->
        <div id="ms-empty-state" class="text-center text-sm text-muted py-4">
          Selecciona primero una mezcla y luego un método.
        </div>
        <!-- Estado con selección lista -->
        <div id="ms-ready-state" class="hidden">
          <div class="flex flex-col sm:flex-row items-center justify-center gap-4">
            <div id="ms-selected-mixture" class="flex items-center gap-2 bg-panel px-4 py-2 rounded-xl border border-border text-sm font-medium text-carbon">
              —
            </div>
            <svg class="w-6 h-6 text-muted hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
            </svg>
            <div id="ms-selected-method" class="flex items-center gap-2 bg-panel px-4 py-2 rounded-xl border border-border text-sm font-medium text-carbon">
              —
            </div>
            <button id="ms-apply-btn"
              class="sm:ml-4 w-full sm:w-auto px-5 py-2.5 bg-carbon text-cream rounded-xl text-sm font-semibold
                     hover:bg-carbon-lt transition-colors focus:outline-none focus:ring-2 focus:ring-slate-acc"
              aria-label="Aplicar el método de separación seleccionado a la mezcla seleccionada"
            >
              Aplicar separación →
            </button>
          </div>
        </div>
        <!-- Resultado visual -->
        <div id="ms-result" class="hidden mt-4 p-4 rounded-xl border text-sm leading-relaxed"></div>
      </div>

    </div>
  `;
}

// ── Lógica de interacción ──────────────────────────────────
function bindEvents() {
  // Seleccionar mezcla
  document.querySelectorAll('.mixture-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mixture-card').forEach(b => {
        b.classList.remove('border-carbon', 'shadow-md');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('border-carbon', 'shadow-md');
      btn.setAttribute('aria-pressed', 'true');
      ms.selectedMixture = MIXTURES.find(m => m.id === btn.dataset.mixture);
      updateApplyZone();
    });
  });

  // Seleccionar método
  document.querySelectorAll('.method-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.method-card').forEach(b => {
        b.classList.remove('ring-2', 'ring-offset-1', 'ring-carbon');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('ring-2', 'ring-offset-1', 'ring-carbon');
      btn.setAttribute('aria-pressed', 'true');
      ms.selectedMethod = METHODS.find(m => m.id === btn.dataset.method);
      updateApplyZone();
    });
  });

  // Aplicar separación
  document.getElementById('ms-apply-btn')?.addEventListener('click', applyMethod);

  // Reiniciar
  document.getElementById('ms-reset')?.addEventListener('click', resetGame);
}

function updateApplyZone() {
  const emptyState  = document.getElementById('ms-empty-state');
  const readyState  = document.getElementById('ms-ready-state');
  const selMixture  = document.getElementById('ms-selected-mixture');
  const selMethod   = document.getElementById('ms-selected-method');
  const resultDiv   = document.getElementById('ms-result');

  if (!ms.selectedMixture || !ms.selectedMethod) {
    emptyState?.classList.remove('hidden');
    readyState?.classList.add('hidden');
    resultDiv?.classList.add('hidden');
    return;
  }

  emptyState?.classList.add('hidden');
  readyState?.classList.remove('hidden');
  resultDiv?.classList.add('hidden');

  if (selMixture) selMixture.textContent = `🧪 ${ms.selectedMixture.label}`;
  if (selMethod)  selMethod.textContent  = `${ms.selectedMethod.icon} ${ms.selectedMethod.label}`;
}

function applyMethod() {
  if (!ms.selectedMixture || !ms.selectedMethod) return;
  ms.attempts++;
  updateScore();

  const isCorrect = ms.selectedMethod.id === ms.selectedMixture.correctMethod;
  const resultDiv = document.getElementById('ms-result');

  if (isCorrect) {
    ms.correct++;
    updateScore();
    resultDiv.className = 'mt-4 p-4 rounded-xl border text-sm leading-relaxed border-sage bg-sage-bg text-sage-dk';
    resultDiv.innerHTML = `
      <p class="font-semibold mb-1">✓ ¡Correcto!</p>
      <p>${ms.selectedMixture.explanation}</p>
    `;
    resultDiv.classList.remove('hidden');

    // Animación sutil
    resultDiv.classList.add('animate-pulse-sage');
    setTimeout(() => resultDiv.classList.remove('animate-pulse-sage'), 1000);

    // Registrar en state
    state.addDataPoint('mezclas', {
      mezcla: ms.selectedMixture.id,
      metodo: ms.selectedMethod.id,
      correcto: 1,
    });

    if (ms.correct >= 3) state.completeExperiment('mezclas');

  } else {
    // Feedback de error específico para la combinación equivocada
    const wrongMsg = ms.selectedMixture.wrongFeedback?.[ms.selectedMethod.id]
      ?? `Ese método no es el adecuado para esta mezcla. Analiza el tipo de mezcla (${ms.selectedMixture.type}) y las propiedades físicas de sus componentes.`;

    state.addDataPoint('mezclas', {
      mezcla: ms.selectedMixture.id,
      metodo: ms.selectedMethod.id,
      correcto: 0,
    });

    // Mostrar modal pedagógico (borde azul pizarra — especificación UX)
    window.Lab7Modal?.show({
      title: `Método incorrecto: ${ms.selectedMethod.label}`,
      body: wrongMsg,
      type: 'info',
    });

    resultDiv.className = 'mt-4 p-4 rounded-xl border text-sm leading-relaxed border-slate-lt bg-blue-50 text-slate-acc';
    resultDiv.innerHTML = `
      <p class="font-semibold mb-1">Pista:</p>
      <p>Esta mezcla es <strong>${ms.selectedMixture.type}</strong>. ${wrongMsg}</p>
    `;
    resultDiv.classList.remove('hidden');
  }
}

function updateScore() {
  const attEl = document.getElementById('ms-attempts');
  const corEl = document.getElementById('ms-correct');
  if (attEl) attEl.textContent = ms.attempts;
  if (corEl) corEl.textContent = ms.correct;
}

function resetGame() {
  ms.selectedMixture = null;
  ms.selectedMethod  = null;
  ms.attempts = 0;
  ms.correct  = 0;
  updateScore();

  document.querySelectorAll('.mixture-card').forEach(b => {
    b.classList.remove('border-carbon', 'shadow-md');
    b.setAttribute('aria-pressed', 'false');
  });
  document.querySelectorAll('.method-card').forEach(b => {
    b.classList.remove('ring-2', 'ring-offset-1', 'ring-carbon');
    b.setAttribute('aria-pressed', 'false');
  });

  document.getElementById('ms-result')?.classList.add('hidden');
  document.getElementById('ms-ready-state')?.classList.add('hidden');
  document.getElementById('ms-empty-state')?.classList.remove('hidden');
}

// ── Init ─────────────────────────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || ms.mounted) return;

  renderUI(viewEl);
  ms.mounted = true;
  bindEvents();
}

function destroy() {
  ms.mounted = false;
  ms.selectedMixture = null;
  ms.selectedMethod = null;
}

document.addEventListener('init:mezclas', e => {
  if (ms.mounted) return;
  init(e.detail);
});

document.addEventListener('hashchange', () => {
  if (ms.mounted && !window.location.hash.includes('mezclas')) destroy();
});

export { init, destroy };
