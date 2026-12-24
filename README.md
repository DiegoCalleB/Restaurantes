# Restaurantes — AIron Labs

Plataforma de gestión inteligente para restaurantes: digitaliza los albaranes de proveedor con IA, detecta sobreprecios línea a línea y mantiene los escandallos vivos, recalculando el coste y el margen de cada plato con los precios reales de compra.

**En vivo:** https://restaurantes-silvestre.up.railway.app

## Qué hace

- **Albaranes con OCR (Gemini):** foto o PDF de un albarán → proveedor, número, fecha, líneas, importes e IVA extraídos sin teclear nada.
- **Detección de incidencias:** cantidades que no coinciden con el pedido y precios que suben sobre el de referencia, con reclamación al proveedor en un clic.
- **Escandallos vivos:** coste por ración, PVP y margen de cada plato, recalculados con los últimos precios de albarán. Alerta de margen cuando el food cost supera el 35 %.
- **Carta pública con QR:** la carta del restaurante en una URL pública, generada desde los mismos platos y escandallos.
- **Panel del gerente:** gasto acumulado, salud de compras, cierre de caja con food cost estimado y comparativa de proveedores.

## Stack

- **Frontend** (`app/`): React 19 + Vite, CSS propio, Lucide, Recharts, XLSX/JSZip para exportaciones.
- **Backend:** Supabase (PostgreSQL, 12 tablas — ver `context/schema.sql`).
- **IA:** Google Gemini (visión multimodal) para OCR de albaranes y parseo de cartas, desde `app/src/geminiService.js`.
- **Agentes** (`agents/`): suite Python asíncrona (Playwright + Supabase REST + Gemini) para RRPP/prensa, scraping de cartas y matching de ingredientes.
- **Despliegue:** Railway (ver `package.json` raíz).

## Arranque en local

```bash
cd app
cp .env.example .env   # rellenar con las claves del proyecto Supabase y de Gemini
npm install
npm run dev
```

Sin las variables de Supabase la app arranca pero no carga datos; sin la de Gemini no funciona el OCR.

## Estructura

```
app/        Frontend React (vistas en app/src/views, datos en app/src/useAppData.js)
agents/     Agentes Python (scout, redactor, sender, scraper_cartas, matcher)
context/    Esquema SQL, arquitectura y guía de conexión a Supabase
ejemplos_albaranes*/  Albaranes de ejemplo para probar el OCR
```

Documentación técnica: `context/architecture.md`, `context/supabase_setup.md` y `AGENTS.md`.
Deuda técnica conocida: `DEUDA.md`.
