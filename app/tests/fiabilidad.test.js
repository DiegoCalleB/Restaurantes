// Tests de utils/fiabilidad.js: cuándo un coste es de fiar y los
// candidatos reales de precio para los ingredientes ambiguos.

import { describe, it, expect } from 'vitest';
import { fiabilidadPlato, textoFiabilidad, normalizarNombre, candidatoPara } from '../src/utils/fiabilidad';

describe('fiabilidad de un plato', () => {
  it('todos los ingredientes con precio -> coste fiable', () => {
    const f = fiabilidadPlato({ ingredientes: [{ nombre: 'A', tienePrecio: true }, { nombre: 'B', tienePrecio: true }] });
    expect(f).toMatchObject({ total: 2, conPrecio: 2, faltan: 0, fiable: true });
    expect(f.nombresFaltan).toEqual([]);
  });

  it('un solo ingrediente sin precio ya rompe la fiabilidad', () => {
    const f = fiabilidadPlato({ ingredientes: [{ nombre: 'A', tienePrecio: true }, { nombre: 'Pan de Hamburguesa', tienePrecio: false }] });
    expect(f.fiable).toBe(false);
    expect(f.faltan).toBe(1);
    expect(f.nombresFaltan).toEqual(['Pan de Hamburguesa']);
  });

  it('sin receta no se puede decir que el coste sea fiable', () => {
    expect(fiabilidadPlato({ ingredientes: [] }).fiable).toBe(false);
    expect(fiabilidadPlato({}).fiable).toBe(false);
    expect(fiabilidadPlato(null).fiable).toBe(false);
  });

  it('el texto lo dice en humano y en singular/plural bien', () => {
    expect(textoFiabilidad({ ingredientes: [] })).toBe('Sin receta: coste sin calcular');
    expect(textoFiabilidad({ ingredientes: [{ tienePrecio: true }] })).toBe('Coste fiable');
    expect(textoFiabilidad({ ingredientes: [{ tienePrecio: false }] })).toBe('Te falta 1 precio para fiarte de este coste');
    expect(textoFiabilidad({ ingredientes: [{ tienePrecio: false }, { tienePrecio: false }] })).toBe('Te faltan 2 precios para fiarte de este coste');
  });
});

describe('normalización de nombres para cruzar candidatos', () => {
  it('minúsculas, sin acentos y espacios colapsados', () => {
    expect(normalizarNombre('  Jamón   Ibérico ')).toBe('jamon iberico');
    expect(normalizarNombre('HUEVO COCIDO')).toBe('huevo cocido');
    expect(normalizarNombre(null)).toBe('');
    expect(normalizarNombre(undefined)).toBe('');
  });
});

describe('candidatos reales de precio (salen de albaranes del restaurante)', () => {
  it('los huevos salen a 0,19 €/u (docena a 2,33 € de El Prado)', () => {
    for (const nombre of ['Huevo cocido', 'Huevo frito', 'Yema de huevo']) {
      const c = candidatoPara(nombre);
      expect(c.tipo).toBe('uno');
      expect(c.precio).toBe(0.19);
    }
  });

  it('«Carne de ternera» ofrece los 3 cortes reales con su precio', () => {
    const c = candidatoPara('Carne de ternera');
    expect(c.tipo).toBe('opciones');
    expect(c.opciones.map(o => o.precio)).toEqual([23.03, 12.15, 11.23]);
  });

  it('el pan de hamburguesa solo vale si es el brioche de 0,85 €', () => {
    const c = candidatoPara('Pan de Hamburguesa');
    expect(c.tipo).toBe('uno');
    expect(c.precio).toBe(0.85);
  });

  it('lo que no tiene candidato real devuelve null (se queda sin precio, no se inventa)', () => {
    expect(candidatoPara('Ingrediente que no existe')).toBeNull();
  });

  it('la salsa especial es manual: hay candidato de pasta curry, pero pasta no es salsa', () => {
    expect(candidatoPara('Salsa curry verde').tipo).toBe('manual');
    expect(candidatoPara('Salsa especial (mayonesa, kétchup, mostaza, pepinillo)').tipo).toBe('manual');
  });
});
