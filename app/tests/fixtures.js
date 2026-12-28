// Fixtures con cifras REALES, verificadas a mano contra producción
// entre el 2026-12-24 y el 2026-12-26 (respaldo
// backup-2026-12-24 y auditorías de las PR #12, #13 y #14).
//
// Nada de esto es inventado: cada precio, cantidad y fecha sale de un
// albarán del propio restaurante. Si un día un test falla con estas
// fixtures, o ha cambiado la lógica o han cambiado los datos: en
// ambos casos hay que mirar antes de tocar nada.

// Ingredientes base reales (ids de la base de datos).
export const ING = {
  solomillo: '685c4c50-5ee7-4ed8-8801-569713c55b1e',
  trufaNegra: 'e1456a9c-f766-4314-9c83-9a76a355f8a6',
  carnePicada: 'c0549e4f-4188-477f-9545-1f4b5eb60a69',
  panHamburguesa: '28c36d1a-6940-4064-9767-eb715338b531',
  atunFresco: 'f374c1af-a386-489f-b70f-c48c5c023355'
};

// ---------------------------------------------------------------------
// Las 4 compras reales del solomillo, en forma CRUDA de Supabase
// (para estadisticasPreciosDesdeAlbaranes), pasadas en el orden en
// que las devuelve la base de datos (por creado_en, el de carga).
//
// Ojo: el albarán caro del 05/06 (ALB-881667, 27,63 €) se cargó el
// ÚLTIMO (14/08 a las 10:24). Con el orden de carga mandando, el
// "precio actual" salía 27,63 €; por fecha de albarán es 23,03 €
// (ALB-439043, 10/07). Ese fue el bug de la PR #14.
// ---------------------------------------------------------------------
export const ALBARANES_CRUDOS_SOLOMILLO = [
  {
    id: 'alb-369283', numero: 'ALB-369283', fecha: '2026-06-22',
    creado_en: '2026-08-14T10:18:31+00:00',
    lineas_albaran: [{ ingrediente_base_id: ING.solomillo, precio_unitario: 25.75 }]
  },
  {
    id: 'alb-824788', numero: 'ALB-824788', fecha: '2026-06-27',
    creado_en: '2026-08-14T10:18:48+00:00',
    lineas_albaran: [{ ingrediente_base_id: ING.solomillo, precio_unitario: 22.25 }]
  },
  {
    id: 'alb-439043', numero: 'ALB-439043', fecha: '2026-07-10',
    creado_en: '2026-08-14T10:19:05+00:00',
    lineas_albaran: [{ ingrediente_base_id: ING.solomillo, precio_unitario: 23.03 }]
  },
  {
    id: 'alb-881667', numero: 'ALB-881667', fecha: '2026-06-05',
    creado_en: '2026-08-14T10:24:18+00:00',
    lineas_albaran: [{ ingrediente_base_id: ING.solomillo, precio_unitario: 27.63 }]
  }
];

// Albarán en el formato que useAppData entrega a las vistas y a
// utils/avisos.js (fecha como texto es-ES, líneas ya formateadas).
function albFmt(numero, fecha, proveedor, items) {
  return { id: `alb-${numero}`, numero, fecha, proveedor, importe: 0, items };
}

function lineaMarcada(producto, cantidad, precioUnit, media) {
  return {
    producto, cantidad, precioUnit, flag: true,
    motivo: `Sobreprecio detectado: €${precioUnit.toFixed(2)} (Media: €${media.toFixed(2)})`
  };
}

// ---------------------------------------------------------------------
// Las 16 líneas reales marcadas con sobreprecio (una por una, con su
// albarán, proveedor, fecha, cantidad y la media que la app guardó en
// el motivo). Total verificado: 211,16 €. Por proveedor: Ultramarinos
// El Mundo 107,37 €, Cárnicas El Chuletón 77,88 €, Pescados y Mariscos
// La Marea 19,52 €, Frutas y Verduras La Huerta 6,39 €.
// La mayor: la trufa negra de ALB-817702, 81,80 € de más.
// ---------------------------------------------------------------------
export const ALBARANES_16_SOBREPRECIOS = [
  albFmt('ALB-439043', '10/7/2026', 'CARNICAS EL CHULETÓN', [
    lineaMarcada('Bacon', 2.39, 8.87, 7.15),
    lineaMarcada('Longaniza', 2.37, 9.69, 8.74),
    lineaMarcada('Carne picada ternera', 10.8, 11.23, 9.82)
  ]),
  albFmt('ALB-881667', '5/6/2026', 'CARNICAS EL CHULETÓN', [
    lineaMarcada('Solomillo Ternera', 14.25, 27.63, 23.68)
  ]),
  albFmt('AB-613341', '31/7/2026', 'FRUTAS Y VERDURAS LA HUERTA', [
    lineaMarcada('Patata', 16.44, 1.27, 1.11),
    lineaMarcada('Endibias', 3.84, 3.63, 2.65)
  ]),
  albFmt('585721', '7/6/2026', 'PESCADOS Y MARISCOS LA MAREA', [
    lineaMarcada('Calamar', 2.23, 16.71, 14.96)
  ]),
  albFmt('279869', '22/6/2026', 'PESCADOS Y MARISCOS LA MAREA', [
    lineaMarcada('Atún fresco', 2.39, 32.32, 28.45),
    lineaMarcada('Mejillones', 4.17, 5.06, 4.10)
  ]),
  albFmt('678525', '11/7/2026', 'PESCADOS Y MARISCOS LA MAREA', [
    lineaMarcada('Sardina ahumada', 1.08, 23.05, 20.86)
  ]),
  albFmt('ALB-817702', '25/5/2026', 'ULTRAMARINOS EL MUNDO', [
    lineaMarcada('Trufa negra (ud)', 20, 31.08, 26.99)
  ]),
  albFmt('ALB-628202', '26/5/2026', 'ULTRAMARINOS EL MUNDO', [
    lineaMarcada('Ají amarillo (bote)', 16, 5.31, 4.42)
  ]),
  albFmt('ALB-783365', '10/6/2026', 'ULTRAMARINOS EL MUNDO', [
    lineaMarcada('Leche de coco (L)', 4.34, 3.18, 2.69)
  ]),
  albFmt('ALB-528187', '18/6/2026', 'ULTRAMARINOS EL MUNDO', [
    lineaMarcada('Pasta curry verde', 3.22, 6.55, 5.05)
  ]),
  albFmt('ALB-686370', '9/7/2026', 'ULTRAMARINOS EL MUNDO', [
    lineaMarcada('Fideos fideúa', 4.87, 2.13, 1.90)
  ]),
  albFmt('ALB-312425', '21/7/2026', 'ULTRAMARINOS EL MUNDO', [
    lineaMarcada('Pepinillos', 2.96, 3.45, 2.35)
  ])
];

// Las mismas 4 compras del solomillo en formato de vistas, SIN
// motivo en la línea marcada: así se prueba la vía de reserva de
// Avisos (media de las demás compras del mismo producto).
export const ALBARANES_SOLOMILLO_SIN_MOTIVO = [
  albFmt('ALB-881667', '5/6/2026', 'CARNICAS EL CHULETÓN', [
    { producto: 'Solomillo Ternera', cantidad: 14.25, precioUnit: 27.63, flag: true, motivo: null }
  ]),
  albFmt('ALB-369283', '22/6/2026', 'CARNICAS EL CHULETÓN', [
    { producto: 'Solomillo Ternera', cantidad: 7.92, precioUnit: 25.75, flag: false, motivo: null }
  ]),
  albFmt('ALB-824788', '27/6/2026', 'CARNICAS EL CHULETÓN', [
    { producto: 'Solomillo Ternera', cantidad: 11.27, precioUnit: 22.25, flag: false, motivo: null }
  ]),
  albFmt('ALB-439043', '10/7/2026', 'CARNICAS EL CHULETÓN', [
    { producto: 'Solomillo Ternera', cantidad: 19.5, precioUnit: 23.03, flag: false, motivo: null }
  ])
];

// ---------------------------------------------------------------------
// Pasta curry verde: 3 compras reales (25/05, 10/06 y 18/06 de 2026).
// Intervalos de 16 y 8 días -> ritmo (mediana) de 12 días. A
// 27/12/2026 la última compra es de hace 192 días: el aviso de
// "compra habitual que no ha entrado" tiene que saltar.
// ---------------------------------------------------------------------
export const ALBARANES_PASTA_CURRY = [
  albFmt('ALB-817702', '25/5/2026', 'ULTRAMARINOS EL MUNDO', [
    { producto: 'Pasta curry verde', cantidad: 1.16, precioUnit: 5.07, flag: false, motivo: null }
  ]),
  albFmt('ALB-783365', '10/6/2026', 'ULTRAMARINOS EL MUNDO', [
    { producto: 'Pasta curry verde', cantidad: 2.46, precioUnit: 5.04, flag: false, motivo: null }
  ]),
  albFmt('ALB-528187', '18/6/2026', 'ULTRAMARINOS EL MUNDO', [
    { producto: 'Pasta curry verde', cantidad: 3.22, precioUnit: 6.55, flag: false, motivo: null }
  ])
];

// ---------------------------------------------------------------------
// El par casi seguro duplicado de La Marea, tal como lo entrega
// useAppData a las vistas (verificado contra la base de datos el
// 2026-12-28): mismo proveedor, misma fecha (18/5/2026), mismo
// importe (102,54 €) y líneas idénticas al céntimo. Los números solo
// difieren en un dígito: 382612 frente a 882612 (un 3 leído como un 8
// al subir el mismo papel dos veces, con 11 minutos de diferencia).
// ---------------------------------------------------------------------
export const ALBARANES_DUPLICADOS_LA_MAREA = [
  {
    id: '844ac809-1b39-4cd5-a3c1-40843851c739', numero: '382612', fecha: '18/5/2026',
    proveedor: 'PESCADOS Y MARISCOS LA MAREA', importe: 102.54,
    items: [
      { producto: 'Calamar', cantidad: 4.18, precioUnit: 14.96, flag: false, motivo: null },
      { producto: 'Sardina ahumada', cantidad: 1.92, precioUnit: 20.84, flag: false, motivo: null }
    ]
  },
  {
    id: '05b407f3-8666-45e9-8ac6-157e6718e01a', numero: '882612', fecha: '18/5/2026',
    proveedor: 'PESCADOS Y MARISCOS LA MAREA', importe: 102.54,
    items: [
      { producto: 'Calamar', cantidad: 4.18, precioUnit: 14.96, flag: false, motivo: null },
      { producto: 'Sardina ahumada', cantidad: 1.92, precioUnit: 20.84, flag: false, motivo: null }
    ]
  }
];

// Receta real de la Hamburguesa Clásica tal como la deja la consulta
// de Supabase (escandallo con el ingrediente base embebido). Coste
// verificado tras la PR #14: 2,25 €, y el plato NO es fiable porque
// el pan aún no tiene precio (cuenta 0 €).
export const RECETA_HAMBURGUESA = [
  {
    plato_id: 'plato-hamburguesa', ingrediente_id: ING.carnePicada, cantidad: 0.2,
    ingredientes_base: { nombre: 'Carne Picada', unidad_medida: 'kg', precio_estimado: 0, alergenos: [] }
  },
  {
    plato_id: 'plato-hamburguesa', ingrediente_id: ING.panHamburguesa, cantidad: 1,
    ingredientes_base: { nombre: 'Pan de Hamburguesa', unidad_medida: 'u', precio_estimado: 0, alergenos: [] }
  }
];

// Estadística de precio de la carne picada con su compra real más
// reciente: 11,23 €/kg en ALB-439043 (10/07/2026).
export const STATS_CARNE_PICADA = {
  [ING.carnePicada]: { current: 11.23, previous: 11.23, percentChange: 0, isAlert: false, albaranId: 'alb-439043' }
};
