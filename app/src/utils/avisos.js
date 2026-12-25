// Avisos (Fase 4 del PLAN-PERFECTO): todo se CALCULA en el cliente a
// partir de los datos reales ya cargados. No se escribe nada en la base
// de datos y no se inventa ningún número: cada aviso enseña de dónde
// sale su cifra.
//
// Reglas:
// - Sobreprecios: cada línea de albarán marcada cuya compra salió por
//   encima de la media de ese producto (misma lógica que el Panel de la
//   Fase 3: la media preferida es la que la app guardó en el motivo al
//   detectar la incidencia; si no la hay, media de las demás compras
//   del mismo producto). El sobrecoste es (precio - media) × cantidad.
// - Platos que no rentan: SOLO platos con el coste FIABLE (todos sus
//   ingredientes con precio real, regla de la Fase 2) y margen por
//   debajo del 65 %, que es el umbral de alerta de margen que la app
//   ya usa en useAppData (hasAlert). Margen < 65 % es lo mismo que
//   food cost > 35 %. Un plato sin precios completos no se juzga:
//   su margen saldría inflado y sería mentir.
// - Precios por confirmar: UN aviso agregado con los platos a los que
//   les falta algún precio y cuántos ingredientes distintos son.

import { fiabilidadPlato } from './fiabilidad';

export const UMBRAL_MARGEN_MINIMO = 65; // % — el de useAppData (hasAlert)

export function fmtEur(n) {
  return (parseFloat(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function mediaDelMotivo(motivo) {
  const m = /Media:\s*€?\s*([\d]+[.,][\d]+)/.exec(motivo || '');
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

export function calcularAvisos(albaranes = [], platos = []) {
  // --- Sobreprecios ---
  const preciosPorProducto = {};
  albaranes.forEach(a => (a.items || []).forEach(it => {
    const clave = (it.producto || '').toLowerCase().trim();
    if (clave && it.precioUnit > 0) {
      if (!preciosPorProducto[clave]) preciosPorProducto[clave] = [];
      preciosPorProducto[clave].push(it.precioUnit);
    }
  }));

  const sobreprecios = [];
  albaranes.forEach(a => (a.items || []).forEach(it => {
    if (!it.flag) return;
    let media = mediaDelMotivo(it.motivo);
    if (media === null) {
      const clave = (it.producto || '').toLowerCase().trim();
      const otros = (preciosPorProducto[clave] || []).filter(p => p !== it.precioUnit);
      if (otros.length > 0) media = otros.reduce((s, p) => s + p, 0) / otros.length;
    }
    if (media !== null && it.precioUnit > media) {
      sobreprecios.push({
        albaranId: a.id,
        numero: a.numero,
        proveedor: a.proveedor,
        fecha: a.fecha,
        producto: it.producto,
        precioUnit: it.precioUnit,
        media,
        cantidad: it.cantidad || 0,
        sobrecoste: (it.precioUnit - media) * (it.cantidad || 0)
      });
    }
  }));
  sobreprecios.sort((x, y) => y.sobrecoste - x.sobrecoste);
  const sobrecosteTotal = sobreprecios.reduce((s, l) => s + l.sobrecoste, 0);

  // --- Platos que no rentan (solo con coste fiable) ---
  const noRentan = platos
    .filter(p => fiabilidadPlato(p).fiable && p.coste > 0 && (p.margenPct || 0) < UMBRAL_MARGEN_MINIMO)
    .map(p => ({
      platoId: p.id,
      nombre: p.nombre,
      pvp: p.precio_venta || 0,
      coste: p.coste || 0,
      margenPct: p.margenPct || 0,
      foodCostPct: (p.precio_venta || 0) > 0 ? ((p.coste || 0) / p.precio_venta) * 100 : 0
    }))
    .sort((x, y) => x.margenPct - y.margenPct);

  // --- Precios por confirmar (agregado) ---
  const platosConReceta = platos.filter(p => (p.ingredientes || []).length > 0);
  const platosSinFiabilidad = platosConReceta.filter(p => !fiabilidadPlato(p).fiable);
  const ingredientesSinPrecio = new Set();
  platos.forEach(p => (p.ingredientes || []).forEach(i => {
    if (!i.tienePrecio && i.ingredienteId) ingredientesSinPrecio.add(i.ingredienteId);
  }));

  // --- Resumen del periodo cargado ---
  const gastoTotal = albaranes.reduce((s, a) => s + (parseFloat(a.importe) || 0), 0);

  // La recomendación única: la acción de mayor impacto en euros que se
  // puede calcular sin inventar. Un sobreprecio tiene euros contados;
  // un plato que no renta no los tiene sin datos de ventas, así que va
  // detrás. Si no hay euros que reclamar, lo primero es fiarse de los
  // números (confirmar precios) y luego mirar el peor plato fiable.
  let recomendacion = null;
  if (sobreprecios.length > 0) {
    const top = sobreprecios[0];
    recomendacion = {
      tipo: 'sobreprecio',
      texto: `Reclama los ${fmtEur(top.sobrecoste)} € de más de ${top.producto} a ${top.proveedor} (albarán ${top.numero}). Es el dinero más claro que hay sobre la mesa.`,
      aviso: top
    };
  } else if (platosSinFiabilidad.length > 0) {
    recomendacion = {
      tipo: 'precios',
      texto: `Confirma los precios que faltan: a ${platosSinFiabilidad.length} de ${platosConReceta.length} platos les falta algún precio y sus márgenes aún no son los de verdad.`
    };
  } else if (noRentan.length > 0) {
    const peor = noRentan[0];
    recomendacion = {
      tipo: 'plato',
      texto: `Mira ${peor.nombre}: con el coste fiable sale a un margen del ${peor.margenPct.toFixed(1)} %, por debajo del ${UMBRAL_MARGEN_MINIMO} % mínimo. Subir el precio o ajustar la receta toca ahí.`,
      aviso: peor
    };
  }

  const numAvisos = sobreprecios.length + noRentan.length + (platosSinFiabilidad.length > 0 ? 1 : 0);

  return {
    sobreprecios,
    sobrecosteTotal,
    noRentan,
    preciosPendientes: {
      platosSinFiabilidad: platosSinFiabilidad.length,
      platosConReceta: platosConReceta.length,
      ingredientesSinPrecio: ingredientesSinPrecio.size
    },
    gastoTotal,
    numAlbaranes: albaranes.length,
    recomendacion,
    numAvisos
  };
}

// Enlace de WhatsApp SIN número: abre el selector de chats de la propia
// persona, que elige el contacto. Es el mismo mecanismo que ya usa la
// app en el detalle de albarán y en supplierNegotiator cuando no hay
// teléfono: api.whatsapp.com/send?text= (wa.me exige número).
export function urlWhatsApp(texto) {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
}

export function textoReclamacion(aviso) {
  return `Hola ${aviso.proveedor}, te escribo desde Silvestre Vinos y Comidas por el albarán nº ${aviso.numero} del ${aviso.fecha}.

Revisando la compra de ${aviso.producto}: lo pagamos a ${fmtEur(aviso.precioUnit)} € y el precio medio de ese producto en nuestras compras es ${fmtEur(aviso.media)} €. En esta compra (${aviso.cantidad} unidades/kilos) son ${fmtEur(aviso.sobrecoste)} € de más.

¿Nos emitís nota de abono por ese importe o lo ajustáis en la próxima factura?

¡Gracias!`;
}

export function textoResumen(avisos) {
  const lineas = ['Resumen de avisos — Silvestre Vinos y Comidas', ''];
  lineas.push(`Compras cargadas: ${avisos.numAlbaranes} albaranes por ${fmtEur(avisos.gastoTotal)} €.`);
  if (avisos.sobreprecios.length > 0) {
    lineas.push(`Pagado de más en sobreprecios: ${fmtEur(avisos.sobrecosteTotal)} € en ${avisos.sobreprecios.length} compras.`);
  } else {
    lineas.push('Sin sobreprecios que reclamar.');
  }
  if (avisos.noRentan.length > 0) {
    lineas.push(`Platos con coste fiable que no rentan (margen < ${UMBRAL_MARGEN_MINIMO} %): ${avisos.noRentan.map(p => p.nombre).join(', ')}.`);
  }
  if (avisos.preciosPendientes.platosSinFiabilidad > 0) {
    lineas.push(`Ojo: a ${avisos.preciosPendientes.platosSinFiabilidad} de ${avisos.preciosPendientes.platosConReceta} platos les falta algún precio (${avisos.preciosPendientes.ingredientesSinPrecio} ingredientes), así que sus márgenes aún no son los de verdad.`);
  }
  if (avisos.recomendacion) {
    lineas.push('', `Lo primero: ${avisos.recomendacion.texto}`);
  }
  return lineas.join('\n');
}
