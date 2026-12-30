// node prueba.mjs: comprueba el motor con ondas conocidas, con azar y con el trabajo de 2015
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './fourier.js';
const { analiza, fisher, suma, lee, tendencia } = globalThis.Fourier, cerca = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} no es ${b}`);
// Una onda conocida se recupera entera
let x = Array.from({ length: 60 }, (_, i) => 5 + 3 * Math.cos(2 * Math.PI * 4 * i / 60 - 1)), r = analiza(x);
assert.equal(r.mayor.k, 4); cerca(r.mayor.amplitud, 3); cerca(r.mayor.fase, 1); cerca(r.mayor.parte, 1); cerca(r.mayor.periodo, 15); assert.ok(r.p < 1e-9);
// Con todas las ondas vuelve la serie original, par o impar, y las partes suman 1
let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, normal = () => Math.sqrt(-2 * Math.log(azar())) * Math.cos(2 * Math.PI * azar());
for (const n of [4, 5, 33, 34, 501]) for (const grado of [0, 1, 2]) { if (n < grado + 3) continue; x = Array.from({ length: n }, (_, i) => normal() + i * .1); r = analiza(x, { grado }); x.forEach((v, i) => cerca(suma(r.armonicos, n, i) + r.tendencia[i], v, 1e-8)); cerca(r.armonicos.reduce((a, h) => a + h.parte, 0), 1, 1e-9); }
// La tendencia encuentra una curva exacta
x = Array.from({ length: 40 }, (_, i) => 2 - 3 * i + .5 * i * i); tendencia(x, 2).forEach((v, i) => cerca(v, x[i], 1e-8));
// Una onda cuadrada solo tiene armónicos impares
r = analiza(Array.from({ length: 256 }, (_, i) => (i < 128 ? 1 : -1))); assert.ok(r.armonicos.every(h => h.k % 2 || h.amplitud < 1e-9)); cerca(r.armonicos[0].amplitud, 4 / Math.PI, 1e-3);
// Fisher: con puro azar, un 5 % de las series baja de 0,05
for (const n of [34, 151]) { let c = 0; for (let j = 0; j < 4000; j++) if (analiza(Array.from({ length: n }, normal)).p < .05) c++; assert.ok(c / 4000 > .038 && c / 4000 < .062, `${n}: ${c / 4000}`); }
cerca(fisher(.3, 60), fisher(.3, 61), 1e-6); assert.equal(analiza([2, 2, 2, 2, 2]).p, 1);
// El trabajo de 2015: periodograma de MATLAB en milésimas, leído de su gráfico
const { valores } = JSON.parse(readFileSync(new URL('ejemplos/gnl.json', import.meta.url))), tesis = { 3: 8.5, 5: 1.1, 7: 2, 9: .55, 12: 2.4 }; r = analiza(valores);
assert.equal(r.mayor.k, 3); cerca(r.mayor.periodo, 11.33, .01); cerca(r.mayor.parte, .52, .02); assert.ok(r.p < .001);
for (const [k, v] of Object.entries(tesis)) cerca(r.armonicos[k - 1].amplitud ** 2 * 34 / 2 * 1000, v, .2);
// Lectura de datos
assert.deepEqual(lee('año;valor\n2001;1,5\n2002;-2,25\n').datos, [1.5, -2.25]); assert.deepEqual(lee('date,v\n2001-01,1.5\n2001-02,3').etiquetas, ['2001-01', '2001-02']); assert.deepEqual(lee('1\n2,5\n3').datos, [1, 2.5, 3]);
assert.deepEqual(lee('1, 2, 3.5').datos, [1, 2, 3.5]); assert.deepEqual(lee('1 2 3').datos, [1, 2, 3]); assert.deepEqual(lee('1.234,5\n2.000,25').datos, [1234.5, 2000.25]); assert.equal(lee('a\n1\nx\n2\n3').malas, 1); assert.deepEqual(lee('').datos, []);
console.log(`Todo bien. GNL: armónico 3, ${r.mayor.periodo.toFixed(1)} años, ${(r.mayor.parte * 100).toFixed(1)} %, p = ${r.p.toExponential(1)}`);
