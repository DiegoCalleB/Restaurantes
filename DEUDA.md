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

## 3. Incidente 2026-12-27: la app quedaba en blanco al cargar los datos

La PR #15 dejó en `DashboardView.jsx` un cálculo que usaba `platosConReceta` antes de su declaración (TDZ): al terminar de cargar los datos, el render del Panel reventaba y, sin límite de error, la app entera quedaba en blanco. Arreglado en la PR #16 (bloque movido junto a su declaración + `ErrorBoundary` alrededor de las vistas).

Lecciones que quedan:

- **Verificar renderizando, no solo compilando:** un build en verde no caza un TDZ de render. Tras cada PR, abrir la app (básica y completa) con datos reales antes de darla por buena.
- **El despliegue de Railway no siempre dispara solo:** tras mergear la PR #16, el webhook no creó despliegue y los despliegues manuales siguieron construyendo el commit anterior (9fbccda) durante un rato. Si producción no cambia de paquete tras un merge, comprobar el `commitHash` del último despliegue antes de tocar código.

## 4. Proyecto de Google Cloud suspendido (2026-12-30)

Desde la noche del 29 al 30 dic el proyecto de Google Cloud de Restaurantes está suspendido. La clave que la app usa en producción responde **401 UNAUTHENTICATED** («The bound service account is deleted or disabled»), verificado contra el endpoint de modelos el 2026-12-30: el lector de albaranes (y el resto de funciones con Gemini) no puede leer nada mientras dure la suspensión. La apelación está preparada y pendiente de que la pegue Diego como propietario del proyecto. La app NO se ha tocado para decir «no funciona»: los textos de la Ayuda quedan como están para que sean verdad otra vez en cuanto el proyecto vuelva, y el error que ve el usuario al fallar una lectura es el humano de siempre («no ha podido leer el albarán esta vez… inténtalo de nuevo»), que no promete causas. El guion de demo (fuera del repo) anota la pausa del momento de subir un albarán en directo.

## 5. Iconos PNG de la PWA pendientes de subida (2026-12-30)

La app tiene manifiesto (`app/public/manifest.webmanifest`) con los iconos vectoriales del emblema (normal y maskable), que es lo que el conector de GitHub puede subir: solo admite ficheros de texto. El `apple-touch-icon` de iOS exige PNG, y los PNG de 192/512 del manifiesto quedan preparados en el workspace (`~/workspace/restaurantes-demo/logo-opciones/derivados/`) a la espera de una vía de subida de binarios. Cuando entren en `app/public/`, basta con enlazar el apple-touch-icon en `index.html` y añadir los dos PNG al manifiesto.
