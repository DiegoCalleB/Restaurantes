# Deuda técnica conocida

Registrada el 24 dic 2026 durante la mejora para la demo. Son decisiones conscientes por ahora: se documentan, no se cambia su comportamiento en esta pasada.

## 1. La clave de Gemini queda expuesta en el navegador

El frontend llama a Gemini con `VITE_GEMINI_API_KEY` (`app/src/geminiService.js`). Toda variable `VITE_` se incrusta en el bundle JavaScript que descarga cualquier visitante, así que la clave es pública de facto: cualquiera puede extraerla y consumir cuota con ella.

- **Para la demo:** aceptable (clave propia, cuota controlada).
- **Para un cliente real:** no. La solución es un proxy mínimo en Railway que reciba la foto del albarán, llame a Gemini con la clave solo en servidor y devuelva el JSON. El frontend pasaría a llamar a ese endpoint.
- **Decisión pendiente de Diego.**

## 2. Usuario admin hardcodeado en `App.jsx`

El estado inicial de la app fija un usuario administrador escrito a fuego en el código:

```js
const [currentUser, setCurrentUser] = useState({ username: 'EmilioGallego', role: 'admin' });
```

La app entra directa como ese admin, sin login real. Vale para enseñarla a una sola persona; antes de abrirla a nadie más hay que parametrizarlo (variable de entorno o, mejor, autenticación de Supabase con usuarios por restaurante).

- **Decisión pendiente de Diego.**
