// Tests del detector de posibles albaranes duplicados
// (utils/avisos.js): mismo proveedor + misma fecha + mismo importe.
// El caso central es real, verificado contra la base de datos el
// 2026-12-28: el par de La Marea 382612 / 882612 (fixtures.js).
// La función solo detecta: ningún test espera que toque datos.

import { describe, it, expect } from 'vitest';
import { calcularAvisos, calcularDuplicados, lineasCoinciden, numerosParecidos } from '../src/utils/avisos';
import { ALBARANES_DUPLICADOS_LA_MAREA } from './fixtures';

function alb(id, numero, fecha, proveedor, importe, items = []) {
  return { id, numero, fecha, proveedor, importe, items };
}

describe('posibles albaranes duplicados', () => {
  it('el par real de La Marea salta, con las líneas idénticas y el número a un dígito', () => {
    const pares = calcularDuplicados(ALBARANES_DUPLICADOS_LA_MAREA);
    expect(pares).toHaveLength(1);
    const par = pares[0];
    expect(par.a.numero).toBe('382612');
    expect(par.b.numero).toBe('882612');
    expect(par.a.proveedor).toBe('PESCADOS Y MARISCOS LA MAREA');
    expect(par.importe).toBeCloseTo(102.54, 2);
    expect(par.lineasCoinciden).toBe(true);
    expect(par.numerosParecidos).toBe(true);
  });

  it('mismo importe y mismo proveedor pero OTRA fecha: no salta', () => {
    const pares = calcularDuplicados([
      alb('x1', '100', '18/5/2026', 'PESCADOS Y MARISCOS LA MAREA', 102.54),
      alb('x2', '101', '19/5/2026', 'PESCADOS Y MARISCOS LA MAREA', 102.54)
    ]);
    expect(pares).toHaveLength(0);
  });

  it('mismo importe y misma fecha pero OTRO proveedor: no salta', () => {
    const pares = calcularDuplicados([
      alb('x1', '100', '18/5/2026', 'PESCADOS Y MARISCOS LA MAREA', 102.54),
      alb('x2', '101', '18/5/2026', 'CARNICAS EL CHULETÓN', 102.54)
    ]);
    expect(pares).toHaveLength(0);
  });

  it('mismo proveedor, fecha e importe pero líneas distintas: salta sin el refuerzo de líneas', () => {
    const pares = calcularDuplicados([
      alb('x1', '500', '3/6/2026', 'ULTRAMARINOS EL MUNDO', 60.00, [
        { producto: 'Aceite', cantidad: 2, precioUnit: 30 }
      ]),
      alb('x2', '761', '3/6/2026', 'ULTRAMARINOS EL MUNDO', 60.00, [
        { producto: 'Vinagre', cantidad: 6, precioUnit: 10 }
      ])
    ]);
    expect(pares).toHaveLength(1);
    expect(pares[0].lineasCoinciden).toBe(false);
    expect(pares[0].numerosParecidos).toBe(false);
  });

  it('el mismo registro repetido en la lista (mismo id) no es un duplicado', () => {
    const uno = ALBARANES_DUPLICADOS_LA_MAREA[0];
    expect(calcularDuplicados([uno, uno])).toHaveLength(0);
  });

  it('importe cero o ausente nunca acusa: sin importe real no hay señal', () => {
    const pares = calcularDuplicados([
      alb('x1', '100', '18/5/2026', 'PESCADOS Y MARISCOS LA MAREA', 0),
      alb('x2', '101', '18/5/2026', 'PESCADOS Y MARISCOS LA MAREA', 0)
    ]);
    expect(pares).toHaveLength(0);
  });

  it('tres albaranes iguales dan los tres pares posibles', () => {
    const pares = calcularDuplicados([
      alb('x1', '100', '18/5/2026', 'LA MAREA', 50),
      alb('x2', '101', '18/5/2026', 'LA MAREA', 50),
      alb('x3', '102', '18/5/2026', 'LA MAREA', 50)
    ]);
    expect(pares).toHaveLength(3);
  });

  it('calcularAvisos integra los duplicados y los suma al contador de avisos', () => {
    const avisos = calcularAvisos(ALBARANES_DUPLICADOS_LA_MAREA, []);
    expect(avisos.duplicados).toHaveLength(1);
    expect(avisos.numAvisos).toBe(1);
  });
});

describe('refuerzos del detector', () => {
  it('numerosParecidos: un solo dígito distinto y misma longitud', () => {
    expect(numerosParecidos('382612', '882612')).toBe(true);
    expect(numerosParecidos('382612', '382612')).toBe(false); // iguales no: eso sería el mismo número
    expect(numerosParecidos('382612', '883612')).toBe(false); // dos dígitos distintos
    expect(numerosParecidos('38261', '882612')).toBe(false); // distinta longitud
  });

  it('lineasCoinciden: el orden de las líneas no importa; cantidad o precio distintos, sí', () => {
    const a = alb('a', '1', '1/1/2026', 'X', 10, [
      { producto: 'Calamar', cantidad: 4.18, precioUnit: 14.96 },
      { producto: 'Sardina ahumada', cantidad: 1.92, precioUnit: 20.84 }
    ]);
    const b = alb('b', '2', '1/1/2026', 'X', 10, [
      { producto: 'Sardina ahumada', cantidad: 1.92, precioUnit: 20.84 },
      { producto: 'Calamar', cantidad: 4.18, precioUnit: 14.96 }
    ]);
    const c = alb('c', '3', '1/1/2026', 'X', 10, [
      { producto: 'Calamar', cantidad: 4.18, precioUnit: 14.96 },
      { producto: 'Sardina ahumada', cantidad: 2.00, precioUnit: 20.84 }
    ]);
    expect(lineasCoinciden(a, b)).toBe(true);
    expect(lineasCoinciden(a, c)).toBe(false);
    expect(lineasCoinciden(a, alb('d', '4', '1/1/2026', 'X', 10, []))).toBe(false);
  });
});
