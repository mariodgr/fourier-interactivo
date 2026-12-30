/* ================================================================
   ONDAS · Construir una curva sumando ondas
   © 2026 Mario D. González Ronda, Abantos Lab. Licencia MIT.

   Necesita fourier.js. Se monta en <div id="ondas-app"></div>.
   1 Series · 2 Dibujo (WebGL2) · 3 Interfaz
   ================================================================ */
(() => {
'use strict';
const raiz = document.getElementById('ondas-app'); if (!raiz) return;
const EN = document.documentElement.lang === 'en', t = (es, en) => (EN ? en : es), { analiza, lee } = globalThis.Fourier, TAU = 2 * Math.PI;
const num = (x, d = 0) => x.toLocaleString(EN ? 'en-GB' : 'es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }), quieto = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 1. Series ---------- */
const SERIES = {
  mezcla: { nombre: t('Tres ondas mezcladas', 'Three mixed waves'), datos: Array.from({ length: 120 }, (_, i) => { const a = TAU * i / 120; return Math.sin(a) + .55 * Math.sin(3 * a + .9) + .3 * Math.cos(8 * a); }), grado: 0 },
  cuadrada: { nombre: t('Onda cuadrada', 'Square wave'), datos: Array.from({ length: 128 }, (_, i) => (i < 64 ? 1 : -1)), grado: 0 },
  sierra: { nombre: t('Diente de sierra', 'Sawtooth'), datos: Array.from({ length: 128 }, (_, i) => 1 - 2 * i / 127), grado: 0 },
  dibujo: { nombre: t('Dibujar la mía', 'Draw my own'), datos: Array.from({ length: 96 }, (_, i) => .55 * Math.exp(-(((i - 30) / 9) ** 2)) - .4 * Math.exp(-(((i - 62) / 12) ** 2))), grado: 0 },
  propia: { nombre: t('Mis datos', 'My data'), datos: null, unidad: t('datos', 'values'), grado: 1 },
};

/* ---------- 2. Dibujo: una línea de granos ----------
   De izquierda a derecha pasa el tiempo. Detrás de la línea quedan, tenues, las sumas anteriores */
const COL = 1024, FIL = 12;
const VERT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uS; uniform float uT,uP,uG; uniform vec2 uM; out vec4 vC;
#define TAU 6.2831853
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 rn(uint k){ return vec3(pcg(uvec3(uint(gl_VertexID),k,431u))>>8u)/16777216.; }
vec2 ga(vec2 r){ return sqrt(-2.*log(max(r.x,1e-6)))*vec2(cos(TAU*r.y),sin(TAU*r.y)); }
float onda(float u,int f){ float x=clamp(u,0.,1.)*${COL - 1}.; int i=int(x); return mix(texelFetch(uS,ivec2(i,f),0).r,texelFetch(uS,ivec2(min(i+1,${COL - 1}),f),0).r,fract(x)); }
void main(){
  vec3 a=rn(1u),b=rn(2u),frio=vec3(.20,.29,.36),calido=vec3(.90,.66,.42),claro=vec3(.93,.90,.82),c; vec2 g=ga(rn(3u).xy); float u=a.y,w,y,gr; int f=${FIL - 1};
  if(a.x<.5){ gr=1.5; c=claro; w=1.25; y=0.; }                                                              // la suma de ahora
  else if(a.x<.86){ f=int(a.z*${FIL}.); float s=float(f)/${FIL - 1}.; gr=1.6+2.*(1.-s); c=mix(frio,calido,s*s); y=(sin(TAU*(u*2.+s*1.3)+uT*.3)+sin(TAU*(u*5.-s*2.)-uT*.22)*.6)*2.2; w=(.16+.34*s)*mix(.5,1.5,b.x); }   // las anteriores
  else { gr=2.; c=mix(calido,frio,b.x); y=pow(b.x,2.5)*64.*(b.y<.5?-1.:1.); w=.36*(1.-b.x*.7); }               // polvo
  float v=onda(u,f), p=(onda(u+.002,f)-onda(u-.002,f))*uM.y/(.008*uM.x)*2.; vec2 n=normalize(vec2(-p,1.));   // el grosor va perpendicular a la línea
  vec2 q=vec2(u*2.-1.,v)+n*(g.x*gr+y)*2.*uG/uM; w*=min(6.,sqrt(1.+p*p)); w*=smoothstep(0.,.01,u)*smoothstep(1.,.99,u);
  gl_Position=vec4(q,0.,1.); gl_PointSize=uP; vC=vec4(c,1.)*w/(uP*uP); }`;
const FRAG = `#version 300 es
precision highp float; in vec4 vC; out vec4 o; void main(){ o=vC; }`;
const PANT = '#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }';
const REVELA = `#version 300 es
precision highp float; uniform sampler2D uI; uniform float uK,uF; out vec4 o;
float az(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec4 a=texelFetch(uI,ivec2(gl_FragCoord.xy),0); float d=a.a*uK, m=1.-exp(-d*.8); vec3 c=vec3(.0040,.0042,.0040)+a.rgb/max(a.a,1e-6)*pow(m,1.2);
  c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); float l=dot(c,vec3(.3,.6,.1)); c+=(az(gl_FragCoord.xy+uF)-.5)*.08*(.35+sqrt(l)*(1.-l*.6)); o=vec4(clamp(c,0.,1.),1.); }`;
class Linea {
  constructor(lienzo) {
    const gl = this.gl = lienzo.getContext('webgl2', { antialias: false, alpha: false }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('WebGL2');
    this.lienzo = lienzo; this.grano = this.programa(VERT, FRAG); this.revela = this.programa(PANT, REVELA); gl.bindVertexArray(gl.createVertexArray()); this.ondas = this.textura(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R32F, COL, FIL);
  }
  textura() { const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return x; }
  programa(v, f) {
    const gl = this.gl, p = gl.createProgram(), u = {}; for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
    gl.linkProgram(p); for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  medir(w, h) {
    if (w === this.w && h === this.h) return; const gl = this.gl; this.w = this.lienzo.width = w; this.h = this.lienzo.height = h; if (this.bandeja) { gl.deleteTexture(this.bandeja); gl.deleteFramebuffer(this.marco); }
    this.bandeja = this.textura(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); this.marco = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.bandeja, 0);
  }
  dibujar(filas, escala, tiempo, granos) {
    const gl = this.gl, { w, h } = this, { p, u } = this.grano; gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, this.ondas); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COL, FIL, gl.RED, gl.FLOAT, filas);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(p); gl.uniform1i(u.uS, 0); gl.uniform1f(u.uT, tiempo); gl.uniform2f(u.uM, w, h); gl.uniform1f(u.uP, Math.max(1, escala * .75)); gl.uniform1f(u.uG, escala); gl.drawArrays(gl.POINTS, 0, granos); gl.disable(gl.BLEND);
    const r = this.revela; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(r.p); gl.bindTexture(gl.TEXTURE_2D, this.bandeja); gl.uniform1i(r.u.uI, 0); gl.uniform1f(r.u.uK, w * escala * 150 / granos * escala); gl.uniform1f(r.u.uF, Math.floor(tiempo * 12) % 97 * 7.3); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ---------- 3. Interfaz ---------- */
raiz.innerHTML = `
  <fieldset class="on-paso"><legend><b>1</b>${t('Elige una curva', 'Choose a curve')}</legend><div class="on-series">${Object.entries(SERIES).map(([k, s]) => `<label><input type="radio" name="on-serie" value="${k}"><span>${s.nombre}</span></label>`).join('')}</div>
    <div class="on-propia" hidden>
      <label><span>${t('Pega una columna de números o un CSV. Los datos no salen de tu navegador.', 'Paste a column of numbers or a CSV. Your data never leaves your browser.')}</span><textarea data-a="texto" rows="4" spellcheck="false" placeholder="2019;12,4&#10;2020;11,8&#10;2021;13,1"></textarea></label>
      <div class="on-fila"><label class="on-archivo"><input type="file" data-a="archivo" accept=".csv,.txt,.tsv,text/csv,text/plain"><span>${t('Abrir un archivo', 'Open a file')}</span></label>
      <label><span>${t('Quitar antes la tendencia', 'Remove the trend first')}</span><select data-a="grado"><option value="0">${t('No', 'No')}</option><option value="1">${t('Una recta', 'A straight line')}</option><option value="2">${t('Una curva', 'A curve')}</option></select></label></div>
    </div></fieldset>
  <div class="on-curva"><div class="on-lienzo"><canvas aria-hidden="true"></canvas><svg viewBox="0 0 1000 260" preserveAspectRatio="none" aria-hidden="true"><line class="on-cero" x1="0" x2="1000" y1="130" y2="130"/><polyline class="on-datos"/><polyline class="on-suma"/><polyline class="on-suelta"/></svg><p class="on-pista">${t('Dibuja aquí', 'Draw here')}</p></div>
    <div class="on-ejes"><span data-a="ini"></span><span class="on-clave"><span><i></i>${t('la curva', 'the curve')}</span><span><b></b>${t('suma de ondas', 'sum of waves')}</span><span><u></u>${t('una onda sola', 'one wave alone')}</span></span><span data-a="fin"></span></div></div>
  <section class="on-paso on-sumar"><h3><b>2</b>${t('Aproxímala sumando ondas', 'Approximate it by adding waves')}</h3>
    <div><label class="on-barra"><span data-a="cuenta"></span><input type="range" data-a="ondas" min="0" step="1"></label>
    <div class="on-botones"><button type="button" data-a="mas">${t('Añadir onda', 'Add a wave')}</button><button type="button" data-a="menos">${t('Quitar', 'Remove')}</button><button type="button" data-a="todo"></button></div></div>
    <p class="on-frase" data-a="frase" role="status"></p></section>
  <section class="on-paso"><h3><b>3</b>${t('Mira en qué ondas se ha descompuesto', 'See which waves it is made of')}</h3>
    <p class="on-nota">${t('Son los armónicos, de mayor a menor peso. Todos están a la misma escala y en el mismo tiempo que la curva. Pulsa uno para ponerlo o quitarlo.', 'These are the harmonics, from most to least important. They share the scale and the timeline of the curve. Press one to add or remove it.')}</p>
    <div class="on-armonicos" role="group" aria-label="${t('Armónicos', 'Harmonics')}"></div><button type="button" class="on-ver" data-a="ver"></button></section>`;
const $ = s => raiz.querySelector(s), el = n => $(`[data-a="${n}"]`), caja = $('.on-lienzo'), svg = $('.on-curva svg'), lista = $('.on-armonicos');
let clave = 'mezcla', S, R, orden = [], puestas = new Set(), ultima = null, linea = null, meta = new Float32Array(COL * FIL), filas = new Float32Array(COL * FIL), tiempo = 0, antes = 0, ciclo = 0, visible = true, granos = 5e5, lento = 16, reloj = 0, tope = 1, todas = false, mira = null;
const elegidas = () => orden.filter(h => puestas.has(h.k)), parte = L => L.reduce((s, h) => s + h.parte, 0);
const pct = x => (x > .9995 ? '100' : x < .01 ? num(x * 100, 1) : num(Math.min(99, x * 100))) + (EN ? '%' : ' %');
const decir = x => { el('frase').textContent = x; };

function cargar(k, cuantas) {
  para(); todas = false; mira = null; clave = k; S = SERIES[k]; $('.on-propia').hidden = k !== 'propia'; raiz.dataset.serie = k; raiz.querySelectorAll('[name="on-serie"]').forEach(r => { r.checked = r.value === k; }); el('grado').value = SERIES.propia.grado;
  if (!S.datos) { R = null; orden = []; puestas.clear(); poner(); decir(t('Pega tus datos o abre un archivo. Hacen falta al menos 8 números, tomados a intervalos iguales.', 'Paste your data or open a file. It needs at least 8 numbers, taken at equal intervals.')); return; }
  analizar(); puestas = new Set(orden.slice(0, cuantas ?? 1).map(h => h.k)); ultima = orden[puestas.size - 1] || null; poner();
  if (k === 'dibujo') decir(t('Arrastra el dedo o el ratón sobre la línea para dibujar la tuya. Las ondas la siguen.', 'Drag your finger or the mouse over the line to draw your own. The waves follow it.'));
}
function analizar() { R = analiza(S.datos, { grado: S.grado }); orden = R.armonicos.filter(h => h.parte > 1e-7).sort((a, b) => b.parte - a.parte); tope = Math.max(1e-12, ...R.residuo.map(Math.abs)); }

function azar() {                  // el test de Fisher, dicho en llano
  if (clave !== 'propia') return ''; const p = R.p, n = p < .001 ? 10000 : p < .01 ? 1000 : 100, v = Math.max(1, Math.round(p * n)), menos = p * n < .5;
  const veces = menos ? t('menos de 1 vez de cada 10.000', 'less than once in 10,000') : t(`${num(v)} ${v === 1 ? 'vez' : 'veces'} de cada ${n === 10000 ? '10.000' : num(n)}`, `${num(v)} in ${num(n)} times`);
  if (R.mayor.k === 1) return t(' Pero solo sube y baja una vez: hace falta una serie más larga para saber si se repite.', ' But it only rises and falls once: a longer series is needed to know whether it repeats.');
  return p < .01 ? t(` Por puro azar saldría ${veces}, así que no parece casualidad.`, ` Pure chance would do this ${veces}, so it does not look like a coincidence.`) : p < .05 ? t(` Por puro azar saldría ${veces}: puede haber un ciclo, pero no es seguro.`, ` Pure chance would do this ${veces}: there may be a cycle, but it is not certain.`) : t(` Ojo: por puro azar saldría ${veces}, así que no se puede asegurar que haya un ciclo.`, ` Careful: pure chance would do this ${veces}, so a cycle cannot be claimed.`);
}
function frase() {                 // qué ha pasado en este paso
  if (!R) return; const L = elegidas(), n = L.length, tot = orden.length; if (!tot) return decir(t('La serie es plana: no hay ondas que sumar.', 'The series is flat: there are no waves to add.'));
  if (!n) return decir(t('Sin ondas, solo queda una línea recta. Añade la primera, la que más pesa.', 'With no waves there is only a straight line. Add the first one, the one that matters most.'));
  const todo = parte(L); if (n === tot && clave === 'mezcla') return decir(t('¡Eran estas tres! Al sumarlas vuelve la curva exacta. Eso es Fourier: averiguar de qué ondas está hecha una curva. Prueba ahora con una más difícil.', 'It was these three! Added together, they give back the exact curve. That is Fourier: finding out which waves a curve is made of. Now try a harder one.'));
  if (n === tot) return decir(t(`Con las ${num(tot)} ondas vuelve la curva entera, exacta.`, `With all ${num(tot)} waves the whole curve is back, exactly.`));
  const h = ultima && puestas.has(ultima.k) ? ultima : L.at(-1); let x = t(`Armónico ${h.k}: ${veces(h)}. Aporta el ${pct(h.parte)} de la curva.`, `Harmonic ${h.k}: ${veces(h)}. It provides ${pct(h.parte)} of the curve.`);
  if (n > 1) x += t(` Con las ${num(n)} ondas puestas ya tienes el ${pct(todo)}.`, ` With these ${num(n)} waves you already have ${pct(todo)}.`); else if (h.k === R.mayor.k) x += azar();
  if (['cuadrada', 'sierra'].includes(clave) && n > 1) x += t(' Con curvas suaves cuesta hacer una esquina: por eso quedan picos junto a ella.', ' Smooth waves struggle to make a corner, which is why spikes remain next to it.');
  decir(x);
}
function poner() {                 // pasa el estado a la pantalla
  const L = elegidas(), n = R ? R.n : 0, tot = orden.length; el('ondas').max = tot; el('ondas').value = L.length; el('ondas').disabled = !tot; el('cuenta').textContent = t(`Ondas: ${num(L.length)} de ${num(tot)}`, `Waves: ${num(L.length)} of ${num(tot)}`); el('mas').disabled = L.length === tot; el('menos').disabled = !L.length; el('todo').disabled = !tot;
  // la línea y sus sumas anteriores
  const e = .8 / tope, tr = n > 1 ? (n - 1) / n : 1, ac = new Float64Array(COL), K = L.length, pas = [ac.slice()];
  const cortes = Array.from({ length: FIL }, (_, j) => (K - FIL + 1 + j < 1 ? K : K - FIL + 1 + j)); L.forEach((h, j) => { for (let i = 0; i < COL; i++) { const a = TAU * h.k * i / (COL - 1) * tr; ac[i] += (h.a * Math.cos(a) + h.b * Math.sin(a)) * e; } if (cortes.includes(j + 1)) pas[j + 1] = ac.slice(); });
  cortes.forEach((c, j) => meta.set(pas[c].map(v => Math.max(-.97, Math.min(.97, v))), j * COL));
  // curva
  const y = v => Math.max(3, Math.min(257, 130 - v * 130)).toFixed(1), M = Math.max(n - 1, 1);
  $('.on-datos').setAttribute('points', R ? R.residuo.map((v, i) => `${(i / M * 1000).toFixed(1)},${y(v * e)}`).join(' ') : ''); $('.on-suma').setAttribute('points', R && !linea ? Array.from(ac, (v, i) => `${(i / (COL - 1) * 1000).toFixed(1)},${y(v)}`).join(' ') : '');
  const E = S.etiquetas; el('ini').textContent = R ? (E ? E[0] : t('inicio', 'start')) : ''; el('fin').textContent = R ? (E ? E.at(-1) : t('final', 'end')) : '';
  // armónicos: se ven los seis primeros, los puestos y el siguiente
  const V = orden.slice(0, 40), firma = `${clave}|${V.map(h => `${h.k}:${h.a.toFixed(5)}:${h.b.toFixed(5)}`).join()}`, alto = Math.max(1e-12, ...V.map(h => h.amplitud)), ultimoPuesto = V.findLastIndex(h => puestas.has(h.k)), hasta = todas ? V.length : Math.max(6, ultimoPuesto + 2);
  if (lista.dataset.firma !== firma) {
    lista.dataset.firma = firma; const vuelve = lista.contains(document.activeElement) && document.activeElement.dataset.k;
    lista.innerHTML = V.map(h => { const p = Math.min(600, Math.max(80, h.k * 14)); return `<button type="button" data-k="${h.k}"><span class="on-nombre">${t('Armónico', 'Harmonic')} ${h.k}</span><span class="on-ciclo">${veces(h)}</span><span class="on-peso">${pct(h.parte)}</span><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="1000" y1="50" y2="50"/><polyline points="${Array.from({ length: p + 1 }, (_, i) => { const a = TAU * h.k * i / p * tr; return `${(i / p * 1000).toFixed(1)},${(50 - (h.a * Math.cos(a) + h.b * Math.sin(a)) / alto * 44).toFixed(1)}`; }).join(' ')}"/></svg></button>`; }).join('');
    if (vuelve) lista.querySelector(`[data-k="${vuelve}"]`)?.focus({ preventScroll: true });
  }
  [...lista.children].forEach((b, i) => { b.setAttribute('aria-pressed', puestas.has(V[i].k)); b.hidden = i >= hasta; });
  const resto = tot - hasta; el('ver').hidden = !todas && resto <= 0 || tot <= 6; el('ver').textContent = todas ? t('Ver menos', 'Show fewer') : t(`Ver ${num(Math.min(resto, V.length - hasta))} más`, `Show ${num(Math.min(resto, V.length - hasta))} more`); if (!todas && hasta >= V.length) el('ver').hidden = true;
  suelta();
  frase(); pedir();
}
const veces = h => (h.k === 1 ? t('sube y baja una vez', 'it rises and falls once') : t(`sube y baja ${num(h.k)} veces`, `it rises and falls ${num(h.k)} times`)) + (S.unidad ? t(`, una cada ${num(h.periodo, h.periodo % 1 ? 1 : 0)} ${S.unidad}`, `, once every ${num(h.periodo, h.periodo % 1 ? 1 : 0)} ${S.unidad}`) : '');
function suelta() {                // la onda que se está mirando, o la última puesta, encima de la curva
  const h = mira || (ultima && puestas.has(ultima.k) ? ultima : null), P = h ? Math.min(900, Math.max(120, h.k * 16)) : 0, tr = R && R.n > 1 ? (R.n - 1) / R.n : 1;
  $('.on-suelta').setAttribute('points', h ? Array.from({ length: P + 1 }, (_, i) => { const a = TAU * h.k * i / P * tr; return `${(i / P * 1000).toFixed(1)},${(130 - (h.a * Math.cos(a) + h.b * Math.sin(a)) * .8 / tope * 130).toFixed(1)}`; }).join(' ') : '');
}
const mas = () => { const h = orden.find(o => !puestas.has(o.k)); if (h) { puestas.add(h.k); ultima = h; poner(); } return !!h; };
const menos = () => { const h = elegidas().at(-1); if (h) { puestas.delete(h.k); ultima = elegidas().at(-1) || null; poner(); } };
const para = () => { clearInterval(reloj); reloj = 0; el('todo').textContent = t('Ver cómo se forma', 'Watch it form'); };
const pedir = () => { if (!ciclo) ciclo = requestAnimationFrame(pintar); };
function pintar(ahora) {
  ciclo = 0; if (!linea || !visible) return; const d = Math.min(100, ahora - antes); antes = ahora; lento += (d - lento) * .06; if (lento > 34) granos = Math.max(15e4, granos * .96); else if (lento < 20) granos = Math.min(6e5, granos * 1.01);
  const k = quieto.matches ? 1 : 1 - Math.exp(-d / 220); for (let i = 0; i < filas.length; i++) filas[i] += (meta[i] - filas[i]) * k; if (!quieto.matches) tiempo += d / 1000;
  const z = Math.min(devicePixelRatio || 1, 2), grosor = z * Math.max(.5, Math.min(1, caja.clientWidth / 860)), w = Math.max(64, Math.round(caja.clientWidth * z)), h = Math.max(64, Math.round(caja.clientHeight * z)); linea.medir(w, h); linea.dibujar(filas, grosor, tiempo, Math.floor(granos)); if (!quieto.matches) pedir();
}
raiz.querySelectorAll('[name="on-serie"]').forEach(r => r.addEventListener('change', () => cargar(r.value, r.value === 'dibujo' ? 8 : 1)));
el('mas').addEventListener('click', () => { para(); mas(); }); el('menos').addEventListener('click', () => { para(); menos(); });
el('ondas').addEventListener('input', () => { para(); const n = Number(el('ondas').value); puestas = new Set(orden.slice(0, n).map(h => h.k)); ultima = orden[n - 1] || null; poner(); });
el('todo').addEventListener('click', () => { if (reloj) return para(); if (!orden.length) return; puestas.clear(); ultima = null; poner(); el('todo').textContent = t('Parar', 'Stop'); reloj = setInterval(() => { if (!mas() || puestas.size === orden.length) para(); }, Math.max(140, Math.min(1500, 26000 / orden.length))); });
const deLista = ev => { const b = ev.target.closest?.('button'); return b ? orden.find(h => h.k === Number(b.dataset.k)) : null; };
lista.addEventListener('click', ev => { const h = deLista(ev); if (!h) return; para(); if (puestas.has(h.k)) { puestas.delete(h.k); ultima = null; mira = null; poner(); decir(t(`Has quitado el armónico ${h.k}. Mira qué le falta ahora a la suma: ${pct(1 - parte(elegidas()))} de la curva.`, `You removed harmonic ${h.k}. See what the sum is missing now: ${pct(1 - parte(elegidas()))} of the curve.`)); } else { puestas.add(h.k); ultima = h; poner(); } });
lista.addEventListener('pointerover', ev => { if (ev.pointerType === 'mouse') { mira = deLista(ev); suelta(); } }); lista.addEventListener('pointerleave', () => { mira = null; suelta(); }); lista.addEventListener('focusin', ev => { if (ev.target.matches(':focus-visible')) { mira = deLista(ev); suelta(); } }); lista.addEventListener('focusout', () => { mira = null; suelta(); });
el('ver').addEventListener('click', () => { todas = !todas; poner(); });
// Datos propios
function propios(texto) {
  if (!texto.trim()) { SERIES.propia.datos = null; return cargar('propia'); } const l = lee(texto); if (l.datos.length < 8 || l.datos.length > 5000) { SERIES.propia.datos = null; cargar('propia'); return decir(l.datos.length < 8 ? t(`Solo encuentro ${l.datos.length} números. Hacen falta al menos 8.`, `I can only find ${l.datos.length} numbers. It needs at least 8.`) : t('Son demasiados datos: el máximo es 5.000.', 'Too much data: the limit is 5,000.')); }
  Object.assign(SERIES.propia, { datos: l.datos, etiquetas: l.etiquetas }); cargar('propia'); if (l.malas) decir(`${el('frase').textContent} ${t(`He saltado ${l.malas} ${l.malas === 1 ? 'línea' : 'líneas'} sin número.`, `I skipped ${l.malas} ${l.malas === 1 ? 'line' : 'lines'} with no number.`)}`);
}
let espera; el('texto').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(() => propios(el('texto').value), 350); });
el('archivo').addEventListener('change', async () => { const f = el('archivo').files[0]; el('archivo').value = ''; if (!f) return; if (f.size > 1e6) return decir(t('El archivo es demasiado grande.', 'The file is too large.')); el('texto').value = await f.text(); propios(el('texto').value); });
el('grado').addEventListener('change', () => { SERIES.propia.grado = Number(el('grado').value); if (SERIES.propia.datos) cargar('propia'); });
// Dibujar: se arrastra sobre la curva
let trazo = null;
function traza(ev) {
  const r = svg.getBoundingClientRect(), D = SERIES.dibujo.datos, i = Math.max(0, Math.min(D.length - 1, Math.round((ev.clientX - r.left) / r.width * (D.length - 1)))), v = Math.max(-1, Math.min(1, (.5 - (ev.clientY - r.top) / r.height) * 2 / .8)), [j, w] = trazo || [i, v];
  for (let q = Math.min(i, j); q <= Math.max(i, j); q++) D[q] = i === j ? v : w + (v - w) * (q - j) / (i - j); trazo = [i, v]; const n = puestas.size; analizar(); tope = Math.max(tope, 1); puestas = new Set(orden.slice(0, Math.max(1, n)).map(h => h.k)); ultima = orden[puestas.size - 1] || null; poner();
}
svg.addEventListener('pointerdown', ev => { if (clave !== 'dibujo') return; para(); if (puestas.size < 8) puestas = new Set(orden.slice(0, 8).map(h => h.k)); trazo = null; raiz.classList.add('on-dibujado'); svg.setPointerCapture(ev.pointerId); svg.dataset.traza = '1'; traza(ev); ev.preventDefault(); });
svg.addEventListener('pointermove', ev => { if (svg.dataset.traza) traza(ev); }); for (const x of ['pointerup', 'pointercancel']) svg.addEventListener(x, () => { delete svg.dataset.traza; trazo = null; });

try { linea = new Linea($('canvas')); } catch (x) { console.error(x); raiz.classList.add('on-plano'); }   // sin WebGL2 la línea se dibuja con SVG
cargar('mezcla', 1); new ResizeObserver(pedir).observe(caja); new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; if (visible) pedir(); else para(); }).observe(raiz);
})();
