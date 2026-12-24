# Configuración y Conexión a Supabase

## Proyecto Supabase
- **URL Dashboard:** `https://supabase.com/dashboard/project/<ref-del-proyecto>`
- **REST Endpoint:** `https://<ref-del-proyecto>.supabase.co`

> Los valores reales (URL, claves) viven en los `.env` locales y en las variables del despliegue en Railway. Nunca se escriben en este documento ni en ningún archivo del repo: ver `app/.env.example` y `agents/.env.example`.

## Variables de Entorno

### Frontend (`/app/.env`)
```env
VITE_SUPABASE_URL="https://<tu-proyecto>.supabase.co"
VITE_SUPABASE_ANON_KEY="<anon-key-publica-del-proyecto>"
VITE_GEMINI_API_KEY="<tu-clave-de-gemini>"
```

### Agentes Python (`/agents/.env`)
```env
SUPABASE_URL="https://<tu-proyecto>.supabase.co"
SUPABASE_KEY="<clave-del-proyecto>"
GEMINI_API_KEY="<tu-clave-de-gemini>"
```

## Solución de Problemas en Redes Corporativas (Proxy Zscaler / Kantar SSL)
En entornos de red protegidos por proxy corporativo (como el entorno de Kantar), la verificación de certificados SSL puede fallar con `certificate verify failed`:

1. **Agentes Python**: Usar `urllib3.disable_warnings()` y pasar `verify=False` en peticiones con `requests` o configurar `SSL_CERT_FILE` adecuadamente en las variables de entorno.
2. **Frontend React**: `useAppData.js` cuenta con un timeout de 7 segundos que desactiva el spinner y muestra una advertencia sin bloquear la interacción del usuario.

## Despliegue de Esquema
Para sincronizar el esquema en una nueva instancia de Supabase:
1. Acceder al **SQL Editor** en el Dashboard de Supabase.
2. Copiar y ejecutar el contenido de `context/schema.sql` de este repositorio.
