// Convierte cualquier error técnico en un mensaje humano en español.
// La interfaz nunca debe enseñar códigos ni textos de la API: el detalle
// técnico se queda en la consola (console.error en el punto de captura).
export function mensajeHumanoError(error, contexto = 'lector') {
  const crudo = (error && error.message) || String(error || '');
  const texto = crudo.toLowerCase();

  // Mensajes ya humanos que la propia app genera (p. ej. pedir que se
  // elija un restaurante antes de subir la carta): se dejan tal cual.
  if (texto.includes('selecciona un restaurante')) return crudo;

  // El lector automático (Gemini) sin clave válida o sin activar:
  // es el fallo esperado hasta que se configure la clave en el despliegue.
  if (
    texto.includes('api_key') ||
    texto.includes('api key') ||
    texto.includes('gemini') ||
    texto.includes('api_key_invalid') ||
    texto.includes('permission_denied') ||
    texto.includes('invalid api') ||
    texto.includes('.env')
  ) {
    if (contexto === 'ia') {
      return 'Esta función usa inteligencia artificial y aún no está activada en este despliegue. Inténtalo de nuevo cuando esté activada.';
    }
    if (contexto === 'carta') {
      return 'El lector automático de cartas aún no está activado, así que no se ha podido leer el archivo y no se ha guardado nada. Inténtalo de nuevo cuando esté activado.';
    }
    if (contexto === 'factura') {
      return 'El lector automático de facturas aún no está activado, así que no se ha podido auditar el archivo y no se ha guardado nada. Inténtalo de nuevo cuando esté activado.';
    }
    return 'El lector automático de albaranes aún no está activado, así que no se ha podido leer el archivo y no se ha guardado nada. Inténtalo de nuevo cuando esté activado.';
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
