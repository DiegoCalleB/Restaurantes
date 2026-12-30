import React, { useState, useEffect } from 'react';
import { LayoutDashboard, FileText, UploadCloud, Users, ChevronRight, ChevronDown, Loader2, Bot, Package, Menu, X, ChefHat, LogOut, Megaphone, QrCode, Smartphone, Share2, Sun, Moon, BellRing, LifeBuoy } from 'lucide-react';
import './index.css';
import { useAppData } from './useAppData';
import { calcularAvisos } from './utils/avisos';

const InstagramIcon = ({ size = 16, style = {} }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

// Demo en dos versiones (ver DEMO-DOS-VERSIONES.md):
// la vista básica es el NÚCLEO ENTERO de la app (panel, albaranes,
// escandallos y rentabilidad completos, proveedores). El recorte es
// solo de amplitud: los módulos extra viven en la vista completa.
const VISTAS_BASICA = [
  'dashboard', 'avisos', 'ayuda',
  'albaranes', 'subir', 'detalle', 'proveedores',
  'platos', 'receta', 'nuevo_escandallo', 'simulador_menu', 'precios'
];

// Vistas que vamos a implementar
import ErrorBoundary from './components/ErrorBoundary';
import DashboardView from './views/DashboardView';
import AvisosView from './views/AvisosView';
import AyudaView from './views/AyudaView';
import AlbaranesView from './views/AlbaranesView';
import DetalleView from './views/DetalleView';
import PlatosView from './views/PlatosView';
import PreciosView from './views/PreciosView';
import RecetaView from './views/RecetaView';
import NuevoEscandalloView from './views/NuevoEscandalloView';
import LoginView from './views/LoginView';
import SimuladorMenuView from './views/SimuladorMenuView';
import CartaPublicaView from './views/CartaPublicaView';

// Módulos solo de la vista completa: se cargan bajo demanda la primera
// vez que se abren, para que el paquete inicial (el que descarga el
// móvil al entrar, casi siempre a la vista básica) sea mucho más
// ligero. Auditoría 2026-12-26: el paquete único pesaba 1,76 MB.
const ChefBotView = React.lazy(() => import('./views/ChefBotView'));
const PromocionView = React.lazy(() => import('./views/PromocionView'));
const SubirCartaView = React.lazy(() => import('./views/SubirCartaView'));
const PedidosView = React.lazy(() => import('./views/PedidosView').then(m => ({ default: m.PedidosView })));
const FacturasConciliacionView = React.lazy(() => import('./views/FacturasConciliacionView').then(m => ({ default: m.FacturasConciliacionView })));
const AlergenosView = React.lazy(() => import('./views/AlergenosView').then(m => ({ default: m.AlergenosView })));
const CartaQRView = React.lazy(() => import('./views/CartaQRView'));
const MarketingSocialView = React.lazy(() => import('./views/MarketingSocialView'));
// También bajo demanda, aunque son del núcleo: Subir arrastra el SDK
// de Gemini y Proveedores arrastra Recharts; ninguno hace falta para
// que el Panel abra rápido, que es lo primero que se ve.
const SubirView = React.lazy(() => import('./views/SubirView'));
const ProveedoresView = React.lazy(() => import('./views/ProveedoresView'));

const CargandoModulo = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 32, justifyContent: 'center', color: 'var(--text-muted, #888)' }}>
    <Loader2 className="animate-spin" size={20} /> Cargando…
  </div>
);

function App() {
  const isPublicMenuUrl = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') === 'carta_publica';
  const [currentUser, setCurrentUser] = useState({ username: 'EmilioGallego', role: 'admin' });
  const [view, setView] = useState('dashboard');
  const [selectedId, setSelectedId] = useState(null);
  const [selectedPlatoId, setSelectedPlatoId] = useState(null);
  const [selectedRestauranteId, setSelectedRestauranteId] = useState('68d0128c-d047-48d4-8cbe-08fe151aa632');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [albaranesFilter, setAlbaranesFilter] = useState('Todos');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState({});

  // Estado de Tema (Dark / Light) con auto-detección del sistema por defecto y persistencia
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Vista de la demo: 'basica' (solo el núcleo) o 'completa' (todo).
  // El parámetro ?vista=basica|completa manda sobre lo guardado; si no
  // hay nada guardado se arranca en completa, como siempre.
  const [vistaDemo, setVistaDemo] = useState(() => {
    const param = new URLSearchParams(window.location.search).get('vista');
    if (param === 'basica' || param === 'completa') return param;
    return localStorage.getItem('vistaDemo') === 'basica' ? 'basica' : 'completa';
  });

  useEffect(() => {
    localStorage.setItem('vistaDemo', vistaDemo);
    if (vistaDemo === 'basica') {
      // Si el módulo actual no está en el núcleo, volver al Panel
      if (!VISTAS_BASICA.includes(view)) setView('dashboard');
      setIsChatOpen(false);
    }
  }, [vistaDemo, view]);

  // Navegación con guarda: en vista básica ningún acceso (menús,
  // atajos del panel, ChefBot...) puede llevar a un módulo oculto.
  const irA = (destino) => {
    if (vistaDemo === 'basica' && !VISTAS_BASICA.includes(destino)) {
      setView('dashboard');
      return;
    }
    setView(destino);
  };

  const toggleSection = (sectionTitle) => {
    setCollapsedSections(prev => ({
      ...prev,
      [sectionTitle]: !prev[sectionTitle]
    }));
  };
  
  const {
    albaranes, proveedores, restaurantes, platos, pedidos, ingredientesBase, facturasProveedor,
    loading, errorMsg, refreshData, crearEscandallo, eliminarPlato, eliminarAlbaran,
    actualizarPvpPlato, actualizarStockIngrediente, guardarFacturaProveedor, actualizarImagenPlato, actualizarCategoriaPlato, actualizarEscandalloCompleto
  } = useAppData();

  // Detectar entrada directa a la carta pública desde URL (QR)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    const restIdParam = params.get('restaurante_id');
    if (viewParam === 'carta_publica') {
      setView('carta_publica');
    }
    if (restIdParam) {
      setSelectedRestauranteId(restIdParam);
    }
  }, []);

  // Asegurar que un local esté seleccionado si restaurantes cambia
  React.useEffect(() => {
    if (restaurantes && restaurantes.length > 0) {
      const exists = restaurantes.some(r => r.id === selectedRestauranteId);
      if (!exists) {
        const tirso = restaurantes.find(r => r.nombre.toLowerCase().includes('tirso'));
        setSelectedRestauranteId(tirso ? tirso.id : restaurantes[0].id);
      }
    }
  }, [restaurantes]);

  const navHubs = [
    {
      id: 'dashboard',
      label: 'Panel General',
      icon: <LayoutDashboard size={18} />,
      defaultView: 'dashboard',
      views: ['dashboard']
    },
    {
      // Avisos (Fase 4): centro de avisos calculados en el cliente.
      // La insignia con el número de avisos activos se pinta en el
      // render del sidebar a partir de numAvisosActivos.
      id: 'avisos',
      label: 'Avisos',
      icon: <BellRing size={18} />,
      defaultView: 'avisos',
      views: ['avisos']
    },
    {
      // Ayuda: la guía rápida dentro de la app, en las dos vistas.
      id: 'ayuda',
      label: 'Ayuda',
      icon: <LifeBuoy size={18} />,
      defaultView: 'ayuda',
      views: ['ayuda']
    },
    {
      id: 'compras',
      label: 'Compras & Control',
      icon: <FileText size={18} />,
      defaultView: 'albaranes',
      views: ['albaranes', 'subir', 'facturas_conciliacion', 'pedidos', 'proveedores', 'detalle'],
      subTabs: [
        { key: 'albaranes', label: 'Albaranes', icon: <FileText size={14} /> },
        { key: 'subir', label: 'Subir Albarán', icon: <UploadCloud size={14} /> },
        { key: 'facturas_conciliacion', label: 'Conciliación de facturas', icon: <FileText size={14} /> },
        { key: 'pedidos', label: 'Pedidos sugeridos', icon: <Package size={14} /> },
        { key: 'proveedores', label: 'Proveedores', icon: <Users size={14} /> }
      ]
    },
    {
      id: 'cocina',
      label: 'Cocina & Cartas',
      icon: <ChefHat size={18} />,
      defaultView: 'platos',
      views: ['platos', 'receta', 'nuevo_escandallo', 'subir_carta', 'simulador_menu', 'alergenos', 'precios'],
      subTabs: [
        { key: 'platos', label: 'Escandallos & Costes', icon: <ChefHat size={14} /> },
        { key: 'precios', label: 'Precios por Confirmar', icon: <ChefHat size={14} /> },
        { key: 'simulador_menu', label: 'Simulador Menú', icon: <ChefHat size={14} /> },
        { key: 'subir_carta', label: 'Digitalizar Carta', icon: <UploadCloud size={14} /> },
        { key: 'alergenos', label: 'Alérgenos', icon: <ChefHat size={14} /> }
      ]
    },
    {
      id: 'marketing',
      label: 'Marketing & QR',
      icon: <Share2 size={18} />,
      defaultView: 'carta_qr',
      views: ['marketing_social', 'carta_qr', 'carta_publica', 'promocion'],
      subTabs: [
        { key: 'carta_qr', label: 'Carta Digital & QR', icon: <QrCode size={14} /> },
        { key: 'marketing_social', label: 'Marketing e Instagram', icon: <InstagramIcon size={14} /> },
        { key: 'promocion', label: 'Prensa y medios', icon: <Megaphone size={14} /> },
        { key: 'carta_publica', label: 'Vista previa de la carta', icon: <Smartphone size={14} /> }
      ]
    }
  ];

  // En vista básica el menú lateral solo muestra los hubs del núcleo,
  // con sus vistas y pestañas filtradas (el hub de Marketing desaparece).
  const hubsVisibles = vistaDemo === 'basica'
    ? navHubs
        .map(h => ({
          ...h,
          views: h.views.filter(v => VISTAS_BASICA.includes(v)),
          subTabs: h.subTabs ? h.subTabs.filter(t => VISTAS_BASICA.includes(t.key)) : h.subTabs
        }))
        .filter(h => h.views.length > 0)
    : navHubs;

  // Pestañas del menú inferior en móvil (el loop operativo diario)
  const mobileTabs = vistaDemo === 'basica' ? [
    { key: 'dashboard', label: 'Panel', icon: <LayoutDashboard size={21} /> },
    { key: 'albaranes', label: 'Albaranes', icon: <FileText size={21} /> },
    { key: 'platos', label: 'Escandallos', icon: <ChefHat size={21} /> },
    { key: 'proveedores', label: 'Proveedores', icon: <Users size={21} /> },
    { key: '__more__', label: 'Más', icon: <Menu size={21} /> },
  ] : [
    { key: 'dashboard', label: 'Panel', icon: <LayoutDashboard size={21} /> },
    { key: 'albaranes', label: 'Albaranes', icon: <FileText size={21} /> },
    { key: '__chefbot__', label: 'ChefBot', icon: <Bot size={24} />, isCenter: true },
    { key: 'pedidos', label: 'Pedidos', icon: <Package size={21} /> },
    { key: '__more__', label: 'Más', icon: <Menu size={21} /> },
  ];

  const activeHub = React.useMemo(() => {
    return hubsVisibles.find(h => h.views.includes(view)) || hubsVisibles[0];
  }, [view, vistaDemo]);

  const titles = {
    dashboard: ['Panel General', 'Resumen de compras y control de albaranes'],
    avisos: ['Avisos', 'Lo que te está costando dinero, calculado con tus datos y con su botón para actuar'],
    ayuda: ['Ayuda', 'La guía rápida de la app: qué hace cada pantalla y qué botón importa'],
    pedidos: ['Pedidos sugeridos', 'Lo que está a punto de acabarse, listo para pedir por WhatsApp'],
    facturas_conciliacion: ['Conciliación de facturas', 'Compara la factura del proveedor con los albaranes recibidos y avisa si algo no cuadra'],
    alergenos: ['Carta Oficial de Alérgenos', 'Fichas técnicas y cumplimiento del Reglamento UE 1169/2011'],
    albaranes: ['Albaranes', 'Histórico de albaranes recibidos y su estado'],
    detalle: ['Revisión de albarán', 'Datos extraídos automáticamente por IA'],
    proveedores: ['Proveedores', 'Lo que le compras a cada uno, sus incidencias y cómo se mueven sus precios'],
    subir: ['Subir albarán', 'Digitaliza un nuevo albarán en segundos'],
    platos: ['Escandallos y Rentabilidad', 'Lo que cuesta cada plato y lo que deja de margen'],
    precios: ['Precios por Confirmar', 'Ingredientes sin precio real: confírmalos uno a uno y la carta será fiable'],
    simulador_menu: ['Simulador de Menú del Día', 'Calcula la rentabilidad real de los combos de menú'],
    receta: ['Detalle del Escandallo', 'Desglose de costes de materia prima'],
    nuevo_escandallo: ['Nuevo Escandallo', 'Crea un plato con sus ingredientes y su coste'],
    subir_carta: ['Digitalizar Carta', 'Sube una foto o PDF de tu carta y la IA la convierte en platos'],
    promocion: ['Prensa y medios', 'Contactos de prensa y medios, sin intermediarios'],
    marketing_social: ['Marketing e Instagram', 'Textos para tus publicaciones y promociones, generados con IA'],
    carta_qr: ['Carta digital y código QR', 'Crea e imprime el QR que tus clientes escanean en la mesa'],
    carta_publica: ['Vista previa de la carta', 'Así ven la carta tus clientes desde su móvil'],
  };

  const [title, subtitle] = titles[view] || titles.dashboard;
  const isAdmin = true;

  // Filtrar los datos globales según el restaurante activo (permitiendo elementos sin restaurante_id asignado)
  const activeAlbaranes = selectedRestauranteId === 'all' ? albaranes : albaranes.filter(a => !a.restaurante_id || a.restaurante_id === selectedRestauranteId);
  const activePedidos = selectedRestauranteId === 'all' ? pedidos : pedidos.filter(p => !p.restaurante_id || p.restaurante_id === selectedRestauranteId);
  const activePlatos = selectedRestauranteId === 'all' ? platos : platos.filter(p => !p.restaurante_id || p.restaurante_id === selectedRestauranteId);
  
  // Proveedores metrics recalculation based on active albaranes
  const activeProveedores = proveedores.map(p => {
    // Emparejar por proveedor_id: por nombre se perdían albaranes
    // (p. ej. Ultramarinos El Mundo salía con 6 de sus 7 albaranes).
    const albsDelProv = activeAlbaranes.filter(a =>
      a.proveedor_id ? a.proveedor_id === p.id : a.proveedor === p.nombre
    );
    const totalGastado = albsDelProv.reduce((sum, a) => sum + (parseFloat(a.importe) || 0), 0);
    const countIncidencias = albsDelProv.filter(a => a.estado === 'incidencia').length;
    return {
      ...p,
      numAlbaranes: albsDelProv.length,
      importeTotal: totalGastado.toFixed(2),
      incidenciasPct: albsDelProv.length ? Math.round((countIncidencias / albsDelProv.length) * 100) : 0
    };
  });

  // Avisos activos (Fase 4): mismo cálculo que pinta la vista Avisos,
  // solo para la insignia del menú. Se recalcula con los datos del
  // local activo; no escribe nada en ningún sitio.
  const numAvisosActivos = calcularAvisos(activeAlbaranes, activePlatos).numAvisos;

  // Acceso directo desde el QR de mesa: mostrar solo la carta pública,
  // sin el panel de administración (sidebar, menú, selector de local...)
  if (isPublicMenuUrl) {
    return (
      <CartaPublicaView
        restaurantes={restaurantes}
        platos={activePlatos}
        selectedRestauranteId={selectedRestauranteId}
        loading={loading}
        error={!!errorMsg}
      />
    );
  }

  if (!currentUser) {
    return <LoginView onLogin={setCurrentUser} />;
  }

  return (
    <div className="app-layout">
      {/* Botón de cerrar el menú móvil: solo aparece con el sidebar abierto.
          Para abrirlo en móvil se usa "Más" en la barra inferior. */}
      {isMobileMenuOpen && (
        <button
          className="mobile-nav-toggle"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <X size={24} />
        </button>
      )}

      {/* Fondo oscuro para cerrar el sidebar tocando fuera */}
      {isMobileMenuOpen && (
        <div className="sidebar-backdrop" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '4px 8px 16px' }}>
          <img src="/logo-emblema.svg" alt="Silvestre" width="46" height="46" style={{ borderRadius: 12, flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.07em', color: '#F2ECDC', fontFamily: 'serif' }}>SILVESTRE</div>
            <div style={{ fontSize: 9, color: 'var(--sidebarSoft)', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', marginTop: 2 }}>COCINA DE TEMPORADA</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
          <div style={{
            fontSize: 10, fontWeight: 800, color: 'var(--sidebarSoft)',
            letterSpacing: '0.12em', textTransform: 'uppercase',
            padding: '0 14px 6px', opacity: 0.85
          }}>
            MÓDULOS PRINCIPALES
          </div>
          {hubsVisibles.map(hub => {
            const isHubActive = activeHub.id === hub.id;
            return (
              <div 
                key={hub.id}
                onClick={() => {
                  irA(hub.defaultView);
                  setIsMobileMenuOpen(false);
                }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', 
                  borderRadius: 12, cursor: 'pointer', 
                  background: isHubActive ? 'linear-gradient(135deg, rgba(214, 168, 72, 0.25), rgba(181, 138, 48, 0.15))' : 'transparent',
                  border: isHubActive ? '1px solid rgba(214, 168, 72, 0.4)' : '1px solid transparent',
                  color: isHubActive ? '#fff' : 'var(--sidebarSoft)',
                  fontSize: 14, fontWeight: isHubActive ? 800 : 500,
                  transition: 'all 0.15s ease'
                }}
              >
                <div style={{
                  color: isHubActive ? 'var(--accent)' : 'rgba(255,255,255,0.4)',
                  display: 'flex', alignItems: 'center'
                }}>
                  {hub.icon}
                </div>
                <span>{hub.label}</span>
                {hub.id === 'avisos' && numAvisosActivos > 0 && (
                  <span style={{
                    marginLeft: 'auto', minWidth: 22, height: 22, padding: '0 6px',
                    borderRadius: 11, background: 'var(--danger)', color: '#fff',
                    fontSize: 12, fontWeight: 800, display: 'inline-flex',
                    alignItems: 'center', justifyContent: 'center', flexShrink: 0
                  }}>
                    {numAvisosActivos}
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        {/* Interruptor de la demo: vista básica (núcleo) o completa */}
        <div style={{ marginTop: 20 }}>
          <div style={{
            fontSize: 10, fontWeight: 800, color: 'var(--sidebarSoft)',
            letterSpacing: '0.12em', textTransform: 'uppercase',
            padding: '0 14px 6px', opacity: 0.85
          }}>
            Vista
          </div>
          <div style={{
            display: 'flex', gap: 4, padding: 4, borderRadius: 12,
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)'
          }}>
            {[
              { key: 'basica', label: 'Básica' },
              { key: 'completa', label: 'Completa' }
            ].map(op => {
              const activa = vistaDemo === op.key;
              return (
                <button
                  key={op.key}
                  type="button"
                  onClick={() => setVistaDemo(op.key)}
                  style={{
                    flex: 1, padding: '8px 0', borderRadius: 9, cursor: 'pointer',
                    border: activa ? '1px solid rgba(214, 168, 72, 0.4)' : '1px solid transparent',
                    background: activa ? 'linear-gradient(135deg, rgba(214, 168, 72, 0.25), rgba(181, 138, 48, 0.15))' : 'transparent',
                    color: activa ? '#fff' : 'var(--sidebarSoft)',
                    fontSize: 13, fontWeight: activa ? 800 : 500,
                    transition: 'all 0.15s ease'
                  }}
                >
                  {op.label}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: 11, color: 'var(--sidebarSoft)', lineHeight: 1.5, padding: '7px 14px 0' }}>
            {vistaDemo === 'basica'
              ? 'Solo el núcleo: albaranes, escandallos y rentabilidad.'
              : 'Todos los módulos: también marketing, carta digital y más.'}
          </div>
        </div>

        <div style={{
          marginTop: 'auto', padding: 15, borderRadius: 14, 
          background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)' }}></div>
            <div style={{ fontSize: 11.5, fontWeight: 700 }}>Datos al día</div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--sidebarSoft)', lineHeight: 1.5 }}>
            Se actualizan solos con cada cambio
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <div className="main-header">
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px' }}>{title}</div>
            <div style={{ fontSize: 13.5, color: 'var(--textSoft)', marginTop: 5, fontWeight: 500 }}>{subtitle}</div>
          </div>
          
          <div className="main-header-controls">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--textSoft)' }}>Local:</span>
              <select
                value={selectedRestauranteId}
                onChange={(e) => setSelectedRestauranteId(e.target.value)}
                style={{
                  padding: '8px 12px', borderRadius: 8, fontSize: 13, fontWeight: 700,
                  background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)',
                  cursor: 'pointer', outline: 'none', maxWidth: '100%'
                }}
              >
                {restaurantes.map(r => (
                  <option key={r.id} value={r.id}>{r.nombre}</option>
                ))}
              </select>
            </div>

            {/* BOTÓN CONMUTADOR MODO CLARO / MODO OSCURO */}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              className="btn-press"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              {theme === 'dark' ? <Sun size={18} style={{ color: '#FBBF24' }} /> : <Moon size={18} style={{ color: '#6366F1' }} />}
            </button>

            <div
              onClick={() => setCurrentUser(null)}
              title="Cerrar sesión"
              style={{
              width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))',
              color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12.5, fontWeight: 700,
              boxShadow: '0 4px 10px -3px rgba(59, 110, 165, 0.5)',
              cursor: 'pointer', flexShrink: 0
            }}>
              {currentUser?.username.substring(0, 2).toUpperCase()}
            </div>
          </div>
        </div>

        {/* SUB-TABS PESTAÑAS HORIZONTALES PARA MÓDULOS CONSOLIDADOS */}
        {activeHub.subTabs && (
          <div className="subtabs-scroll" style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            overflowX: 'auto',
            paddingBottom: 14,
            marginBottom: 20,
            borderBottom: '1px solid var(--border)',
            WebkitOverflowScrolling: 'touch'
          }}>
            {activeHub.subTabs.map(tab => {
              const isSubActive = view === tab.key || (tab.key === 'albaranes' && view === 'detalle') || (tab.key === 'platos' && view === 'receta') || (tab.key === 'platos' && view === 'nuevo_escandallo');
              return (
                <button
                  key={tab.key}
                  onClick={() => irA(tab.key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexShrink: 0,
                    padding: '9px 16px',
                    borderRadius: 12,
                    border: isSubActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                    background: isSubActive ? 'rgba(214, 168, 72, 0.15)' : 'var(--surface)',
                    color: isSubActive ? 'var(--text)' : 'var(--textSoft)',
                    fontSize: 13,
                    fontWeight: isSubActive ? 800 : 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                    boxShadow: isSubActive ? '0 2px 8px rgba(214, 168, 72, 0.15)' : 'none'
                  }}
                >
                  <span style={{ color: isSubActive ? 'var(--accent)' : 'var(--textSoft)' }}>
                    {tab.icon}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Dynamic View Rendering */}
        {loading ? (
           <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '50vh', flexDirection: 'column', color: 'var(--textSoft)', gap: 14 }}>
              <img src="/logo-emblema.svg" alt="Silvestre" width="84" height="84" style={{ borderRadius: 20 }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                <div>Cargando tus datos…</div>
              </div>
           </div>
        ) : errorMsg ? (
           <div style={{ padding: 20, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: 12, border: '1px solid rgba(239, 68, 68, 0.3)', margin: '20px 0' }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>No se han podido cargar los datos</div>
              <div style={{ fontSize: 13 }}>Revisa tu conexión y recarga la página. Si sigue igual, inténtalo de nuevo en unos minutos.</div>
           </div>
        ) : (
          <ErrorBoundary key={`${vistaDemo}-${view}`} onVolver={() => irA('dashboard')}>
          <React.Suspense fallback={<CargandoModulo />}>
            {view === 'dashboard' && <DashboardView isAdmin={isAdmin} vistaDemo={vistaDemo} setView={irA} setSelectedId={setSelectedId} setSelectedPlatoId={setSelectedPlatoId} setAlbaranesFilter={setAlbaranesFilter} albaranesData={activeAlbaranes} allAlbaranes={albaranes} proveedoresData={activeProveedores} localesData={restaurantes} platosData={activePlatos} />}
            {view === 'avisos' && <AvisosView albaranesData={activeAlbaranes} platosData={activePlatos} setView={irA} setSelectedId={setSelectedId} setSelectedPlatoId={setSelectedPlatoId} />}
            {view === 'ayuda' && <AyudaView setView={irA} vistaDemo={vistaDemo} />}
            {view === 'pedidos' && <PedidosView ingredientesBase={ingredientesBase} proveedores={activeProveedores} actualizarStockIngrediente={actualizarStockIngrediente} />}
            {view === 'facturas_conciliacion' && <FacturasConciliacionView albaranes={activeAlbaranes} facturasProveedor={facturasProveedor} guardarFacturaProveedor={guardarFacturaProveedor} />}
            {view === 'alergenos' && <AlergenosView platos={activePlatos} ingredientesBase={ingredientesBase} actualizarStockIngrediente={actualizarStockIngrediente} setView={irA} />}
            {view === 'albaranes' && <AlbaranesView isAdmin={isAdmin} setView={irA} setSelectedId={setSelectedId} albaranesFilter={albaranesFilter} setAlbaranesFilter={setAlbaranesFilter} albaranesData={activeAlbaranes} eliminarAlbaran={eliminarAlbaran} />}
            {view === 'detalle' && <DetalleView selectedId={selectedId} setView={irA} albaranesData={albaranes} eliminarAlbaran={eliminarAlbaran} ingredientesBase={ingredientesBase} />}
            {view === 'proveedores' && <ProveedoresView isAdmin={isAdmin} proveedoresData={activeProveedores} albaranesData={activeAlbaranes} setView={irA} />}
            {view === 'subir' && <SubirView setView={irA} setSelectedId={setSelectedId} onUploadComplete={refreshData} />}
            {view === 'platos' && <PlatosView platos={activePlatos} setView={irA} setSelectedPlatoId={setSelectedPlatoId} eliminarPlato={eliminarPlato} actualizarPvpPlato={actualizarPvpPlato} actualizarImagenPlato={actualizarImagenPlato} actualizarCategoriaPlato={actualizarCategoriaPlato} ingredientesBase={ingredientesBase} actualizarEscandalloCompleto={actualizarEscandalloCompleto} />}
            {view === 'precios' && <PreciosView platos={activePlatos} ingredientesBase={ingredientesBase} actualizarStockIngrediente={actualizarStockIngrediente} setView={irA} />}
            {view === 'receta' && <RecetaView selectedPlatoId={selectedPlatoId} setView={irA} setSelectedId={setSelectedId} platos={activePlatos} eliminarPlato={eliminarPlato} actualizarImagenPlato={actualizarImagenPlato} actualizarCategoriaPlato={actualizarCategoriaPlato} ingredientesBase={ingredientesBase} actualizarEscandalloCompleto={actualizarEscandalloCompleto} />}
            {view === 'nuevo_escandallo' && <NuevoEscandalloView setView={irA} ingredientesBase={ingredientesBase} crearEscandallo={crearEscandallo} />}
            {view === 'subir_carta' && <SubirCartaView setView={irA} selectedRestauranteId={selectedRestauranteId} onUploadComplete={refreshData} />}
            {view === 'simulador_menu' && <SimuladorMenuView platos={activePlatos} />}
            {view === 'promocion' && <PromocionView restaurantes={restaurantes} selectedRestauranteId={selectedRestauranteId} />}
            {view === 'marketing_social' && <MarketingSocialView platos={activePlatos} restaurantes={restaurantes} selectedRestauranteId={selectedRestauranteId} />}
            {view === 'carta_qr' && <CartaQRView restaurantes={restaurantes} selectedRestauranteId={selectedRestauranteId} onVerCartaPublica={() => irA('carta_publica')} />}
            {view === 'carta_publica' && <CartaPublicaView restaurantes={restaurantes} platos={activePlatos} selectedRestauranteId={selectedRestauranteId} loading={loading} onVolverAlPanel={() => irA('dashboard')} />}
          </React.Suspense>
          </ErrorBoundary>
        )}
      </main>

      {/* ChefBot es un módulo de la vista completa: en la básica no se monta */}
      {vistaDemo === 'completa' && (
      <>
      {/* Persistent Widget para mantener la memoria del chatbot */}
      <ErrorBoundary silencioso>
      <React.Suspense fallback={null}>
      <ChefBotView 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
        contextoDatos={{ albaranes: activeAlbaranes, proveedores: activeProveedores, platos: activePlatos }} 
        selectedRestauranteId={selectedRestauranteId} 
        onNavigate={irA}
      />
      </React.Suspense>
      </ErrorBoundary>

      {/* Floating ChefBot Toggle Button (Solo visible en escritorio) */}
      <div 
        className="chefbot-fab"
        onClick={() => setIsChatOpen(!isChatOpen)}
        title={isChatOpen ? "Cerrar ChefBot" : "Abrir ChefBot"}
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          background: isChatOpen ? 'var(--sidebar)' : 'linear-gradient(135deg, var(--accent), var(--accentDeep))',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.35)',
          transition: 'all 0.2s ease',
          zIndex: 10002
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.08)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
      >
        {isChatOpen ? <X size={26} /> : <Bot size={26} />}
      </div>
      </>
      )}

      {/* Menú inferior de navegación en móvil (se oculta si el sidebar está abierto) */}
      <nav className={`mobile-bottom-nav ${isMobileMenuOpen ? 'mobile-bottom-nav-hidden' : ''}`}>
        {mobileTabs.map(tab => {
          const grupoMovil = (view === 'detalle' || view === 'subir')
            ? 'albaranes'
            : (view === 'receta' || view === 'nuevo_escandallo' || view === 'simulador_menu' || view === 'precios')
              ? 'platos'
              : view;
          const isActive = tab.isCenter
            ? (tab.key === '__chefbot__' ? isChatOpen : isMobileMenuOpen)
            : grupoMovil === tab.key;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                if (tab.key === '__chefbot__') {
                  setIsChatOpen(prev => !prev);
                } else if (tab.key === '__more__') {
                  setIsMobileMenuOpen(true);
                } else {
                  irA(tab.key);
                  setIsMobileMenuOpen(false);
                }
              }}
              className={`mobile-nav-item ${tab.isCenter ? 'center' : ''} ${isActive ? 'active' : ''}`}
            >
              <span className="mobile-nav-icon-wrap">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
