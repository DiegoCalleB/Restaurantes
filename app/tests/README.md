# Tests de la app

Suite de tests unitarios de la lógica de dinero de la app. Se corre con:

```bash
cd app
npm test
```

Usa Vitest (el mismo ecosistema que Vite) y no necesita base de datos
ni red: todo son funciones puras con datos de ejemplo en
`tests/fixtures.js`. Esas fixtures son CIFRAS REALES verificadas a
mano contra producción (albaranes del restaurante, auditorías de
diciembre de 2026), no números inventados: si un test falla, o ha
cambiado la lógica o han cambiado los datos, y en ambos casos hay que
mirar antes de tocar nada.

## Qué cubre cada archivo

- `calculos.test.js` — `src/utils/calculos.js`: precio actual de un
  ingrediente (manda la fecha del albarán, no el orden de carga),
  coste de un plato desde su receta, margen bruto, PVP recomendado y
  la regla de que la app nunca sugiere bajar un PVP.
- `avisos.test.js` — `src/utils/avisos.js`: sobreprecios (las 16
  líneas reales marcadas suman 211,16 €; la trufa de ALB-817702,
  81,80 €), platos que no rentan (solo con coste fiable), compras
  habituales que no han entrado y la recomendación única.
- `proveedores.test.js` — `src/utils/proveedores.js`: las mismas
  cifras repartidas por proveedor (Ultramarinos 107,37 €, El Chuletón
  77,88 €…), variación de precio de productos repetidos y evolución
  mensual de gasto.
- `fiabilidad.test.js` — `src/utils/fiabilidad.js`: cuándo un coste
  es de fiar y los candidatos reales de precio de los ingredientes
  ambiguos (el huevo a 0,19 €, los tres cortes de ternera…).
- `marginAlerts.test.js` — `src/utils/marginAlerts.js`: el análisis
  de margen que trabaja con precio_estimado (Simulador).
- `duplicados.test.js` — `src/utils/avisos.js`: el detector de
  posibles albaranes duplicados (la pareja real de La Marea).
- `cierreCaja.test.js` — `src/utils/cierreCaja.js`: la tarjeta
  «Cierre de caja de hoy» del Panel (food cost medio de los platos
  con escandallo, con el 28 % objetivo cuando no hay ninguno).
- `mensajeError.test.js` — `src/utils/mensajeError.js`: que ningún
  error técnico (clave, permisos, 401, red) llegue a la pantalla:
  todo sale en español llano y sin prometer una causa.

## Hallazgo anotado

Un plato con coste pero PVP 0 (sin precio de venta puesto; hoy no
existe ninguno en la carta) sale con margen 0 % y alerta de margen
activada. Es el comportamiento que la app ya tenía; está documentado
en `calculos.test.js` por si un día aparece un plato así y hay que
decidir si eso es «no renta» o «dato incompleto».
