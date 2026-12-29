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
// - Posibles albaranes duplicados (2026-12-28): dos albaranes del
//   MISMO proveedor, la MISMA fecha y el MISMO importe total (con
//   importe real, mayor que cero) son sospechosos de ser el mismo
//   papel subido dos veces. Refuerzos que se enseñan cuando están:
//   que las líneas coincidan (mismos productos, cantidades y precios)
//   y que los números solo difieran en un dígito (el error típico al
//   leer el número: un 3 leído como un 8). Solo se DETECTA y se
//   enseña el par lado a lado: borrar es decisión de la persona y
//   esta función no toca ningún dato.
// - Compras habituales que no han entrado (punto 8 del plan de acción
//   2026-12-26, por la vía del histórico): para cada producto comprado
//   en 3 o más fechas distintas, el ritmo es la MEDIANA de los días
//   entre compras consecutivas (con 2-4 intervalos, la mediana aguanta
//   mejor un hueco raro que la media). Está vencido cuando los días
//   desde la última compra superan el ritmo × 1,5. La cantidad
//   habitual es la media de lo comprado en cada fecha (si un mismo día
//   hay dos líneas del producto, se suman: fue una sola compra). El
//   proveedor habitual solo se enseña si TODAS las compras son al
//   mismo. Todo sale de los albaranes cargados: si no se han subido
//   los últimos, este aviso también avisa de eso.

import { fiabilidadPlato } from './fiabilidad';

export const UMBRAL_MARGEN_MINIMO = 65; // % — el de useAppData (hasAlert)

export function fmtEur(n) {
  return (parseFloat(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function mediaDelMotivo(motivo) {
  const m = /Media:\s*€?\s*([\d]+[.,][\d]+)/.exec(motivo || '');
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

export const FACTOR_VENCIMIENTO_HABITUAL = 1.5; // días desde la última > ritmo × esto → vencido
export const MIN_COMPRAS_HABITUAL = 3; // fechas distintas mínimas para hablar de "habitual"

// La fecha del albarán llega como '22/6/2026' (formato es-ES de
// useAppData); se acepta también ISO '2026-06-22' por si cambia.
function parseFechaAlbaran(fecha) {
  if (!fecha) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(fecha);
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]);
  const es = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(fecha);
  if (es) return new Date(+es[3], +es[2] - 1, +es[1]);
  const d = new Date(fecha);
  return isNaN(d) ? null : d;
}

function mediana(nums) {
  const s = [...nums].sort((a, b) => a - b);
  const mitad = Math.floor(s.length / 2);
  return s.length % 2 ? s[mitad] : (s[mitad - 1] + s[mitad]) / 2;
}

export function fmtCantidad(n) {
  return (parseFloat(n) || 0).toLocaleString('es-ES', { maximumFractionDigits: 2 });
}

export function calcularComprasHabituales(albaranes = [], hoy = new Date()) {
  const porProducto = {};
  albaranes.forEach(a => {
    const fecha = parseFechaAlbaran(a.fecha);
    if (!fecha) return;
    (a.items || []).forEach(it => {
      const clave = (it.producto || '').toLowerCase().trim();
      if (!clave) return;
      if (!porProducto[clave]) porProducto[clave] = { producto: it.producto, porFecha: {}, proveedores: [] };
      const claveFecha = fecha.toISOString().slice(0, 10);
      if (!porProducto[clave].porFecha[claveFecha]) {
        porProducto[clave].porFecha[claveFecha] = { fecha, fechaTexto: a.fecha, cantidad: 0, albaranId: a.id };
      }
      porProducto[clave].porFecha[claveFecha].cantidad += it.cantidad || 0;
      porProducto[clave].proveedores.push(a.proveedor);
    });
  });

  const hoySinHora = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const vencidas = [];
  Object.values(porProducto).forEach(p => {
    const compras = Object.values(p.porFecha).sort((x, y) => x.fecha - y.fecha);
    if (compras.length < MIN_COMPRAS_HABITUAL) return;
    const intervalos = [];
    for (let i = 1; i < compras.length; i++) {
      intervalos.push(Math.round((compras[i].fecha - compras[i - 1].fecha) / 86400000));
    }
    const ritmo = mediana(intervalos);
    if (!(ritmo > 0)) return;
    const ultima = compras[compras.length - 1];
    const diasDesde = Math.round((hoySinHora - ultima.fecha) / 86400000);
    if (diasDesde <= ritmo * FACTOR_VENCIMIENTO_HABITUAL) return;
    const proveedorHabitual = p.proveedores.every(x => x === p.proveedores[0]) ? p.proveedores[0] : null;
    vencidas.push({
      producto: p.producto,
      numCompras: compras.length,
      ritmoDias: ritmo,
      ultimaFecha: ultima.fechaTexto,
      ultimoAlbaranId: ultima.albaranId,
      diasDesde,
      retrasoDias: diasDesde - ritmo,
      cantidadHabitual: compras.reduce((s, c) => s + c.cantidad, 0) / compras.length,
      proveedor: proveedorHabitual
    });
  });
  vencidas.sort((x, y) => y.retrasoDias - x.retrasoDias);
  return vencidas;
}

// Dos números de albarán «parecidos»: misma longitud y un solo
// carácter distinto (382612 frente a 882612). Es el refuerzo clásico
// del duplicado por error de lectura del número.
export function numerosParecidos(n1, n2) {
  const a = String(n1 ?? '').trim();
  const b = String(n2 ?? '').trim();
  if (!a || !b || a === b || a.length !== b.length) return false;
  let distintos = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) distintos++;
    if (distintos > 1) return false;
  }
  return distintos === 1;
}

// La firma de las líneas de un albarán: productos con su cantidad y
// su precio, sin importar el orden en que vengan escritos.
function firmaLineas(a) {
  return (a.items || [])
    .map(it => `${(it.producto || '').toLowerCase().trim()}|${parseFloat(it.cantidad) || 0}|${Math.round((parseFloat(it.precioUnit) || 0) * 100)}`)
    .sort()
    .join(';;');
}

export function lineasCoinciden(a, b) {
  const fa = firmaLineas(a);
  return fa !== '' && fa === firmaLineas(b);
}

export function calcularDuplicados(albaranes = []) {
  const grupos = {};
  albaranes.forEach(a => {
    const importe = Math.round((parseFloat(a.importe) || 0) * 100);
    if (!(importe > 0)) return; // sin importe real no hay señal: no se acusa con un 0
    const fecha = parseFechaAlbaran(a.fecha);
    if (!fecha) return;
    const clave = `${(a.proveedor || '').toLowerCase().trim()}|${fecha.toISOString().slice(0, 10)}|${importe}`;
    if (!grupos[clave]) grupos[clave] = [];
    grupos[clave].push(a);
  });

  const pares = [];
  Object.values(grupos).forEach(grupo => {
    // El mismo registro repetido en la lista (mismo id) no es un
    // duplicado: tienen que ser dos albaranes distintos.
    const unicos = [];
    const ids = new Set();
    grupo.forEach(a => {
      if (ids.has(a.id)) return;
      ids.add(a.id);
      unicos.push(a);
    });
    for (let i = 0; i < unicos.length; i++) {
      for (let j = i + 1; j < unicos.length; j++) {
        const a = unicos[i];
        const b = unicos[j];
        pares.push({
          a: { id: a.id, numero: a.numero, proveedor: a.proveedor, fecha: a.fecha, importe: parseFloat(a.importe) || 0, items: a.items || [] },
          b: { id: b.id, numero: b.numero, proveedor: b.proveedor, fecha: b.fecha, importe: parseFloat(b.importe) || 0, items: b.items || [] },
          importe: parseFloat(a.importe) || 0,
          lineasCoinciden: lineasCoinciden(a, b),
          numerosParecidos: numerosParecidos(a.numero, b.numero)
        });
      }
    }
  });
  // Primero los que más pruebas juntan (líneas idénticas y número
  // casi igual), y a igual prueba, los de más importe.
  pares.sort((x, y) =>
    ((y.lineasCoinciden ? 1 : 0) + (y.numerosParecidos ? 1 : 0)) - ((x.lineasCoinciden ? 1 : 0) + (x.numerosParecidos ? 1 : 0))
    || y.importe - x.importe
  );
  return pares;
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

  // --- Compras habituales que no han entrado ---
  const comprasVencidas = calcularComprasHabituales(albaranes);

  // --- Posibles albaranes duplicados ---
  const duplicados = calcularDuplicados(albaranes);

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
  } else if (comprasVencidas.length > 0 && comprasVencidas[0].diasDesde >= comprasVencidas[0].ritmoDias * 3) {
    // Una compra habitual solo pasa a «lo primero» si no hay euros que
    // reclamar y su retraso es llamativo de verdad (el triple de su
    // ritmo o más): estos avisos no tienen euros contados y no deben
    // tapar a los que sí los tienen.
    const top = comprasVencidas[0];
    recomendacion = {
      tipo: 'habitual',
      texto: `Échale un ojo a ${top.producto}: lo compras cada ~${Math.round(top.ritmoDias)} días y la última compra cargada es de hace ${top.diasDesde} días. O se ha acabado, o faltan albaranes por subir.`,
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
      texto: `Mira ${peor.nombre}: con el coste fiable sale a un margen del ${peor.margenPct.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %, por debajo del ${UMBRAL_MARGEN_MINIMO} % mínimo. Subir el precio o ajustar la receta toca ahí.`,
      aviso: peor
    };
  }

  const numAvisos = sobreprecios.length + noRentan.length + comprasVencidas.length + duplicados.length + (platosSinFiabilidad.length > 0 ? 1 : 0);

  return {
    sobreprecios,
    comprasVencidas,
    duplicados,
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
  if ((avisos.duplicados || []).length > 0) {
    const d = avisos.duplicados[0];
    lineas.push(`Posible albarán duplicado: el ${d.a.numero} y el ${d.b.numero} de ${d.a.proveedor}, del ${d.a.fecha}, por ${fmtEur(d.importe)} € cada uno. Si es el mismo subido dos veces, ese importe está contado de más.`);
  }
  if ((avisos.comprasVencidas || []).length > 0) {
    const top = avisos.comprasVencidas[0];
    lineas.push(`Compras habituales que no han entrado: ${avisos.comprasVencidas.length} productos. El que más: ${top.producto}, lo compras cada ~${Math.round(top.ritmoDias)} días y la última compra cargada es de hace ${top.diasDesde} días.`);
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
