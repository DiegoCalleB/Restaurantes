// Fiabilidad de coste (Fase 2 del PLAN-PERFECTO): un plato solo es
// "fiable" si TODOS sus ingredientes tienen precio real con la misma
// regla que usa la app para costear (línea de albarán enlazada más
// reciente; si no hay línea, precio_estimado > 0). Ese cálculo vive en
// useAppData y deja en cada ingrediente del plato `tienePrecio`.

export function fiabilidadPlato(plato) {
  const ings = plato?.ingredientes || [];
  const total = ings.length;
  const faltan = ings.filter(i => !i.tienePrecio);
  return {
    total,
    conPrecio: total - faltan.length,
    faltan: faltan.length,
    nombresFaltan: faltan.map(i => i.nombre),
    // Sin receta no se puede decir que el coste sea fiable.
    fiable: total > 0 && faltan.length === 0
  };
}

export function textoFiabilidad(plato) {
  const f = fiabilidadPlato(plato);
  if (f.total === 0) return 'Sin receta: coste sin calcular';
  if (f.fiable) return 'Coste fiable';
  return `Te falta${f.faltan !== 1 ? 'n' : ''} ${f.faltan} precio${f.faltan !== 1 ? 's' : ''} para fiarte de este coste`;
}

// Normaliza un nombre de ingrediente para cruzar con los candidatos:
// minúsculas, sin acentos y con los espacios colapsados.
export function normalizarNombre(nombre) {
  return (nombre || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Candidatos REALES para los ingredientes ambiguos, tal como constan en
// LISTA-PRECIOS-PARA-VALIDAR.md (workspace) y PRECIOS-ARREGLADOS.md:
// cada precio sale de una línea de albarán del propio restaurante y se
// enseña con su origen. Ojo: son datos INFORMATIVOS. El precio solo se
// escribe en precio_estimado cuando la persona pulsa «Sí, es ese»
// dentro de la app; nunca se aplica solo.
const ORIGEN_HUEVOS = 'Sale de «Huevos (docena)» a 2,33 €/docena — Lácteos y Huevos El Prado, 13/08/2026, albarán ALB-572854 (2,33 ÷ 12 = 0,19 €/u).';
const ORIGEN_BRIOCHE = 'Sale de «Pan brioche (ud)» a 0,85 €/u en los albaranes del restaurante.';

export const CANDIDATOS_PRECIOS = {
  'huevo cocido': {
    tipo: 'uno',
    precio: 0.19, unidadPrecio: 'u',
    producto: 'Huevos (docena)',
    origen: ORIGEN_HUEVOS,
    nota: 'Es el precio del huevo entero. El huevo cocido es una elaboración del huevo: si en cocina se valora igual, confirma.'
  },
  'huevo frito': {
    tipo: 'uno',
    precio: 0.19, unidadPrecio: 'u',
    producto: 'Huevos (docena)',
    origen: ORIGEN_HUEVOS,
    nota: 'Es el precio del huevo entero. El huevo frito es una elaboración del huevo: si en cocina se valora igual, confirma.'
  },
  'huevo a baja temperatura': {
    tipo: 'uno',
    precio: 0.19, unidadPrecio: 'u',
    producto: 'Huevos (docena)',
    origen: ORIGEN_HUEVOS,
    nota: 'Es el precio del huevo entero. El de baja temperatura es una elaboración del huevo: si en cocina se valora igual, confirma.'
  },
  'yema de huevo': {
    tipo: 'uno',
    precio: 0.19, unidadPrecio: 'u',
    producto: 'Huevos (docena)',
    origen: ORIGEN_HUEVOS,
    nota: 'Ojo: la yema no es el huevo entero (la clara se pierde). Si aun así se carga el huevo entero, confirma; si no, escribe el precio a mano.'
  },
  'carne de ternera': {
    tipo: 'opciones',
    pregunta: '«Carne de ternera» a secas no dice el corte, y cada corte tiene su precio. ¿Qué corte es el del plato?',
    opciones: [
      { etiqueta: 'Solomillo de ternera', precio: 23.03, unidadPrecio: 'kg', origen: 'Precio del solomillo en los albaranes de Cárnicas El Chuletón.' },
      { etiqueta: 'Rabo de ternera', precio: 12.15, unidadPrecio: 'kg', origen: 'Precio del rabo en los albaranes de Cárnicas El Chuletón.' },
      { etiqueta: 'Carne picada de ternera', precio: 11.23, unidadPrecio: 'kg', origen: '«Carne picada ternera» — Cárnicas El Chuletón, 10/07/2026, albarán ALB-439043.' }
    ],
    nota: 'Si es otro corte, escribe su precio a mano.'
  },
  'cebolla crujiente': {
    tipo: 'uno',
    precio: 1.09, unidadPrecio: 'kg',
    producto: 'Cebolla',
    origen: 'Sale de «Cebolla» a 1,09 €/kg en los albaranes de Frutas y Verduras La Huerta.',
    nota: 'La crujiente es cebolla frita: hay merma y aceite, así que su kilo puede costar más que el de la fresca. Confirma solo si en cocina se valora igual.'
  },
  'cebolleta': {
    tipo: 'uno',
    precio: 1.09, unidadPrecio: 'kg',
    producto: 'Cebolla',
    origen: 'Sale de «Cebolla» a 1,09 €/kg en los albaranes de Frutas y Verduras La Huerta.',
    nota: 'La cebolleta es otro producto, aunque se parezca a la cebolla. Confirma solo si se compra y se paga como cebolla.'
  },
  'pan de hamburguesa': {
    tipo: 'uno',
    precio: 0.85, unidadPrecio: 'u',
    producto: 'Pan brioche (ud)',
    origen: ORIGEN_BRIOCHE,
    nota: 'Solo vale si el pan que se usa en la hamburguesa es ese brioche.'
  },
  'pan de tosta': {
    tipo: 'uno',
    precio: 0.85, unidadPrecio: 'u',
    producto: 'Pan brioche (ud)',
    origen: ORIGEN_BRIOCHE,
    nota: 'Solo vale si la tosta se hace con ese pan brioche. Si es otro pan, escribe su precio a mano.'
  },
  'salsa curry verde': {
    tipo: 'manual',
    nota: 'Hay «Pasta curry verde» a 6,55 €/kg en albaranes, pero pasta no es salsa: la unidad y la dilución son distintas. Escribe el precio real de la salsa ya elaborada, por litro.'
  },
  'aceite de trufa': {
    tipo: 'manual',
    nota: 'Hay «Trufa negra» a 25,06 €/ud en albaranes, pero la unidad no encaja (unidad frente a litro). Escribe el precio real del aceite, por litro.'
  },
  'crema de trufa': {
    tipo: 'manual',
    nota: 'Hay «Trufa negra» a 25,06 €/ud en albaranes, pero la unidad no encaja (unidad frente a kilo). Escribe el precio real de la crema, por kilo.'
  }
};

export function candidatoPara(nombreIngrediente) {
  const n = normalizarNombre(nombreIngrediente);
  if (CANDIDATOS_PRECIOS[n]) return CANDIDATOS_PRECIOS[n];
  // «Salsa especial (mayonesa, kétchup…)» y variantes largas del catálogo
  if (n.startsWith('salsa especial')) return { tipo: 'manual', nota: '' };
  return null;
}
