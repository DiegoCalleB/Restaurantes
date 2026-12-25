// Proveedores con datos reales: todo lo que enseña la pantalla de
// Proveedores se CALCULA de los albaranes y líneas ya cargados, igual
// que Avisos y el Panel que contesta. Antes esta pantalla pintaba una
// gráfica de muestra, una variación de precio aleatoria y un resumen
// de negociación inventado; eso se acabó: lo que no se puede calcular
// con los datos que hay, no se enseña.
//
// Reglas:
// - Evolución: gasto real del proveedor por mes natural, sumando el
//   importe de sus albaranes por su fecha. Si solo hay un mes, no hay
//   serie que pintar y la vista lista sus compras una a una.
// - Variación de precio: solo para productos que el proveedor ha
//   vendido más de una vez. Última compra (por fecha de albarán)
//   frente a la media de las anteriores, la misma idea que usa el
//   cálculo de sobreprecios de Avisos.
// - Sobreprecio: mismas cifras que Avisos, filtradas por proveedor:
//   líneas marcadas cuya compra salió por encima de la media de ese
//   producto (la media que la app guardó en el motivo al detectar la
//   incidencia; si no la hay, media de las demás compras del producto
//   en todos los albaranes cargados).

import { fmtEur } from './avisos';

export { fmtEur };

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Las fechas llegan formateadas por useAppData como texto es-ES
// («22/6/2026»). Si viniera en ISO («2026-06-22») también se entiende.
export function parseFecha(fecha) {
  if (!fecha) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha);
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]);
  const es = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(fecha);
  if (es) return new Date(+es[3], +es[2] - 1, +es[1]);
  return null;
}

function mediaDelMotivo(motivo) {
  const m = /Media:\s*€?\s*([\d]+[.,][\d]+)/.exec(motivo || '');
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

function claveProducto(producto) {
  return (producto || '').toLowerCase().trim();
}

// Devuelve un Map: clave del proveedor (su id, o su nombre si no hay
// id) -> estadísticas calculadas de sus albaranes.
export function estadisticasProveedores(albaranes = [], proveedores = []) {
  // Historial global de precios por producto (para la media de los
  // sobreprecios, igual que en Avisos).
  const preciosPorProducto = {};
  albaranes.forEach(a => (a.items || []).forEach(it => {
    const clave = claveProducto(it.producto);
    if (clave && it.precioUnit > 0) {
      if (!preciosPorProducto[clave]) preciosPorProducto[clave] = [];
      preciosPorProducto[clave].push(it.precioUnit);
    }
  }));

  const resultado = new Map();

  proveedores.forEach(p => {
    const delProv = albaranes.filter(a =>
      a.proveedor_id ? a.proveedor_id === p.id : a.proveedor === p.nombre
    );
    const conFecha = delProv
      .map(a => ({ a, fecha: parseFecha(a.fecha) }))
      .sort((x, y) => (x.fecha?.getTime() || 0) - (y.fecha?.getTime() || 0));

    // --- Evolución: gasto por mes natural ---
    const porMes = new Map();
    conFecha.forEach(({ a, fecha }) => {
      if (!fecha) return;
      const clave = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
      if (!porMes.has(clave)) {
        porMes.set(clave, {
          clave,
          name: `${MESES[fecha.getMonth()]} ${String(fecha.getFullYear()).slice(2)}`,
          importe: 0
        });
      }
      porMes.get(clave).importe += parseFloat(a.importe) || 0;
    });
    const evolucion = [...porMes.values()]
      .sort((x, y) => x.clave.localeCompare(y.clave))
      .map(m => ({ ...m, importe: Math.round(m.importe * 100) / 100 }));

    // --- Compras, de la más reciente a la más antigua ---
    const compras = [...conFecha]
      .sort((x, y) => (y.fecha?.getTime() || 0) - (x.fecha?.getTime() || 0))
      .map(({ a }) => ({
        id: a.id,
        numero: a.numero,
        fecha: a.fecha,
        importe: parseFloat(a.importe) || 0,
        estado: a.estado
      }));

    // --- Variación de precio en productos repetidos ---
    const comprasPorProducto = new Map();
    conFecha.forEach(({ a }) => (a.items || []).forEach(it => {
      const clave = claveProducto(it.producto);
      if (!clave || !(it.precioUnit > 0)) return;
      if (!comprasPorProducto.has(clave)) {
        comprasPorProducto.set(clave, { producto: it.producto, precios: [] });
      }
      comprasPorProducto.get(clave).precios.push(it.precioUnit);
    }));
    const variaciones = [];
    comprasPorProducto.forEach(({ producto, precios }) => {
      if (precios.length < 2) return;
      const ultimo = precios[precios.length - 1];
      const previas = precios.slice(0, -1);
      const mediaPrevias = previas.reduce((s, x) => s + x, 0) / previas.length;
      if (!(mediaPrevias > 0)) return;
      variaciones.push({
        producto,
        ultimo,
        mediaPrevias,
        variacionPct: ((ultimo - mediaPrevias) / mediaPrevias) * 100,
        numCompras: precios.length
      });
    });
    variaciones.sort((x, y) => Math.abs(y.variacionPct) - Math.abs(x.variacionPct));

    // --- Sobreprecio (mismas reglas que Avisos) e incidencias ---
    let sobreprecioEuros = 0;
    let lineasMarcadas = 0;
    delProv.forEach(a => (a.items || []).forEach(it => {
      if (!it.flag) return;
      lineasMarcadas += 1;
      let media = mediaDelMotivo(it.motivo);
      if (media === null) {
        const otros = (preciosPorProducto[claveProducto(it.producto)] || []).filter(x => x !== it.precioUnit);
        if (otros.length > 0) media = otros.reduce((s, x) => s + x, 0) / otros.length;
      }
      if (media !== null && it.precioUnit > media) {
        sobreprecioEuros += (it.precioUnit - media) * (it.cantidad || 0);
      }
    }));
    const albaranesConIncidencia = delProv.filter(a => a.estado === 'incidencia').length;

    resultado.set(p.id || p.nombre, {
      evolucion,
      compras,
      variaciones,
      variacionPrincipal: variaciones.length > 0 ? variaciones[0] : null,
      sobreprecioEuros,
      lineasMarcadas,
      albaranesConIncidencia
    });
  });

  return resultado;
}
