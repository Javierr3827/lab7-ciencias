/**
 * estudio.js — Módulo de Estudio
 * Flashcards, resumen de fórmulas y quiz interactivo.
 */
import state from '../../state.js';

// ── Flashcards ─────────────────────────────────────────────
const FLASHCARDS = [
  { id:1, subject:'Química', color:'blue',
    front:'¿Qué establece la Ley de Boyle?',
    back:'A temperatura constante, P y V de un gas son inversamente proporcionales.\n\nP₁V₁ = P₂V₂' },
  { id:2, subject:'Química', color:'blue',
    front:'¿Qué establece la Ley de Charles?',
    back:'A presión constante, el volumen es directamente proporcional a la temperatura.\n\nV₁/T₁ = V₂/T₂' },
  { id:3, subject:'Química', color:'blue',
    front:'¿Qué establece la Ley de Gay-Lussac?',
    back:'A volumen constante, la presión es directamente proporcional a la temperatura.\n\nP₁/T₁ = P₂/T₂' },
  { id:4, subject:'Química', color:'blue',
    front:'¿Cuál es la ecuación del gas ideal?',
    back:'PV = nRT\n\nP = presión (atm)\nV = volumen (L)\nn = moles\nR = 0.0821 L·atm/(mol·K)\nT = temperatura (K)' },
  { id:5, subject:'Química', color:'blue',
    front:'¿Diferencia entre mezcla homogénea y heterogénea?',
    back:'Homogénea: composición uniforme, no se distinguen los componentes. Ej: agua + sal.\n\nHeterogénea: se distinguen los componentes a simple vista. Ej: agua + aceite.' },
  { id:6, subject:'Física', color:'amber',
    front:'¿Qué dice la 2ª Ley de Newton?',
    back:'La fuerza neta aplicada a un objeto es igual al producto de su masa por su aceleración.\n\nF = m · a' },
  { id:7, subject:'Física', color:'amber',
    front:'¿Qué establece la Ley de Hooke?',
    back:'La fuerza de un resorte es proporcional y opuesta a su deformación.\n\nF = −k · x\n\nk = constante del resorte (N/m)\nx = desplazamiento (m)' },
  { id:8, subject:'Física', color:'amber',
    front:'¿Cómo se calcula la fuerza de roce dinámico?',
    back:'fᵣ = μ · N\n\nμ = coeficiente de roce\nN = fuerza normal\n(= peso en superficie horizontal)' },
  { id:9, subject:'Física', color:'amber',
    front:'¿Qué es la Tectónica de Placas?',
    back:'Teoría que explica que la litosfera está dividida en placas rígidas que se mueven.\n\nSubducción: una placa oceánica se hunde bajo una continental → Andes + sismos.' },
  { id:10, subject:'Física', color:'amber',
    front:'¿Cómo se calcula la densidad del aire?',
    back:'ρ = P·M / (R·T)\n\nP = presión\nM = masa molar del aire (≈ 29 g/mol)\nR = constante de gases\nT = temperatura (K)' },
  { id:11, subject:'Biología', color:'green',
    front:'¿Cuáles son las 3 barreras del sistema inmune?',
    back:'1ª: Piel y mucosas (barreras físicas/químicas)\n2ª: Neutrófilos, macrófagos, fiebre (inmunidad innata)\n3ª: Linfocitos T y B, anticuerpos (inmunidad adaptativa)' },
  { id:12, subject:'Biología', color:'green',
    front:'¿Diferencia entre bacteria y virus?',
    back:'Bacteria: organismo procariota, metabolismo propio → antibióticos.\n\nVirus: partícula acelular, necesita célula huésped → antivirales / vacunas.' },
  { id:13, subject:'Biología', color:'green',
    front:'¿Cuáles son las 4 fases del ciclo menstrual?',
    back:'1. Menstruación (días 1-5): descamación del endometrio\n2. Folicular (días 1-13): ↑ estrógenos\n3. Ovulación (día 14): liberación del óvulo\n4. Lútea (días 15-28): ↑ progesterona' },
  { id:14, subject:'Biología', color:'green',
    front:'¿Qué son las ITS y cómo se previenen?',
    back:'Infecciones de Transmisión Sexual (bacterias, virus, hongos).\n\nPrevención: uso de preservativo, vacunación (VPH, Hepatitis B), educación sexual.' },
  { id:15, subject:'Método', color:'gray',
    front:'¿Cuáles son los pasos del método científico?',
    back:'1. Observación\n2. Pregunta de investigación\n3. Hipótesis ("Si… entonces…")\n4. Diseño experimental\n5. Recolección de datos\n6. Análisis\n7. Conclusión\n8. Comunicación' },
];

// ── Quiz ───────────────────────────────────────────────────
const QUIZ = [
  { q:'¿Cuál es la temperatura en Kelvin equivalente a 27°C?',
    opts:['227 K','300 K','27 K','373 K'], ans:1,
    explain:'T(K) = T(°C) + 273 → 27 + 273 = 300 K.' },
  { q:'Un gas ocupa 4 L a 2 atm. ¿Qué volumen ocupa a 1 atm? (Ley de Boyle)',
    opts:['2 L','8 L','4 L','6 L'], ans:1,
    explain:'P₁V₁ = P₂V₂ → 2×4 = 1×V₂ → V₂ = 8 L' },
  { q:'Si F = 20 N y m = 4 kg, ¿cuál es la aceleración?',
    opts:['80 m/s²','0.2 m/s²','5 m/s²','16 m/s²'], ans:2,
    explain:'a = F/m = 20/4 = 5 m/s²' },
  { q:'¿Qué tipo de microorganismo se trata con antibióticos?',
    opts:['Virus','Hongo','Bacteria','Prión'], ans:2,
    explain:'Los antibióticos atacan estructuras propias de las bacterias. No son efectivos contra virus.' },
  { q:'¿Qué método de separación se usa para separar agua y hierro?',
    opts:['Destilación','Decantación','Filtración','Imantación'], ans:3,
    explain:'El hierro es magnético. Un imán separa las partículas de hierro del agua.' },
  { q:'¿Cuál es la unidad de la constante de resorte k en la Ley de Hooke?',
    opts:['kg/m','N/m','J/s','Pa'], ans:1,
    explain:'F = k·x → k = F/x = N/m' },
  { q:'La placa de Nazca se subduce bajo la placa:',
    opts:['Antártica','Norteamericana','Sudamericana','del Caribe'], ans:2,
    explain:'La placa oceánica de Nazca se hunde bajo la placa continental Sudamericana, generando los Andes.' },
  { q:'¿En qué día del ciclo menstrual ocurre la ovulación aproximadamente?',
    opts:['Día 7','Día 14','Día 21','Día 28'], ans:1,
    explain:'La ovulación ocurre alrededor del día 14 en un ciclo de 28 días.' },
  { q:'¿Qué variable permanece constante en la Ley de Charles?',
    opts:['Presión (P)','Temperatura (T)','Volumen (V)','Moles (n)'], ans:0,
    explain:'Charles relaciona V y T a presión constante: V₁/T₁ = V₂/T₂.' },
  { q:'¿Cuál es una hipótesis correctamente formulada?',
    opts:['El agua hierve.','Si aumenta la temperatura, el volumen del gas aumentará.','Los gases existen.','Quiero saber sobre la presión.'],
    ans:1,
    explain:'Una hipótesis válida usa el formato "Si [causa], entonces [efecto]" y es verificable.' },
];

// ── Estado local ───────────────────────────────────────────
let currentCard = 0;
let cardFlipped  = false;
let quizAnswers  = [];
let quizActive   = false;
let currentQ     = 0;
let activeTab    = 'flashcards';

// ── Init ───────────────────────────────────────────────────
document.addEventListener('init:estudiar', ({ detail }) => {
  const container = document.getElementById(detail.viewId);
  if (!container) return;
  if (container.dataset.initialized) { renderActiveTab(); return; }
  container.dataset.initialized = 'true';
  renderShell(container);
});

// ── Shell ──────────────────────────────────────────────────
function renderShell(container) {
  container.innerHTML = `
    <div class="max-w-3xl mx-auto">
      <div class="mb-6">
        <h1 class="text-2xl font-semibold text-carbon mb-1">📚 Modo Estudio</h1>
        <p class="text-sm text-muted">Repasa los contenidos con flashcards, resumen de fórmulas y un quiz de práctica.</p>
      </div>
      <div id="study-tabs" class="flex gap-1 bg-panel rounded-xl p-1 mb-6" role="tablist">
        <button class="study-tab active flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all" data-tab="flashcards" role="tab" aria-selected="true">🃏 Flashcards</button>
        <button class="study-tab flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all" data-tab="resumen" role="tab" aria-selected="false">📋 Resumen</button>
        <button class="study-tab flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all" data-tab="quiz" role="tab" aria-selected="false">🎯 Quiz</button>
      </div>
      <div id="study-content"></div>
    </div>`;

  container.querySelectorAll('.study-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      container.querySelectorAll('.study-tab').forEach(b => {
        b.classList.remove('active'); b.setAttribute('aria-selected','false');
      });
      btn.classList.add('active'); btn.setAttribute('aria-selected','true');
      renderActiveTab();
    });
  });

  renderActiveTab();
}

function renderActiveTab() {
  const el = document.getElementById('study-content');
  if (!el) return;
  if (activeTab === 'flashcards') renderFlashcards(el);
  else if (activeTab === 'resumen') renderResumen(el);
  else renderQuiz(el);
}

// ─────────────────────────────────────────────────────────
// FLASHCARDS
// ─────────────────────────────────────────────────────────
const COLOR = {
  blue:  { badge:'bg-blue-100 text-blue-700',  border:'border-blue-200',  bg:'bg-blue-50',  label:'text-blue-600' },
  amber: { badge:'bg-amber-100 text-amber-700',border:'border-amber-200', bg:'bg-amber-50', label:'text-amber' },
  green: { badge:'bg-green-100 text-green-700',border:'border-green-200', bg:'bg-sage-bg',  label:'text-sage-dk' },
  gray:  { badge:'bg-gray-100 text-gray-600',  border:'border-gray-200',  bg:'bg-gray-50',  label:'text-carbon-lt' },
};

function renderFlashcards(el) {
  const card = FLASHCARDS[currentCard];
  const c = COLOR[card.color] || COLOR.gray;
  const pct = ((currentCard + 1) / FLASHCARDS.length * 100).toFixed(0);

  el.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between text-xs text-muted">
        <span>Tarjeta <strong class="text-carbon">${currentCard + 1}</strong> de ${FLASHCARDS.length}</span>
        <span class="px-2 py-0.5 rounded-full text-xs font-medium ${c.badge}">${card.subject}</span>
      </div>
      <div class="h-1 bg-panel rounded-full overflow-hidden">
        <div class="h-full bg-sage transition-all duration-300" style="width:${pct}%"></div>
      </div>

      <div class="flashcard-scene" style="perspective:1000px; height:260px;">
        <div id="fc-inner" class="flashcard-inner w-full h-full relative" style="transform-style:preserve-3d; transition:transform 0.5s; ${cardFlipped ? 'transform:rotateY(180deg)':''}">
          <div class="flashcard-face absolute inset-0 rounded-2xl border-2 ${c.border} ${c.bg} flex flex-col items-center justify-center p-8 cursor-pointer select-none" style="backface-visibility:hidden;">
            <span class="text-xs font-semibold uppercase tracking-wider ${c.label} mb-4">Pregunta</span>
            <p class="text-center text-base font-medium text-carbon leading-relaxed">${card.front}</p>
            <p class="text-xs text-muted mt-6">Toca para ver la respuesta →</p>
          </div>
          <div class="flashcard-face absolute inset-0 rounded-2xl border-2 border-sage bg-sage-bg flex flex-col items-center justify-center p-8 cursor-pointer select-none" style="backface-visibility:hidden; transform:rotateY(180deg);">
            <span class="text-xs font-semibold uppercase tracking-wider text-sage-dk mb-4">Respuesta</span>
            <p class="text-center text-sm text-carbon leading-relaxed whitespace-pre-line">${card.back}</p>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <button id="fc-prev" class="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:text-carbon hover:bg-panel transition-colors ${currentCard === 0 ? 'opacity-40 pointer-events-none':''}">← Anterior</button>
        <button id="fc-flip" class="flex-1 py-2.5 rounded-xl bg-slate-acc text-white text-sm font-medium hover:bg-slate-600 transition-colors">
          ${cardFlipped ? '↩ Ver pregunta' : '↻ Ver respuesta'}
        </button>
        <button id="fc-next" class="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:text-carbon hover:bg-panel transition-colors ${currentCard === FLASHCARDS.length - 1 ? 'opacity-40 pointer-events-none':''}">Siguiente →</button>
      </div>

      <div class="flex flex-wrap gap-1.5 justify-center">
        ${FLASHCARDS.map((_, i) => `
          <button class="fc-dot w-7 h-7 rounded-full text-xs font-medium transition-colors ${i === currentCard ? 'bg-slate-acc text-white' : 'bg-panel text-muted hover:bg-border'}" data-i="${i}">${i+1}</button>
        `).join('')}
      </div>
    </div>`;

  const flip = () => { cardFlipped = !cardFlipped; renderFlashcards(el); };
  document.getElementById('fc-inner')?.addEventListener('click', flip);
  document.getElementById('fc-flip')?.addEventListener('click', e => { e.stopPropagation(); flip(); });
  document.getElementById('fc-prev')?.addEventListener('click', () => {
    if (currentCard > 0) { currentCard--; cardFlipped = false; renderFlashcards(el); }
  });
  document.getElementById('fc-next')?.addEventListener('click', () => {
    if (currentCard < FLASHCARDS.length - 1) { currentCard++; cardFlipped = false; renderFlashcards(el); }
  });
  el.querySelectorAll('.fc-dot').forEach(btn =>
    btn.addEventListener('click', () => { currentCard = +btn.dataset.i; cardFlipped = false; renderFlashcards(el); })
  );
}

// ─────────────────────────────────────────────────────────
// RESUMEN
// ─────────────────────────────────────────────────────────
function renderResumen(el) {
  el.innerHTML = `
    <div class="space-y-5">

      <!-- Química -->
      <div class="study-card rounded-xl border border-border shadow-card overflow-hidden">
        <div class="px-5 py-3 border-b border-blue-100 bg-blue-50 flex items-center gap-2">
          <svg class="w-4 h-4 text-slate-acc" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.153-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg>
          <h3 class="font-semibold text-sm text-slate-acc">Química — Gases y Mezclas</h3>
        </div>
        <div class="p-5 space-y-3">
          <table class="data-table w-full text-xs">
            <thead><tr><th>Ley</th><th>Fórmula</th><th>Constante</th></tr></thead>
            <tbody>
              <tr><td>Gas Ideal</td><td class="font-mono font-semibold">PV = nRT</td><td>—</td></tr>
              <tr><td>Boyle</td><td class="font-mono font-semibold">P₁V₁ = P₂V₂</td><td>T</td></tr>
              <tr><td>Charles</td><td class="font-mono font-semibold">V₁/T₁ = V₂/T₂</td><td>P</td></tr>
              <tr><td>Gay-Lussac</td><td class="font-mono font-semibold">P₁/T₁ = P₂/T₂</td><td>V</td></tr>
            </tbody>
          </table>
          <div class="formula-block text-xs">R = 0.0821 L·atm/(mol·K) &nbsp;|&nbsp; T(K) = T(°C) + 273</div>
          <div class="grid grid-cols-2 gap-2 text-xs">
            <div class="bg-panel rounded-lg p-3"><strong class="text-carbon">Mezcla Heterogénea</strong><br><span class="text-muted">Se distinguen los componentes</span></div>
            <div class="bg-panel rounded-lg p-3"><strong class="text-carbon">Mezcla Homogénea</strong><br><span class="text-muted">Apariencia uniforme</span></div>
          </div>
          <div class="grid grid-cols-4 gap-1 text-xs">
            ${[['Filtración','Retiene sólidos'],['Decantación','Separa líquidos'],['Destilación','Puntos ebullición distintos'],['Imantación','Materiales magnéticos']].map(([m,d])=>`<div class="bg-blue-50 rounded-lg p-2 text-center"><strong class="text-blue-700 block">${m}</strong><span class="text-muted">${d}</span></div>`).join('')}
          </div>
        </div>
      </div>

      <!-- Física -->
      <div class="study-card rounded-xl border border-border shadow-card overflow-hidden">
        <div class="px-5 py-3 border-b border-amber-100 bg-amber-50 flex items-center gap-2">
          <svg class="w-4 h-4 text-amber" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
          <h3 class="font-semibold text-sm text-amber">Física — Fuerzas y Tectónica</h3>
        </div>
        <div class="p-5 space-y-3">
          <table class="data-table w-full text-xs">
            <thead><tr><th>Ley</th><th>Fórmula</th><th>Unidades</th></tr></thead>
            <tbody>
              <tr><td>2ª Ley Newton</td><td class="font-mono font-semibold">F = m · a</td><td>N = kg·m/s²</td></tr>
              <tr><td>Hooke</td><td class="font-mono font-semibold">F = −k · x</td><td>k en N/m</td></tr>
              <tr><td>Roce dinámico</td><td class="font-mono font-semibold">fᵣ = μ · N</td><td>μ adimensional</td></tr>
              <tr><td>Densidad aire</td><td class="font-mono font-semibold">ρ = PM/(RT)</td><td>kg/m³</td></tr>
            </tbody>
          </table>
          <div class="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
            <strong class="text-amber">Tectónica de Placas:</strong> La Placa de Nazca (oceánica) subduce bajo la Placa Sudamericana (continental) → Cordillera de los Andes + sismicidad.
          </div>
        </div>
      </div>

      <!-- Biología -->
      <div class="study-card rounded-xl border border-border shadow-card overflow-hidden">
        <div class="px-5 py-3 border-b border-green-100 bg-sage-bg flex items-center gap-2">
          <svg class="w-4 h-4 text-sage-dk" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
          <h3 class="font-semibold text-sm text-sage-dk">Biología — Inmunología y Salud</h3>
        </div>
        <div class="p-5 space-y-3">
          <table class="data-table w-full text-xs">
            <thead><tr><th>Barrera</th><th>Componente</th><th>Tipo</th></tr></thead>
            <tbody>
              <tr><td class="font-semibold">1ª</td><td>Piel, mucosas, secreciones</td><td>Física / Química</td></tr>
              <tr><td class="font-semibold">2ª</td><td>Neutrófilos, macrófagos, fiebre</td><td>Innata (inespecífica)</td></tr>
              <tr><td class="font-semibold">3ª</td><td>Linfocitos T y B, anticuerpos</td><td>Adaptativa (específica)</td></tr>
            </tbody>
          </table>
          <div class="grid grid-cols-2 gap-2 text-xs">
            <div class="bg-panel rounded-lg p-3"><strong class="text-carbon block">Bacteria</strong><span class="text-muted">Procariota · Tratamiento: Antibióticos</span></div>
            <div class="bg-panel rounded-lg p-3"><strong class="text-carbon block">Virus</strong><span class="text-muted">Acelular · Tratamiento: Antivirales/Vacunas</span></div>
          </div>
          <div class="bg-panel rounded-lg p-3 text-xs space-y-1">
            <strong class="text-carbon">Ciclo Menstrual (28 días):</strong>
            <div class="grid grid-cols-4 gap-1 mt-1 text-center">
              ${[['Menstruación','1-5','text-danger'],['Folicular','1-13','text-blue-600'],['Ovulación','14','text-amber'],['Lútea','15-28','text-sage-dk']].map(([n,d,t])=>`<div class="bg-white rounded p-1"><span class="font-semibold ${t} block text-xs">${n}</span><span class="text-muted text-xs">Días ${d}</span></div>`).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- Método Científico -->
      <div class="study-card rounded-xl border border-border shadow-card overflow-hidden">
        <div class="px-5 py-3 border-b border-gray-100 bg-gray-50 flex items-center gap-2">
          <svg class="w-4 h-4 text-carbon-lt" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
          <h3 class="font-semibold text-sm text-carbon-lt">Método Científico (OAH)</h3>
        </div>
        <div class="p-5">
          <ol class="space-y-2 text-xs">
            ${['Observación del fenómeno','Pregunta de investigación (¿Cómo afecta X a Y cuando Z?)','Hipótesis: "Si [causa], entonces [efecto]" — verificable y falsable','Diseño experimental: variable independiente, dependiente y controlada','Recolección de datos cuantitativos','Análisis y construcción de gráficos','Conclusión: confirma o refuta la hipótesis con evidencia','Comunicación de resultados'].map((s,i)=>`<li class="flex gap-2 items-start"><span class="w-5 h-5 rounded-full bg-slate-acc text-white text-xs flex items-center justify-center shrink-0 font-semibold">${i+1}</span><span class="text-carbon-lt leading-relaxed">${s}</span></li>`).join('')}
          </ol>
        </div>
      </div>

    </div>`;
}

// ─────────────────────────────────────────────────────────
// QUIZ
// ─────────────────────────────────────────────────────────
function renderQuiz(el) {
  if (!quizActive && quizAnswers.length === 0) renderQuizStart(el);
  else if (quizActive) renderQuizQuestion(el);
  else renderQuizResults(el);
}

function renderQuizStart(el) {
  el.innerHTML = `
    <div class="study-card rounded-2xl border border-border shadow-card p-10 text-center">
      <div class="text-5xl mb-4">🎯</div>
      <h2 class="font-semibold text-xl text-carbon mb-2">Quiz de Ciencias Naturales</h2>
      <p class="text-sm text-muted mb-6 max-w-sm mx-auto">10 preguntas de opción múltiple sobre Química, Física, Biología y Método Científico.</p>
      <div class="flex items-center justify-center gap-5 text-xs text-muted mb-8">
        <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-blue-400 inline-block"></span>Química</span>
        <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber inline-block"></span>Física</span>
        <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-sage inline-block"></span>Biología</span>
        <span class="flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-slate-lt inline-block"></span>Método</span>
      </div>
      <button id="btn-start-quiz" class="px-10 py-3 bg-carbon text-white rounded-xl font-medium hover:bg-carbon-lt transition-colors text-sm">
        Comenzar Quiz
      </button>
    </div>`;

  document.getElementById('btn-start-quiz')?.addEventListener('click', () => {
    quizActive = true; currentQ = 0; quizAnswers = [];
    renderQuizQuestion(el);
  });
}

function renderQuizQuestion(el) {
  const q = QUIZ[currentQ];
  const answered = quizAnswers[currentQ] !== undefined;

  el.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between text-xs text-muted">
        <span>Pregunta <strong class="text-carbon">${currentQ + 1}</strong> de ${QUIZ.length}</span>
        <button id="btn-abort" class="hover:text-danger transition-colors">✕ Abandonar</button>
      </div>
      <div class="h-1.5 bg-panel rounded-full overflow-hidden">
        <div class="h-full bg-sage transition-all" style="width:${(currentQ / QUIZ.length * 100).toFixed(0)}%"></div>
      </div>

      <div class="study-card rounded-xl border border-border shadow-card p-5">
        <p class="font-medium text-carbon text-sm leading-relaxed mb-4">${q.q}</p>
        <div class="space-y-2">
          ${q.opts.map((opt, i) => {
            let cls = 'quiz-opt w-full text-left px-4 py-3 rounded-lg border text-sm transition-all ';
            if (!answered) {
              cls += 'border-border hover:border-slate-lt hover:bg-panel cursor-pointer text-carbon-lt';
            } else {
              const isRight = i === q.ans;
              const isChosen = quizAnswers[currentQ] === i;
              if (isRight) cls += 'border-sage bg-sage-bg text-sage-dk font-medium';
              else if (isChosen) cls += 'border-danger bg-danger-bg text-danger';
              else cls += 'border-border text-muted';
            }
            return `<button class="${cls}" data-idx="${i}" ${answered?'disabled':''}>${String.fromCharCode(65+i)}. ${opt}</button>`;
          }).join('')}
        </div>
        ${answered ? `
          <div class="mt-4 p-3 rounded-lg text-xs leading-relaxed ${quizAnswers[currentQ]===q.ans ? 'bg-sage-bg text-sage-dk' : 'bg-danger-bg text-danger'}">
            ${quizAnswers[currentQ]===q.ans ? '✓ ¡Correcto! ' : '✗ Incorrecto. '}${q.explain}
          </div>` : ''}
      </div>

      <div class="flex gap-3">
        <button id="btn-q-prev" class="px-4 py-2 rounded-lg border border-border text-sm text-muted hover:bg-panel transition-colors ${currentQ===0?'opacity-40 pointer-events-none':''}">← Anterior</button>
        ${answered && currentQ < QUIZ.length-1 ? `<button id="btn-q-next" class="flex-1 py-2.5 rounded-xl bg-slate-acc text-white text-sm font-medium hover:bg-slate-600 transition-colors">Siguiente →</button>` : ''}
        ${answered && currentQ === QUIZ.length-1 ? `<button id="btn-q-finish" class="flex-1 py-2.5 rounded-xl bg-sage text-white text-sm font-medium hover:bg-sage-dk transition-colors">Ver resultados →</button>` : ''}
      </div>
    </div>`;

  el.querySelectorAll('.quiz-opt:not([disabled])').forEach(btn =>
    btn.addEventListener('click', () => { quizAnswers[currentQ] = +btn.dataset.idx; renderQuizQuestion(el); })
  );
  document.getElementById('btn-q-prev')?.addEventListener('click', () => { if(currentQ>0){currentQ--;renderQuizQuestion(el);} });
  document.getElementById('btn-q-next')?.addEventListener('click', () => { currentQ++; renderQuizQuestion(el); });
  document.getElementById('btn-q-finish')?.addEventListener('click', () => { quizActive=false; renderQuizResults(el); });
  document.getElementById('btn-abort')?.addEventListener('click', () => { quizActive=false; quizAnswers=[]; renderQuizStart(el); });
}

function renderQuizResults(el) {
  const correct = quizAnswers.filter((a,i) => a === QUIZ[i].ans).length;
  const pct = Math.round(correct / QUIZ.length * 100);
  const medal = pct>=90?'🥇':pct>=70?'🥈':pct>=50?'🥉':'📚';
  const msg   = pct>=90?'¡Excelente dominio del contenido!':pct>=70?'¡Buen trabajo! Repasa los temas incorrectos.':pct>=50?'Sigue practicando, ¡tú puedes!':'Revisa el resumen y las flashcards.';
  const scoreColor = pct>=70?'text-sage-dk':'text-amber';

  state.completeExperiment('estudiar', { score:pct, errores:QUIZ.length-correct, tiempo_ms:0 });

  el.innerHTML = `
    <div class="space-y-4">
      <div class="study-card rounded-2xl border border-border shadow-card p-8 text-center">
        <div class="text-5xl mb-3">${medal}</div>
        <div class="text-4xl font-bold text-carbon mb-1">${correct}/${QUIZ.length}</div>
        <div class="text-xl font-semibold ${scoreColor} mb-2">${pct}%</div>
        <p class="text-sm text-muted max-w-xs mx-auto">${msg}</p>
      </div>

      <div class="study-card rounded-xl border border-border shadow-card overflow-hidden">
        <div class="px-5 py-3 border-b border-border"><h3 class="font-medium text-sm text-carbon">Detalle de respuestas</h3></div>
        <div class="p-3 space-y-2">
          ${QUIZ.map((q,i)=>{
            const ok = quizAnswers[i]===q.ans;
            return `<div class="flex items-start gap-3 p-2.5 rounded-lg ${ok?'bg-sage-bg':'bg-danger-bg'}">
              <span class="text-base shrink-0 ${ok?'text-sage-dk':'text-danger'}">${ok?'✓':'✗'}</span>
              <div class="min-w-0">
                <p class="text-xs font-medium ${ok?'text-sage-dk':'text-danger'} leading-relaxed">${q.q}</p>
                <p class="text-xs text-muted mt-0.5">Tu respuesta: <em>${quizAnswers[i]!==undefined?q.opts[quizAnswers[i]]:'—'}</em></p>
                ${!ok?`<p class="text-xs text-sage-dk mt-0.5">Correcta: <strong>${q.opts[q.ans]}</strong></p>`:''}
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>

      <div class="flex gap-3">
        <button id="btn-retry" class="flex-1 py-2.5 rounded-xl bg-carbon text-white text-sm font-medium hover:bg-carbon-lt transition-colors">Intentar de nuevo</button>
        <button id="btn-go-cards" class="flex-1 py-2.5 rounded-xl border border-border text-sm text-carbon hover:bg-panel transition-colors">Ver flashcards</button>
      </div>
    </div>`;

  document.getElementById('btn-retry')?.addEventListener('click', () => { quizAnswers=[]; quizActive=false; renderQuizStart(el); });
  document.getElementById('btn-go-cards')?.addEventListener('click', () => {
    activeTab='flashcards'; currentCard=0; cardFlipped=false;
    const tabs = document.querySelectorAll('.study-tab');
    tabs.forEach(b=>{b.classList.remove('active');b.setAttribute('aria-selected','false');});
    const fc = document.querySelector('.study-tab[data-tab="flashcards"]');
    fc?.classList.add('active'); fc?.setAttribute('aria-selected','true');
    renderFlashcards(document.getElementById('study-content'));
  });
}
