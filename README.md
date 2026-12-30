# Fourier interactivo

![Una línea formada al sumar ondas](fourier.jpg)

Un editor para entender las series de Fourier usándolas. / *An editor for understanding Fourier series by using them.*

**[Probarlo](https://abantoslab.com/fourier/)** · **[Try it](https://abantoslab.com/en/fourier/)**

1. **Elige una curva:** una de ejemplo, tus datos o una dibujada a mano. / *Choose a curve: an example, your data or one drawn by hand.*
2. **Aproxímala sumando ondas:** una frase explica qué aporta cada una. / *Approximate it by adding waves, with a sentence on what each one provides.*
3. **Mira en qué ondas se descompone:** cada armónico, dibujado debajo de la curva. / *See which waves it is made of, each harmonic drawn below the curve.*

## Ponerlo en una página / Add it to a page

```html
<link rel="stylesheet" href="ondas.css">
<div id="ondas-app"></div>
<script src="fourier.js"></script>
<script src="ondas.js"></script>
```

Con `<html lang="en">` sale en inglés. Sirve para clase, apuntes o cualquier web. Para verlo en local: `python3 -m http.server`.

## Usar solo el motor / Using only the engine

`fourier.js` no tiene dependencias y funciona en el navegador y en Node.

```js
import './fourier.js';
const { analiza } = globalThis.Fourier;

const r = analiza([12, 15, 11, 14, 19, 13, 12, 17], { grado: 1 });  // grado: 0 media, 1 recta, 2 curva
r.armonicos;      // todas las ondas: k, periodo, amplitud, fase y parte
r.mayor.periodo;  // cada cuántos datos se repite la que más pesa
r.mayor.parte;    // qué parte de la varianza explica, de 0 a 1
r.p;              // test de Fisher: probabilidad de verla por puro azar
```

Pruebas / tests: `node prueba.mjs`.

## De dónde sale / Where it comes from

Del motor de MATLAB que hice para mi trabajo de fin de grado en Ingeniería de la Energía (2015), donde busqué ciclos en el mercado del gas natural licuado. Este es nuevo, en JavaScript. Las pruebas comprueban que reproduce aquel resultado con `ejemplos/gnl.json`, una serie recuperada del gráfico de la presentación, con valores aproximados.

*From the MATLAB engine I wrote for my 2015 degree thesis in Energy Engineering, which looked for cycles in the liquefied natural gas market. This one is new, in JavaScript. The tests check that it reproduces that result.*

## Referencias / References

- R. A. Fisher, «Tests of significance in harmonic analysis», 1929.

Hecho en [Abantos Lab](https://abantoslab.com) con Claude Opus 5.6. Más / more: [Iris](https://github.com/mariodgr/iris), [PyEnergyX](https://github.com/mariodgr/pyenergyx), [Hogarfax](https://hogarfax.com).

## Licencia / License

[MIT](LICENSE). Se puede usar, modificar y publicar, conservando el aviso de autoría.
*Use it, change it and publish it, keeping the copyright notice.*
