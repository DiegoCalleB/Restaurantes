// Tests de utils/avisos.js: sobreprecios, platos que no rentan,
// compras habituales que no han entrado y la recomendación única.
// Todas las cifras son las verificadas en producción (fixtures.js).

import { describe, it, expect } from 'vitest';
import { calcularAvisos, calcularComprasHabituales, textoReclamacion, urlWhatsApp } from '../src/utils/avisos';
import { ALBARANES_16_SOBREPRECIOS, ALBARANES_SOLOMILLO_SIN_MOTIVO, ALBARANES_PASTA_CURRY } from './fixtures';

describe('sobreprecios (las 16 líneas reales marcadas)', () => {
  const avisos = calcularAvisos(ALBARANES_16_SOBREPRECIOS, []);

  it('son 16 líneas y el total pagado de más es 211,16 €', () => {
    expect(avisos.sobreprecios).toHaveLength(16);
    expect(avisos.sobrecosteTotal).toBeCloseTo(211.16, 2);
    expect(avisos.numAvisos).toBe(16);
  });

  it('el mayor es la trufa negra de ALB-817702: 81,80 € de más', () => {
    const top = avisos.sobreprecios[0];
    expect(top.producto).toBe('Trufa negra (ud)');
    expect(top.numero).toBe('ALB-817702');
    expect(top.proveedor).toBe('ULTRAMARINOS EL MUNDO');
    expect(top.precioUnit).toBe(31.08);
    expect(top.media).toBeCloseTo(26.99, 2);
    expect(top.sobrecoste).toBeCloseTo(81.80, 2);
  });

  it('solomillo de ALB-881667: 56,29 € de más, un +16,7 % sobre la media', () => {
    const s = avisos.sobreprecios.find(x => x.producto === 'Solomillo Ternera');
    expect(s.numero).toBe('ALB-881667');
    expect(s.sobrecoste).toBeCloseTo(56.29, 2);
    const pct = ((s.precioUnit / s.media) - 1) * 100;
    expect(pct).toBeCloseTo(16.7, 1);
  });

  it('la recomendación única es reclamar la trufa (lo de más euros)', () => {
    expect(avisos.recomendacion.tipo).toBe('sobreprecio');
    expect(avisos.recomendacion.texto).toContain('81,80');
    expect(avisos.recomendacion.texto).toContain('Trufa negra (ud)');
    expect(avisos.recomendacion.texto).toContain('ALB-817702');
  });

  it('el texto de reclamación lleva proveedor, albarán y los 81,80 €', () => {
    const texto = textoReclamacion(avisos.sobreprecios[0]);
    expect(texto).toContain('ULTRAMARINOS EL MUNDO');
    expect(texto).toContain('ALB-817702');
    expect(texto).toContain('81,80 €');
  });

  it('el gasto total suma los importes de los albaranes cargados', () => {
    const conImporte = calcularAvisos([{ numero: 'X', fecha: '1/1/2026', proveedor: 'P', importe: 100.5, items: [] }], []);
    expect(conImporte.gastoTotal).toBe(100.5);
    expect(conImporte.numAlbaranes).toBe(1);
  });
});

describe('sobreprecio sin motivo guardado (vía de reserva: media de las demás compras)', () => {
  it('solomillo sin motivo: la media sale de las otras 3 compras y el sobrecoste es 56,34 €', () => {
    // La media exacta es (25,75 + 22,25 + 23,03) / 3 = 23,6767 €, sin
    // el redondeo a 23,68 que la app guardó en el motivo; por eso el
    // sobrecoste por esta vía es 56,34 € y no 56,29 €. Las dos vías
    // están bien: la del motivo es la que enseñan Panel y Avisos.
    const avisos = calcularAvisos(ALBARANES_SOLOMILLO_SIN_MOTIVO, []);
    expect(avisos.sobreprecios).toHaveLength(1);
    const s = avisos.sobreprecios[0];
    expect(s.media).toBeCloseTo(23.6767, 3);
    expect(s.sobrecoste).toBeCloseTo(56.335, 2);
  });

  it('una línea marcada pero pagada por debajo de la media no cuenta como sobreprecio', () => {
    const albs = [{
      numero: 'X', fecha: '1/1/2026', proveedor: 'P', importe: 0,
      items: [{ producto: 'Algo', cantidad: 2, precioUnit: 5, flag: true, motivo: 'Sobreprecio detectado: €5.00 (Media: €6.00)' }]
    }];
    const avisos = calcularAvisos(albs, []);
    expect(avisos.sobreprecios).toHaveLength(0);
    expect(avisos.sobrecosteTotal).toBe(0);
  });

  it('las líneas sin marcar nunca cuentan, aunque sean caras', () => {
    const albs = [{
      numero: 'X', fecha: '1/1/2026', proveedor: 'P', importe: 0,
      items: [{ producto: 'Algo', cantidad: 2, precioUnit: 50, flag: false, motivo: null }]
    }];
    expect(calcularAvisos(albs, []).sobreprecios).toHaveLength(0);
  });
});

describe('platos que no rentan (solo con coste fiable)', () => {
  const brioche = {
    id: 'p-brioche', nombre: 'Brioche de sardina ahumada, pimiento y queso ahumado',
    precio_venta: 14.9, coste: 3.35, margenPct: 77.5,
    ingredientes: [{ ingredienteId: 'i1', tienePrecio: true }, { ingredienteId: 'i2', tienePrecio: true }]
  };
  const platoMaloFiable = {
    id: 'p-malo', nombre: 'Plato fiable que no renta',
    precio_venta: 20, coste: 8, margenPct: 60,
    ingredientes: [{ ingredienteId: 'i1', tienePrecio: true }]
  };
  const platoMaloSinPrecios = {
    id: 'p-mentira', nombre: 'Plato sin precios con margen bajo',
    precio_venta: 20, coste: 18, margenPct: 10,
    ingredientes: [{ ingredienteId: 'i9', tienePrecio: false }]
  };

  it('la Brioche (fiable, 77,5 %) no aparece como plato que no renta', () => {
    const avisos = calcularAvisos([], [brioche]);
    expect(avisos.noRentan).toHaveLength(0);
  });

  it('un plato fiable con margen < 65 % sí aparece, con su food cost', () => {
    const avisos = calcularAvisos([], [platoMaloFiable]);
    expect(avisos.noRentan).toHaveLength(1);
    expect(avisos.noRentan[0].foodCostPct).toBeCloseTo(40, 5);
  });

  it('un plato SIN coste fiable nunca se juzga, aunque su margen salga fatal', () => {
    const avisos = calcularAvisos([], [platoMaloSinPrecios]);
    expect(avisos.noRentan).toHaveLength(0);
    // Pero sí cuenta en el aviso agregado de precios por confirmar.
    expect(avisos.preciosPendientes.platosSinFiabilidad).toBe(1);
    expect(avisos.preciosPendientes.ingredientesSinPrecio).toBe(1);
  });

  it('sin sobreprecios ni habituales, la recomendación pasa a ser confirmar precios', () => {
    const avisos = calcularAvisos([], [brioche, platoMaloSinPrecios]);
    expect(avisos.recomendacion.tipo).toBe('precios');
  });
});

describe('compras habituales que no han entrado', () => {
  const HOY = new Date(2026, 11, 27); // 27/12/2026

  it('pasta curry verde: ritmo de 12 días, última compra hace 192 días -> salta el aviso', () => {
    const vencidas = calcularComprasHabituales(ALBARANES_PASTA_CURRY, HOY);
    expect(vencidas).toHaveLength(1);
    const v = vencidas[0];
    expect(v.producto).toBe('Pasta curry verde');
    expect(v.ritmoDias).toBe(12);
    expect(v.diasDesde).toBe(192);
    expect(v.retrasoDias).toBe(180);
    expect(v.cantidadHabitual).toBeCloseTo(2.28, 2);
    expect(v.proveedor).toBe('ULTRAMARINOS EL MUNDO');
    expect(v.numCompras).toBe(3);
  });

  it('un producto comprado solo 2 veces nunca salta, por antiguo que sea', () => {
    const dos = ALBARANES_PASTA_CURRY.slice(0, 2);
    expect(calcularComprasHabituales(dos, HOY)).toHaveLength(0);
  });

  it('una compra habitual al día no salta', () => {
    const alDia = [
      { id: 'a1', numero: 'X1', fecha: '1/12/2026', proveedor: 'P', items: [{ producto: 'Leche', cantidad: 2, precioUnit: 1 }] },
      { id: 'a2', numero: 'X2', fecha: '13/12/2026', proveedor: 'P', items: [{ producto: 'Leche', cantidad: 2, precioUnit: 1 }] },
      { id: 'a3', numero: 'X3', fecha: '25/12/2026', proveedor: 'P', items: [{ producto: 'Leche', cantidad: 2, precioUnit: 1 }] }
    ];
    expect(calcularComprasHabituales(alDia, HOY)).toHaveLength(0);
  });

  it('si el proveedor cambia entre compras, no se atribuye a ninguno', () => {
    const mixto = ALBARANES_PASTA_CURRY.map((a, i) => i === 1 ? { ...a, proveedor: 'OTRO PROVEEDOR' } : a);
    const vencidas = calcularComprasHabituales(mixto, HOY);
    expect(vencidas).toHaveLength(1);
    expect(vencidas[0].proveedor).toBeNull();
  });

  it('dos líneas del mismo producto el mismo día cuentan como una sola compra y suman cantidad', () => {
    const mismoDia = [
      { id: 'a1', numero: 'X1', fecha: '1/11/2026', proveedor: 'P', items: [{ producto: 'Harina', cantidad: 5, precioUnit: 1 }, { producto: 'Harina', cantidad: 3, precioUnit: 1 }] },
      { id: 'a2', numero: 'X2', fecha: '11/11/2026', proveedor: 'P', items: [{ producto: 'Harina', cantidad: 8, precioUnit: 1 }] },
      { id: 'a3', numero: 'X3', fecha: '21/11/2026', proveedor: 'P', items: [{ producto: 'Harina', cantidad: 8, precioUnit: 1 }] }
    ];
    const vencidas = calcularComprasHabituales(mismoDia, HOY);
    expect(vencidas).toHaveLength(1);
    expect(vencidas[0].numCompras).toBe(3);
    expect(vencidas[0].cantidadHabitual).toBeCloseTo(8, 5);
  });
});

describe('utilidades de Avisos', () => {
  it('urlWhatsApp codifica el texto y no lleva número (lo elige la persona)', () => {
    const url = urlWhatsApp('Hola: 81,80 € de más');
    expect(url.startsWith('https://api.whatsapp.com/send?text=')).toBe(true);
    expect(url).toContain(encodeURIComponent('81,80 €'));
    expect(url).not.toContain('phone=');
  });

  it('sin datos no hay avisos ni recomendación', () => {
    const avisos = calcularAvisos([], []);
    expect(avisos.numAvisos).toBe(0);
    expect(avisos.recomendacion).toBeNull();
    expect(avisos.sobrecosteTotal).toBe(0);
  });
});
