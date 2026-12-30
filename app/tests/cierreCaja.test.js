import { describe, it, expect } from 'vitest';
import { calcularCierreCaja } from '../src/utils/cierreCaja.js';

// calcularCierreCaja alimenta la tarjeta «Cierre de caja de hoy» del Panel:
// ventas del día tecleadas a mano + food cost medio de los platos con
// escandallo completo. Estos tests fijan su comportamiento actual.

describe('calcularCierreCaja — sin ventas no hay cálculo', () => {
  it('con ventas 0 devuelve el bloque de arranque (food cost objetivo 28 %)', () => {
    const r = calcularCierreCaja({ ventasBrutas: 0, platos: [] });
    expect(r.ventasBrutas).toBe(0);
    expect(r.costeMateriaPrima).toBe(0);
    expect(r.margenEuros).toBe(0);
    expect(r.foodCostPct).toBe(28);
    expect(r.margenPct).toBe(72);
    expect(r.insight).toContain('Introduce las ventas totales del día');
  });

  it('con ventas negativas o texto no numérico hace lo mismo', () => {
    expect(calcularCierreCaja({ ventasBrutas: -50, platos: [] }).ventasBrutas).toBe(0);
    expect(calcularCierreCaja({ ventasBrutas: 'abc', platos: [] }).ventasBrutas).toBe(0);
    expect(calcularCierreCaja({}).ventasBrutas).toBe(0);
  });
});

describe('calcularCierreCaja — sin platos con escandallo usa el 28 % objetivo', () => {
  it('1.000 € de ventas → 280 € de materia prima y 720 € de margen', () => {
    const r = calcularCierreCaja({ ventasBrutas: 1000, platos: [] });
    expect(r.foodCostPct).toBe(28);
    expect(r.costeMateriaPrima).toBe(280);
    expect(r.margenEuros).toBe(720);
    expect(r.margenPct).toBe(72);
    expect(r.insight).toContain('Día de margen alto');
  });

  it('los platos sin coste o sin precio no entran en la media', () => {
    const platos = [
      { coste: 0, precio_venta: 12 },
      { coste: 3, precio_venta: 0 },
      { coste: 3 },
    ];
    const r = calcularCierreCaja({ ventasBrutas: 500, platos });
    expect(r.foodCostPct).toBe(28);
    expect(r.costeMateriaPrima).toBe(140);
  });
});

describe('calcularCierreCaja — con escandallos reales', () => {
  it('un plato al 24,5 % de food cost (Tacos de atún: 4,41 € sobre 18 €)', () => {
    const platos = [{ coste: 4.41, precio_venta: 18 }];
    const r = calcularCierreCaja({ ventasBrutas: 1000, platos });
    expect(r.foodCostPct).toBe(24.5);
    expect(r.costeMateriaPrima).toBe(245);
    expect(r.margenEuros).toBe(755);
    expect(r.margenPct).toBe(75.5);
    expect(r.insight).toContain('Día de margen alto');
  });

  it('la media de varios platos se redondea a un decimal', () => {
    const platos = [
      { coste: 4.41, precio_venta: 18 }, // 24,5 %
      { coste: 3.35, pvp: 15 },          // 22,333… % (acepta pvp en vez de precio_venta)
    ];
    const r = calcularCierreCaja({ ventasBrutas: 200, platos });
    expect(r.foodCostPct).toBe(23.4); // (24,5 + 22,333…)/2 = 23,4166… → 23,4
    expect(r.costeMateriaPrima).toBe(46.8);
    expect(r.margenEuros).toBe(153.2);
  });

  it('un food cost disparado deja el aviso de cierre justo', () => {
    const platos = [{ coste: 8, precio_venta: 10 }]; // 80 % de food cost
    const r = calcularCierreCaja({ ventasBrutas: 300, platos });
    expect(r.foodCostPct).toBe(80);
    expect(r.costeMateriaPrima).toBe(240);
    expect(r.margenEuros).toBe(60);
    expect(r.margenPct).toBe(20);
    expect(r.insight).toContain('Cierre justo de margen');
  });

  it('la franja intermedia da el aviso de buen cierre', () => {
    const platos = [{ coste: 3.2, precio_venta: 10 }]; // 32 % → margen 68 %
    const r = calcularCierreCaja({ ventasBrutas: 100, platos });
    expect(r.margenPct).toBe(68);
    expect(r.insight).toContain('Buen cierre de caja');
  });
});
