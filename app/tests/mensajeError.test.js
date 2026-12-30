import { describe, it, expect } from 'vitest';
import { mensajeHumanoError } from '../src/utils/mensajeError.js';

// mensajeHumanoError es la última barrera entre un error técnico y el
// usuario: ningún código ni texto de API debe llegar a la pantalla.
// Estos tests fijan que cada clase de fallo sale en español llano.

const LECTOR_ALBARAN =
  'El lector automático no ha podido leer el albarán esta vez y no se ha guardado nada. Prueba con una foto más nítida o inténtalo de nuevo en un momento.';

describe('mensajeHumanoError — fallos del lector (Gemini)', () => {
  it('clave inválida (API_KEY_INVALID) → mensaje del lector', () => {
    const err = new Error('API_KEY_INVALID: API key not valid. Please pass a valid API key.');
    expect(mensajeHumanoError(err, 'albaran')).toBe(LECTOR_ALBARAN);
  });

  it('cuenta de servicio desactivada / 401 UNAUTHENTICATED → mensaje del lector', () => {
    // Así responde la API cuando el proyecto de Google Cloud está
    // suspendido (verificado en producción el 2026-12-30).
    const err = new Error(
      '{"error":{"code":401,"message":"The bound service account is deleted or disabled. The service account bound to the API key must be active.","status":"UNAUTHENTICATED"}}'
    );
    expect(mensajeHumanoError(err, 'albaran')).toBe(LECTOR_ALBARAN);
  });

  it('un 401 escueto con status UNAUTHENTICATED también cae en el lector', () => {
    const err = new Error('401 UNAUTHENTICATED');
    expect(mensajeHumanoError(err, 'albaran')).toBe(LECTOR_ALBARAN);
  });

  it('PERMISSION_DENIED → mensaje del lector', () => {
    const err = new Error('PERMISSION_DENIED: permission denied on resource');
    expect(mensajeHumanoError(err, 'albaran')).toBe(LECTOR_ALBARAN);
  });

  it('el mismo fallo en contexto carta y factura usa su propio texto', () => {
    const err = new Error('API_KEY_INVALID');
    expect(mensajeHumanoError(err, 'carta')).toContain('no ha podido leer la carta');
    expect(mensajeHumanoError(err, 'factura')).toContain('no ha podido auditar la factura');
    expect(mensajeHumanoError(err, 'ia')).toContain('inteligencia artificial');
  });

  it('el error «lector no disponible» de la propia app no enseña tecnicismos', () => {
    const err = new Error('El lector automático no está disponible en este momento. Inténtalo de nuevo en un rato.');
    const msg = mensajeHumanoError(err, 'albaran');
    expect(msg).not.toMatch(/api|gemini|401|token/i);
    expect(msg).toContain('no se ha guardado nada');
  });
});

describe('mensajeHumanoError — red y resto', () => {
  it('fallo de red → mensaje de conexión', () => {
    expect(mensajeHumanoError(new Error('Failed to fetch'), 'albaran')).toContain('No se ha podido conectar');
  });

  it('un error desconocido → genérico humano, sin el texto crudo', () => {
    const msg = mensajeHumanoError(new Error('TypeError: Cannot read properties of undefined'), 'albaran');
    expect(msg).toBe(
      'No se ha podido procesar el archivo. Prueba con una foto más nítida o inténtalo de nuevo; no se ha guardado nada.'
    );
    expect(msg).not.toContain('TypeError');
  });

  it('los mensajes ya humanos de la app pasan tal cual', () => {
    const propio = 'Selecciona un restaurante antes de subir la carta.';
    expect(mensajeHumanoError(new Error(propio), 'carta')).toBe(propio);
  });

  it('acepta errores que no son Error (string o vacío) sin romperse', () => {
    expect(typeof mensajeHumanoError('boom', 'albaran')).toBe('string');
    expect(typeof mensajeHumanoError(null, 'albaran')).toBe('string');
    expect(typeof mensajeHumanoError(undefined)).toBe('string');
  });
});
