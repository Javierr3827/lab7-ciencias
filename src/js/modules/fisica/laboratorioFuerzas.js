/**
 * laboratorioFuerzas.js — Laboratorio de Fuerzas Vectoriales
 * ─────────────────────────────────────────────────────────────
 * Entorno 2D en Canvas para:
 *   • Aplicar vectores de fuerza sobre un bloque
 *   • Calcular fuerza neta y aceleración: F = m·a  (Segunda Ley de Newton)
 *   • Simular fuerza de roce:  f_r = μ · N = μ · m · g
 *   • Visualizar resorte con Ley de Hooke:  F = -k · x
 *
 * Referencias:
 *   - Hewitt, P. G. (2007). Física conceptual. Pearson.
 *   - Segunda Ley de Newton: F_neta = m · a → a = F_neta / m
 *   - Ley de Hooke: F = -k · x (x: elongación, k: constante del resorte)
 */

import state from '../../state.js';

// ── Constantes físicas ─────────────────────────────────────
const G = 9.8;       // m/s² — aceleración gravitacional

// ── Estado del simulador ───────────────────────────────────
const lf = {
  canvas: null,
  ctx: null,
  animFrame: null,
  mounted: false,

  // Parámetros físicos
  masa: 5,          // kg
  mu: 0.3,          // coeficiente de roce dinámico (adimensional)
  springK: 50,      // N/m — constante del resorte
  springX: 0,       // m  — elongación/compresión del resorte
  springDragging: false,

  // Vectores aplicados (fuerzas externas)
  forces: [],       // [{ fx, fy, id, dragging, color }]
  nextForceId: 1,

  // Estado de la física calculada
  fNeta: 0,         // N (horizontal)
  aceleracion: 0,   // m/s²
  fRoce: 0,         // N
  fNormal: 0,       // N
  fPeso: 0,         // N

  // Posición del bloque en el canvas
  block: { x: 0, y: 0, w: 60, h: 40 },

  // Inicio del drag
  dragStartX: 0,
  dragForce: null,
  springAnchorX: 0,
};

// ── Paleta de colores para vectores ───────────────────────
const VECTOR_COLORS = ['#64748B', '#8FBC8F', '#D97706', '#DC2626', '#7C3AED'];

// ── Cálculo de fuerzas ─────────────────────────────────────
function calcFuerzas() {
  lf.fPeso   = lf.masa * G;            // N (hacia abajo)
  lf.fNormal = lf.fPeso;               // en superficie horizontal plana, N = P

  // Suma de fuerzas horizontales externas
  const fExtHor = lf.forces.reduce((s, f) => s + f.fx, 0);

  // Fuerza de roce (se opone al movimiento, solo actúa si hay fuerza horizontal)
  lf.fRoce = lf.mu * lf.fNormal;      // siempre positiva

  // Fuerza neta horizontal (el roce se opone a la fuerza externa)
  if (Math.abs(fExtHor) > lf.fRoce) {
    lf.fNeta = fExtHor - Math.sign(fExtHor) * lf.fRoce;
  } else {
    lf.fNeta = 0; // el roce equilibra la fuerza → objeto en reposo
  }

  // Segunda Ley de Newton: a = F_neta / m
  lf.aceleracion = lf.masa > 0 ? lf.fNeta / lf.masa : 0;

  // Fuerza del resorte: F = -k · x (restauradora)
  lf.springForce = -lf.springK * lf.springX;
}

// ── Funciones de dibujo (Canvas 2D) ──────────────────────
function drawScene() {
  if (!lf.ctx || !lf.canvas) return;
  const ctx = lf.ctx;
  const W = lf.canvas.width;
  const H = lf.canvas.height;

  ctx.clearRect(0, 0, W, H);

  // Fondo
  ctx.fillStyle = '#F9FAFB';
  ctx.fillRect(0, 0, W, H);

  // Superficie (suelo)
  const groundY = H * 0.65;
  ctx.fillStyle = '#F3F4F6';
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();

  // Textura del suelo (rayado diagonal)
  ctx.save();
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < W + H; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, groundY);
    ctx.lineTo(i - H, groundY + H);
    ctx.stroke();
  }
  ctx.restore();

  // Bloque centrado sobre el suelo
  const blockW = lf.block.w;
  const blockH = lf.block.h;
  const blockX = W / 2 - blockW / 2;
  const blockY = groundY - blockH;
  lf.block.x = blockX;
  lf.block.y = blockY;

  // Dibujar resorte (izquierda)
  drawSpring(ctx, 0, blockY + blockH / 2, blockX, blockY + blockH / 2);

  // Bloque
  ctx.fillStyle = '#374151';
  ctx.beginPath();
  ctx.roundRect?.(blockX, blockY, blockW, blockH, 4) ?? ctx.rect(blockX, blockY, blockW, blockH);
  ctx.fill();

  // Letra "m" en el bloque
  ctx.fillStyle = '#F9FAFB';
  ctx.font = `bold 13px Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`m=${lf.masa}kg`, blockX + blockW / 2, blockY + blockH / 2);

  // Vectores de fuerza
  lf.forces.forEach(force => drawVector(ctx, force, blockX, blockY, blockW, blockH));

  // Fuerza Peso (hacia abajo — flecha gris)
  if (lf.fPeso > 0) {
    drawArrow(ctx, blockX + blockW / 2, blockY + blockH, blockX + blockW / 2,
      blockY + blockH + Math.min(60, lf.fPeso * 2),
      '#94A3B8', 1, `P=${lf.fPeso.toFixed(1)}N`);
  }

  // Fuerza Normal (hacia arriba — flecha verde)
  drawArrow(ctx, blockX + blockW / 2, blockY, blockX + blockW / 2,
    blockY - Math.min(60, lf.fNormal * 2),
    '#8FBC8F', 1, `N=${lf.fNormal.toFixed(1)}N`);

  // Fuerza de roce (horizontal, opuesta a la resultante)
  if (lf.fRoce > 0 && lf.forces.length > 0) {
    const roceDir = -Math.sign(lf.forces.reduce((s, f) => s + f.fx, 0));
    const roceLen = Math.min(50, lf.fRoce * 3);
    drawArrow(ctx,
      roceDir > 0 ? blockX + blockW : blockX,
      blockY + blockH / 2,
      (roceDir > 0 ? blockX + blockW : blockX) + roceDir * roceLen,
      blockY + blockH / 2,
      '#D97706', 1.5, `fr=${lf.fRoce.toFixed(1)}N`);
  }

  lf.springAnchorX = blockX;
}

/**
 * Dibuja un resorte helicoidal simplificado entre (x1,y1) y (x2,y2)
 */
function drawSpring(ctx, x1, y1, x2, y2) {
  const springLen = x2 - x1;
  const coils = 8;
  const amplitude = 10;

  ctx.save();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);

  for (let i = 0; i <= coils * 2; i++) {
    const t = i / (coils * 2);
    const px = x1 + springLen * t;
    const py = y1 + (i % 2 === 0 ? -amplitude : amplitude);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();

  // Pared izquierda
  ctx.fillStyle = '#E5E7EB';
  ctx.fillRect(0, y1 - 20, 8, 40);
  ctx.strokeStyle = '#D1D5DB';
  ctx.strokeRect(0, y1 - 20, 8, 40);

  // Etiqueta fuerza resorte
  const springForce = (-lf.springK * lf.springX).toFixed(1);
  ctx.fillStyle = '#64748B';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`F_r=${springForce}N`, x1 + springLen * 0.4, y1 - 16);
}

/**
 * Dibuja un vector (flecha) de fuerza aplicada sobre el bloque.
 */
function drawVector(ctx, force, bx, by, bw, bh) {
  const scale = 2.5; // px por Newton
  const ox = bx + bw / 2;
  const oy = by + bh / 2;
  const ex = ox + force.fx * scale;
  const ey = oy - force.fy * scale; // y invertido en canvas

  drawArrow(ctx, ox, oy, ex, ey, force.color, 2, `F${force.id}=${Math.hypot(force.fx, force.fy).toFixed(1)}N`);
}

/**
 * Dibuja una flecha con punta y etiqueta.
 */
function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 1.5, label = '') {
  const headLen = 10;
  const angle   = Math.atan2(y2 - y1, x2 - x1);
  const len     = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle   = color;
  ctx.lineWidth   = lineWidth;

  // Cuerpo
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Punta
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angle - 0.4), y2 - headLen * Math.sin(angle - 0.4));
  ctx.lineTo(x2 - headLen * Math.cos(angle + 0.4), y2 - headLen * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();

  // Etiqueta
  if (label) {
    ctx.fillStyle = color;
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2 - 6;
    ctx.fillText(label, midX, midY);
  }
  ctx.restore();
}

// ── Loop de renderizado ───────────────────────────────────
function renderLoop() {
  if (!lf.mounted) return;
  calcFuerzas();
  drawScene();
  updatePhysicsPanel();
  lf.animFrame = requestAnimationFrame(renderLoop);
}

function updatePhysicsPanel() {
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  set('lf-fneta',    `${lf.fNeta.toFixed(2)} N`);
  set('lf-acel',     `${lf.aceleracion.toFixed(2)} m/s²`);
  set('lf-froce',    `${lf.fRoce.toFixed(2)} N`);
  set('lf-fnormal',  `${lf.fNormal.toFixed(2)} N`);
  set('lf-fpeso',    `${lf.fPeso.toFixed(2)} N`);
  set('lf-spring',   `${lf.springForce?.toFixed(2) ?? '0.00'} N`);
}

// ── UI del módulo ─────────────────────────────────────────
function renderUI(container) {
  container.innerHTML = `
    <div class="max-w-5xl mx-auto space-y-6">

      <div>
        <h2 class="text-xl font-semibold text-carbon">Laboratorio de Fuerzas</h2>
        <p class="text-sm text-muted mt-1">
          Aplica vectores sobre el bloque y observa cómo se calcula la fuerza neta y la aceleración.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Canvas principal -->
        <div class="lg:col-span-2 bg-white rounded-xl border border-border shadow-card overflow-hidden">
          <div class="px-4 py-3 border-b border-border flex items-center justify-between">
            <span class="text-xs font-semibold text-carbon-lt">Plano de fuerzas</span>
            <span class="text-xs text-muted">Resorte anclado a la pared izquierda</span>
          </div>
          <canvas
            id="canvas-fuerzas"
            width="560"
            height="300"
            class="w-full h-auto cursor-crosshair"
            aria-label="Plano 2D con un bloque sobre una superficie. Muestra vectores de fuerza, resorte, peso, normal y roce."
            role="img"
          ></canvas>
          <!-- Controles del resorte -->
          <div class="px-4 pb-3 pt-2 border-t border-border space-y-1">
            <div class="flex items-center justify-between">
              <label for="slider-spring-x" class="text-xs font-medium text-carbon">
                Elongación del resorte (x)
              </label>
              <span id="val-spring-x" class="font-mono text-xs text-slate-acc">0.0 m</span>
            </div>
            <input type="range" id="slider-spring-x"
              min="-2" max="2" step="0.05" value="0"
              aria-label="Elongación del resorte en metros. Negativo = compresión, positivo = extensión."
              class="w-full"
            />
            <p class="text-xs text-muted">Negativo = compresión · Positivo = extensión. $F = -k \\cdot x$</p>
          </div>
        </div>

        <!-- Panel de controles y resultados -->
        <div class="space-y-3">

          <!-- Parámetros -->
          <div class="bg-white rounded-xl border border-border shadow-card p-4 space-y-4">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide">Parámetros</p>

            <div class="space-y-1">
              <div class="flex justify-between">
                <label for="slider-masa" class="text-sm font-medium text-carbon">Masa (m)</label>
                <span id="val-masa" class="font-mono text-xs text-slate-acc">5 kg</span>
              </div>
              <input type="range" id="slider-masa" min="1" max="20" step="0.5" value="5"
                aria-label="Masa del bloque en kilogramos" class="w-full"/>
            </div>

            <div class="space-y-1">
              <div class="flex justify-between">
                <label for="slider-mu" class="text-sm font-medium text-carbon">Coef. roce (μ)</label>
                <span id="val-mu" class="font-mono text-xs text-slate-acc">0.30</span>
              </div>
              <input type="range" id="slider-mu" min="0" max="1" step="0.01" value="0.3"
                aria-label="Coeficiente de roce dinámico adimensional entre 0 y 1" class="w-full"/>
            </div>

            <div class="space-y-1">
              <div class="flex justify-between">
                <label for="slider-spring-k" class="text-sm font-medium text-carbon">Constante resorte (k)</label>
                <span id="val-spring-k" class="font-mono text-xs text-slate-acc">50 N/m</span>
              </div>
              <input type="range" id="slider-spring-k" min="10" max="200" step="5" value="50"
                aria-label="Constante del resorte en Newtons por metro" class="w-full"/>
            </div>
          </div>

          <!-- Agregar vectores -->
          <div class="bg-white rounded-xl border border-border shadow-card p-4 space-y-3">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide">Agregar fuerza</p>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label for="input-fx" class="text-xs text-muted">Fx (N) horizontal</label>
                <input type="number" id="input-fx" value="10" step="1"
                  class="w-full mt-1 px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-acc bg-panel"
                  aria-label="Componente horizontal de la fuerza en Newtons. Positivo hacia la derecha."
                  placeholder="Fx (N)"
                />
              </div>
              <div>
                <label for="input-fy" class="text-xs text-muted">Fy (N) vertical</label>
                <input type="number" id="input-fy" value="0" step="1"
                  class="w-full mt-1 px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-acc bg-panel"
                  aria-label="Componente vertical de la fuerza en Newtons. Positivo hacia arriba."
                  placeholder="Fy (N)"
                />
              </div>
            </div>
            <button id="btn-add-force"
              class="w-full py-2 bg-carbon text-cream rounded-lg text-xs font-semibold
                     hover:bg-carbon-lt transition-colors focus:outline-none focus:ring-2 focus:ring-slate-acc"
              aria-label="Agregar el vector de fuerza al diagrama"
            >
              + Agregar vector
            </button>
            <!-- Lista de fuerzas activas -->
            <div id="force-list" class="space-y-1"></div>
            <button id="btn-clear-forces" class="w-full py-1.5 border border-border rounded-lg text-xs text-muted hover:text-carbon hover:border-slate-lt transition-colors">
              Quitar todos los vectores
            </button>
          </div>

          <!-- Resultados -->
          <div class="bg-white rounded-xl border border-border shadow-card p-4 space-y-2">
            <p class="text-xs font-semibold text-carbon-lt uppercase tracking-wide mb-1">Resultados</p>
            <div class="formula-block text-xs mb-2">$F_{neta} = m \\cdot a$</div>
            ${[
              ['lf-fpeso',   'Fuerza Peso (P)',     'text-muted'],
              ['lf-fnormal', 'Normal (N)',           'text-sage-dk'],
              ['lf-froce',   'Roce dinámico (f_r)', 'text-amber'],
              ['lf-fneta',   'Fuerza Neta',         'text-slate-acc font-semibold'],
              ['lf-acel',    'Aceleración (a)',     'text-carbon font-bold'],
              ['lf-spring',  'Fuerza Resorte',      'text-muted'],
            ].map(([id, lbl, cls]) => `
              <div class="flex items-center justify-between py-0.5">
                <span class="text-xs text-muted">${lbl}</span>
                <span id="${id}" class="font-mono text-xs ${cls}">—</span>
              </div>
            `).join('')}
            <button id="btn-record-force"
              class="w-full mt-2 py-2 border border-border rounded-lg text-xs font-medium text-carbon-lt
                     hover:bg-panel transition-colors"
              aria-label="Registrar datos de fuerza en la tabla"
            >
              + Registrar en bitácora
            </button>
          </div>
        </div>
      </div>

      <!-- Tabla de experimentos -->
      <div class="bg-white rounded-xl border border-border shadow-card">
        <div class="px-4 py-3 border-b border-border">
          <span class="text-sm font-semibold text-carbon">Datos registrados</span>
        </div>
        <div class="overflow-x-auto">
          <table class="data-table" aria-label="Tabla de datos del laboratorio de fuerzas">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">m (kg)</th>
                <th scope="col">μ</th>
                <th scope="col">ΣFx (N)</th>
                <th scope="col">Roce (N)</th>
                <th scope="col">F_neta (N)</th>
                <th scope="col">a (m/s²)</th>
              </tr>
            </thead>
            <tbody id="force-table-body">
              <tr><td colspan="7" class="py-4 text-xs text-muted text-center">Sin datos registrados</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Ley de Hooke explicación -->
      <details class="bg-white rounded-xl border border-border shadow-card">
        <summary class="px-4 py-3 cursor-pointer text-sm font-medium text-carbon list-none select-none flex items-center gap-2">
          <svg class="w-4 h-4 text-amber" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
          </svg>
          Ley de Hooke y Segunda Ley de Newton
        </summary>
        <div class="px-4 pb-4 border-t border-border text-sm text-carbon-lt leading-relaxed space-y-2">
          <p class="pt-3">La <strong>Ley de Hooke</strong> establece que la fuerza restauradora de un resorte
          es proporcional a su deformación: $F = -k \cdot x$, donde el signo negativo indica que la fuerza
          se opone a la deformación (busca restaurar la posición de equilibrio).</p>
          <p>La <strong>Segunda Ley de Newton</strong> relaciona la fuerza neta sobre un objeto con
          la aceleración que adquiere: $F_{neta} = m \cdot a$. Si la fuerza de roce supera la fuerza
          aplicada, el objeto permanece en reposo (equilibrio estático).</p>
          <p>El <strong>coeficiente de roce dinámico μ</strong> describe cuánto se opone la superficie
          al movimiento: $f_r = \mu \cdot N$, donde N es la fuerza normal.</p>
        </div>
      </details>
    </div>
  `;
}

// ── Listeners ─────────────────────────────────────────────
function bindEvents() {
  // Masa
  document.getElementById('slider-masa')?.addEventListener('input', e => {
    lf.masa = parseFloat(e.target.value);
    document.getElementById('val-masa').textContent = `${lf.masa} kg`;
  });

  // Mu
  document.getElementById('slider-mu')?.addEventListener('input', e => {
    lf.mu = parseFloat(e.target.value);
    document.getElementById('val-mu').textContent = lf.mu.toFixed(2);
  });

  // K del resorte
  document.getElementById('slider-spring-k')?.addEventListener('input', e => {
    lf.springK = parseFloat(e.target.value);
    document.getElementById('val-spring-k').textContent = `${lf.springK} N/m`;
  });

  // X del resorte
  document.getElementById('slider-spring-x')?.addEventListener('input', e => {
    lf.springX = parseFloat(e.target.value);
    document.getElementById('val-spring-x').textContent = `${lf.springX.toFixed(2)} m`;
  });

  // Agregar vector
  document.getElementById('btn-add-force')?.addEventListener('click', addForce);

  // Quitar vectores
  document.getElementById('btn-clear-forces')?.addEventListener('click', clearForces);

  // Registrar datos
  document.getElementById('btn-record-force')?.addEventListener('click', recordForceData);
}

let forceRowCount = 0;

function addForce() {
  const fx = parseFloat(document.getElementById('input-fx')?.value ?? '0') || 0;
  const fy = parseFloat(document.getElementById('input-fy')?.value ?? '0') || 0;
  if (fx === 0 && fy === 0) return;

  const force = {
    id: lf.nextForceId++,
    fx, fy,
    color: VECTOR_COLORS[(lf.forces.length) % VECTOR_COLORS.length],
  };
  lf.forces.push(force);
  renderForceList();
}

function removeForce(id) {
  lf.forces = lf.forces.filter(f => f.id !== id);
  renderForceList();
}

function clearForces() {
  lf.forces = [];
  renderForceList();
}

function renderForceList() {
  const el = document.getElementById('force-list');
  if (!el) return;
  if (!lf.forces.length) { el.innerHTML = ''; return; }
  el.innerHTML = lf.forces.map(f => `
    <div class="flex items-center justify-between text-xs bg-panel px-2 py-1 rounded">
      <span style="color:${f.color}" class="font-semibold">F${f.id}</span>
      <span class="text-muted">Fx=${f.fx}N · Fy=${f.fy}N</span>
      <button onclick="removeForce_${f.id}()" data-force-id="${f.id}"
        class="remove-force-btn ml-1 text-muted hover:text-danger transition-colors"
        aria-label="Eliminar fuerza ${f.id}">✕</button>
    </div>
  `).join('');

  // Bind remove buttons
  el.querySelectorAll('.remove-force-btn').forEach(btn => {
    btn.addEventListener('click', () => removeForce(parseInt(btn.dataset.forceId)));
  });
}

function recordForceData() {
  const sumFx = lf.forces.reduce((s, f) => s + f.fx, 0);
  state.addDataPoint('fuerzas', {
    m: lf.masa,
    mu: lf.mu,
    sumFx,
    froce: lf.fRoce,
    fneta: lf.fNeta,
    a: lf.aceleracion,
  });

  forceRowCount++;
  const tbody = document.getElementById('force-table-body');
  if (!tbody) return;
  const emptyRow = tbody.querySelector('td[colspan]');
  if (emptyRow) emptyRow.closest('tr').remove();

  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td class="text-muted text-center">${forceRowCount}</td>
    <td class="font-mono text-center">${lf.masa}</td>
    <td class="font-mono text-center">${lf.mu.toFixed(2)}</td>
    <td class="font-mono text-center">${sumFx.toFixed(1)}</td>
    <td class="font-mono text-center text-amber">${lf.fRoce.toFixed(2)}</td>
    <td class="font-mono text-center text-slate-acc">${lf.fNeta.toFixed(2)}</td>
    <td class="font-mono text-center font-semibold">${lf.aceleracion.toFixed(2)}</td>
  `;
  tbody.appendChild(tr);
  state.completeExperiment('fuerzas');
}

// ── Init ─────────────────────────────────────────────────
function init(detail) {
  const viewEl = document.getElementById(detail.viewId);
  if (!viewEl || lf.mounted) return;

  renderUI(viewEl);
  lf.mounted = true;

  lf.canvas = document.getElementById('canvas-fuerzas');
  if (lf.canvas) lf.ctx = lf.canvas.getContext('2d');

  bindEvents();
  renderLoop();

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
  if (lf.animFrame) { cancelAnimationFrame(lf.animFrame); lf.animFrame = null; }
  lf.mounted = false;
}

document.addEventListener('init:fuerzas', e => {
  if (lf.mounted) { if (!lf.animFrame) renderLoop(); return; }
  init(e.detail);
});

document.addEventListener('hashchange', () => {
  if (lf.mounted && !window.location.hash.includes('fuerzas')) destroy();
});

export { init, destroy };
