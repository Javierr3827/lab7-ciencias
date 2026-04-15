/**
 * visorTectonico.js — Visor Tectónico: Placas y Chile
 * ─────────────────────────────────────────────────────
 * Mapa SVG interactivo de placas tectónicas en Sudamérica.
 * Al hacer clic en un límite de placa, se despliega un panel
 * con animaciones CSS explicando la subducción y sus efectos
 * (sismos, erupciones volcánicas en Chile).
 *
 * Referencias:
 *   - Tarbuck & Lutgens (2005). Ciencias de la Tierra. Pearson.
 *   - Centro Sismológico Nacional (CSN), U. de Chile.
 */

import state from '../../state.js';

// ── Datos de los límites de placa ─────────────────────────
const PLATE_LIMITS = [
  {
    id: 'nazca-sudamericana',
    type: 'convergente',
    label: 'Límite Convergente',
    subtitle: 'Placa de Nazca → Placa Sudamericana',
    color: '#DC2626',
    description: `
      La Placa de Nazca se sumerge (subducción) por debajo de la Placa Sudamericana
      a una velocidad de ~7 cm/año. Esta colisión es responsable de:
      <ul class="mt-2 space-y-1 list-disc list-inside">
        <li>La Cordillera de los Andes (resultado de la compresión cortical)</li>
        <li>Los terremotos de gran magnitud en Chile (1960, 2010)</li>
        <li>El vulcanismo activo (volcanes Villarrica, Calbuco, Osorno)</li>
        <li>El Cinturón de Fuego del Pacífico</li>
      </ul>
    `,
    animation: 'subduccion',
    icon: '⬇️',
    depth: '200-700 km (zona de Wadati-Benioff)',
  },
  {
    id: 'antartica-sudamericana',
    type: 'divergente',
    label: 'Límite Divergente / Transformante',
    subtitle: 'Placa Antártica ↔ Placa Sudamericana',
    color: '#64748B',
    description: `
      En el extremo sur de América del Sur, la Placa Antártica y la Sudamericana
      se separan (divergencia) o se deslizan lateralmente (transformante).
      Este tipo de límite genera:
      <ul class="mt-2 space-y-1 list-disc list-inside">
        <li>Actividad sísmica moderada en Magallanes y Tierra del Fuego</li>
        <li>Formación de corteza oceánica nueva en la dorsal oceánica</li>
        <li>Menos vulcanismo que en los límites convergentes</li>
      </ul>
    `,
    animation: 'divergencia',
    icon: '↔️',
    depth: '0-50 km (corteza superficial)',
  },
  {
    id: 'cocos-caribena',
    type: 'convergente',
    label: 'Límite Convergente Norte',
    subtitle: 'Placa de Cocos → Placa del Caribe',
    color: '#D97706',
    description: `
      En América Central, la Placa de Cocos subduce bajo la Placa del Caribe.
      Es responsable de los volcanes activos de Guatemala, Costa Rica y Nicaragua,
      y del Cinturón de Fuego del Pacífico en su segmento centroamericano.
    `,
    animation: 'subduccion',
    icon: '🌋',
    depth: '100-300 km',
  },
];

// ── Datos de zonas de riesgo en Chile ─────────────────────
const CHILE_ZONES = [
  { id: 'norte', label: 'Norte Grande', risk: 'alto', lat: -20, events: 'Desierto de Atacama · Antofagasta 1995 (M8.0)' },
  { id: 'centro', label: 'Zona Central', risk: 'muy alto', lat: -33, events: 'Valparaíso · Santiago · Maule 2010 (M8.8)' },
  { id: 'sur', label: 'Zona Sur', risk: 'extremo', lat: -40, events: 'Valdivia 1960 (M9.5) · Volcanes Villarrica y Calbuco' },
  { id: 'austral', label: 'Zona Austral', risk: 'moderado', lat: -50, events: 'Patagonia · Punta Arenas · Tierra del Fuego' },
];

// ── Estado del módulo ─────────────────────────────────────
const vt = { mounted: false, selectedLimit: null };

// ── Renderizado de la UI ──────────────────────────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      <div>
        <h2 class="text-xl font-semibold text-carbon">Visor Tectónico</h2>
        <p class="text-sm text-muted mt-1">
          Explora las placas tectónicas de Sudamérica y el impacto de la subducción en Chile.
          Haz clic en los límites de placa para ver explicaciones detalladas.
        </p>
      </div>

      <!-- Layout principal -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Mapa SVG interactivo -->
        <div class="lg:col-span-2 bg-white rounded-xl border border-border shadow-card overflow-hidden">
          <div class="px-4 py-3 border-b border-border flex items-center justify-between">
            <span class="text-xs font-semibold text-carbon-lt">Placas Tectónicas — Sudamérica</span>
            <div class="flex items-center gap-3 text-xs text-muted">
              <span class="flex items-center gap-1">
                <span class="w-3 h-1.5 bg-danger inline-block rounded"></span> Convergente
              </span>
              <span class="flex items-center gap-1">
                <span class="w-3 h-1.5 bg-slate-acc inline-block rounded"></span> Divergente/Transf.
              </span>
            </div>
          </div>

          <!-- SVG del mapa -->
          <div class="relative p-2 bg-panel/50">
            <svg
              id="tectonic-map"
              viewBox="0 0 500 520"
              class="w-full h-auto"
              role="img"
              aria-label="Mapa interactivo de placas tectónicas de Sudamérica. Incluye la Placa de Nazca, Sudamericana y Antártica."
            >
              <!-- Océano Pacífico -->
              <rect width="500" height="520" fill="#EBF4FF" rx="8"/>

              <!-- Placa de Nazca (oceánica, oeste) -->
              <path
                id="plate-nazca"
                d="M 0 0 L 175 0 L 155 100 L 140 200 L 125 300 L 100 400 L 80 520 L 0 520 Z"
                fill="#DBEAFE" stroke="#93C5FD" stroke-width="1.5"
                role="button"
                tabindex="0"
                aria-label="Placa de Nazca: placa oceánica al oeste de Sudamérica"
                class="cursor-pointer hover:fill-blue-100 transition-colors"
              />
              <text x="80" y="200" fill="#3B82F6" font-size="11" font-family="Inter" text-anchor="middle" font-weight="600">Placa de</text>
              <text x="80" y="214" fill="#3B82F6" font-size="11" font-family="Inter" text-anchor="middle" font-weight="600">Nazca</text>
              <text x="80" y="230" fill="#93C5FD" font-size="9" font-family="Inter" text-anchor="middle">(oceánica)</text>

              <!-- Placa Sudamericana (continental) -->
              <path
                id="plate-sudamericana"
                d="M 175 0 L 500 0 L 500 390 L 450 430 L 420 520 L 80 520 L 100 400 L 125 300 L 140 200 L 155 100 Z"
                fill="#F0FDF4" stroke="#86EFAC" stroke-width="1.5"
                role="button"
                tabindex="0"
                aria-label="Placa Sudamericana: placa continental que incluye todo el continente"
                class="cursor-pointer hover:fill-green-50 transition-colors"
              />
              <text x="360" y="200" fill="#16A34A" font-size="11" font-family="Inter" text-anchor="middle" font-weight="600">Placa</text>
              <text x="360" y="214" fill="#16A34A" font-size="11" font-family="Inter" text-anchor="middle" font-weight="600">Sudamericana</text>
              <text x="360" y="230" fill="#86EFAC" font-size="9" font-family="Inter" text-anchor="middle">(continental)</text>

              <!-- Placa Antártica (sur) -->
              <path
                d="M 420 520 L 450 430 L 500 390 L 500 520 Z"
                fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1.5"
              />
              <text x="470" y="500" fill="#64748B" font-size="8" font-family="Inter" text-anchor="middle">Antártica</text>

              <!-- ── LÍMITES DE PLACA (clicables) ── -->

              <!-- Límite convergente Nazca-Sudamericana (borde oeste de SA) -->
              <polyline
                id="limit-nazca-sudamericana"
                points="175,0 155,100 140,200 125,300 100,400 80,520"
                fill="none"
                stroke="#DC2626"
                stroke-width="4"
                stroke-dasharray="8 4"
                class="cursor-pointer hover:stroke-width-6 transition-all plate-limit"
                data-limit="nazca-sudamericana"
                role="button"
                tabindex="0"
                aria-label="Límite convergente entre la Placa de Nazca y la Placa Sudamericana. Haz clic para más información."
              />

              <!-- Límite Antártica-Sudamericana (sur) -->
              <polyline
                id="limit-antartica-sudamericana"
                points="80,520 100,400 125,300"
                fill="none"
                stroke="#64748B"
                stroke-width="3"
                stroke-dasharray="6 3"
                class="cursor-pointer plate-limit"
                data-limit="antartica-sudamericana"
                role="button"
                tabindex="0"
                aria-label="Límite entre la Placa Antártica y la Sudamericana. Haz clic para más información."
              />

              <!-- ── CHILE: Línea costera simplificada ── -->
              <polyline
                points="165,30 158,80 148,130 140,200 132,260 120,330 105,390 90,450 78,510"
                fill="none" stroke="#374151" stroke-width="1.5" opacity="0.6"
              />

              <!-- Zonas de riesgo sísmico en Chile -->
              ${CHILE_ZONES.map((z, i) => {
                const yPct = ((z.lat + 20) / 30) * 280 + 40;
                const riskColor = { alto: '#FCD34D', 'muy alto': '#FB923C', extremo: '#EF4444', moderado: '#A3E635' }[z.risk] ?? '#CBD5E1';
                return `
                  <g class="risk-zone cursor-pointer" data-zone="${z.id}"
                     tabindex="0" role="button" aria-label="Zona de riesgo ${z.label}: nivel ${z.risk}">
                    <circle cx="145" cy="${Math.round(yPct)}" r="7"
                      fill="${riskColor}" opacity="0.8" class="animate-pulse"/>
                    <text x="160" y="${Math.round(yPct) + 4}" font-size="8" font-family="Inter"
                      fill="#374151">${z.label}</text>
                  </g>
                `;
              }).join('')}

              <!-- Leyenda de zonas de riesgo -->
              <g transform="translate(10, 30)">
                <rect width="115" height="60" rx="4" fill="white" opacity="0.9" stroke="#E5E7EB" stroke-width="0.5"/>
                <text x="8" y="14" font-size="7" font-family="Inter" fill="#6B7280" font-weight="600">RIESGO SÍSMICO</text>
                ${[['#A3E635','Moderado'],['#FCD34D','Alto'],['#FB923C','Muy alto'],['#EF4444','Extremo']].map(([c,l],i) => `
                  <circle cx="14" cy="${26 + i * 11}" r="4" fill="${c}" opacity="0.85"/>
                  <text x="22" y="${30 + i * 11}" font-size="7" font-family="Inter" fill="#374151">${l}</text>
                `).join('')}
              </g>

              <!-- Cinturón de Fuego (arco) -->
              <text x="250" y="515" font-size="8" font-family="Inter" fill="#DC2626" text-anchor="middle" opacity="0.8">
                ← Cinturón de Fuego del Pacífico →
              </text>
            </svg>

            <!-- Tooltip de placa seleccionada -->
            <div id="tectonic-tooltip" class="hidden absolute top-2 right-2 bg-white border border-border
              rounded-xl shadow-panel p-3 max-w-xs text-xs text-carbon-lt leading-relaxed z-10">
              <p id="tooltip-content">Haz clic en un límite de placa.</p>
            </div>
          </div>
        </div>

        <!-- Panel de información y animación -->
        <div class="space-y-3">

          <!-- Tarjeta de info dinámica -->
          <div id="plate-info-card" class="bg-white rounded-xl border border-border shadow-card p-4 min-h-32">
            <p class="text-xs text-muted text-center pt-4">
              Haz clic en un límite de placa o zona de riesgo en el mapa.
            </p>
          </div>

          <!-- Animación de subducción -->
          <div class="bg-white rounded-xl border border-border shadow-card p-4">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide mb-3">Animación: Subducción</p>
            <!-- Canvas de animación -->
            <canvas id="canvas-subduccion" width="260" height="140"
              class="w-full h-auto rounded-lg bg-panel"
              aria-label="Animación de la subducción de la Placa de Nazca bajo la Placa Sudamericana"
              role="img"></canvas>
            <p class="text-xs text-muted mt-2 leading-relaxed">
              La placa oceánica densa se sumerge bajo la continental,
              generando magma que asciende y forma volcanes.
            </p>
          </div>

          <!-- Datos de Chile -->
          <div class="bg-white rounded-xl border border-border shadow-card p-4">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide mb-3">Chile como laboratorio natural</p>
            <div class="space-y-2 text-xs">
              <div class="flex items-start gap-2">
                <span class="text-lg mt-0.5">🌋</span>
                <div>
                  <p class="font-medium text-carbon">90+ volcanes activos</p>
                  <p class="text-muted">Mayor concentración del mundo en el Arco Volcánico Andino.</p>
                </div>
              </div>
              <div class="flex items-start gap-2">
                <span class="text-lg mt-0.5">📊</span>
                <div>
                  <p class="font-medium text-carbon">Terremoto más grande registrado</p>
                  <p class="text-muted">Valdivia 1960: M 9.5 — zona de subducción Nazca-Sudamericana.</p>
                </div>
              </div>
              <div class="flex items-start gap-2">
                <span class="text-lg mt-0.5">🏔️</span>
                <div>
                  <p class="font-medium text-carbon">Los Andes: resultado de la subducción</p>
                  <p class="text-muted">La presión de la Placa de Nazca levanta y comprime la corteza continental.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Panel de clima / atmósfera -->
      <div class="bg-white rounded-xl border border-border shadow-card p-5">
        <h3 class="text-sm font-semibold text-carbon mb-3">Módulo Climático: Densidad del Aire</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="space-y-2">
            <label for="clima-temp" class="text-xs font-medium text-carbon">Temperatura (°C)</label>
            <div class="flex items-center gap-2">
              <input type="range" id="clima-temp" min="-20" max="50" step="1" value="20" class="flex-1"/>
              <span id="val-clima-temp" class="font-mono text-xs text-slate-acc w-12 text-right">20 °C</span>
            </div>
          </div>
          <div class="space-y-2">
            <label for="clima-pres" class="text-xs font-medium text-carbon">Presión (hPa)</label>
            <div class="flex items-center gap-2">
              <input type="range" id="clima-pres" min="900" max="1050" step="1" value="1013" class="flex-1"/>
              <span id="val-clima-pres" class="font-mono text-xs text-slate-acc w-16 text-right">1013 hPa</span>
            </div>
          </div>
          <div class="bg-panel rounded-xl p-3 text-center">
            <p class="text-xs text-muted mb-1">Densidad del aire (ρ)</p>
            <p id="val-densidad" class="font-mono text-lg font-bold text-carbon">—</p>
            <p class="text-xs text-muted">kg/m³</p>
            <p class="text-xs text-muted mt-1 leading-relaxed">$\\rho = \\frac{P \\cdot M}{R \\cdot T}$</p>
          </div>
        </div>
        <p class="text-xs text-muted mt-3 leading-relaxed">
          Donde M = 0.029 kg/mol (masa molar del aire seco), R = 8.314 J/mol·K, T en Kelvin.
          A mayor temperatura, el aire es menos denso y asciende (convección → tormentas).
        </p>
      </div>

    </div>
  `;
}

// ── Animación de subducción en Canvas ─────────────────────
function animateSubduccion(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let tick = 0;

  function frame() {
    if (!vt.mounted) return;
    ctx.clearRect(0, 0, W, H);

    // Fondo océano / manto
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#DBEAFE');
    grad.addColorStop(0.5, '#F1F5F9');
    grad.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Placa continental (derecha — plana)
    ctx.fillStyle = '#D1FAE5';
    ctx.fillRect(W * 0.38, H * 0.2, W * 0.62, H * 0.45);
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(W * 0.38, H * 0.2, W * 0.62, H * 0.45);

    // Placa oceánica (izquierda — se sumerge animada)
    const offsetY = (tick % 120) * 0.15; // desplazamiento cíclico
    ctx.fillStyle = '#93C5FD';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.2);
    ctx.lineTo(W * 0.45, H * 0.2 + offsetY);
    ctx.lineTo(W * 0.5, H * 0.9);
    ctx.lineTo(0, H * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Flecha de movimiento
    const arrowX = W * 0.2;
    const arrowY = H * 0.35;
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 2]);
    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY);
    ctx.lineTo(arrowX + W * 0.15, arrowY + offsetY * 0.3);
    ctx.stroke();
    ctx.setLineDash([]);

    // Volcán (en la placa continental)
    const volcX = W * 0.62;
    const volcY = H * 0.2;
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(volcX - 18, volcY);
    ctx.lineTo(volcX, volcY - 28);
    ctx.lineTo(volcX + 18, volcY);
    ctx.closePath();
    ctx.fill();

    // Humo del volcán (animado)
    const smokeAlpha = 0.4 + Math.sin(tick * 0.1) * 0.3;
    ctx.fillStyle = `rgba(107,114,128,${smokeAlpha})`;
    for (let i = 0; i < 3; i++) {
      const sx = volcX + Math.sin(tick * 0.05 + i) * 5;
      const sy = volcY - 32 - i * 10 - (tick % 30) * 0.3;
      const sr = 4 + i * 2;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }

    // Etiquetas
    ctx.font = '7px Inter, sans-serif';
    ctx.fillStyle = '#3B82F6';
    ctx.textAlign = 'center';
    ctx.fillText('Placa Oceánica (Nazca)', W * 0.2, H * 0.6);

    ctx.fillStyle = '#16A34A';
    ctx.fillText('Placa Continental', W * 0.68, H * 0.32);

    ctx.fillStyle = '#DC2626';
    ctx.fillText('Volcán', volcX, volcY - 36);

    tick++;
    requestAnimationFrame(frame);
  }
  frame();
}

// ── Calcular densidad del aire ─────────────────────────────
// ρ = PM / RT  (gas ideal para el aire)
// P en Pa, M=0.029 kg/mol, R=8.314 J/mol·K, T en K
function calcDensidad(tempC, presPa) {
  const M = 0.029;
  const R = 8.314;
  const T = tempC + 273.15;
  return (presPa * M) / (R * T);
}

// ── Mostrar info de límite de placa ──────────────────────
function showPlateInfo(limitId) {
  const limit = PLATE_LIMITS.find(l => l.id === limitId);
  if (!limit) return;
  vt.selectedLimit = limit;

  const card = document.getElementById('plate-info-card');
  if (!card) return;

  const typeColor = {
    convergente: 'bg-danger-bg text-danger border-danger/30',
    divergente:  'bg-panel text-slate-acc border-border',
  }[limit.type] ?? 'bg-panel text-carbon-lt';

  card.innerHTML = `
    <div class="space-y-3 animate-fadeIn">
      <div class="flex items-start gap-2">
        <span class="text-xl">${limit.icon}</span>
        <div>
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${typeColor} border mb-1">
            ${limit.type}
          </span>
          <p class="font-semibold text-sm text-carbon">${limit.label}</p>
          <p class="text-xs text-muted">${limit.subtitle}</p>
        </div>
      </div>
      <div class="text-xs text-carbon-lt leading-relaxed">${limit.description}</div>
      <div class="text-xs bg-panel rounded-lg px-2 py-1.5 text-muted">
        <span class="font-medium">Profundidad:</span> ${limit.depth}
      </div>
    </div>
  `;

  // Resaltar el límite en el mapa
  document.querySelectorAll('.plate-limit').forEach(el => {
    el.style.strokeOpacity = '0.3';
    el.style.strokeWidth = '3';
  });
  const activeLimit = document.getElementById(`limit-${limitId}`);
  if (activeLimit) {
    activeLimit.style.strokeOpacity = '1';
    activeLimit.style.strokeWidth = '5';
  }

  state.completeExperiment('tectonico');
}

// ── Listeners ─────────────────────────────────────────────
function bindEvents() {
  // Límites de placa clicables
  document.querySelectorAll('.plate-limit').forEach(el => {
    el.addEventListener('click', () => showPlateInfo(el.dataset.limit));
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') showPlateInfo(el.dataset.limit);
    });
  });

  // Clima: densidad del aire
  const tempSlider = document.getElementById('clima-temp');
  const presSlider = document.getElementById('clima-pres');

  function updateClima() {
    const tempC = parseFloat(tempSlider?.value ?? '20');
    const presHPa = parseFloat(presSlider?.value ?? '1013');
    const presPa = presHPa * 100;

    document.getElementById('val-clima-temp').textContent = `${tempC} °C`;
    document.getElementById('val-clima-pres').textContent = `${presHPa} hPa`;

    const rho = calcDensidad(tempC, presPa);
    document.getElementById('val-densidad').textContent = rho.toFixed(4);
  }

  tempSlider?.addEventListener('input', updateClima);
  presSlider?.addEventListener('input', updateClima);
  updateClima(); // inicial
}

// ── Init ─────────────────────────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || vt.mounted) return;

  renderUI(viewEl);
  vt.mounted = true;

  bindEvents();

  // Iniciar animación de subducción
  const subCanvas = document.getElementById('canvas-subduccion');
  if (subCanvas) animateSubduccion(subCanvas);

  // KaTeX
  if (window.renderMathInElement) {
    window.renderMathInElement(viewEl, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
      ],
    });
  }
}

function destroy() {
  vt.mounted = false;
}

document.addEventListener('init:tectonico', e => {
  if (vt.mounted) return;
  init(e.detail);
});

document.addEventListener('hashchange', () => {
  if (vt.mounted && !window.location.hash.includes('tectonico')) destroy();
});

export { init, destroy };
