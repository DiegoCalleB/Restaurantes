import React, { useState, useMemo } from 'react';
import { getInitials, getAvatarBg, getStatusMeta } from '../data';
import { 
  ArrowUpRight, ArrowDownRight, ChevronRight, CheckCircle2, AlertTriangle, 
  Eye, UploadCloud, Download, Loader2, TrendingUp, ChefHat, Package, 
  FileText, QrCode, ShieldAlert, Sparkles, AlertCircle, ArrowRight, DollarSign,
  Bot, Camera
} from 'lucide-react';
import { calcularCierreCaja } from '../utils/cierreCaja';
import { fiabilidadPlato, textoFiabilidad } from '../utils/fiabilidad';

export default function DashboardView({
  isAdmin,
  vistaDemo = 'completa',
  setView,
  setSelectedId, 
  setSelectedPlatoId,
  setAlbaranesFilter, 
  albaranesData = [], 
  allAlbaranes = [], 
  proveedoresData = [], 
  localesData = [],
  platosData = []
}) {
  // En la vista básica de la demo el panel solo enseña el núcleo: nada de
  // accesos a módulos de la completa (ChefBot, pedidos, facturas, carta QR).
  const esBasica = vistaDemo === 'basica';
  const [exporting, setExporting] = useState(false);
  // Empieza vacío a propósito: antes venía «2100» escrito de fábrica y los
  // resultados de la calculadora parecían las ventas reales del día.
  const [ventasDiaInput, setVentasDiaInput] = useState('');

  const cierreCalculado = useMemo(() => {
    return calcularCierreCaja({ ventasBrutas: ventasDiaInput, platos: platosData });
  }, [ventasDiaInput, platosData]);

  // --- CÁLCULO DE MÉTRICAS DERIVADAS (REALES & VIVAS) ---
  const totalAlbaranes = albaranesData.length;
  const totalGastoNum = albaranesData.reduce((s, a) => s + (parseFloat(a.importe) || 0), 0);
  const totalGastoStr = totalGastoNum.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  
  // Incidencias en albaranes: el titular son los ALBARANES con incidencia
  // (lo que etiqueta la lista) y las líneas marcadas van como detalle.
  const albaranesConIncidencia = albaranesData.filter(a => a.estado === 'incidencia');
  const totalIncidencias = albaranesConIncidencia.length;
  const totalLineasIncidencia = albaranesData.reduce((s, a) => s + (a.items ? a.items.filter(i => i.flag).length : 0), 0);
  const incidenciasPrecio = albaranesData.reduce((s, a) => s + (a.items ? a.items.filter(i => i.flag && i.motivo?.toLowerCase().includes('precio')).length : 0), 0);
  const incidenciasCantidad = albaranesData.reduce((s, a) => s + (a.items ? a.items.filter(i => i.flag && !i.motivo?.toLowerCase().includes('precio')).length : 0), 0);

  // Carta & Escandallos
  const platosConEscandallo = platosData.filter(p => p.coste > 0);
  // OJO: el margen medio del titular se calcula más abajo, junto a
  // platosConReceta/platosFiables (de donde sale). Aquí arriba aún no
  // existen: usarlos antes de su declaración revienta el render con
  // «Cannot access before initialization» (pasó el 2026-12-27 y dejó
  // la app en blanco).

  // Alerta de margen: solo food cost alto. hasAlert ya viene calculado así
  // desde useAppData (coste > 0 y margen < 65 %); la subida de precio de un
  // ingrediente es otra señal (hasPriceRise) y no cuenta como alerta de margen.
  const platosEnRiesgo = useMemo(() => {
    return platosData.filter(p => p.hasAlert);
  }, [platosData]);

  const platosEstrella = [...platosConEscandallo].sort((a, b) => b.margenPct - a.margenPct).slice(0, 3);
  const platosAjustar = [...platosConEscandallo].sort((a, b) => a.margenPct - b.margenPct).slice(0, 3);

  // --- FASE 3 · LO QUE TE ESTÁ COSTANDO DINERO (solo datos reales) ---
  // Sobrecoste de cada línea marcada como sobreprecio: lo pagado por
  // encima de la media de ese mismo producto. La media preferida es la
  // que la propia app guardó en el motivo al detectar la incidencia;
  // si no la hay, se calcula con las demás compras del mismo producto.
  const fmtEur = (n) => (parseFloat(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mediaDelMotivo = (motivo) => {
    const m = /Media:\s*€?\s*([\d]+[.,][\d]+)/.exec(motivo || '');
    return m ? parseFloat(m[1].replace(',', '.')) : null;
  };
  const preciosPorProducto = {};
  albaranesData.forEach(a => (a.items || []).forEach(it => {
    const clave = (it.producto || '').toLowerCase().trim();
    if (clave && it.precioUnit > 0) {
      if (!preciosPorProducto[clave]) preciosPorProducto[clave] = [];
      preciosPorProducto[clave].push(it.precioUnit);
    }
  }));
  const lineasSobrecoste = [];
  albaranesData.forEach(a => (a.items || []).forEach(it => {
    if (!it.flag) return;
    let media = mediaDelMotivo(it.motivo);
    if (media === null) {
      const clave = (it.producto || '').toLowerCase().trim();
      const otros = (preciosPorProducto[clave] || []).filter(p => p !== it.precioUnit);
      if (otros.length > 0) media = otros.reduce((s, p) => s + p, 0) / otros.length;
    }
    if (media !== null && it.precioUnit > media) {
      lineasSobrecoste.push({
        albaran: a,
        producto: it.producto,
        precioUnit: it.precioUnit,
        media,
        cantidad: it.cantidad || 0,
        sobrecoste: (it.precioUnit - media) * (it.cantidad || 0)
      });
    }
  }));
  const sobrecosteTotal = lineasSobrecoste.reduce((s, l) => s + l.sobrecoste, 0);
  const mayorSubida = lineasSobrecoste.length > 0
    ? lineasSobrecoste.reduce((max, l) => (l.sobrecoste > max.sobrecoste ? l : max), lineasSobrecoste[0])
    : null;

  // Fiabilidad global de la carta (Fase 2): platos con el coste completo
  // frente a platos a los que les falta algún precio, e ingredientes
  // distintos que quedan sin precio.
  const platosConReceta = platosData.filter(p => (p.ingredientes || []).length > 0);
  const platosFiables = platosConReceta.filter(p => fiabilidadPlato(p).fiable);
  // MARGEN MEDIO DEL TITULAR: solo sobre platos con el coste COMPLETO
  // (fiables, regla de la Fase 2). Meter en la media platos a los que
  // les faltan precios — esos ingredientes cuentan como cero y el
  // margen sale inflado (con los datos de hoy salía un 88,2 % que no
  // es verdad) — sería engañar en el titular más visible de la app.
  // La media honesta es la de los fiables, y la tarjeta dice cuántos
  // son. Auditoría visual 2026-12-26. Este bloque va AQUÍ, después de
  // declarar platosConReceta y platosFiables: moverlo arriba revienta
  // el render (TDZ) y deja la app en blanco.
  const platosFiablesMedia = platosFiables;
  const sumaMargenPct = platosFiablesMedia.reduce((s, p) => s + (p.margenPct || 0), 0);
  const margenMedioPct = platosFiablesMedia.length > 0 ? (sumaMargenPct / platosFiablesMedia.length) : 0;
  const platosFiablesEnRiesgo = platosFiablesMedia.filter(p => (p.margenPct || 0) < 65);
  const ingredientesSinPrecio = new Set();
  platosData.forEach(p => (p.ingredientes || []).forEach(i => {
    if (!i.tienePrecio && i.ingredienteId) ingredientesSinPrecio.add(i.ingredienteId);
  }));

  // Proveedores top
  const maxGastoProv = Math.max(...proveedoresData.map(p => parseFloat(p.importeTotal) || 0), 1);
  const proveedoresSorted = [...proveedoresData].sort((a, b) => (parseFloat(b.importeTotal) || 0) - (parseFloat(a.importeTotal) || 0));

  // Exportar Gestoría (ZIP + Excel + Imágenes)
  const handleExport = async () => {
    setExporting(true);
    try {
      // xlsx, jszip y file-saver solo se usan en esta exportación:
      // se cargan bajo demanda para que no engorden el paquete
      // inicial que descarga el móvil al abrir la app.
      const [{ default: JSZip }, XLSX, { saveAs }] = await Promise.all([
        import('jszip'),
        import('xlsx'),
        import('file-saver')
      ]);
      const zip = new JSZip();
      const wb = XLSX.utils.book_new();
      
      const albData = albaranesData.map(a => ({
        Numero: a.numero,
        Proveedor: a.proveedor,
        Fecha: a.fecha,
        Base_Imponible: a.baseImponible,
        Importe_Total: a.importe,
        Estado: a.estado,
        URL_Imagen: a.imagenUrl
      }));
      const wsAlbaranes = XLSX.utils.json_to_sheet(albData);
      XLSX.utils.book_append_sheet(wb, wsAlbaranes, 'Albaranes');
      
      const provData = proveedoresData.map(p => ({
        Nombre: p.nombre,
        Total_Albaranes: p.numAlbaranes,
        Gasto_Total: p.importeTotal,
        Incidencias_Pct: p.incidenciasPct
      }));
      const wsProv = XLSX.utils.json_to_sheet(provData);
      XLSX.utils.book_append_sheet(wb, wsProv, 'Proveedores');

      const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      zip.file("Cierre_Contable.xlsx", excelBuffer);

      const imgFolder = zip.folder("Facturas_Originales");
      for (const alb of albaranesData) {
        if (alb.imagenUrl) {
          try {
            const response = await fetch(alb.imagenUrl);
            const blob = await response.blob();
            let ext = alb.imagenUrl.split('.').pop().split('?')[0];
            if (ext.length > 4) ext = 'jpg';
            const safeName = `${alb.proveedor.replace(/[^a-z0-9]/gi, '_')}_${alb.numero}.${ext}`;
            imgFolder.file(safeName, blob);
          } catch (e) {
            console.error("Error bajando imagen", alb.imagenUrl);
          }
        }
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, `Cierre_Gestoria_${new Date().toLocaleString('es-ES', { month: 'long', year: 'numeric' })}.zip`);
    } catch (error) {
      console.error("Error al exportar:", error);
      alert("Hubo un error al generar la exportación.");
    } finally {
      setExporting(false);
    }
  };

  const tarjetaResumen = {
    background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 18,
    padding: '20px 22px', boxShadow: 'var(--shadow-sm)',
    display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0
  };
  const botonTarjeta = {
    marginTop: 'auto', alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 7,
    background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)',
    padding: '10px 16px', borderRadius: 10, fontSize: 13.5, fontWeight: 800, cursor: 'pointer'
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* 0. LO QUE TE ESTÁ COSTANDO DINERO (Fase 3): pocas tarjetas, en
          euros y cada una con su botón. Todo sale de los datos reales
          ya cargados; debajo queda el panel de siempre, sin tocar. */}
      <section>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--textSoft)', marginBottom: 12 }}>
          Lo que te está costando dinero
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(250px, 100%), 1fr))', gap: 16 }}>

          {/* Gasto y sobreprecios */}
          <div style={tarjetaResumen}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--textSoft)' }}>Compras cargadas</div>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: '-0.5px' }}>{fmtEur(totalGastoNum)} €</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)' }}>
              En <strong style={{ color: 'var(--text)' }}>{totalAlbaranes} albaranes</strong>.
              {lineasSobrecoste.length > 0 && (
                <> En <strong style={{ color: 'var(--text)' }}>{lineasSobrecoste.length} líneas</strong> el precio vino marcado
                como sobreprecio: unos <strong style={{ color: 'var(--danger)' }}>{fmtEur(sobrecosteTotal)} € pagados de más</strong> frente
                a la media de cada producto.</>
              )}
            </div>
            <button type="button" style={botonTarjeta} onClick={() => setView('albaranes')}>
              Ver los albaranes <ArrowRight size={15} />
            </button>
          </div>

          {/* La subida que más cuesta */}
          {mayorSubida && (
            <div style={{ ...tarjetaResumen, border: '1px solid rgba(217, 119, 6, 0.45)' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--textSoft)' }}>La subida que más te cuesta</div>
              <div style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.3 }}>{mayorSubida.producto}</div>
              <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)' }}>
                En el albarán <strong style={{ color: 'var(--text)' }}>{mayorSubida.albaran.numero}</strong> de {mayorSubida.albaran.proveedor} pagaste{' '}
                <strong style={{ color: 'var(--text)' }}>{fmtEur(mayorSubida.precioUnit)} €</strong> frente a una media de {fmtEur(mayorSubida.media)} €:
                son <strong style={{ color: 'var(--danger)' }}>{fmtEur(mayorSubida.sobrecoste)} € de más</strong> solo en esa compra
                ({mayorSubida.cantidad} unidades/kilos).
              </div>
              <button
                type="button"
                style={{ ...botonTarjeta, background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))', color: '#fff', border: 'none' }}
                onClick={() => { setSelectedId(mayorSubida.albaran.id); setView('detalle'); }}
              >
                Ver el albarán y reclamar <ArrowRight size={15} />
              </button>
            </div>
          )}

          {/* Platos a vigilar */}
          <div style={tarjetaResumen}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--textSoft)' }}>Platos a vigilar</div>
            {platosAjustar.length > 0 ? (
              <>
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)' }}>
                  Los de menor margen con los precios de hoy. Ojo: si a un plato le faltan precios, su margen aún no es el de verdad.
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {platosAjustar.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { setSelectedPlatoId(p.id); setView('receta'); }}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, textAlign: 'left', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '9px 12px', cursor: 'pointer', color: 'var(--text)' }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 700, minWidth: 0 }}>
                        {p.nombre}
                        <span style={{ display: 'block', fontSize: 11.5, fontWeight: 600, color: fiabilidadPlato(p).fiable ? 'var(--success)' : 'var(--warning, #d97706)' }}>
                          {textoFiabilidad(p)}
                        </span>
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap' }}>{(p.margenPct || 0).toFixed(1)}%</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ fontSize: 13.5, color: 'var(--textSoft)' }}>Todavía no hay escandallos con coste para vigilar.</div>
            )}
            <button type="button" style={botonTarjeta} onClick={() => setView('platos')}>
              Ver los escandallos <ArrowRight size={15} />
            </button>
          </div>

          {/* Fiabilidad de la carta */}
          <div style={tarjetaResumen}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--textSoft)' }}>¿Son de fiar estos números?</div>
            <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: '-0.5px' }}>
              {platosFiables.length} de {platosConReceta.length} platos
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)' }}>
              {ingredientesSinPrecio.size > 0 ? (
                <>Tienen el coste completo. A los demás les faltan precios: en total,{' '}
                <strong style={{ color: 'var(--text)' }}>{ingredientesSinPrecio.size} ingredientes</strong> de la carta siguen sin precio real
                y su coste cuenta como cero.</>
              ) : (
                <>Tienen el coste completo: todos los ingredientes de la carta tienen precio real.</>
              )}
            </div>
            {ingredientesSinPrecio.size > 0 && (
              <button
                type="button"
                style={{ ...botonTarjeta, background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))', color: '#fff', border: 'none' }}
                onClick={() => setView('precios')}
              >
                Confirmar precios ahora <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 1. RESUMEN EJECUTIVO CHEFBOT IA & BOTÓN GIGANTE FOTO ALBARÁN
          (ChefBot es módulo de la vista completa: en la básica no se pinta) */}
      {!esBasica && (
      <div style={{
        background: 'var(--hero-bg)',
        borderRadius: 20,
        padding: '24px 28px',
        color: 'var(--hero-text)',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--hero-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 20,
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Glow de ambiente de fondo */}
        <div style={{
          position: 'absolute',
          top: -60,
          right: -60,
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.2) 0%, rgba(245, 158, 11, 0) 70%)',
          pointerEvents: 'none'
        }}></div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flex: '1 1 400px', zIndex: 1 }}>
          <div style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            boxShadow: '0 4px 16px rgba(245, 158, 11, 0.4)',
            flexShrink: 0
          }}>
            <Bot size={30} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18, fontWeight: 900, color: 'var(--hero-text)', letterSpacing: '-0.3px' }}>
                Resumen Ejecutivo ChefBot IA
              </span>
              <span style={{
                background: 'rgba(245, 158, 11, 0.2)',
                color: 'var(--accent)',
                fontSize: 11,
                fontWeight: 800,
                padding: '3px 10px',
                borderRadius: 20,
                border: '1px solid rgba(245, 158, 11, 0.4)',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                flexShrink: 0
              }}>
                En Vivo
              </span>
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--hero-subtext)', marginTop: 6, lineHeight: 1.4, fontWeight: 500 }}>
              {albaranesConIncidencia.length > 0 || platosEnRiesgo.length > 0 ? (
                <>
                  {albaranesConIncidencia.length > 0 && <span><AlertTriangle size={15} style={{ display: 'inline', color: 'var(--danger)', verticalAlign: '-2px' }} /> Detectadas <strong className="tabular-nums">{albaranesConIncidencia.length} discrepancias</strong> en facturas. </span>}
                  {platosEnRiesgo.length > 0 && <span><ChefHat size={15} style={{ display: 'inline', color: 'var(--warning)', verticalAlign: '-2px' }} /> Hay <strong className="tabular-nums">{platosEnRiesgo.length} platos</strong> con margen vulnerable.</span>}
                </>
              ) : (
                <span><Sparkles size={15} style={{ display: 'inline', color: 'var(--accent)', verticalAlign: '-2px' }} /> <strong>Todo bajo control hoy.</strong> Compras sin sobrecostes y, en los platos con el coste completo, una rentabilidad media de <strong className="tabular-nums">{margenMedioPct.toFixed(1)}%</strong>.</span>
              )}
            </div>
          </div>
        </div>

        {/* MEGA BOTÓN CTA FOTO ALBARÁN EN 3 SEGUNDOS */}
        <button
          onClick={() => setView('subir')}
          className="btn-press"
          style={{
            background: 'linear-gradient(135deg, var(--accent) 0%, var(--accentDeep) 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: 16,
            padding: '16px 28px',
            fontSize: 15,
            fontWeight: 900,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 8px 24px rgba(245, 158, 11, 0.35)',
            zIndex: 1,
            flexShrink: 0
          }}
        >
          <Camera size={24} />
          <div style={{ textAlign: 'left' }}>
            <div>Digitalizar Albarán en 3s</div>
            <div style={{ fontSize: 11, opacity: 0.9, fontWeight: 600 }}>Cámara o Foto con OCR IA</div>
          </div>
        </button>
      </div>
      )}

      {/* WIDGET DESTACADO: CALCULADORA EXPRESS DE CIERRE DE CAJA */}
      <div style={{
        background: 'var(--widget-bg)',
        borderRadius: 20,
        padding: 24,
        color: 'var(--widget-text)',
        boxShadow: 'var(--shadow-md)',
        border: '1px solid var(--widget-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: 16
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))',
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff'
            }}>
              <DollarSign size={22} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--widget-text)' }}>Calculadora Express de Cierre de Caja</div>
              <div style={{ fontSize: 12, color: 'var(--widget-subtext)' }}>Calcula tu margen limpio y Food Cost estimado de hoy al instante</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--widget-box-bg)', padding: '6px 14px', borderRadius: 12, border: '1px solid var(--border)' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--widget-subtext)' }}>Ventas del día:</span>
            <input
              type="number"
              value={ventasDiaInput}
              onChange={(e) => setVentasDiaInput(e.target.value)}
              placeholder="Ej: 2100"
              className="tabular-nums"
              style={{
                width: 100, padding: '6px 10px', borderRadius: 8,
                background: 'var(--widget-input-bg)', border: '1px solid var(--accent)',
                color: 'var(--text)', fontSize: 14, fontWeight: 800, outline: 'none'
              }}
            />
            <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--accent)' }}>€</span>
          </div>
        </div>

        {cierreCalculado.ventasBrutas > 0 && (
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14,
            paddingTop: 12, borderTop: '1px solid var(--border)'
          }}>
            <div style={{ background: 'var(--widget-box-bg)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--widget-subtext)', textTransform: 'uppercase', lineHeight: 1.35 }}>Ventas Brutas</div>
              <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 900, color: 'var(--text)', marginTop: 2 }}>€{cierreCalculado.ventasBrutas.toLocaleString('es-ES', { minimumFractionDigits: 2 })}</div>
            </div>

            <div style={{ background: 'var(--widget-box-bg)', borderRadius: 12, padding: 14, border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--widget-subtext)', textTransform: 'uppercase', lineHeight: 1.35 }}>Coste Materia Prima (<span className="tabular-nums">{cierreCalculado.foodCostPct}%</span>)</div>
              <div className="tabular-nums" style={{ fontSize: 20, fontWeight: 900, color: 'var(--danger)', marginTop: 2 }}>-€{cierreCalculado.costeMateriaPrima.toLocaleString('es-ES', { minimumFractionDigits: 2 })}</div>
            </div>

            <div style={{ background: 'var(--successSoft)', borderRadius: 12, padding: 14, border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--success)', textTransform: 'uppercase', lineHeight: 1.35 }}>Margen Limpio del Día (<span className="tabular-nums">{cierreCalculado.margenPct}%</span>)</div>
              <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 900, color: 'var(--success)', marginTop: 2 }}>+€{cierreCalculado.margenEuros.toLocaleString('es-ES', { minimumFractionDigits: 2 })}</div>
            </div>
          </div>
        )}

        <div style={{
          fontSize: 12.5, color: 'var(--text)', background: 'var(--accentSoft)',
          borderRadius: 12, padding: '10px 14px', border: '1px solid rgba(245, 158, 11, 0.25)',
          display: 'flex', alignItems: 'center', gap: 8
        }}>
          <Sparkles size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <span>{cierreCalculado.insight}</span>
        </div>
      </div>

      {/* 2. ACCIONES RÁPIDAS (SHORTCUTS DEL GERENTE) */}
      <div>
        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--textSoft)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
          Acciones Rápidas
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          
          <div 
            onClick={() => setView('subir')}
            className="btn-press"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          >
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--accentSoft)', color: 'var(--accentDeep)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UploadCloud size={20} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>Subir Albarán</div>
              <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>Digitalizar con foto / OCR</div>
            </div>
          </div>

          {/* Pedido Sugerido, Caza-Trampas y Carta QR son módulos de la
              vista completa: en la básica no se pintan estas tarjetas. */}
          {!esBasica && (<>
          <div
            onClick={() => setView('pedidos')}
            className="btn-press"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--whatsapp)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          >
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(37, 211, 102, 0.12)', color: 'var(--whatsapp)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={20} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>Pedido Sugerido</div>
              <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>1-Click vía WhatsApp</div>
            </div>
          </div>

          <div 
            onClick={() => setView('facturas_conciliacion')}
            className="btn-press"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          >
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(59, 130, 246, 0.1)', color: '#3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={20} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>Caza-Trampas</div>
              <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>Conciliar facturas al mes</div>
            </div>
          </div>

          <div 
            onClick={() => setView('carta_qr')}
            className="btn-press"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
          >
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(168, 85, 247, 0.1)', color: '#A855F7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <QrCode size={20} />
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>Carta QR</div>
              <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>Imprimir peanas de mesa</div>
            </div>
          </div>
          </>)}

          <button
            onClick={handleExport}
            disabled={exporting}
            className="btn-press"
            style={{
              background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))',
              color: '#fff',
              border: 'none',
              borderRadius: 14,
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              cursor: exporting ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(181, 138, 48, 0.25)',
              textAlign: 'left',
              outline: 'none'
            }}
          >
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {exporting ? <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} /> : <Download size={20} />}
            </div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>{exporting ? 'Generando...' : 'Gestoría (ZIP)'}</div>
              <div style={{ fontSize: 11, opacity: 0.85 }}>Excel + Imágenes OCR</div>
            </div>
          </button>

        </div>
      </div>

      {/* 3. SEMÁFORO DEL NEGOCIO (2 BLOQUES GIGANTES DE CONTROL EJECUTIVO) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 20 }}>
        
        {/* BLOQUE 1: COMPRAS Y FACTURAS */}
        <div style={{
          background: totalIncidencias > 0 ? 'var(--semaforo-danger-bg)' : 'var(--semaforo-success-bg)',
          border: `1px solid ${totalIncidencias > 0 ? 'var(--semaforo-danger-border)' : 'var(--semaforo-success-border)'}`,
          borderRadius: 20,
          padding: 24,
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 16
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: totalIncidencias > 0 ? 'var(--dangerSoft)' : 'var(--successSoft)',
                  color: totalIncidencias > 0 ? 'var(--danger)' : 'var(--success)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {totalIncidencias > 0 ? <AlertTriangle size={24} /> : <CheckCircle2 size={24} />}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: totalIncidencias > 0 ? 'var(--danger)' : 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Salud de Compras y Facturas
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--text)', marginTop: 2 }}>
                    {totalIncidencias > 0 ? <><span className="tabular-nums">{totalIncidencias}</span> Albaranes con Incidencia</> : 'Compras Limpias Sin Incidencias'}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 18, background: 'var(--semaforo-inner-bg)', borderRadius: 12, padding: 12, border: '1px solid var(--semaforo-inner-border)' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)', fontWeight: 700 }}>GASTO ACUMULADO</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 900, color: 'var(--text)' }}>€{totalGastoStr}</div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)' }}><span className="tabular-nums">{totalAlbaranes}</span> albaranes procesados</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)', fontWeight: 700 }}>LÍNEAS CON INCIDENCIA</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 900, color: totalLineasIncidencia > 0 ? 'var(--danger)' : 'var(--success)' }}>
                  {totalLineasIncidencia}
                </div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)' }}><span className="tabular-nums">{incidenciasPrecio}</span> precio · <span className="tabular-nums">{incidenciasCantidad}</span> cantidad</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              if (setAlbaranesFilter) setAlbaranesFilter(totalIncidencias > 0 ? 'Incidencias' : 'Todos');
              setView('albaranes');
            }}
            className="btn-press"
            style={{
              width: '100%',
              background: totalIncidencias > 0 ? 'var(--danger)' : 'var(--semaforo-btn-bg)',
              color: totalIncidencias > 0 ? '#fff' : 'var(--text)',
              border: totalIncidencias > 0 ? 'none' : '1px solid var(--border)',
              borderRadius: 12,
              padding: '12px 16px',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            {totalIncidencias > 0 ? '🚨 Reclamar Incidencias de Compras' : 'Ver Todos los Albaranes'} <ArrowRight size={16} />
          </button>
        </div>

        {/* BLOQUE 2: RENTABILIDAD Y CARTA */}
        <div style={{
          background: platosEnRiesgo.length > 0 ? 'var(--semaforo-warning-bg)' : 'var(--semaforo-success-bg)',
          border: `1px solid ${platosEnRiesgo.length > 0 ? 'var(--semaforo-warning-border)' : 'var(--semaforo-success-border)'}`,
          borderRadius: 20,
          padding: 24,
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 16
        }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: platosEnRiesgo.length > 0 ? 'var(--warningSoft)' : 'var(--successSoft)',
                  color: platosEnRiesgo.length > 0 ? 'var(--warning)' : 'var(--success)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {platosEnRiesgo.length > 0 ? <ShieldAlert size={24} /> : <ChefHat size={24} />}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: platosEnRiesgo.length > 0 ? 'var(--warning)' : 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Rentabilidad & Margen Carta
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--text)', marginTop: 2 }}>
                    {platosFiablesMedia.length === 0
                      ? 'Rentabilidad aún por confirmar'
                      : platosFiablesEnRiesgo.length > 0
                        ? <><span className="tabular-nums">{platosFiablesEnRiesgo.length}</span> Platos en Alerta de Margen</>
                        : 'Carta rentable en los platos con coste completo'}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 18, background: 'var(--semaforo-inner-bg)', borderRadius: 12, padding: 12, border: '1px solid var(--semaforo-inner-border)' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)', fontWeight: 700 }}>MARGEN BRUTO MEDIO (SOLO COSTE COMPLETO)</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 900, color: margenMedioPct >= 70 ? 'var(--success)' : 'var(--warning)' }}>
                  {platosFiablesMedia.length > 0 ? `${margenMedioPct.toFixed(1)}%` : '—'}
                </div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>
                  {platosFiablesMedia.length} de {platosConReceta.length} platos con el coste completo · Objetivo ≥ 70%
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)', fontWeight: 700 }}>PLATOS VULNERABLES</div>
                <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 900, color: platosEnRiesgo.length > 0 ? 'var(--warning)' : 'var(--success)' }}>
                  {platosEnRiesgo.length}
                </div>
                <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>Margen &lt; 65% (food cost &gt; 35%)</div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setView('platos')}
            className="btn-press"
            style={{
              width: '100%',
              background: platosEnRiesgo.length > 0 ? 'var(--warning)' : 'var(--semaforo-btn-bg)',
              color: platosEnRiesgo.length > 0 ? '#fff' : 'var(--text)',
              border: platosEnRiesgo.length > 0 ? 'none' : '1px solid var(--border)',
              borderRadius: 12,
              padding: '12px 16px',
              fontSize: 13,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8
            }}
          >
            {platosEnRiesgo.length > 0 ? '🍽️ Revisar Escandallos en Riesgo' : 'Ver Todos los Escandallos'} <ArrowRight size={16} />
          </button>
        </div>

      </div>

      {/* 4. BLOQUE CENTRAL: TOP PROVEEDORES & SALUD DE LA CARTA
          (split-2col: en pantallas ≤900px se apila en una columna; sin esto
          las dos tarjetas no pueden encoger por debajo de su contenido y
          desbordan el ancho del móvil, descuadrando todo el Panel) */}
      <div className="split-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'stretch' }}>
        
        {/* TOP PROVEEDORES POR GASTO */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 800, minWidth: 0 }}>Top Compras por Proveedor</div>
            <button
              onClick={() => setView('proveedores')}
              style={{ background: 'none', border: 'none', color: 'var(--accentDeep)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              Ver todos <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {proveedoresSorted.slice(0, 5).map((p, i) => {
              const impNum = parseFloat(p.importeTotal) || 0;
              const pctOfMax = Math.round((impNum / maxGastoProv) * 100);
              const pctOfTotal = totalGastoNum > 0 ? Math.round((impNum / totalGastoNum) * 100) : 0;

              return (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 10px', fontSize: 13, marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, minWidth: 0, flex: '1 1 150px' }}>
                      <span style={{ fontSize: 11, color: 'var(--textSoft)', width: 14, flexShrink: 0 }}>#{i + 1}</span>
                      <span style={{ minWidth: 0 }}>{p.nombre}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 11.5, color: 'var(--textSoft)', fontWeight: 600, whiteSpace: 'nowrap' }}>{pctOfTotal}% del total</span>
                      <span style={{ fontWeight: 800, color: 'var(--text)', whiteSpace: 'nowrap' }}>€{impNum.toLocaleString('es-ES', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                  <div style={{ height: 8, borderRadius: 6, background: 'var(--bg)', overflow: 'hidden' }}>
                    <div style={{ 
                      height: '100%', 
                      borderRadius: 6, 
                      background: 'linear-gradient(90deg, var(--accent), var(--accentDeep))', 
                      width: `${pctOfMax}%`,
                      transition: 'width 0.4s ease'
                    }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SALUD DE LA CARTA Y ESCANDALLOS */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 800, minWidth: 0 }}>Salud Económica de la Carta</div>
            <button
              onClick={() => setView('platos')}
              style={{ background: 'none', border: 'none', color: 'var(--accentDeep)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}
            >
              Ver Escandallos <ChevronRight size={14} />
            </button>
          </div>

          {/* Platos Estrella vs Platos a Revisar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--success)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} /> Platos Más Rentables
            </div>

            {platosEstrella.map(plato => (
              <div 
                key={plato.id} 
                onClick={() => { if (setSelectedPlatoId) setSelectedPlatoId(plato.id); setView('receta'); }}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--successSoft)', borderRadius: 10, cursor: 'pointer' }}
              >
                <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{plato.nombre}</div>
                  <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>Coste: €{plato.coste?.toFixed(2)} | PVP: €{plato.precioVenta?.toFixed(2)}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--success)' }}>{plato.margenPct?.toFixed(1)}%</span>
                  <div style={{ fontSize: 10, color: 'var(--textSoft)' }}>margen bruto</div>
                </div>
              </div>
            ))}

            {platosAjustar.filter(plato => (plato.pvpRecomendado || 0) > (plato.precioVenta || 0)).length > 0 && (
              <>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--warning)', textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertCircle size={14} /> Sugerencias de Ajuste de PVP
                </div>

                {platosAjustar.filter(plato => (plato.pvpRecomendado || 0) > (plato.precioVenta || 0)).map(plato => (
                  <div 
                    key={plato.id} 
                    onClick={() => { if (setSelectedPlatoId) setSelectedPlatoId(plato.id); setView('receta'); }}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--warningSoft)', borderRadius: 10, cursor: 'pointer' }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{plato.nombre}</div>
                      <div style={{ fontSize: 11, color: 'var(--textSoft)' }}>Actual: €{plato.precioVenta?.toFixed(2)} → <strong style={{ color: 'var(--text)' }}>Rec: €{plato.pvpRecomendado?.toFixed(2)}</strong></div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--warning)' }}>{plato.margenPct?.toFixed(1)}%</span>
                      <div style={{ fontSize: 10, color: 'var(--textSoft)' }}>margen actual</div>
                    </div>
                  </div>
                ))}
              </>
            )}

          </div>
        </div>

      </div>

      {/* 5. MULTI-LOCAL CADENA (SI IS ADMIN) */}
      {isAdmin && localesData.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Control Cadena de Restaurantes</div>

          <div className="scroll-x">
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', minWidth: 520, fontSize: 11, fontWeight: 800, color: 'var(--textSoft)', textTransform: 'uppercase', padding: '0 8px 10px', borderBottom: '1px solid var(--border)' }}>
            <div>Restaurante / Local</div><div>Albaranes</div><div>Gasto Mes</div><div>Incidencias</div>
          </div>

          {localesData.map((l, i) => {
            const albsSource = allAlbaranes.length > 0 ? allAlbaranes : albaranesData;
            const albsDelLocal = albsSource.filter(a => a.restaurante_id === l.id);
            const numAlbs = albsDelLocal.length;
            const gastoLocal = albsDelLocal.reduce((s, a) => s + (parseFloat(a.importe) || 0), 0).toFixed(2);
            const incidsLocal = albsDelLocal.reduce((s, a) => s + (a.items ? a.items.filter(item => item.flag).length : 0), 0);

            return (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', minWidth: 520, alignItems: 'center', padding: '14px 8px', borderBottom: '1px solid var(--border)', fontSize: 13.5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: getAvatarBg(l.nombre), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800 }}>
                    {getInitials(l.nombre)}
                  </div>
                  {l.nombre}
                </div>
                <div style={{ fontWeight: 600 }}>{numAlbs} albaranes</div>
                <div style={{ fontWeight: 800 }}>€{parseFloat(gastoLocal).toLocaleString('es-ES', { minimumFractionDigits: 2 })}</div>
                <div>
                  <span style={{ 
                    padding: '4px 10px', 
                    borderRadius: 20, 
                    fontSize: 12, 
                    fontWeight: 800,
                    background: incidsLocal > 0 ? 'var(--dangerSoft)' : 'var(--successSoft)',
                    color: incidsLocal > 0 ? 'var(--danger)' : 'var(--success)'
                  }}>
                    {incidsLocal} detectadas
                  </span>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* 6. ACTIVIDAD RECIENTE (TABLA DE ALBARANES RECIENTES) */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ fontSize: 15, fontWeight: 800 }}>Últimos Albaranes Recibidos</div>
          <button 
            onClick={() => setView('albaranes')} 
            style={{ background: 'none', border: 'none', color: 'var(--accentDeep)', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
          >
            Ver histórico completo <ChevronRight size={14} />
          </button>
        </div>

        <div className="scroll-x">
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.6fr 1fr 1fr 1fr 40px', minWidth: 620, fontSize: 11, fontWeight: 800, color: 'var(--textSoft)', textTransform: 'uppercase', padding: '0 8px 10px', borderBottom: '1px solid var(--border)' }}>
          <div>Nº Albarán</div><div>Proveedor</div><div>Fecha</div><div>Importe</div><div>Estado</div><div></div>
        </div>

        {albaranesData.slice(0, 5).map(a => {
          const m = getStatusMeta(a.estado);
          return (
            <div
              key={a.id}
              onClick={() => { setSelectedId(a.id); setView('detalle'); }}
              style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.6fr 1fr 1fr 1fr 40px', minWidth: 620, alignItems: 'center', padding: '12px 8px', borderBottom: '1px solid var(--bg)', cursor: 'pointer', fontSize: 13.5, borderRadius: 8, transition: 'background 0.15s ease' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <div style={{ fontWeight: 700, color: 'var(--accentDeep)' }}>{a.numero}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: getAvatarBg(a.proveedor), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 800 }}>
                  {getInitials(a.proveedor)}
                </div>
                <span style={{ fontWeight: 600 }}>{a.proveedor}</span>
              </div>
              <div style={{ color: 'var(--textSoft)', fontWeight: 500 }}>{a.fecha}</div>
              <div style={{ fontWeight: 800 }}>€{parseFloat(a.importe).toLocaleString('es-ES', { minimumFractionDigits: 2 })}</div>
              <div>
                <span style={{ color: m.color, background: m.bg, padding: '4px 10px', borderRadius: 20, fontSize: 11.5, fontWeight: 700 }}>
                  {m.label}
                </span>
              </div>
              <div style={{ color: 'var(--textSoft)', display: 'flex', justifyContent: 'flex-end' }}>
                <Eye size={16} />
              </div>
            </div>
          );
        })}
        </div>
      </div>

    </div>
  );
}
