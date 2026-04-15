/**
 * defensasCuerpo.js — Mini-interactivo de Barreras Inmunológicas
 * ─────────────────────────────────────────────────────────────────
 * Dinámica de defensa por capas:
 *   Barrera Primaria  → Piel, mucosas, cilios, lágrimas (línea exterior)
 *   Barrera Secundaria → Fagocitosis (neutrófilos/macrófagos), inflamación, fiebre
 *   Barrera Terciaria  → Linfocitos B (anticuerpos IgG), Linfocitos T (citotóxicos)
 *
 * Mecánica:
 *   • Patógenos (bacterias/virus) aparecen desde los bordes
 *   • El estudiante activa barreras en el orden correcto (1→2→3)
 *   • Cada barrera activa elimina patógenos de esa "capa"
 *   • El backend recibe: tiempo_ms, errores, score
 *
 * Referencias: Abbas et al. (2015). Inmunología celular y molecular. Elsevier.
 *              Curtis et al. (2008). Biología. Panamericana.
 */

import state from '../../state.js';
import { experimentosAPI } from '../../utils/api.js';

// ── Configuración del juego ────────────────────────────────
const GAME_CONFIG = {
  CANVAS_W: 560,
  CANVAS_H: 340,
  PATHOGEN_SPEED: 1.0,
  PATHOGEN_SPAWN_INTERVAL: 1800, // ms
  MAX_PATHOGENS: 25,
  GAME_DURATION: 90,             // segundos
};

// ── Datos de barreras ─────────────────────────────────────
const BARRIERS = [
  {
    id: 'primary',
    level: 1,
    label: 'Barrera Primaria',
    sublabel: 'Piel · Mucosas · Lágrimas · Cilios',
    color: '#8FBC8F',
    bgColor: '#EDF7ED',
    radius: 140,   // px desde el centro
    description: 'Primera línea de defensa. Evita que los patógenos entren al organismo. La piel actúa como barrera física; las mucosas secretan moco; las lágrimas contienen lisozima (enzima antibacteriana).',
    pathogens_blocked: ['bacteria', 'virus'],
    effectiveness: 0.7,
  },
  {
    id: 'secondary',
    level: 2,
    label: 'Barrera Secundaria',
    sublabel: 'Neutrófilos · Macrófagos · Inflamación',
    color: '#D97706',
    bgColor: '#FFFBEB',
    radius: 90,
    description: 'Respuesta inmune innata inespecífica. Los fagocitos (neutrófilos y macrófagos) engullen y destruyen patógenos. La inflamación aumenta el flujo sanguíneo para llevar más defenses al sitio infectado.',
    pathogens_blocked: ['bacteria', 'virus'],
    effectiveness: 0.8,
  },
  {
    id: 'tertiary',
    level: 3,
    label: 'Barrera Terciaria',
    sublabel: 'Linfocitos B · Linfocitos T · Anticuerpos',
    color: '#64748B',
    bgColor: '#F1F5F9',
    radius: 45,
    description: 'Respuesta inmune adaptativa específica. Los linfocitos B producen anticuerpos (IgG, IgM) que neutralizan patógenos específicos. Los linfocitos T citotóxicos (CD8+) destruyen células infectadas. Esta respuesta genera memoria inmunológica.',
    pathogens_blocked: ['bacteria', 'virus'],
    effectiveness: 0.95,
  },
];

// ── Estado del juego ───────────────────────────────────────
const dc = {
  mounted: false,
  canvas: null,
  ctx: null,
  animFrame: null,

  // Estado del juego
  running: false,
  paused: false,
  gameOver: false,
  timeRemaining: GAME_CONFIG.GAME_DURATION,
  timerInterval: null,
  score: 0,
  errors: 0,
  pathogens_reached_core: 0,
  startTime: 0,

  // Barreras activas (nivel activado)
  activeBarriers: new Set(),

  // Patógenos en pantalla
  pathogens: [],
  nextPathogenId: 0,
  spawnTimer: null,
};

// ── Clase Patógeno ─────────────────────────────────────────
class Pathogen {
  constructor(id, type, canvasW, canvasH) {
    this.id = id;
    this.type = type; // 'bacteria' | 'virus'
    this.alive = true;
    this.blocked = false;

    // Posición inicial: borde aleatorio del canvas
    const side = Math.floor(Math.random() * 4);
    const margin = 10;
    if (side === 0) { this.x = Math.random() * canvasW; this.y = margin; }
    else if (side === 1) { this.x = canvasW - margin; this.y = Math.random() * canvasH; }
    else if (side === 2) { this.x = Math.random() * canvasW; this.y = canvasH - margin; }
    else { this.x = margin; this.y = Math.random() * canvasH; }

    this.cx = canvasW / 2;
    this.cy = canvasH / 2;

    // Vector hacia el centro
    const dx = this.cx - this.x;
    const dy = this.cy - this.y;
    const dist = Math.hypot(dx, dy);
    const speed = GAME_CONFIG.PATHOGEN_SPEED * (0.7 + Math.random() * 0.6);
    this.vx = (dx / dist) * speed;
    this.vy = (dy / dist) * speed;

    this.r = type === 'virus' ? 5 : 7;
    this.color = type === 'virus' ? '#EF4444' : '#64748B';
    this.opacity = 1;
  }

  distToCenter() {
    return Math.hypot(this.x - this.cx, this.y - this.cy);
  }

  update() {
    if (!this.alive) return;
    this.x += this.vx;
    this.y += this.vy;
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.globalAlpha = this.opacity;

    if (this.type === 'virus') {
      // Virus: círculo con espículas pequeñas
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r);
        ctx.lineTo(this.x + Math.cos(a) * (this.r + 4), this.y + Math.sin(a) * (this.r + 4));
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else {
      // Bacteria: óvalo
      ctx.beginPath();
      ctx.ellipse(this.x, this.y, this.r * 1.4, this.r, 0, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    }
    ctx.restore();
  }
}

// ── Loop del juego ─────────────────────────────────────────
function gameLoop() {
  if (!dc.running || dc.paused || !dc.ctx) {
    dc.animFrame = requestAnimationFrame(gameLoop);
    return;
  }

  const ctx = dc.ctx;
  const W = dc.canvas.width;
  const H = dc.canvas.height;
  const cx = W / 2, cy = H / 2;

  ctx.clearRect(0, 0, W, H);

  // Fondo
  ctx.fillStyle = '#F9FAFB';
  ctx.fillRect(0, 0, W, H);

  // Dibujar anillos de barreras
  BARRIERS.forEach(barrier => {
    const isActive = dc.activeBarriers.has(barrier.id);
    ctx.beginPath();
    ctx.arc(cx, cy, barrier.radius, 0, Math.PI * 2);
    ctx.strokeStyle = isActive ? barrier.color : '#E5E7EB';
    ctx.lineWidth = isActive ? 3 : 1.5;
    ctx.setLineDash(isActive ? [] : [5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Relleno sutil si activa
    if (isActive) {
      ctx.beginPath();
      ctx.arc(cx, cy, barrier.radius, 0, Math.PI * 2);
      ctx.fillStyle = `${barrier.color}10`;
      ctx.fill();
    }

    // Etiqueta del anillo
    ctx.fillStyle = isActive ? barrier.color : '#9CA3AF';
    ctx.font = `${isActive ? '600' : '400'} 9px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(barrier.label, cx, cy - barrier.radius + 14);
  });

  // Corazón / núcleo (célula objetivo)
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#FEF2F2';
  ctx.fill();
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.font = '16px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦠', cx, cy);
  ctx.textBaseline = 'alphabetic';

  // Actualizar y dibujar patógenos
  dc.pathogens.forEach(p => {
    if (!p.alive) return;
    p.update();

    // Comprobar colisión con barreras activas
    BARRIERS.forEach(barrier => {
      if (dc.activeBarriers.has(barrier.id) && p.distToCenter() < barrier.radius) {
        if (Math.random() < barrier.effectiveness) {
          p.alive = false;
          dc.score += 10;
          updateScoreUI();
        }
      }
    });

    // Patógeno llega al núcleo
    if (p.distToCenter() < 22) {
      p.alive = false;
      dc.pathogens_reached_core++;
      dc.errors++;
      updateScoreUI();
      if (dc.pathogens_reached_core >= 5) endGame(false);
    }

    p.draw(ctx);
  });

  // Limpiar muertos
  dc.pathogens = dc.pathogens.filter(p => p.alive);

  dc.animFrame = requestAnimationFrame(gameLoop);
}

// ── Spawn de patógenos ─────────────────────────────────────
function spawnPathogen() {
  if (!dc.running || dc.pathogens.length >= GAME_CONFIG.MAX_PATHOGENS) return;
  const W = dc.canvas?.width ?? GAME_CONFIG.CANVAS_W;
  const H = dc.canvas?.height ?? GAME_CONFIG.CANVAS_H;
  const type = Math.random() > 0.5 ? 'virus' : 'bacteria';
  dc.pathogens.push(new Pathogen(dc.nextPathogenId++, type, W, H));
}

// ── Iniciar juego ─────────────────────────────────────────
function startGame() {
  dc.running = true;
  dc.paused  = false;
  dc.gameOver = false;
  dc.score = 0;
  dc.errors = 0;
  dc.pathogens_reached_core = 0;
  dc.timeRemaining = GAME_CONFIG.GAME_DURATION;
  dc.pathogens = [];
  dc.activeBarriers.clear();
  dc.startTime = Date.now();

  updateScoreUI();

  // Timer
  clearInterval(dc.timerInterval);
  dc.timerInterval = setInterval(() => {
    dc.timeRemaining--;
    updateTimerUI();
    if (dc.timeRemaining <= 0) endGame(true);
  }, 1000);

  // Spawn
  clearInterval(dc.spawnTimer);
  dc.spawnTimer = setInterval(spawnPathogen, GAME_CONFIG.PATHOGEN_SPAWN_INTERVAL);

  // UI de controles
  document.getElementById('btn-start-game')?.classList.add('hidden');
  document.getElementById('game-controls')?.classList.remove('hidden');
  document.getElementById('game-result')?.classList.add('hidden');

  if (!dc.animFrame) gameLoop();
}

function endGame(timeUp) {
  dc.running = false;
  clearInterval(dc.timerInterval);
  clearInterval(dc.spawnTimer);

  const timeTaken = Date.now() - dc.startTime;
  const finalScore = dc.score + (timeUp ? 50 : 0) - dc.errors * 5;

  // Enviar resultado al backend
  experimentosAPI.guardarDefensas({
    student_id: state.session.student_id,
    tiempo_ms: timeTaken,
    errores: dc.errors,
    score: Math.max(0, finalScore),
  }).catch(() => { /* offline mode */ });

  state.addDataPoint('defensas', { score: finalScore, errores: dc.errors, tiempo_ms: timeTaken });
  state.completeExperiment('defensas');

  // Mostrar resultado
  const resultEl = document.getElementById('game-result');
  if (resultEl) {
    resultEl.classList.remove('hidden');
    resultEl.innerHTML = `
      <div class="text-center space-y-3 py-4">
        <p class="text-2xl">${finalScore >= 100 ? '🏆' : finalScore >= 50 ? '✅' : '⚠️'}</p>
        <p class="font-semibold text-carbon">${timeUp ? '¡Tiempo completado!' : 'El patógeno alcanzó el núcleo'}</p>
        <div class="flex justify-center gap-6 text-sm">
          <div class="text-center">
            <p class="text-xl font-bold text-slate-acc">${Math.max(0, finalScore)}</p>
            <p class="text-xs text-muted">Puntuación</p>
          </div>
          <div class="text-center">
            <p class="text-xl font-bold text-danger">${dc.errors}</p>
            <p class="text-xs text-muted">Infecciones</p>
          </div>
          <div class="text-center">
            <p class="text-xl font-bold text-carbon">${(timeTaken/1000).toFixed(1)}s</p>
            <p class="text-xs text-muted">Tiempo</p>
          </div>
        </div>
        <button id="btn-restart-game"
          class="px-4 py-2 bg-carbon text-cream rounded-lg text-sm font-medium hover:bg-carbon-lt transition-colors">
          Jugar de nuevo
        </button>
      </div>
    `;
    document.getElementById('btn-restart-game')?.addEventListener('click', startGame);
  }

  document.getElementById('game-controls')?.classList.add('hidden');
  document.getElementById('btn-start-game')?.classList.remove('hidden');
}

function updateScoreUI() {
  document.getElementById('game-score')
    && (document.getElementById('game-score').textContent = dc.score);
  document.getElementById('game-errors')
    && (document.getElementById('game-errors').textContent = dc.errors);
  document.getElementById('game-reached')
    && (document.getElementById('game-reached').textContent = `${dc.pathogens_reached_core}/5`);
}

function updateTimerUI() {
  const el = document.getElementById('game-timer');
  if (el) el.textContent = dc.timeRemaining + 's';
}

// ── Activar/Desactivar barrera ────────────────────────────
function toggleBarrier(barrierId) {
  const barrier = BARRIERS.find(b => b.id === barrierId);
  if (!barrier) return;

  if (dc.activeBarriers.has(barrierId)) {
    dc.activeBarriers.delete(barrierId);
  } else {
    // Verificar que se activan en orden (1 → 2 → 3)
    if (barrier.level > 1) {
      const prevBarrier = BARRIERS.find(b => b.level === barrier.level - 1);
      if (prevBarrier && !dc.activeBarriers.has(prevBarrier.id)) {
        window.Lab7Modal?.show({
          title: 'Orden incorrecto',
          body: `Debes activar primero la ${prevBarrier.label} (Nivel ${prevBarrier.level}) antes de activar la ${barrier.label}. El sistema inmune responde en capas progresivas.`,
          type: 'warning',
        });
        dc.errors++;
        updateScoreUI();
        return;
      }
    }
    dc.activeBarriers.add(barrierId);
  }

  // Actualizar UI de botones
  document.querySelectorAll('.barrier-activate-btn').forEach(btn => {
    const isActive = dc.activeBarriers.has(btn.dataset.barrier);
    btn.classList.toggle('opacity-100', true);
    btn.setAttribute('aria-pressed', String(isActive));
    btn.querySelector('.barrier-indicator')?.classList.toggle('hidden', !isActive);
  });
}

// ── Renderizado de la UI ──────────────────────────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      <div>
        <h2 class="text-xl font-semibold text-carbon">Defensas del Cuerpo</h2>
        <p class="text-sm text-muted mt-1">
          Activa las barreras del sistema inmune en el orden correcto para detener la invasión de patógenos.
          <strong>Las barreras deben activarse de la primaria a la terciaria</strong>.
        </p>
      </div>

      <!-- Grid principal -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Canvas del juego -->
        <div class="lg:col-span-2 bg-white rounded-xl border border-border shadow-card overflow-hidden">
          <div class="px-4 py-3 border-b border-border flex items-center justify-between">
            <span class="text-xs font-semibold text-carbon-lt">Campo de batalla inmune</span>
            <div class="flex items-center gap-3 text-xs font-mono">
              <span>⏱️ <span id="game-timer" aria-live="polite">${GAME_CONFIG.GAME_DURATION}s</span></span>
              <span>⭐ <span id="game-score" aria-live="polite">0</span></span>
              <span>🦠 <span id="game-reached" aria-live="polite">0/5</span></span>
            </div>
          </div>

          <canvas
            id="canvas-defensas"
            width="${GAME_CONFIG.CANVAS_W}"
            height="${GAME_CONFIG.CANVAS_H}"
            class="w-full h-auto"
            aria-label="Campo de batalla del sistema inmune. Patógenos (virus y bacterias) se mueven hacia el centro. Activa las barreras para detenerlos."
            role="img"
          ></canvas>

          <!-- Botón de inicio -->
          <div id="btn-start-game" class="px-4 py-3 border-t border-border">
            <button
              onclick="document.dispatchEvent(new CustomEvent('defensas:start'))"
              class="w-full py-2.5 bg-carbon text-cream rounded-xl text-sm font-semibold
                     hover:bg-carbon-lt transition-colors focus:outline-none focus:ring-2 focus:ring-slate-acc"
              aria-label="Iniciar el mini-juego de defensas del cuerpo"
            >
              ▶ Iniciar defensa inmune
            </button>
          </div>

          <!-- Controles del juego (ocultos hasta iniciar) -->
          <div id="game-controls" class="hidden px-4 pb-3 border-t border-border">
            <div class="flex gap-2 mt-3">
              <button id="btn-pause-game"
                class="flex-1 py-2 border border-border rounded-lg text-xs font-medium text-muted hover:text-carbon transition-colors"
                aria-label="Pausar el juego">
                ⏸ Pausar
              </button>
              <button id="btn-stop-game"
                class="flex-1 py-2 border border-border rounded-lg text-xs font-medium text-muted hover:text-danger transition-colors"
                aria-label="Terminar el juego">
                ⏹ Terminar
              </button>
            </div>
          </div>

          <!-- Resultado -->
          <div id="game-result" class="hidden px-4 py-2 border-t border-border"></div>
        </div>

        <!-- Panel de barreras -->
        <div class="space-y-3">
          <div class="bg-white rounded-xl border border-border shadow-card p-4">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide mb-3">
              Barreras del Sistema Inmune
            </p>
            <div class="space-y-3">
              ${BARRIERS.map(b => `
                <div class="rounded-xl border-2 border-border p-3" style="border-color:#E5E7EB" id="barrier-card-${b.id}">
                  <div class="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p class="text-xs font-semibold" style="color:${b.color}">${b.label}</p>
                      <p class="text-xs text-muted mt-0.5">${b.sublabel}</p>
                    </div>
                    <button
                      class="barrier-activate-btn shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold
                             border transition-all focus:outline-none focus:ring-2"
                      style="border-color:${b.color};color:${b.color}"
                      data-barrier="${b.id}"
                      aria-pressed="false"
                      aria-label="Activar ${b.label}"
                    >
                      <span class="barrier-indicator hidden mr-1">✓</span>
                      Nivel ${b.level}
                    </button>
                  </div>
                  <p class="text-xs text-muted leading-relaxed">${b.description}</p>
                  <div class="mt-2 h-1 bg-panel rounded-full overflow-hidden">
                    <div class="h-full rounded-full" style="width:${b.effectiveness*100}%;background:${b.color};opacity:0.6"></div>
                  </div>
                  <p class="text-xs text-muted mt-1">Efectividad: ${Math.round(b.effectiveness*100)}%</p>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Errores en tiempo real -->
          <div class="bg-white rounded-xl border border-border shadow-card p-4">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide mb-2">Estado</p>
            <div class="flex justify-between text-sm">
              <span class="text-muted">Patógenos eliminados</span>
              <span id="game-score-2" class="font-semibold text-sage-dk">—</span>
            </div>
            <div class="flex justify-between text-sm mt-1">
              <span class="text-muted">Errores de orden</span>
              <span id="game-errors" class="font-semibold text-danger">0</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Diagrama informativo: ciclo menstrual -->
      <div class="bg-white rounded-xl border border-border shadow-card p-5">
        <h3 class="text-sm font-semibold text-carbon mb-1">Salud Reproductiva: Ciclo Menstrual</h3>
        <p class="text-xs text-muted mb-4 leading-relaxed">
          El ciclo menstrual tiene una duración promedio de 28 días y está regulado por
          hormonas como FSH, LH, estrógeno y progesterona.
        </p>
        <!-- Canvas ciclo -->
        <canvas id="canvas-ciclo" width="560" height="120"
          class="w-full h-auto rounded-lg bg-panel"
          aria-label="Gráfico del ciclo menstrual con sus 4 fases: menstruación, folicular, ovulación y lútea"
          role="img"></canvas>

        <!-- Tabla ITS -->
        <details class="mt-4">
          <summary class="cursor-pointer text-xs font-semibold text-carbon list-none select-none flex items-center gap-2">
            <svg class="w-3.5 h-3.5 text-slate-acc" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            Prevención de Infecciones de Transmisión Sexual (ITS) — Tabla informativa
          </summary>
          <div class="mt-3 overflow-x-auto">
            <table class="data-table text-xs" aria-label="Tabla de ITS: agente causal, prevención y tratamiento">
              <thead>
                <tr>
                  <th>ITS</th>
                  <th>Agente causal</th>
                  <th>Prevención</th>
                  <th>Fuente</th>
                </tr>
              </thead>
              <tbody>
                ${[
                  ['VIH/SIDA', 'Virus (HIV-1/HIV-2)', 'Condón, no compartir jeringas, TAR', 'OMS 2021 / MINSAL Chile'],
                  ['VPH (Papilomavirus)', 'Virus (HPV)', 'Vacuna (9-14 años), condón', 'OMS 2021'],
                  ['Gonorrea', 'Bacteria (N. gonorrhoeae)', 'Condón, diagnóstico temprano', 'OMS 2021'],
                  ['Sífilis', 'Bacteria (T. pallidum)', 'Condón, tratamiento con penicilina', 'OMS 2021'],
                  ['Herpes genital', 'Virus (HSV-2)', 'Condón (reduce riesgo), antivirales', 'OMS 2021'],
                  ['Clamidia', 'Bacteria (C. trachomatis)', 'Condón, antibióticos (azitromicina)', 'OMS 2021'],
                ].map(([its, agente, prev, fuente]) => `
                  <tr>
                    <td class="font-medium">${its}</td>
                    <td>${agente}</td>
                    <td>${prev}</td>
                    <td class="text-muted">${fuente}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <p class="text-xs text-muted mt-2 leading-relaxed">
              <strong>Nota pedagógica:</strong> Esta información es de carácter estrictamente científico y preventivo,
              basada en guías de la OMS y del MINSAL de Chile. La educación sexual integral reduce el riesgo
              de ITS y promueve el autocuidado responsable.
            </p>
          </div>
        </details>
      </div>
    </div>
  `;
}

// ── Dibujar ciclo menstrual ───────────────────────────────
function drawMenstrualCycle(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#F9FAFB';
  ctx.fillRect(0, 0, W, H);

  const phases = [
    { label: 'Menstruación', days: '1-5', color: '#EF4444', width: 0.18 },
    { label: 'Fase Folicular', days: '6-13', color: '#64748B', width: 0.29 },
    { label: 'Ovulación', days: '14', color: '#D97706', width: 0.07 },
    { label: 'Fase Lútea', days: '15-28', color: '#8FBC8F', width: 0.46 },
  ];

  let x = 16;
  const barH = 28;
  const barY = H * 0.35;
  const totalW = W - 32;

  phases.forEach(ph => {
    const phW = totalW * ph.width;
    ctx.fillStyle = ph.color;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.roundRect?.(x, barY, phW, barH, 3) ?? ctx.rect(x, barY, phW, barH);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Etiqueta
    ctx.fillStyle = '#374151';
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ph.label, x + phW / 2, barY - 6);
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '8px Inter, sans-serif';
    ctx.fillText(`Días ${ph.days}`, x + phW / 2, barY + barH + 14);
    x += phW;
  });

  // Curva de estrógeno (simplificada)
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 2;
  ctx.setLineDash([]);
  ctx.beginPath();
  const points = [0, 0.1, 0.3, 0.6, 1.0, 0.7, 0.8, 0.6, 0.3, 0.2, 0.15, 0.1];
  points.forEach((yPct, i) => {
    const px = 16 + (totalW / (points.length - 1)) * i;
    const py = barY + barH + 25 - yPct * 22;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.stroke();

  // Leyenda curva
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W - 130, H - 10); ctx.lineTo(W - 110, H - 10); ctx.stroke();
  ctx.fillStyle = '#F472B6';
  ctx.font = '8px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Estrógeno (aprox.)', W - 108, H - 7);
}

// ── Listeners ─────────────────────────────────────────────
function bindEvents() {
  document.addEventListener('defensas:start', startGame);

  // Botones de barreras
  document.querySelectorAll('.barrier-activate-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleBarrier(btn.dataset.barrier));
    btn.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleBarrier(btn.dataset.barrier); }
    });
  });

  // Pausar
  document.getElementById('btn-pause-game')?.addEventListener('click', () => {
    dc.paused = !dc.paused;
    const btn = document.getElementById('btn-pause-game');
    if (btn) btn.textContent = dc.paused ? '▶ Reanudar' : '⏸ Pausar';
  });

  // Parar
  document.getElementById('btn-stop-game')?.addEventListener('click', () => endGame(false));
}

// ── Init ─────────────────────────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || dc.mounted) return;
  renderUI(viewEl);
  dc.mounted = true;

  dc.canvas = document.getElementById('canvas-defensas');
  if (dc.canvas) {
    dc.ctx = dc.canvas.getContext('2d');
    // Dibujar estado inicial
    gameLoop();
  }

  // Dibujar ciclo menstrual
  drawMenstrualCycle(document.getElementById('canvas-ciclo'));

  bindEvents();
}

function destroy() {
  dc.running = false;
  dc.mounted = false;
  clearInterval(dc.timerInterval);
  clearInterval(dc.spawnTimer);
  if (dc.animFrame) { cancelAnimationFrame(dc.animFrame); dc.animFrame = null; }
}

document.addEventListener('init:defensas', e => {
  if (dc.mounted) return;
  init(e.detail);
});

document.addEventListener('hashchange', () => {
  if (dc.mounted && !window.location.hash.includes('defensas')) destroy();
});

export { init, destroy };
