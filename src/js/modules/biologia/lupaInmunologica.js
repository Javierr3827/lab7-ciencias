/**
 * lupaInmunologica.js — Lupa de Escala Inmunológica
 * ───────────────────────────────────────────────────
 * Visualizador interactivo de escala comparativa entre:
 *   - Virus (10-300 nm)
 *   - Bacterias (1-10 μm)
 *   - Hongos (5-100 μm)
 *   - Célula humana (10-100 μm)
 * con zoom y información contextual.
 *
 * Referencias: Curtis et al. (2008). Biología. Ed. Médica Panamericana.
 *              Abbas et al. (2015). Inmunología celular y molecular. Elsevier.
 */

import state from '../../state.js';

// ── Datos de microorganismos ───────────────────────────────
const MICROBES = [
  {
    id: 'virus-sars',
    label: 'SARS-CoV-2',
    category: 'Virus',
    size_nm: 100,
    displaySize: 100,
    color: '#EF4444',
    bgColor: '#FEF2F2',
    icon: '🦠',
    shape: 'circle-spiky',
    description: 'Virus RNA de ~100 nm con proteínas espícula (Spike). Causa COVID-19. Los virus NO son células: no tienen metabolismo propio; necesitan una célula huésped para replicarse.',
    classification: 'RNA monocatenario · Familia Coronaviridae',
    transmission: 'Vía respiratoria (aerosoles y gotitas)',
    response: 'Anticuerpos IgG/IgM + Linfocitos T citotóxicos',
  },
  {
    id: 'virus-influenza',
    label: 'Influenza A',
    category: 'Virus',
    size_nm: 80,
    displaySize: 80,
    color: '#F97316',
    bgColor: '#FFF7ED',
    icon: '🦠',
    shape: 'circle-spiky',
    description: 'Virus RNA de ~80-120 nm con proteínas hemaglutinina (H) y neuraminidasa (N). Los subtipos H1N1, H3N2 causan gripe estacional.',
    classification: 'RNA monocatenario segmentado · Familia Orthomyxoviridae',
    transmission: 'Vía respiratoria · Contacto con superficies',
    response: 'Vacuna anual + Interferones',
  },
  {
    id: 'bacteria-ecoli',
    label: 'Escherichia coli',
    category: 'Bacteria',
    size_nm: 2000,
    displaySize: 2000,
    color: '#64748B',
    bgColor: '#F1F5F9',
    icon: '🧫',
    shape: 'bacillus',
    description: 'Bacteria gramnegativa de ~2 μm de largo. Bacilo (forma de bastón). Tiene pared celular de peptidoglicano (más delgada que grampositivas). La mayoría de cepas son inofensivas y forman parte de la flora intestinal.',
    classification: 'Bacteria gramnegativa · Familia Enterobacteriaceae',
    transmission: 'Alimentos contaminados · Agua no potable',
    response: 'Fagocitosis por neutrófilos + Antibióticos',
  },
  {
    id: 'bacteria-staph',
    label: 'Staphylococcus aureus',
    category: 'Bacteria',
    size_nm: 1000,
    displaySize: 1000,
    color: '#A78BFA',
    bgColor: '#F5F3FF',
    icon: '🧫',
    shape: 'coccus-cluster',
    description: 'Bacteria grampositiva de ~1 μm (coco, forma esférica). Se agrupa en racimos. Comensal normal de la piel, pero puede causar infecciones si penetra heridas. Algunas cepas son resistentes a antibióticos (MRSA).',
    classification: 'Bacteria grampositiva · Familia Staphylococcaceae',
    transmission: 'Contacto directo · Heridas en la piel',
    response: 'Inflamación + Neutrófilos + Antibióticos (no MRSA)',
  },
  {
    id: 'hongo-candida',
    label: 'Candida albicans',
    category: 'Hongo',
    size_nm: 5000,
    displaySize: 5000,
    color: '#8FBC8F',
    bgColor: '#EDF7ED',
    icon: '🍄',
    shape: 'oval-budding',
    description: 'Hongo unicelular (levadura) de ~3-8 μm. Parte normal de la flora humana (mucosas orales y vaginales). Causa candidiasis cuando el sistema inmune está debilitado. Es eucariota: tiene núcleo verdadero.',
    classification: 'Hongo (Fungi) · Levadura · Familia Saccharomycetaceae',
    transmission: 'Endógena (flora propia) · Contacto directo',
    response: 'Linfocitos Th17 + Antifúngicos (azoles)',
  },
  {
    id: 'celula-humana',
    label: 'Glóbulo Blanco (Neutrófilo)',
    category: 'Célula Humana',
    size_nm: 12000,
    displaySize: 12000,
    color: '#FBBF24',
    bgColor: '#FFFBEB',
    icon: '🔵',
    shape: 'leukocyte',
    description: 'Célula eucariota de ~12 μm. Los neutrófilos son los leucocitos más abundantes. Son fagocitos: engullen y destruyen patógenos (bacterias, hongos). Primera línea celular de defensa del sistema inmune innato.',
    classification: 'Célula eucariota · Leucocito · Sistema inmune innato',
    transmission: 'N/A — célula propia del organismo',
    response: 'ES el sistema de respuesta (fagocitosis, degranulación)',
  },
];

// ── Estado del módulo ─────────────────────────────────────
const li = { mounted: false, selected: null, zoomLevel: 1 };

// ── Renderizado de la UI ──────────────────────────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      <div>
        <h2 class="text-xl font-semibold text-carbon">Lupa Inmunológica</h2>
        <p class="text-sm text-muted mt-1">
          Compara el tamaño relativo de virus, bacterias, hongos y células humanas.
          Selecciona un microorganismo para ampliar su información.
        </p>
      </div>

      <!-- Escala visual comparativa -->
      <div class="bg-white rounded-xl border border-border shadow-card p-4">
        <div class="flex items-center justify-between mb-3">
          <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide">Escala comparativa</p>
          <p class="text-xs text-muted">Tamaños relativos (1 px ≈ 10 nm)</p>
        </div>
        <!-- Barra de escala logarítmica -->
        <div class="relative h-16 bg-panel rounded-lg overflow-hidden mb-4" aria-label="Escala logarítmica de tamaño de microorganismos">
          <div class="absolute inset-0 flex items-center px-4">
            <!-- Marcadores de escala -->
            <div class="relative flex-1 flex items-end" style="height:40px">
              ${[
                { x: 2,   label: '10 nm', color: '#EF4444' },
                { x: 15,  label: '100 nm', color: '#F97316' },
                { x: 35,  label: '1 μm', color: '#64748B' },
                { x: 65,  label: '10 μm', color: '#8FBC8F' },
                { x: 90,  label: '100 μm', color: '#FBBF24' },
              ].map(m => `
                <div class="absolute flex flex-col items-center" style="left:${m.x}%">
                  <div class="h-3 w-px bg-border"></div>
                  <span class="text-xs text-muted mt-1" style="font-size:0.6rem">${m.label}</span>
                </div>
              `).join('')}

              <!-- Bloques de organismos en escala -->
              ${MICROBES.map(m => {
                // Escala logarítmica: log(size_nm)/log(100000) * 100%
                const pct = (Math.log10(m.size_nm) / Math.log10(100000)) * 88 + 2;
                const w = Math.max(3, m.size_nm / 800);
                return `
                  <div class="absolute bottom-4 rounded-sm cursor-pointer opacity-80 hover:opacity-100 transition-opacity"
                    style="left:${pct.toFixed(1)}%;width:${Math.min(w, 12).toFixed(1)}px;height:20px;background:${m.color};"
                    title="${m.label} (~${m.size_nm >= 1000 ? (m.size_nm/1000).toFixed(0)+'μm' : m.size_nm+'nm'})"
                    data-microbe="${m.id}"
                    role="button"
                    tabindex="0"
                    aria-label="${m.label}: tamaño aproximado ${m.size_nm >= 1000 ? (m.size_nm/1000).toFixed(0)+' micrometros' : m.size_nm+' nanometros'}"
                  ></div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Leyenda -->
        <div class="flex flex-wrap gap-2">
          ${[...new Set(MICROBES.map(m => m.category))].map(cat => {
            const sample = MICROBES.find(m => m.category === cat);
            return `<span class="flex items-center gap-1 text-xs text-muted">
              <span class="w-2.5 h-2.5 rounded-sm inline-block" style="background:${sample.color}"></span>
              ${cat}
            </span>`;
          }).join('')}
        </div>
      </div>

      <!-- Grid de tarjetas de microorganismos -->
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3" id="microbe-grid">
        ${MICROBES.map(m => `
          <button
            class="microbe-card bg-white rounded-xl border-2 border-border shadow-card p-4 text-left
                   hover:border-opacity-60 transition-all hover:shadow-panel group"
            data-microbe="${m.id}"
            style="--hover-color:${m.color}"
            aria-pressed="false"
            aria-label="Ver detalles de ${m.label}"
          >
            <div class="flex items-start justify-between mb-2">
              <span class="text-2xl" aria-hidden="true">${m.icon}</span>
              <span class="text-xs px-2 py-0.5 rounded-full font-medium"
                style="background:${m.bgColor};color:${m.color}">
                ${m.category}
              </span>
            </div>
            <p class="font-semibold text-sm text-carbon group-hover:text-opacity-90 mb-1">${m.label}</p>
            <p class="text-xs text-muted">
              ${m.size_nm >= 1000 ? (m.size_nm/1000).toFixed(0) + ' μm' : m.size_nm + ' nm'}
            </p>
            <!-- Mini visualización de tamaño -->
            <div class="mt-2 h-1 bg-panel rounded-full overflow-hidden">
              <div class="h-full rounded-full transition-all"
                style="width:${Math.min(100, (Math.log10(m.size_nm)/Math.log10(15000))*100).toFixed(0)}%;background:${m.color};opacity:0.7">
              </div>
            </div>
          </button>
        `).join('')}
      </div>

      <!-- Panel de detalle -->
      <div id="microbe-detail" class="hidden bg-white rounded-xl border border-border shadow-card p-5">
        <p class="text-xs text-muted text-center">Selecciona un microorganismo arriba</p>
      </div>

    </div>
  `;
}

// ── Mostrar detalle de microorganismo ─────────────────────
function showMicrobeDetail(id) {
  const m = MICROBES.find(mb => mb.id === id);
  if (!m) return;
  li.selected = m;

  // Actualizar tarjetas
  document.querySelectorAll('.microbe-card').forEach(card => {
    const isActive = card.dataset.microbe === id;
    card.style.borderColor = isActive ? m.color : '';
    card.style.background  = isActive ? m.bgColor : '';
    card.setAttribute('aria-pressed', String(isActive));
  });

  const detailEl = document.getElementById('microbe-detail');
  if (!detailEl) return;

  detailEl.classList.remove('hidden');
  detailEl.style.borderColor = m.color;
  detailEl.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">

      <!-- Visualización ampliada -->
      <div class="flex flex-col items-center justify-center gap-3">
        <canvas id="microbe-canvas" width="160" height="160"
          class="rounded-full border-2"
          style="border-color:${m.color}"
          aria-label="Representación visual ampliada de ${m.label}"
          role="img"></canvas>
        <div class="text-center">
          <p class="font-semibold text-sm text-carbon">${m.label}</p>
          <p class="text-xs text-muted">
            ~${m.size_nm >= 1000 ? (m.size_nm/1000).toFixed(0) + ' μm' : m.size_nm + ' nm'}
          </p>
        </div>
      </div>

      <!-- Info principal -->
      <div class="md:col-span-2 space-y-3">
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold"
            style="background:${m.bgColor};color:${m.color}">
            ${m.category}
          </span>
          <span class="text-xs text-muted">${m.classification}</span>
        </div>
        <p class="text-sm text-carbon-lt leading-relaxed">${m.description}</p>
        <div class="grid grid-cols-2 gap-3 text-xs">
          <div class="bg-panel rounded-lg p-3">
            <p class="font-semibold text-carbon mb-1">Vía de transmisión</p>
            <p class="text-muted">${m.transmission}</p>
          </div>
          <div class="bg-panel rounded-lg p-3">
            <p class="font-semibold text-carbon mb-1">Respuesta inmune</p>
            <p class="text-muted">${m.response}</p>
          </div>
        </div>

        <!-- Comparativa de tamaño -->
        <div class="text-xs bg-panel rounded-lg p-3">
          <p class="font-semibold text-carbon mb-2">Escala relativa (comparado con un glóbulo rojo ~8μm)</p>
          <div class="flex items-center gap-2">
            <div class="h-4 bg-red-100 rounded" style="width:64px" title="Glóbulo rojo: 8000nm"></div>
            <span class="text-muted">Glóbulo rojo (~8μm)</span>
          </div>
          <div class="flex items-center gap-2 mt-1">
            <div class="h-4 rounded" style="width:${Math.max(2, Math.min(64, (m.size_nm/8000)*64)).toFixed(0)}px;background:${m.color};opacity:0.7"
              title="${m.label}: ${m.size_nm}nm"></div>
            <span class="text-muted">${m.label} (~${m.size_nm>=1000?(m.size_nm/1000).toFixed(0)+'μm':m.size_nm+'nm'})</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Dibujar en canvas
  const microbeCanvas = document.getElementById('microbe-canvas');
  if (microbeCanvas) drawMicrobe(microbeCanvas, m);

  state.completeExperiment('lupa');
}

/**
 * Dibuja una representación visual simplificada del microorganismo.
 */
function drawMicrobe(canvas, m) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  // Fondo
  ctx.fillStyle = m.bgColor;
  ctx.fillRect(0, 0, W, H);

  const cx = W / 2, cy = H / 2;

  if (m.shape === 'circle-spiky') {
    // Virus: círculo con espículas
    const r = 40;
    // Cuerpo
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = m.color;
    ctx.fill();
    // Espículas (proteínas de superficie)
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      const x1 = cx + Math.cos(a) * r;
      const y1 = cy + Math.sin(a) * r;
      const x2 = cx + Math.cos(a) * (r + 14);
      const y2 = cy + Math.sin(a) * (r + 14);
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x2, y2, 4, 0, Math.PI * 2);
      ctx.fillStyle = m.color; ctx.fill();
    }
    // Material genético (RNA)
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * Math.PI * 4;
      const sr = r * 0.55;
      ctx.lineTo(cx + Math.cos(t) * sr * 0.5, cy + Math.sin(t) * sr * 0.4);
    }
    ctx.stroke();

  } else if (m.shape === 'bacillus') {
    // Bacteria bacilar (bastón)
    const bw = 24, bh = 64;
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.roundRect?.(cx - bw/2, cy - bh/2, bw, bh, bw/2) ?? ctx.arc(cx, cy, 30, 0, Math.PI*2);
    ctx.fill();
    // Flagelo
    ctx.strokeStyle = `${m.color}99`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy + bh/2);
    for (let i = 0; i < 12; i++) {
      const wy = cy + bh/2 + i * 5;
      const wx = cx + Math.sin(i * 1.2) * 12;
      ctx.lineTo(wx, wy);
    }
    ctx.stroke();

  } else if (m.shape === 'coccus-cluster') {
    // Bacteria coco en racimo
    const positions = [
      [0,0],[20,-12],[-18,-14],[0,-26],[20,10],[-18,10],[0,24],[-20,0],[20,-28]
    ];
    positions.forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 16, 0, Math.PI * 2);
      ctx.fillStyle = `${m.color}cc`;
      ctx.fill();
      ctx.strokeStyle = `${m.color}44`;
      ctx.lineWidth = 1;
      ctx.stroke();
    });

  } else if (m.shape === 'oval-budding') {
    // Hongo levadura con gemación
    ctx.beginPath();
    ctx.ellipse(cx, cy, 35, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = m.color;
    ctx.fill();
    // Yema (bud)
    ctx.beginPath();
    ctx.ellipse(cx + 32, cy - 8, 18, 14, Math.PI/6, 0, Math.PI * 2);
    ctx.fillStyle = `${m.color}aa`;
    ctx.fill();
    // Núcleo
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy, 12, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();

  } else if (m.shape === 'leukocyte') {
    // Leucocito con núcleo lobulado
    ctx.beginPath();
    ctx.arc(cx, cy, 50, 0, Math.PI * 2);
    ctx.fillStyle = `${m.color}55`;
    ctx.fill();
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Núcleo multilobulado
    [[-16,0],[0,-14],[16,0],[0,14]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 14, 0, Math.PI * 2);
      ctx.fillStyle = `${m.color}88`;
      ctx.fill();
    });
    // Gránulos
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const gr = 30;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a)*gr, cy + Math.sin(a)*gr, 3, 0, Math.PI*2);
      ctx.fillStyle = `${m.color}bb`;
      ctx.fill();
    }
  }
}

// ── Listeners ─────────────────────────────────────────────
function bindEvents() {
  document.querySelectorAll('.microbe-card, [data-microbe]').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.microbe;
      if (id) showMicrobeDetail(id);
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showMicrobeDetail(el.dataset.microbe);
      }
    });
  });
}

// ── Init ─────────────────────────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || li.mounted) return;
  renderUI(viewEl);
  li.mounted = true;
  bindEvents();
}

function destroy() { li.mounted = false; }

document.addEventListener('init:lupa', e => {
  if (li.mounted) return;
  init(e.detail);
});

document.addEventListener('hashchange', () => {
  if (li.mounted && !window.location.hash.includes('lupa')) destroy();
});

export { init, destroy };
