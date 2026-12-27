// Tests de utils/calculos.js: precio actual, coste de plato, margen,
// PVP recomendado y sugerencia de PVP. Son los cálculos de los que
// salen todas las cifras de la demo: si se rompen, la app miente en
// euros. Fixtures reales en tests/fixtures.js.

import { describe, it, expect } from 'vitest';
import {
  estadisticasPreciosDesdeAlbaranes,
  calcularLineasEscandallo,
  calcularMargen,
  calcularPvpRecomendado,
  esSugerenciaPvp
} from '../src/utils/calculos';
import { fiabilidadPlato } from '../src/utils/fiabilidad';
import { ING, ALBARANES_CRUDOS_SOLOMILLO, RECETA_HAMBURGUESA, STATS_CARNE_PICADA } from './fixtures';

describe('precio actual de un ingrediente (manda la fecha, no el orden de carga)', () => {
  it('solomillo: el actual es 23,03 € (10/07), no 27,63 € aunque se cargó después', () => {
    const stats = estadisticasPreciosDesdeAlbaranes(ALBARANES_CRUDOS_SOLOMILLO);
    const s = stats[ING.solomillo];
    expect(s.current).toBe(23.03);
    expect(s.albaranId).toBe('alb-439043');
  });

  it('solomillo: la compra anterior es la del 27/06 (22,25 €) y la variación es +3,5 %', () => {
    const stats = estadisticasPreciosDesdeAlbaranes(ALBARANES_CRUDOS_SOLOMILLO);
    const s = stats[ING.solomillo];
    expect(s.previous).toBe(22.25);
    expect(s.percentChange).toBeCloseTo(3.5, 1);
    expect(s.isAlert).toBe(false);
  });

  it('con una sola compra, anterior = actual y variación 0', () => {
    const stats = estadisticasPreciosDesdeAlbaranes([
      { id: 'a1', fecha: '2026-07-01', creado_en: '2026-08-01T00:00:00+00:00', lineas_albaran: [{ ingrediente_base_id: 'ing-x', precio_unitario: 4.5 }] }
    ]);
    expect(stats['ing-x']).toMatchObject({ current: 4.5, previous: 4.5, percentChange: 0, isAlert: false });
  });

  it('una subida de más del 5 % entre las dos últimas compras marca alerta', () => {
    // Caso sintético de borde (no es un dato real): 10,00 -> 11,00 = +10 %.
    const stats = estadisticasPreciosDesdeAlbaranes([
      { id: 'a1', fecha: '2026-06-01', creado_en: '2026-08-01T00:00:00+00:00', lineas_albaran: [{ ingrediente_base_id: 'ing-x', precio_unitario: 10 }] },
      { id: 'a2', fecha: '2026-06-15', creado_en: '2026-08-01T00:01:00+00:00', lineas_albaran: [{ ingrediente_base_id: 'ing-x', precio_unitario: 11 }] }
    ]);
    expect(stats['ing-x'].current).toBe(11);
    expect(stats['ing-x'].previous).toBe(10);
    expect(stats['ing-x'].percentChange).toBeCloseTo(10, 5);
    expect(stats['ing-x'].isAlert).toBe(true);
  });

  it('ignora líneas sin ingrediente enlazado o con precio 0', () => {
    const stats = estadisticasPreciosDesdeAlbaranes([
      {
        id: 'a1', fecha: '2026-07-01', creado_en: '2026-08-01T00:00:00+00:00',
        lineas_albaran: [
          { ingrediente_base_id: null, precio_unitario: 9.99 },
          { ingrediente_base_id: 'ing-x', precio_unitario: 0 }
        ]
      }
    ]);
    expect(stats).toEqual({});
  });

  it('sin albaranes, no hay estadísticas', () => {
    expect(estadisticasPreciosDesdeAlbaranes([])).toEqual({});
    expect(estadisticasPreciosDesdeAlbaranes()).toEqual({});
  });
});

describe('coste de un plato desde su receta', () => {
  it('Hamburguesa Clásica: coste 2,25 € con la carne picada a 11,23 €/kg', () => {
    const { lineas, costeTotal } = calcularLineasEscandallo(RECETA_HAMBURGUESA, STATS_CARNE_PICADA);
    expect(costeTotal).toBeCloseTo(2.25, 2);
    const carne = lineas.find(l => l.ingredienteId === ING.carnePicada);
    expect(carne.coste).toBeCloseTo(2.246, 3);
    expect(carne.tienePrecio).toBe(true);
    expect(carne.precioReferencia).toBe(11.23);
  });

  it('Hamburguesa Clásica: el pan sin precio cuenta 0 € y el plato NO es fiable', () => {
    const { lineas } = calcularLineasEscandallo(RECETA_HAMBURGUESA, STATS_CARNE_PICADA);
    const pan = lineas.find(l => l.ingredienteId === ING.panHamburguesa);
    expect(pan.coste).toBe(0);
    expect(pan.tienePrecio).toBe(false);
    const f = fiabilidadPlato({ ingredientes: lineas });
    expect(f.fiable).toBe(false);
    expect(f.nombresFaltan).toEqual(['Pan de Hamburguesa']);
  });

  it('sin compras enlazadas se usa el precio_estimado confirmado por la persona', () => {
    const receta = [{
      plato_id: 'p', ingrediente_id: 'ing-huevo', cantidad: 2,
      ingredientes_base: { nombre: 'Huevo cocido', unidad_medida: 'u', precio_estimado: 0.19, alergenos: [] }
    }];
    const { lineas, costeTotal } = calcularLineasEscandallo(receta, {});
    expect(lineas[0].precioReferencia).toBe(0.19);
    expect(lineas[0].tienePrecio).toBe(true);
    expect(costeTotal).toBeCloseTo(0.38, 5);
  });

  it('propaga la alerta de subida de precio de un ingrediente al plato', () => {
    const stats = { 'ing-x': { current: 11, previous: 10, percentChange: 10, isAlert: true, albaranId: 'a2' } };
    const receta = [{
      plato_id: 'p', ingrediente_id: 'ing-x', cantidad: 1,
      ingredientes_base: { nombre: 'Producto X', unidad_medida: 'kg', precio_estimado: 0, alergenos: [] }
    }];
    const { hasPriceRise } = calcularLineasEscandallo(receta, stats);
    expect(hasPriceRise).toBe(true);
  });

  it('receta vacía: coste 0 y sin subida', () => {
    const { lineas, costeTotal, hasPriceRise } = calcularLineasEscandallo([], {});
    expect(lineas).toEqual([]);
    expect(costeTotal).toBe(0);
    expect(hasPriceRise).toBe(false);
  });
});

describe('margen bruto (con las cifras verificadas de producción)', () => {
  it('Brioche de sardina: coste 3,35 € y PVP 14,90 € -> margen 77,5 %', () => {
    const m = calcularMargen(3.35, 14.9);
    expect(m.margenPct).toBeCloseTo(77.5, 1);
    expect(m.margenEuros).toBeCloseTo(11.55, 2);
    expect(m.hasAlert).toBe(false);
  });

  it('Tacos de atún: coste 4,41 € y PVP 18 € -> margen 75,5 % y food cost 24,5 %', () => {
    const m = calcularMargen(4.41, 18);
    expect(m.margenPct).toBeCloseTo(75.5, 1);
    expect(m.foodCostPct).toBeCloseTo(24.5, 1);
    expect(m.hasAlert).toBe(false);
  });

  it('margen por debajo del 65 % con coste real -> alerta', () => {
    const m = calcularMargen(8, 20);
    expect(m.margenPct).toBeCloseTo(60, 5);
    expect(m.hasAlert).toBe(true);
  });

  it('sin coste no hay alerta, aunque el margen salga 100 % (no se juzga lo que no se sabe)', () => {
    const m = calcularMargen(0, 12);
    expect(m.margenPct).toBe(100);
    expect(m.hasAlert).toBe(false);
  });

  it('PVP 0 con coste: el margen calculado es 0 % y la alerta salta (comportamiento actual, anotado)', () => {
    // HALLAZGO menor (2026-12-27, al montar esta suite): un plato con
    // coste pero PVP 0 —un plato sin precio de venta puesto, que hoy
    // no existe en la carta real— sale con margen 0 % y hasAlert en
    // verdadero, porque la regla es «coste > 0 y margen < 65 %» sin
    // excepción para PVP 0. Es el comportamiento que la app ya tenía
    // antes de la extracción; se deja documentado aquí en vez de
    // cambiarlo en silencio. Si un día aparece un plato sin PVP,
    // habrá que decidir si eso es «no renta» o «dato incompleto».
    const m = calcularMargen(3, 0);
    expect(m.margenPct).toBe(0);
    expect(m.hasAlert).toBe(true);
  });
});

describe('PVP recomendado y sugerencia de PVP', () => {
  it('el recomendado busca el 30 % de food cost, redondeado hacia arriba a 0,50 €', () => {
    // Coste 6 € -> PVP teórico 20 € exactos.
    expect(calcularPvpRecomendado(6, 15)).toBe(20);
    // Coste 2,246 € (la Hamburguesa) -> 7,4866… -> 7,50 €.
    expect(calcularPvpRecomendado(2.246, 12)).toBe(7.5);
  });

  it('sin coste conocido, el recomendado es el PVP actual (no se recomienda nada)', () => {
    expect(calcularPvpRecomendado(0, 12)).toBe(12);
  });

  it('Hamburguesa Clásica: NUNCA se sugiere bajar de 12 € a 7,50 € (el bug de la PR #13)', () => {
    const hamburguesa = { pvpRecomendado: calcularPvpRecomendado(2.246, 12), precioVenta: 12 };
    expect(hamburguesa.pvpRecomendado).toBe(7.5);
    expect(esSugerenciaPvp(hamburguesa)).toBe(false);
  });

  it('sí se sugiere cuando el recomendado supera al actual', () => {
    expect(esSugerenciaPvp({ pvpRecomendado: 20, precioVenta: 15 })).toBe(true);
  });

  it('recomendado igual al actual no es sugerencia', () => {
    expect(esSugerenciaPvp({ pvpRecomendado: 15, precioVenta: 15 })).toBe(false);
    expect(esSugerenciaPvp({})).toBe(false);
    expect(esSugerenciaPvp(null)).toBe(false);
  });
});
