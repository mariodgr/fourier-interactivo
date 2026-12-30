/* ================================================================
   ONDAS · Construir una curva sumando ondas
   © 2026 Mario D. González Ronda, Abantos Lab. Licencia MIT.

   Necesita fourier.js. Se monta en <div id="ondas-app"></div>.
   1 Dibujo (WebGL2) · 2 Interfaz
   ================================================================ */
(() => {
'use strict';
const raiz = document.getElementById('ondas-app'); if (!raiz) return;
const EN = document.documentElement.lang === 'en', t = (es, en) => (EN ? en : es), { analiza } = globalThis.Fourier, TAU = 2 * Math.PI;
const num = (x, d = 0) => x.toLocaleString(EN ? 'en-GB' : 'es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }), quieto = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- 1. Dibujo: una línea de granos ----------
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
  dibujar(filas, escala, tiempo, granos, hay) {
    const gl = this.gl, { w, h } = this, { p, u } = this.grano; gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, this.ondas); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COL, FIL, gl.RED, gl.FLOAT, filas);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(p); gl.uniform1i(u.uS, 0); gl.uniform1f(u.uT, tiempo); gl.uniform2f(u.uM, w, h); gl.uniform1f(u.uP, Math.max(1, escala * .75)); gl.uniform1f(u.uG, escala); if (hay) gl.drawArrays(gl.POINTS, 0, granos); gl.disable(gl.BLEND);
    const r = this.revela; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(r.p); gl.bindTexture(gl.TEXTURE_2D, this.bandeja); gl.uniform1i(r.u.uI, 0); gl.uniform1f(r.u.uK, w * escala * 150 / granos * escala); gl.uniform1f(r.u.uF, Math.floor(tiempo * 12) % 97 * 7.3); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ---------- 2. Interfaz ---------- */
raiz.innerHTML = `
  <section class="on-paso"><h3><b>1</b>${t('Dibuja tu curva o genera una', 'Draw your curve or generate one')}</h3><p class="on-nota">${t('Para dibujar la tuya, arrastra el ratón o el dedo sobre el recuadro.', 'To draw your own, drag the mouse or your finger over the box.')}</p></section>
  <div class="on-curva"><div class="on-lienzo"><canvas aria-hidden="true"></canvas><svg viewBox="0 0 1000 260" preserveAspectRatio="none" aria-hidden="true"><line class="on-cero" x1="0" x2="1000" y1="130" y2="130"/><polyline class="on-datos"/><polyline class="on-suma"/></svg><p class="on-pista">${t('Dibuja aquí', 'Draw here')}</p></div>
    <div class="on-ejes"><span class="on-clave"><span><i></i>${t('la curva', 'the curve')}</span><span data-a="clave" hidden><b></b>${t('suma de ondas', 'sum of waves')}</span></span><span class="on-acciones"><button type="button" class="on-otra" data-a="azar">${t('Generar al azar', 'Generate at random')}</button><button type="button" class="on-otra" data-a="otra">${t('Borrar y dibujar', 'Clear and draw')}</button></span></div></div>
  <section class="on-paso on-sumar"><h3><b>2</b>${t('Aproxímala sumando ondas', 'Approximate it by adding waves')}</h3>
    <div><div class="on-botones"><button type="button" data-a="mas"></button><button type="button" data-a="menos">${t('Quitar', 'Remove')}</button><button type="button" data-a="todo"></button></div>
    <label class="on-barra"><span data-a="cuenta"></span><input type="range" data-a="ondas" min="0" step="1"></label></div>
    <p class="on-frase" data-a="frase" role="status"></p></section>
  <section class="on-paso" data-a="paso3" hidden><h3><b>3</b>${t('Mira qué ondas has sumado', 'See which waves you have added')}</h3>
    <p class="on-nota">${t('Cada una es un armónico, y el porcentaje dice cuánto aporta a la curva. Pulsa uno para quitarlo o volver a ponerlo.', 'Each one is a harmonic, and the percentage says how much of the curve it provides. Press one to remove it or put it back.')}</p>
    <div class="on-armonicos" role="group" aria-label="${t('Armónicos', 'Harmonics')}"></div><button type="button" class="on-ver" data-a="ver"></button></section>`;
const $ = s => raiz.querySelector(s), el = n => $(`[data-a="${n}"]`), caja = $('.on-lienzo'), svg = $('.on-curva svg'), lista = $('.on-armonicos');
const N = 160, ALTO = .84, POCAS = 6, MUCHAS = 40;   // puntos de la curva, parte de la caja que ocupa, y armónicos que se listan
// D es lo trazado a mano y C, la curva completa
let D = Array(N).fill(null), C = D, hecha = false, generada = false, media = 0, orden = [], puestas = new Set(), ultima = null, llega = 0, todas = false, linea = null, meta = new Float32Array(COL * FIL), filas = new Float32Array(COL * FIL), tiempo = 0, antes = 0, ciclo = 0, visible = true, granos = 5e5, lento = 16, reloj = 0;
const elegidas = () => orden.filter(h => puestas.has(h.k)), parte = L => L.reduce((s, h) => s + h.parte, 0);
const pct = x => (x > .9995 ? '100' : x < .01 ? num(x * 100, 1) : num(Math.min(99, x * 100))) + (EN ? '%' : '\u00a0%');
const decir = x => { el('frase').textContent = x; };
const veces = h => (h.k === 1 ? t('sube y baja una vez', 'it rises and falls once') : t(`sube y baja ${num(h.k)} veces`, `it rises and falls ${num(h.k)} times`));

function frase() {                 // qué ha pasado en este paso
  const L = elegidas(), n = L.length, tot = orden.length;
  if (!hecha) return decir(t('Primero dibuja una curva o genera una al azar.', 'First draw a curve or generate one at random.'));
  if (!tot) return decir(t('Es una línea plana: no hay ondas que sumar. Dibuja algo que suba y baje.', 'It is a flat line: there are no waves to add. Draw something that rises and falls.'));
  if (!n) return decir(t('Ya tienes la curva. Añade la primera onda, la que más se le parece.', 'You have the curve. Add the first wave, the one that looks most like it.'));
  if (n === tot) return decir(t(`Con las ${num(tot)} ondas vuelve la curva entera, exacta. Eso es Fourier.`, `With all ${num(tot)} waves the whole curve is back, exactly. That is Fourier.`));
  const h = ultima && puestas.has(ultima.k) ? ultima : L.at(-1); let x = t(`Armónico ${h.k}: ${veces(h)}. Aporta el ${pct(h.parte)} de la curva.`, `Harmonic ${h.k}: ${veces(h)}. It provides ${pct(h.parte)} of the curve.`);
  if (n > 1) x += t(` Con ${num(n)} ondas ya tienes el ${pct(parte(L))}.`, ` With ${num(n)} waves you already have ${pct(parte(L))}.`); else x += t(' Añade otra y mira cómo se acerca.', ' Add another and watch it get closer.');
  decir(x);
}
function poner() {                 // pasa el estado a la pantalla
  const L = elegidas(), K = L.length, tot = orden.length, hay = D.some(v => v !== null), tr = (N - 1) / N;
  raiz.dataset.fase = K || llega ? 'ondas' : hecha ? 'curva' : hay ? 'trazo' : 'vacio';
  el('ondas').max = tot; el('ondas').value = K; el('ondas').disabled = !tot; el('cuenta').textContent = tot ? t(`Ondas: ${num(K)} de ${num(tot)}`, `Waves: ${num(K)} of ${num(tot)}`) : t('Ondas: 0', 'Waves: 0');
  el('mas').disabled = K === tot; el('mas').textContent = K ? t('Añadir otra', 'Add another') : t('Añadir 1.ª onda', 'Add 1st wave'); el('menos').disabled = !K; el('todo').disabled = !tot; el('otra').disabled = !hay; el('clave').hidden = !K;
  // la suma y las sumas anteriores
  const base = media * ALTO, ac = new Float64Array(COL).fill(base), pas = [ac.slice()], cortes = Array.from({ length: FIL }, (_, j) => (K - FIL + 1 + j < 1 ? K : K - FIL + 1 + j));
  L.forEach((h, j) => { for (let i = 0; i < COL; i++) { const a = TAU * h.k * i / (COL - 1) * tr; ac[i] += (h.a * Math.cos(a) + h.b * Math.sin(a)) * ALTO; } if (cortes.includes(j + 1)) pas[j + 1] = ac.slice(); });
  cortes.forEach((c, j) => meta.set(pas[c].map(v => Math.max(-.97, Math.min(.97, v))), j * COL)); if (!K) filas.set(meta);   // la primera onda crece desde la altura media
  // tu curva
  const y = v => Math.max(3, Math.min(257, 130 - v * 130)).toFixed(1); $('.on-cero').setAttribute('y1', y(base)); $('.on-cero').setAttribute('y2', y(base));
  $('.on-datos').setAttribute('points', (hecha ? C : D).map((v, i) => (v === null ? '' : `${(i / (N - 1) * 1000).toFixed(1)},${y(v * ALTO)}`)).join(' ').trim()); $('.on-suma').setAttribute('points', K && !linea ? Array.from(ac, (v, i) => `${(i / (COL - 1) * 1000).toFixed(1)},${y(v)}`).join(' ') : '');
  // armónicos sumados, de mayor a menor peso
  const V = orden.slice(0, MUCHAS), firma = V.map(h => `${h.k}:${h.a.toFixed(5)}:${h.b.toFixed(5)}`).join(), alto = Math.max(1e-12, ...V.map(h => h.amplitud)); llega = Math.max(llega, V.findLastIndex(h => puestas.has(h.k)) + 1);
  if (lista.dataset.firma !== firma) {
    lista.dataset.firma = firma;
    lista.innerHTML = V.map(h => { const p = Math.min(600, Math.max(80, h.k * 14)); return `<button type="button" data-k="${h.k}"><span class="on-nombre">${t('Armónico', 'Harmonic')} ${h.k}</span><span class="on-ciclo">${veces(h)}</span><span class="on-peso">${pct(h.parte)}</span><svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="1000" y1="50" y2="50"/><polyline points="${Array.from({ length: p + 1 }, (_, i) => { const a = TAU * h.k * i / p * tr; return `${(i / p * 1000).toFixed(1)},${(50 - (h.a * Math.cos(a) + h.b * Math.sin(a)) / alto * 44).toFixed(1)}`; }).join(' ')}"/></svg></button>`; }).join('');
  }
  const hasta = todas ? llega : Math.min(llega, POCAS); [...lista.children].forEach((b, i) => { b.setAttribute('aria-pressed', puestas.has(V[i].k)); b.hidden = i >= hasta; });
  el('paso3').hidden = !llega; el('ver').hidden = llega <= POCAS; el('ver').textContent = todas ? t('Ver menos', 'Show fewer') : t(`Ver ${num(llega - POCAS)} más`, `Show ${num(llega - POCAS)} more`);
  frase(); pedir();
}
const mas = () => { const h = orden.find(o => !puestas.has(o.k)); if (h) { puestas.add(h.k); ultima = h; poner(); } return !!h; };
const para = () => { clearInterval(reloj); reloj = 0; el('todo').textContent = t('Reproducir', 'Play'); };
const pedir = () => { if (!ciclo) ciclo = requestAnimationFrame(pintar); };
function pintar(ahora) {
  ciclo = 0; if (!linea || !visible) return; const d = Math.min(100, ahora - antes); antes = ahora; lento += (d - lento) * .06; if (lento > 34) granos = Math.max(15e4, granos * .96); else if (lento < 20) granos = Math.min(6e5, granos * 1.01);
  const k = quieto.matches ? 1 : 1 - Math.exp(-d / 220); for (let i = 0; i < filas.length; i++) filas[i] += (meta[i] - filas[i]) * k; if (!quieto.matches) tiempo += d / 1000;
  const z = Math.min(devicePixelRatio || 1, 2), grosor = z * Math.max(.5, Math.min(1, caja.clientWidth / 860)), w = Math.max(64, Math.round(caja.clientWidth * z)), h = Math.max(64, Math.round(caja.clientHeight * z)); linea.medir(w, h); linea.dibujar(filas, grosor, tiempo, Math.floor(granos), puestas.size > 0); if (!quieto.matches) pedir();
}
function borrar() { para(); D = Array(N).fill(null); hecha = generada = false; media = 0; orden = []; sinOndas(); }
function alAzar() {                // una curva complicada: entre 8 y 11 ondas mezcladas al azar
  para(); const K = Array.from({ length: 17 }, (_, i) => i + 1).sort(() => Math.random() - .5).slice(0, 8 + Math.floor(Math.random() * 4)).map(k => [k, (.35 + Math.random()) / k ** .45, TAU * Math.random()]);
  const v = Array.from({ length: N }, (_, i) => K.reduce((s, [k, a, f]) => s + a * Math.sin(TAU * k * i / N + f), 0)), m = Math.max(...v.map(Math.abs)); D = v.map(x => x / m * .95); acabar(); generada = true;
}
function sinOndas() { puestas.clear(); ultima = null; llega = 0; todas = false; poner(); }
function acabar() {                // rellena lo que quede sin dibujar y busca las ondas
  const P = D.flatMap((v, i) => (v === null ? [] : [i])); if (P.length < 6) return borrar();
  C = D.map((v, i) => { if (v !== null) return v; const b = P.find(p => p > i), a = P.findLast(p => p < i); return a === undefined ? D[b] : b === undefined ? D[a] : D[a] + (D[b] - D[a]) * (i - a) / (b - a); });
  hecha = true; media = C.reduce((s, v) => s + v, 0) / N; orden = Math.max(...C) - Math.min(...C) < .02 ? [] : analiza(C, { grado: 0 }).armonicos.filter(h => h.parte > 1e-7).sort((a, b) => b.parte - a.parte); sinOndas();
}
el('mas').addEventListener('click', () => { para(); mas(); });
el('menos').addEventListener('click', () => { para(); const h = elegidas().at(-1); if (h) { puestas.delete(h.k); ultima = elegidas().at(-1) || null; llega = 0; poner(); } });
el('ondas').addEventListener('input', () => { para(); const n = Number(el('ondas').value); puestas = new Set(orden.slice(0, n).map(h => h.k)); ultima = orden[n - 1] || null; llega = 0; poner(); });
el('todo').addEventListener('click', () => { if (reloj) return para(); if (!orden.length) return; sinOndas(); el('todo').textContent = t('Parar', 'Stop'); reloj = setInterval(() => { if (!mas() || puestas.size === orden.length) para(); }, Math.max(140, Math.min(1500, 26000 / orden.length))); });
el('otra').addEventListener('click', borrar); el('ver').addEventListener('click', () => { todas = !todas; poner(); });
el('azar').addEventListener('click', alAzar);
lista.addEventListener('click', ev => {
  const b = ev.target.closest('button'), h = b && orden.find(o => o.k === Number(b.dataset.k)); if (!h) return; para();
  if (puestas.has(h.k)) { puestas.delete(h.k); ultima = null; poner(); decir(t(`Has quitado el armónico ${h.k}. A la suma le falta ahora el ${pct(1 - parte(elegidas()))} de la curva.`, `You removed harmonic ${h.k}. The sum is now missing ${pct(1 - parte(elegidas()))} of the curve.`)); } else { puestas.add(h.k); ultima = h; poner(); }
});
// Dibujar: se arrastra sobre la caja, hasta que se añade la primera onda
let trazo = null;
function traza(ev) {
  const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(N - 1, Math.round((ev.clientX - r.left) / r.width * (N - 1)))), v = Math.max(-1, Math.min(1, (.5 - (ev.clientY - r.top) / r.height) * 2 / ALTO)), [j, w] = trazo || [i, v];
  for (let q = Math.min(i, j); q <= Math.max(i, j); q++) D[q] = i === j ? v : w + (v - w) * (q - j) / (i - j); trazo = [i, v]; poner();
}
svg.addEventListener('pointerdown', ev => { if (raiz.dataset.fase === 'ondas' || ev.button) return; if (generada) borrar(); hecha = false; media = 0; orden = []; trazo = null; try { svg.setPointerCapture(ev.pointerId); } catch {} svg.dataset.traza = '1'; traza(ev); ev.preventDefault(); });
svg.addEventListener('pointermove', ev => { if (svg.dataset.traza) for (const x of ev.getCoalescedEvents?.().length ? ev.getCoalescedEvents() : [ev]) traza(x); });
for (const x of ['pointerup', 'pointercancel']) svg.addEventListener(x, () => { if (!svg.dataset.traza) return; delete svg.dataset.traza; trazo = null; acabar(); });

try { linea = new Linea($('canvas')); } catch (x) { console.error(x); raiz.classList.add('on-plano'); }   // sin WebGL2 la línea se dibuja con SVG
alAzar(); new ResizeObserver(pedir).observe(caja); new IntersectionObserver(l => { visible = l.at(-1).isIntersecting; if (visible) pedir(); else para(); }).observe(raiz);
})();
