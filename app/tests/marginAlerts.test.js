// Tests de utils/marginAlerts.js: el análisis de margen alternativo
// que trabaja con precio_estimado (lo usa el Simulador). Misma regla
// de fondo: margen por debajo del 65 % = plato a revisar.

import { describe, it, expect } from 'vitest';
import { calcularAnalisisMargenPlato, detectarAlertasMargen } from '../src/utils/marginAlerts';
import { ING } from './fixtures';

const INGREDIENTES = [
  { id: ING.atunFresco, nombre: 'Atún fresco', precio_estimado: 25.36, unidad_medida: 'kg' }
];

describe('análisis de margen de un plato', () => {
  it('atún a 25,36 €/kg: 0,15 kg en un PVP de 18 € -> coste 3,80 € y margen 78,9 %', () => {
    const plato = {
      id: 'p-tacos', nombre: 'Tacos de atún', precio_venta: 18,
      escandallo: [{ ingrediente_id: ING.atunFresco, nombre: 'Atún fresco', cantidad: 0.15 }]
    };
    const a = calcularAnalisisMargenPlato(plato, INGREDIENTES);
    expect(a.costeTotal).toBeCloseTo(3.804, 3);
    expect(a.foodCostPct).toBeCloseTo(21.1, 1);
    expect(a.margenPct).toBeCloseTo(78.9, 1);
    expect(a.beneficioEuros).toBeCloseTo(14.20, 2);
  });

  it('un ingrediente que no está en el catálogo cuesta 0 (no se inventa su precio)', () => {
    const plato = {
      id: 'p-x', nombre: 'Plato X', precio_venta: 10,
      escandallo: [{ ingrediente_id: 'no-existe', nombre: 'Desconocido', cantidad: 1 }]
    };
    const a = calcularAnalisisMargenPlato(plato, INGREDIENTES);
    expect(a.costeTotal).toBe(0);
    expect(a.desglose[0].precioUnitario).toBe(0);
  });

  it('sin plato no hay análisis', () => {
    expect(calcularAnalisisMargenPlato(null, INGREDIENTES)).toBeNull();
  });
});

describe('alertas de margen', () => {
  it('un plato con margen del 60 % genera alerta de advertencia con su ingrediente crítico', () => {
    const plato = {
      id: 'p-malo', nombre: 'Plato justo', precio_venta: 20,
      escandallo: [{ ingrediente_id: ING.atunFresco, nombre: 'Atún fresco', cantidad: 0.3157 }]
    };
    const alertas = detectarAlertasMargen([plato], INGREDIENTES);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].nivelRiesgo).toBe('advertencia');
    expect(alertas[0].ingredienteCritico).toBe('Atún fresco');
  });

  it('un plato con margen por debajo del 50 % es crítico', () => {
    const plato = {
      id: 'p-critico', nombre: 'Plato ruinoso', precio_venta: 10,
      escandallo: [{ ingrediente_id: ING.atunFresco, nombre: 'Atún fresco', cantidad: 0.25 }]
    };
    const alertas = detectarAlertasMargen([plato], INGREDIENTES);
    expect(alertas[0].nivelRiesgo).toBe('critico');
  });

  it('un plato sano (78,9 %) no genera alerta, y una entrada que no es lista devuelve []', () => {
    const plato = {
      id: 'p-tacos', nombre: 'Tacos de atún', precio_venta: 18,
      escandallo: [{ ingrediente_id: ING.atunFresco, nombre: 'Atún fresco', cantidad: 0.15 }]
    };
    expect(detectarAlertasMargen([plato], INGREDIENTES)).toHaveLength(0);
    expect(detectarAlertasMargen(null, INGREDIENTES)).toEqual([]);
  });
});
