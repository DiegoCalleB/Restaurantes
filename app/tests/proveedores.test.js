// Tests de utils/proveedores.js: las mismas cifras de sobreprecio
// que Avisos, repartidas por proveedor, y la variación de precio de
// los productos repetidos (última compra frente a la media de las
// anteriores, por fecha de albarán).

import { describe, it, expect } from 'vitest';
import { estadisticasProveedores, parseFecha } from '../src/utils/proveedores';
import { ALBARANES_16_SOBREPRECIOS, ALBARANES_SOLOMILLO_SIN_MOTIVO } from './fixtures';

const PROVEEDORES = [
  { id: 'p-ultra', nombre: 'ULTRAMARINOS EL MUNDO' },
  { id: 'p-chuleton', nombre: 'CARNICAS EL CHULETÓN' },
  { id: 'p-marea', nombre: 'PESCADOS Y MARISCOS LA MAREA' },
  { id: 'p-huerta', nombre: 'FRUTAS Y VERDURAS LA HUERTA' }
];

describe('sobreprecio por proveedor (las cifras de la PR #12)', () => {
  const stats = estadisticasProveedores(ALBARANES_16_SOBREPRECIOS, PROVEEDORES);

  it('Ultramarinos El Mundo: 107,37 € pagados de más', () => {
    expect(stats.get('p-ultra').sobreprecioEuros).toBeCloseTo(107.37, 2);
  });

  it('Cárnicas El Chuletón: 77,88 € pagados de más', () => {
    expect(stats.get('p-chuleton').sobreprecioEuros).toBeCloseTo(77.88, 2);
  });

  it('La Marea: 19,52 € y La Huerta: 6,39 €; entre todos, los 211,16 € de Avisos', () => {
    expect(stats.get('p-marea').sobreprecioEuros).toBeCloseTo(19.52, 2);
    expect(stats.get('p-huerta').sobreprecioEuros).toBeCloseTo(6.39, 2);
    const total = [...stats.values()].reduce((s, x) => s + x.sobreprecioEuros, 0);
    expect(total).toBeCloseTo(211.16, 2);
  });

  it('cuenta las líneas marcadas de cada proveedor', () => {
    expect(stats.get('p-ultra').lineasMarcadas).toBe(6);
    expect(stats.get('p-chuleton').lineasMarcadas).toBe(4);
    expect(stats.get('p-marea').lineasMarcadas).toBe(4);
    expect(stats.get('p-huerta').lineasMarcadas).toBe(2);
  });
});

describe('variación de precio en productos repetidos', () => {
  it('solomillo en El Chuletón: última compra 23,03 € frente a 25,21 € de media anterior (-8,6 %)', () => {
    const stats = estadisticasProveedores(ALBARANES_SOLOMILLO_SIN_MOTIVO, PROVEEDORES);
    const v = stats.get('p-chuleton').variaciones.find(x => x.producto === 'Solomillo Ternera');
    expect(v.ultimo).toBe(23.03);
    expect(v.mediaPrevias).toBeCloseTo(25.21, 2);
    expect(v.variacionPct).toBeCloseTo(-8.6, 1);
    expect(v.numCompras).toBe(4);
  });

  it('un producto comprado una sola vez no tiene variación que enseñar', () => {
    const stats = estadisticasProveedores(ALBARANES_16_SOBREPRECIOS, PROVEEDORES);
    const v = stats.get('p-ultra').variaciones.find(x => x.producto === 'Trufa negra (ud)');
    expect(v).toBeUndefined();
  });
});

describe('evolución de gasto por mes', () => {
  it('ALB-881667: junio de 2026 suma sus 610,66 € reales', () => {
    const albs = [{
      id: 'alb-881667', numero: 'ALB-881667', fecha: '5/6/2026',
      proveedor: 'CARNICAS EL CHULETÓN', importe: 610.66, estado: 'incidencia', items: []
    }];
    const stats = estadisticasProveedores(albs, PROVEEDORES);
    const evo = stats.get('p-chuleton').evolucion;
    expect(evo).toHaveLength(1);
    expect(evo[0].name).toBe('jun 26');
    expect(evo[0].importe).toBe(610.66);
    expect(stats.get('p-chuleton').compras[0].numero).toBe('ALB-881667');
    expect(stats.get('p-chuleton').albaranesConIncidencia).toBe(1);
  });

  it('un proveedor sin albaranes da todo a cero y vacío, sin romperse', () => {
    const stats = estadisticasProveedores([], PROVEEDORES);
    const u = stats.get('p-ultra');
    expect(u.evolucion).toEqual([]);
    expect(u.compras).toEqual([]);
    expect(u.sobreprecioEuros).toBe(0);
    expect(u.variacionPrincipal).toBeNull();
  });
});

describe('parseFecha (las fechas llegan como texto es-ES)', () => {
  it('entiende el formato de useAppData y el ISO', () => {
    const d1 = parseFecha('22/6/2026');
    expect([d1.getFullYear(), d1.getMonth(), d1.getDate()]).toEqual([2026, 5, 22]);
    const d2 = parseFecha('2026-06-22');
    expect([d2.getFullYear(), d2.getMonth(), d2.getDate()]).toEqual([2026, 5, 22]);
  });

  it('lo que no se entiende devuelve null, no una fecha inventada', () => {
    expect(parseFecha(null)).toBeNull();
    expect(parseFecha('')).toBeNull();
    expect(parseFecha('ayer')).toBeNull();
  });
});
