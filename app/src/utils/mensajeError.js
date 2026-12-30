// Convierte cualquier error técnico en un mensaje humano en español.
// La interfaz nunca debe enseñar códigos ni textos de la API: el detalle
// técnico se queda en la consola (console.error en el punto de captura).
export function mensajeHumanoError(error, contexto = 'lector') {
  const crudo = (error && error.message) || String(error || '');
  const texto = crudo.toLowerCase();

  // Mensajes ya humanos que la propia app genera (p. ej. pedir que se
  // elija un restaurante antes de subir la carta): se dejan tal cual.
  if (texto.includes('selecciona un restaurante')) return crudo;

  // Fallos del lector automático (Gemini): tanto si falla la lectura de
  // ese archivo concreto como si el servicio rechaza la petición (clave,
  // permisos o cuenta de servicio), el mensaje para el usuario es el
  // mismo: no se ha leído, no se ha guardado nada y se puede reintentar,
  // sin códigos ni tecnicismos y sin prometer una causa.
  if (
    texto.includes('api_key') ||
    texto.includes('api key') ||
    texto.includes('gemini') ||
    texto.includes('api_key_invalid') ||
    texto.includes('permission_denied') ||
    texto.includes('unauthenticated') ||
    texto.includes('service account') ||
    texto.includes('invalid api') ||
    texto.includes('.env')
  ) {
    if (contexto === 'ia') {
      return 'La función de inteligencia artificial no ha respondido bien esta vez. Inténtalo de nuevo en un momento.';
    }
    if (contexto === 'carta') {
      return 'El lector automático no ha podido leer la carta esta vez y no se ha guardado nada. Prueba con una foto más nítida o inténtalo de nuevo en un momento.';
    }
    if (contexto === 'factura') {
      return 'El lector automático no ha podido auditar la factura esta vez y no se ha guardado nada. Prueba con un archivo más nítido o inténtalo de nuevo en un momento.';
    }
    return 'El lector automático no ha podido leer el albarán esta vez y no se ha guardado nada. Prueba con una foto más nítida o inténtalo de nuevo en un momento.';
  }

  // Fallos de red o de conexión con el servidor.
  if (
    texto.includes('failed to fetch') ||
    texto.includes('network') ||
    texto.includes('load failed') ||
    texto.includes('timeout') ||
    texto.includes('tiempo de espera')
  ) {
    return 'No se ha podido conectar. Revisa tu conexión a internet e inténtalo de nuevo; no se ha guardado nada.';
  }

  // Cualquier otro fallo: mensaje genérico, sin detalle técnico.
  if (contexto === 'ia') {
    return 'No se ha podido completar la acción. Inténtalo de nuevo, por favor.';
  }
  if (contexto === 'carta') {
    return 'No se ha podido leer la carta. Prueba con una foto más nítida o inténtalo de nuevo; no se ha guardado nada.';
  }
  if (contexto === 'factura') {
    return 'No se ha podido auditar la factura. Prueba con un archivo más nítido o inténtalo de nuevo; no se ha guardado nada.';
  }
  return 'No se ha podido procesar el archivo. Prueba con una foto más nítida o inténtalo de nuevo; no se ha guardado nada.';
}
