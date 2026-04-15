/**
 * miniCharts.js — Motor de gráficos 2D usando Canvas API puro
 * Dibuja isotermas (Boyle), isobaras (Charles), isocoras (Gay-Lussac)
 * y gráficos de dispersión/barras para la bitácora.
 * Sin dependencias externas — manipulación directa del DOM Canvas.
 */

// ── Paleta de colores (minimalista NotebookLM) ─────────────
const COLORS = {
  axis:        '#E5E7EB',
  axisTick:    '#D1D5DB',
  text:        '#6B7280',
  textStrong:  '#374151',
  boyle:       '#64748B',   // azul pizarra — Boyle (isoterma)
  charles:     '#8FBC8F',   // verde salvia — Charles (isobara)
  gayLussac:   '#D97706',   // ámbar — Gay-Lussac (isocora)
  scatter:     '#64748B',
  bar:         '#94A3B8',
  current:     '#1F2937',   // punto actual
  grid:        '#F3F4F6',
};

// ── Utilidades ─────────────────────────────────────────────
/**
 * Mapea un valor del rango [inMin, inMax] a [outMin, outMax]
 */
function mapRange(value, inMin, inMax, outMin, outMax) {
  return ((value - inMin) / (inMax - inMin)) * (outMax - outMin) + outMin;
}

/**
 * Limpia el canvas con el fondo blanco.
 */
function clearCanvas(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
}

/**
 * Dibuja ejes X e Y con etiquetas mínimas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} margin - { top, right, bottom, left }
 * @param {number} w - ancho del canvas
 * @param {number} h - alto del canvas
 * @param {string} labelX
 * @param {string} labelY
 */
function drawAxes(ctx, margin, w, h, labelX = 'X', labelY = 'Y') {
  const plotW = w - margin.left - margin.right;
  const plotH = h - margin.top - margin.bottom;

  ctx.save();
  ctx.translate(margin.left, margin.top);

  // Fondo de la zona de gráfico
  ctx.fillStyle = '#FAFAFA';
  ctx.fillRect(0, 0, plotW, plotH);

  // Grid lines horizontales
  ctx.setLineDash([2, 3]);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = (plotH / 4) * i;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(plotW, y); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Ejes
  ctx.strokeStyle = COLORS.axis;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, plotH);   // eje Y
  ctx.lineTo(plotW, plotH);                   // eje X
  ctx.stroke();

  // Etiquetas de ejes
  ctx.fillStyle = COLORS.text;
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(labelX, plotW / 2, plotH + 14);

  ctx.save();
  ctx.translate(-14, plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(labelY, 0, 0);
  ctx.restore();

  ctx.restore();
}

// ══════════════════════════════════════════════════════════
//  GRÁFICO: Isoterma de Boyle (P vs V a T constante)
//  P * V = k  →  P = k / V
// ══════════════════════════════════════════════════════════
/**
 * @param {HTMLCanvasElement} canvas
 * @param {number} currentP - Presión actual (atm)
 * @param {number} currentV - Volumen actual (L)
 * @param {number} T        - Temperatura constante (K)
 * @param {number} n        - moles (default 1)
 */
export function drawBoyleChart(canvas, currentP, currentV, T = 300, n = 1) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const R = 0.0821; // L·atm / mol·K
  const k = n * R * T; // PV = nRT → k = nRT a T constante

  clearCanvas(ctx, w, h);
  const margin = { top: 14, right: 10, bottom: 22, left: 28 };
  const plotW = w - margin.left - margin.right;
  const plotH = h - margin.top - margin.bottom;

  drawAxes(ctx, margin, w, h, 'V (L)', 'P (atm)');

  // Rango de la curva
  const vMin = 1, vMax = 30;
  const pMax = k / vMin * 1.1;

  ctx.save();
  ctx.translate(margin.left, margin.top);

  // Curva de Boyle
  ctx.beginPath();
  ctx.strokeStyle = COLORS.boyle;
  ctx.lineWidth = 2;
  let first = true;
  for (let vi = vMin; vi <= vMax; vi += 0.2) {
    const pi = k / vi;
    if (pi > pMax) continue;
    const cx = mapRange(vi, vMin, vMax, 0, plotW);
    const cy = mapRange(pi, 0, pMax, plotH, 0);
    first ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    first = false;
  }
  ctx.stroke();

  // Punto actual
  const cpx = mapRange(currentV, vMin, vMax, 0, plotW);
  const cpy = mapRange(currentP, 0, pMax, plotH, 0);
  ctx.beginPath();
  ctx.arc(cpx, cpy, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.current;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Etiqueta del punto
  ctx.fillStyle = COLORS.textStrong;
  ctx.font = '9px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`P=${currentP.toFixed(2)}`, cpx + 6, cpy - 4);

  ctx.restore();

  // Título
  ctx.fillStyle = COLORS.boyle;
  ctx.font = '600 9px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Ley de Boyle  P·V = k', margin.left, 10);
}

// ══════════════════════════════════════════════════════════
//  GRÁFICO: Isobara de Charles (V vs T a P constante)
//  V / T = k  →  V = k · T
// ══════════════════════════════════════════════════════════
/**
 * @param {HTMLCanvasElement} canvas
 * @param {number} currentV
 * @param {number} currentT
 * @param {number} P  - Presión constante (atm)
 * @param {number} n
 */
export function drawCharlesChart(canvas, currentV, currentT, P = 1, n = 1) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const R = 0.0821;

  clearCanvas(ctx, w, h);
  const margin = { top: 14, right: 10, bottom: 22, left: 28 };
  const plotW = w - margin.left - margin.right;
  const plotH = h - margin.top - margin.bottom;

  drawAxes(ctx, margin, w, h, 'T (K)', 'V (L)');

  const tMin = 100, tMax = 600;
  const vMax = (n * R * tMax) / P * 1.1;

  ctx.save();
  ctx.translate(margin.left, margin.top);

  // Línea isobara (V = nRT/P — lineal)
  ctx.beginPath();
  ctx.strokeStyle = COLORS.charles;
  ctx.lineWidth = 2;
  const x1 = mapRange(tMin, tMin, tMax, 0, plotW);
  const y1 = mapRange((n * R * tMin) / P, 0, vMax, plotH, 0);
  const x2 = mapRange(tMax, tMin, tMax, 0, plotW);
  const y2 = mapRange((n * R * tMax) / P, 0, vMax, plotH, 0);
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.stroke();

  // Punto actual
  const cpx = mapRange(currentT, tMin, tMax, 0, plotW);
  const cpy = mapRange(currentV, 0, vMax, plotH, 0);
  ctx.beginPath();
  ctx.arc(cpx, cpy, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.current;
  ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.fillStyle = COLORS.textStrong;
  ctx.font = '9px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`V=${currentV.toFixed(1)}L`, cpx + 6, cpy - 4);

  ctx.restore();

  ctx.fillStyle = COLORS.charles;
  ctx.font = '600 9px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Ley de Charles  V/T = k', margin.left, 10);
}

// ══════════════════════════════════════════════════════════
//  GRÁFICO: Isocora de Gay-Lussac (P vs T a V constante)
//  P / T = k  →  P = k · T
// ══════════════════════════════════════════════════════════
/**
 * @param {HTMLCanvasElement} canvas
 * @param {number} currentP
 * @param {number} currentT
 * @param {number} V  - Volumen constante (L)
 * @param {number} n
 */
export function drawGayLussacChart(canvas, currentP, currentT, V = 22.4, n = 1) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const R = 0.0821;

  clearCanvas(ctx, w, h);
  const margin = { top: 14, right: 10, bottom: 22, left: 28 };
  const plotW = w - margin.left - margin.right;
  const plotH = h - margin.top - margin.bottom;

  drawAxes(ctx, margin, w, h, 'T (K)', 'P (atm)');

  const tMin = 100, tMax = 600;
  const pMax = (n * R * tMax) / V * 1.1;

  ctx.save();
  ctx.translate(margin.left, margin.top);

  ctx.beginPath();
  ctx.strokeStyle = COLORS.gayLussac;
  ctx.lineWidth = 2;
  const x1 = mapRange(tMin, tMin, tMax, 0, plotW);
  const y1 = mapRange((n * R * tMin) / V, 0, pMax, plotH, 0);
  const x2 = mapRange(tMax, tMin, tMax, 0, plotW);
  const y2 = mapRange((n * R * tMax) / V, 0, pMax, plotH, 0);
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.stroke();

  const cpx = mapRange(currentT, tMin, tMax, 0, plotW);
  const cpy = mapRange(currentP, 0, pMax, plotH, 0);
  ctx.beginPath();
  ctx.arc(cpx, cpy, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.current;
  ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.fillStyle = COLORS.textStrong;
  ctx.font = '9px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`P=${currentP.toFixed(2)}`, cpx + 6, cpy - 4);

  ctx.restore();

  ctx.fillStyle = COLORS.gayLussac;
  ctx.font = '600 9px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Gay-Lussac  P/T = k', margin.left, 10);
}

// ══════════════════════════════════════════════════════════
//  GRÁFICO DE DISPERSIÓN (Bitácora)
// ══════════════════════════════════════════════════════════
/**
 * Dibuja un gráfico de dispersión a partir de un array de puntos {x, y}.
 * @param {HTMLCanvasElement} canvas
 * @param {Array<{x:number, y:number}>} points
 * @param {string} labelX
 * @param {string} labelY
 * @param {string} title
 */
export function drawScatterChart(canvas, points, labelX = 'X', labelY = 'Y', title = '') {
  if (!points?.length) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  clearCanvas(ctx, w, h);
  const margin = { top: 20, right: 14, bottom: 28, left: 34 };
  const plotW = w - margin.left - margin.right;
  const plotH = h - margin.top - margin.bottom;

  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  const xMin = Math.min(...xs), xMax = Math.max(...xs) || 1;
  const yMin = Math.min(...ys), yMax = Math.max(...ys) || 1;
  const xPad = (xMax - xMin) * 0.1 || 1;
  const yPad = (yMax - yMin) * 0.1 || 1;

  drawAxes(ctx, margin, w, h, labelX, labelY);

  ctx.save();
  ctx.translate(margin.left, margin.top);

  points.forEach(({ x, y }) => {
    const cx = mapRange(x, xMin - xPad, xMax + xPad, 0, plotW);
    const cy = mapRange(y, yMin - yPad, yMax + yPad, plotH, 0);
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.scatter;
    ctx.fill();
  });

  ctx.restore();

  if (title) {
    ctx.fillStyle = COLORS.textStrong;
    ctx.font = '600 9px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, margin.left, 12);
  }
}

// ══════════════════════════════════════════════════════════
//  GRÁFICO DE BARRAS (Bitácora)
// ══════════════════════════════════════════════════════════
/**
 * @param {HTMLCanvasElement} canvas
 * @param {Array<{label:string, value:number}>} data
 * @param {string} title
 */
export function drawBarChart(canvas, data, title = '') {
  if (!data?.length) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;

  clearCanvas(ctx, w, h);
  const margin = { top: 20, right: 10, bottom: 32, left: 34 };
  const plotW = w - margin.left - margin.right;
  const plotH = h - margin.top - margin.bottom;

  const values = data.map(d => d.value);
  const maxVal = Math.max(...values) * 1.1 || 1;

  drawAxes(ctx, margin, w, h, '', 'Valor');

  ctx.save();
  ctx.translate(margin.left, margin.top);

  const barW = (plotW / data.length) * 0.6;
  const gap  = plotW / data.length;

  data.forEach(({ label, value }, i) => {
    const bh = mapRange(value, 0, maxVal, 0, plotH);
    const bx = gap * i + (gap - barW) / 2;
    const by = plotH - bh;

    ctx.fillStyle = COLORS.bar;
    ctx.beginPath();
    ctx.roundRect?.(bx, by, barW, bh, [3, 3, 0, 0]) ?? ctx.rect(bx, by, barW, bh);
    ctx.fill();

    // Etiqueta eje X
    ctx.fillStyle = COLORS.text;
    ctx.font = '9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label.slice(0, 8), bx + barW / 2, plotH + 12);

    // Valor encima de la barra
    ctx.fillStyle = COLORS.textStrong;
    ctx.fillText(value.toFixed(1), bx + barW / 2, by - 3);
  });

  ctx.restore();

  if (title) {
    ctx.fillStyle = COLORS.textStrong;
    ctx.font = '600 9px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, margin.left, 12);
  }
}

export default { drawBoyleChart, drawCharlesChart, drawGayLussacChart, drawScatterChart, drawBarChart };
