/* ================================================================
   FOURIER · Buscar ciclos en una serie de datos
   © 2026 Mario D. González Ronda, Abantos Lab. Licencia MIT.

   Basado en el motor de MATLAB de «Patrones de comportamiento cíclico
   en el mercado mundial de GNL», trabajo de fin de grado, 2015.

   Sin dependencias. En el navegador y en Node queda en globalThis.Fourier.
   ================================================================ */
(() => {
'use strict';
const media = x => x.reduce((a, b) => a + b, 0) / x.length;

/* Tendencia por mínimos cuadrados. grado 0: la media; 1: una recta; 2: una curva.
   Se usan polinomios ortogonales, que no pierden precisión con series largas. */
function tendencia(x, grado = 0) {
  const n = x.length, base = [], T = new Array(n).fill(0);
  for (let g = 0; g <= grado; g++) {
    const p = Array.from({ length: n }, (_, i) => (n > 1 ? 2 * i / (n - 1) - 1 : 0) ** g);
    for (const q of base) { let a = 0, b = 0; for (let i = 0; i < n; i++) { a += p[i] * q[i]; b += q[i] * q[i]; } for (let i = 0; i < n; i++) p[i] -= a / b * q[i]; }
    let a = 0, b = 0; for (let i = 0; i < n; i++) { a += x[i] * p[i]; b += p[i] * p[i]; }
    if (b < 1e-12) break; base.push(p); for (let i = 0; i < n; i++) T[i] += a / b * p[i];
  }
  return T;
}

/* Test de Fisher: probabilidad de que un armónico destaque tanto si la serie fuera puro azar.
   g: parte de la varianza que explica el mayor. m: cuántos armónicos compiten. */
function fisher(g, m) {
  if (!(g > 0) || m < 2) return 1; if (g >= 1) return 0;
  if (m > 60) return -Math.expm1(-Math.exp(Math.log(m) + (m - 1) * Math.log1p(-g)));   // con muchos, la fórmula exacta pierde precisión
  let s = 0, c = 1; for (let j = 1; j <= m && j * g < 1; j++) { c *= (m - j + 1) / j; s += (j % 2 ? 1 : -1) * c * (1 - j * g) ** (m - 1); }
  return Math.min(1, Math.max(0, s));
}

/* Descompone la serie en ondas. El armónico k da k vueltas a lo largo de la serie. */
function analiza(x, { grado = 0 } = {}) {
  const n = x.length; if (n < 4 || !x.every(Number.isFinite)) throw new Error('Hacen falta al menos 4 números');
  const T = tendencia(x, grado), r = x.map((v, i) => v - T[i]), A = [], K = Math.floor(n / 2);
  const co = new Float64Array(n), se = new Float64Array(n); for (let i = 0; i < n; i++) { co[i] = Math.cos(2 * Math.PI * i / n); se[i] = Math.sin(2 * Math.PI * i / n); }
  let total = 0; for (const v of r) total += v * v / n;
  const escala = Math.max(...x.map(Math.abs)), nada = total <= (escala * 1e-12) ** 2;
  for (let k = 1; k <= K; k++) {
    let a = 0, b = 0; for (let i = 0, j = 0; i < n; i++) { a += r[i] * co[j]; b += r[i] * se[j]; j += k; if (j >= n) j -= n; }
    const ultimo = 2 * k === n, f = ultimo ? 1 / n : 2 / n; a *= f; b *= ultimo ? 0 : f;
    const v = ultimo ? a * a : (a * a + b * b) / 2;
    A.push({ k, periodo: n / k, a, b, amplitud: Math.hypot(a, b), fase: Math.atan2(b, a), parte: nada ? 0 : v / total });
  }
  const compiten = n % 2 ? A : A.slice(0, -1), suma = compiten.reduce((s, h) => s + h.parte, 0), mayor = compiten.reduce((m, h) => (h.parte > m.parte ? h : m));
  return { n, tendencia: T, residuo: r, armonicos: A, mayor, p: suma > 0 ? fisher(mayor.parte / suma, compiten.length) : 1 };
}

/* Suma de ondas en el instante t, que puede caer entre dos datos */
const suma = (armonicos, n, t) => armonicos.reduce((s, h) => s + h.a * Math.cos(2 * Math.PI * h.k * t / n) + h.b * Math.sin(2 * Math.PI * h.k * t / n), 0);

/* Lee una columna pegada o un CSV: el último número de cada línea es el dato; lo de delante, su etiqueta */
function lee(texto) {
  const L = texto.replace(/^\uFEFF/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean), sep = L.some(l => l.includes('\t')) ? '\t' : L.some(l => l.includes(';')) ? ';' : null;
  const num = s => { s = s.trim().replace(/^"|"$/g, '').replace(/\s/g, ''); if (/^[-+]?\d{1,3}(\.\d{3})+,\d+$/.test(s)) s = s.replace(/\./g, ''); if (/^[-+]?\d*,\d+$/.test(s) || /^[-+]?\d+,\d+$/.test(s)) s = s.replace(',', '.'); return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : NaN; };
  const datos = [], etiquetas = []; let malas = 0;
  if (L.length === 1) { const v = L[0].split(sep || (/,\s/.test(L[0]) || !/\s/.test(L[0]) ? /,\s*/ : /\s+/)).map(num); if (v.length > 1 && v.every(Number.isFinite)) return { datos: v, etiquetas: v.map((_, i) => String(i + 1)), malas }; }
  const una = L.filter(l => Number.isFinite(num(l))).length >= L.length - 1;
  L.forEach((l, i) => { const c = una ? [l] : l.split(sep || (l.includes(',') ? ',' : /\s+/)), v = num(c.at(-1)); if (Number.isFinite(v)) { datos.push(v); etiquetas.push(c.length > 1 ? c[0].trim().replace(/^"|"$/g, '') : String(datos.length)); } else if (i > 0) malas++; });
  return { datos, etiquetas, malas };
}

globalThis.Fourier = { analiza, tendencia, fisher, suma, lee };
})();
