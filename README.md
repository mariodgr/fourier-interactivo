# Ciclos del mercado de GNL

![Una línea formada al sumar ondas de Fourier](ciclos.jpg)

Buscar ciclos en una serie de datos con series de Fourier, y ver cómo la curva se forma onda a onda.
*Find cycles in a data series with Fourier series, and watch the curve take shape wave by wave.*

**[Leer el trabajo y probarlo](https://abantoslab.com/ciclos-gnl/)** · **[Read it and try it](https://abantoslab.com/en/lng-cycles/)**

## De dónde sale / Where it comes from

Se basa en «Patrones de comportamiento cíclico en el mercado mundial de GNL», mi trabajo de fin de grado en Ingeniería de la Energía (2015). Encontró un ciclo de unos once años en el uso de las plantas de gas natural licuado. El motor original era de MATLAB; este es nuevo, en JavaScript.

*Based on my 2015 degree thesis in Energy Engineering, which found a cycle of about eleven years in how heavily the world's LNG plants are used. The original engine was written in MATLAB; this one is new, in JavaScript.*

## Usar el motor / Using the engine

`fourier.js` no tiene dependencias y funciona en el navegador y en Node.

```js
import './fourier.js';
const { analiza } = globalThis.Fourier;

const r = analiza([12, 15, 11, 14, 19, 13, 12, 17], { grado: 1 });  // grado: 0 media, 1 recta, 2 curva
r.mayor.periodo;  // cada cuántos datos se repite la onda que más pesa
r.mayor.parte;    // qué parte de la varianza explica, de 0 a 1
r.p;              // test de Fisher: probabilidad de verla por puro azar
```

## Usar la pantalla / Using the interface

```html
<link rel="stylesheet" href="ondas.css">
<div id="ondas-app"></div>
<script src="fourier.js"></script>
<script src="ondas.js"></script>
```

Con `<html lang="en">` sale en inglés. Para verla en local: `python3 -m http.server`. Pruebas: `node prueba.mjs`.

## Los datos / The data

`gnl.json` guarda el Índice de Tensión del Mercado, de 1981 a 2014: cuánto se usaban las plantas de licuefacción, sin su tendencia. Se ha recuperado del gráfico de la presentación, así que cada valor es aproximado. Las pruebas comprueban que reproduce el periodograma de 2015: tercer armónico, 11,3 años y un 53 % de la varianza, frente al 52 % de entonces.

El test de Fisher usa aquí la fórmula exacta con 16 armónicos, distinta de la que usó el trabajo. La conclusión es la misma.

*`gnl.json` was recovered from a chart in the 2015 presentation, so values are approximate. The tests check that it reproduces the original periodogram.*

## Referencias / References

- R. A. Fisher, «Tests of significance in harmonic analysis», 1929.

## Más del laboratorio / More from the lab

- [Iris](https://github.com/mariodgr/iris): a colour wheel for picking palettes.
- [PyEnergyX](https://github.com/mariodgr/pyenergyx): energy units, converted and explained.
- [Hogarfax](https://hogarfax.com): property intelligence platform for Spain.

Hecho en [Abantos Lab](https://abantoslab.com) con Claude Opus 5.6.

## Licencia / License

[MIT](LICENSE). Se puede usar, modificar y publicar, conservando el aviso de autoría.
*Use it, change it and publish it, keeping the copyright notice.*
