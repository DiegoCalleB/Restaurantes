// Cálculos de dinero de la app como funciones puras y testeables.
//
// Antes vivían mezclados dentro de useAppData (precio actual de un
// ingrediente, coste de un plato, margen y PVP recomendado) y en un
// filtro suelto del Panel (la sugerencia de PVP). Se extrajeron el
// 2026-12-27 SIN cambiar el comportamiento, para que la suite de
// tests (app/tests/) pueda vigilarlos: las cifras verificadas a mano
// en producción son los fixtures de esa suite.

// ---------------------------------------------------------------------
// Precio actual de cada ingrediente.
//
// El precio "actual" de un ingrediente es el de su compra más reciente
// POR FECHA DEL ALBARÁN, no por orden de carga en la base de datos
// (creado_en): los albaranes antiguos cargados a posteriori (p. ej.
// una importación) quedaban como "actuales" y pisaban compras
// posteriores. Auditoría 2026-12-26: el solomillo salía a 27,63 €
// (albarán del 05/06, el caro) cuando la última compra, del 10/07,
// fue a 23,03 €.
//
// Recibe los albaranes CRUDOS de Supabase (cada uno con sus
// lineas_albaran dentro) y devuelve, por ingrediente_base_id:
// { current, previous, percentChange, isAlert, albaranId }.
// "previous" es la compra inmediatamente anterior a la última, y la
// alerta salta si la última compra subió más de un 5 % sobre ella.
// ---------------------------------------------------------------------
export function estadisticasPreciosDesdeAlbaranes(albaranesCrudos = []) {
  const preciosIngredientes = {};

  const albsPorFecha = [...albaranesCrudos].sort((x, y) => {
    const fx = x.fecha || '', fy = y.fecha || '';
    if (fx !== fy) return fy.localeCompare(fx);
    return (y.creado_en || '').localeCompare(x.creado_en || '');
  });

  albsPorFecha.forEach(a => {
    (a.lineas_albaran || []).forEach(l => {
      if (l.ingrediente_base_id && l.precio_unitario) {
        if (!preciosIngredientes[l.ingrediente_base_id]) {
          preciosIngredientes[l.ingrediente_base_id] = [];
        }
        preciosIngredientes[l.ingrediente_base_id].push({
          precio: l.precio_unitario,
          albaranId: a.id
        });
      }
    });
  });

  const priceStats = {};
  for (const [id, prices] of Object.entries(preciosIngredientes)) {
    const currentEntry = prices[0];
    const previousEntry = prices.length > 1 ? prices[1] : currentEntry;

    const current = currentEntry.precio;
    const previous = previousEntry.precio;
    const percentChange = previous > 0 ? ((current - previous) / previous) * 100 : 0;
    const isAlert = percentChange > 5.0;

    priceStats[id] = {
      current,
      previous,
      percentChange,
      isAlert,
      albaranId: currentEntry.albaranId
    };
  }
  return priceStats;
}

// ---------------------------------------------------------------------
// Coste de un plato desde su receta.
//
// La receta llega como la deja la consulta de Supabase: cada línea
// trae el ingrediente base embebido en `ingredientes_base`. El precio
// de cada línea es el precio actual (estadísticas de arriba); si el
// ingrediente no tiene compras enlazadas, se usa su precio_estimado
// (el que la persona haya confirmado dentro de la app); si tampoco
// hay, la línea cuesta 0 y queda marcada `tienePrecio: false` — ese
// coste NO es fiable y la app lo dice (ver utils/fiabilidad.js).
//
// Devuelve las líneas ya costeadas (con el ingrediente base en
// `ingBase`, que useAppData usa para los alérgenos y luego retira),
// el coste total y si algún ingrediente viene de una compra con
// subida > 5 %.
// ---------------------------------------------------------------------
export function calcularLineasEscandallo(receta = [], priceStats = {}) {
  let costeTotal = 0;
  let hasPriceRise = false;

  const lineas = receta.map(e => {
    const ingBase = e.ingredientes_base || {};
    const stats = priceStats[e.ingrediente_id] || { current: ingBase.precio_estimado || 0, isAlert: false, percentChange: 0 };
    const precioReferencia = stats.current;
    const coste = precioReferencia * e.cantidad;
    costeTotal += coste;

    if (stats.isAlert) hasPriceRise = true;

    return {
      nombre: ingBase.nombre || 'Desconocido',
      ingredienteId: e.ingrediente_id,
      tienePrecio: precioReferencia > 0,
      cantidad: e.cantidad,
      unidad: ingBase.unidad_medida || 'u',
      precioReferencia: precioReferencia,
      coste: coste,
      isAlert: stats.isAlert,
      percentChange: stats.percentChange,
      albaranId: stats.albaranId,
      ingBase
    };
  });

  return { lineas, costeTotal, hasPriceRise };
}

// ---------------------------------------------------------------------
// Margen bruto de un plato: euros y porcentaje sobre el PVP.
// La alerta de margen es SOLO food cost alto: margen < 65 % con
// coste real (el mismo umbral que usa Avisos). Sin coste no hay
// alerta: un plato sin precios no se juzga.
// ---------------------------------------------------------------------
export function calcularMargen(costeTotal, precioVenta) {
  const margenEuros = precioVenta - costeTotal;
  const margenPct = precioVenta > 0 ? (margenEuros / precioVenta) * 100 : 0;
  return {
    margenEuros,
    margenPct,
    foodCostPct: precioVenta > 0 ? (costeTotal / precioVenta) * 100 : 0,
    hasAlert: costeTotal > 0 && margenPct < 65.0
  };
}

// ---------------------------------------------------------------------
// PVP recomendado para mantener un 70 % de margen bruto (la materia
// prima sería el 30 % del PVP), redondeado HACIA ARRIBA a los 50
// céntimos. Sin coste conocido no se recomienda nada: se devuelve el
// PVP actual.
// ---------------------------------------------------------------------
export function calcularPvpRecomendado(costeTotal, precioVenta) {
  return costeTotal > 0 ? Math.ceil((costeTotal / 0.30) * 2) / 2 : precioVenta;
}

// ---------------------------------------------------------------------
// La sugerencia de PVP solo se enseña si el recomendado es MAYOR que
// el actual: la app nunca sugiere bajar un precio. Es la corrección
// de la PR #13: con el coste incompleto de la Hamburguesa Clásica
// (2,25 € contados de un PVP de 12 €), el recomendado salía 7,50 € y
// el Panel sugería bajarla.
// ---------------------------------------------------------------------
export function esSugerenciaPvp(plato) {
  return (plato?.pvpRecomendado || 0) > (plato?.precioVenta || 0);
}

// ---------------------------------------------------------------------
// Formato de cifras para enseñar en pantalla, unificado en toda la
// app: euros con coma decimal y miles con punto («1.234,56», el
// símbolo € lo añade cada vista detrás: «1.234,56 €»), cantidades con
// coma y porcentajes con coma y espacio («75,5 %»). Antes cada vista
// formateaba a su manera y convivían «€102.54», «€4.41» y «75.5%»
// con el formato bueno de Avisos y Precios.
// ---------------------------------------------------------------------
export function fmtEur(n) {
  return (parseFloat(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtNum(n, decimales = 2) {
  return (parseFloat(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

export function fmtPct(n, decimales = 1) {
  return `${(parseFloat(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} %`;
}
