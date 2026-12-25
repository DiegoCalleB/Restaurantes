import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, HelpCircle, PencilLine, ShieldCheck } from 'lucide-react';
import { candidatoPara } from '../utils/fiabilidad';

// Precios por confirmar (Fase 2 del PLAN-PERFECTO): los ingredientes que
// entran en los escandallos pero no tienen precio real. Se resuelven
// dentro de la app, tarjeta a tarjeta: si hay un candidato que sale de
// un albarán de verdad se enseña con su origen y se confirma con un
// «Sí»; si no lo hay, se escribe el precio a mano. Nada se guarda sin
// que la persona lo confirme aquí, y jamás se inventa un precio.
export default function PreciosView({ platos = [], ingredientesBase = [], actualizarStockIngrediente, setView }) {
  const [modoManual, setModoManual] = useState({});   // id -> true si se descartó el candidato
  const [preciosManual, setPreciosManual] = useState({});
  const [origenesManual, setOrigenesManual] = useState({});
  const [guardando, setGuardando] = useState({});
  const [errores, setErrores] = useState({});

  // Ingredientes sin precio que se usan en algún escandallo, con los
  // platos a los que afecta cada uno. Sale de los propios datos: es el
  // mismo cálculo de fiabilidad que pinta las etiquetas en Escandallos.
  const pendientes = useMemo(() => {
    const mapa = new Map();
    platos.forEach(p => {
      (p.ingredientes || []).forEach(it => {
        if (it.tienePrecio || !it.ingredienteId) return;
        if (!mapa.has(it.ingredienteId)) {
          const base = ingredientesBase.find(i => i.id === it.ingredienteId) || {};
          mapa.set(it.ingredienteId, {
            id: it.ingredienteId,
            nombre: base.nombre || it.nombre,
            unidad: base.unidad_medida || it.unidad || 'u',
            platos: []
          });
        }
        const entrada = mapa.get(it.ingredienteId);
        if (!entrada.platos.includes(p.nombre)) entrada.platos.push(p.nombre);
      });
    });
    const lista = Array.from(mapa.values()).map(e => ({ ...e, candidato: candidatoPara(e.nombre) }));
    // Primero los que tienen candidato (se resuelven con un toque) y,
    // dentro de cada grupo, los que más platos desbloquean.
    return lista.sort((a, b) => {
      const ca = a.candidato && a.candidato.tipo !== 'manual' ? 0 : 1;
      const cb = b.candidato && b.candidato.tipo !== 'manual' ? 0 : 1;
      if (ca !== cb) return ca - cb;
      return b.platos.length - a.platos.length;
    });
  }, [platos, ingredientesBase]);

  const totalPlatos = platos.filter(p => (p.ingredientes || []).length > 0).length;
  const platosFiables = platos.filter(p => (p.ingredientes || []).length > 0 && p.ingredientes.every(i => i.tienePrecio)).length;

  const guardar = async (id, valor) => {
    const precio = typeof valor === 'string' ? parseFloat(valor.replace(',', '.')) : valor;
    if (!precio || !(precio > 0)) {
      setErrores(prev => ({ ...prev, [id]: 'Escribe un precio mayor que 0 para poder guardarlo.' }));
      return;
    }
    setGuardando(prev => ({ ...prev, [id]: true }));
    setErrores(prev => ({ ...prev, [id]: null }));
    try {
      const ok = actualizarStockIngrediente
        ? await actualizarStockIngrediente(id, { precio_estimado: precio })
        : false;
      if (!ok) {
        setErrores(prev => ({ ...prev, [id]: 'No se pudo guardar. Inténtalo otra vez.' }));
      }
      // Si sale bien, los datos se recargan y esta tarjeta desaparece sola.
    } finally {
      setGuardando(prev => ({ ...prev, [id]: false }));
    }
  };

  const btnGrande = (extra = {}) => ({
    padding: '14px 20px', borderRadius: 12, fontSize: 15, fontWeight: 800,
    cursor: 'pointer', border: 'none', minHeight: 52, ...extra
  });

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
      <div
        onClick={() => setView && setView('platos')}
        style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}
      >
        <ArrowLeft size={16} /> Volver a Escandallos
      </div>

      <div>
        <h2 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 6px' }}>Precios por confirmar</h2>
        <p style={{ color: 'var(--textSoft)', fontSize: 14, margin: 0, lineHeight: 1.55 }}>
          Estos ingredientes entran en tus platos pero todavía no tienen un precio de compra real,
          así que su coste cuenta como cero y el margen sale inflado. Resuélvelos aquí, uno a uno:
          si el precio sale de un albarán tuyo te lo enseñamos con su origen para que lo confirmes;
          si no, escríbelo tú desde la tarifa de tu proveedor. Sin confirmar, no se guarda nada.
        </p>
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700 }}>
          <ShieldCheck size={17} style={{ color: 'var(--success)' }} />
          {pendientes.length === 0
            ? <>Los {totalPlatos} platos tienen ya todos sus precios: la carta es fiable.</>
            : <>Hoy son fiables {platosFiables} de {totalPlatos} platos. Quedan {pendientes.length} ingredientes por confirmar.</>}
        </div>
      </div>

      {pendientes.map(e => {
        const c = e.candidato;
        const enManual = modoManual[e.id] || !c || c.tipo === 'manual';
        const precioManualValido = (parseFloat((preciosManual[e.id] || '').replace(',', '.')) || 0) > 0;
        return (
          <div key={e.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 20, boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ fontSize: 17, fontWeight: 800 }}>{e.nombre} <span style={{ color: 'var(--textSoft)', fontSize: 13, fontWeight: 600 }}>({e.unidad})</span></div>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--warning, #d97706)', background: 'var(--bg)', border: '1px solid var(--border)', padding: '4px 10px', borderRadius: 20 }}>
                Sin precio
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 4 }}>
              Se usa en: {e.platos.join(' · ')}
            </div>

            {!enManual && c.tipo === 'uno' && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                  En tus albaranes aparece <strong>«{c.producto}»</strong> y de ahí sale un precio de{' '}
                  <strong>{c.precio.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/{c.unidadPrecio}</strong>.
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 6, lineHeight: 1.5 }}>{c.origen}</div>
                {c.nota && <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 6, lineHeight: 1.5 }}>{c.nota}</div>}
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={guardando[e.id]}
                    onClick={() => guardar(e.id, c.precio)}
                    style={btnGrande({ background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))', color: '#fff', flex: '1 1 200px' })}
                  >
                    {guardando[e.id] ? 'Guardando…' : `Sí, es ese: ${c.precio.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/${c.unidadPrecio}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModoManual(prev => ({ ...prev, [e.id]: true }))}
                    style={btnGrande({ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', flex: '1 1 160px' })}
                  >
                    No, es otro precio
                  </button>
                </div>
              </div>
            )}

            {!enManual && c.tipo === 'opciones' && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>{c.pregunta}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                  {c.opciones.map(op => (
                    <button
                      key={op.etiqueta}
                      type="button"
                      disabled={guardando[e.id]}
                      onClick={() => guardar(e.id, op.precio)}
                      style={btnGrande({ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', textAlign: 'left' })}
                    >
                      {op.etiqueta}: {op.precio.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/{op.unidadPrecio}
                      <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--textSoft)', marginTop: 3 }}>{op.origen}</span>
                    </button>
                  ))}
                </div>
                {c.nota && <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 8 }}>{c.nota}</div>}
                <button
                  type="button"
                  onClick={() => setModoManual(prev => ({ ...prev, [e.id]: true }))}
                  style={{ marginTop: 10, background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', padding: 0 }}
                >
                  Es otro corte: escribir el precio a mano
                </button>
              </div>
            )}

            {enManual && (
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 13.5, color: 'var(--textSoft)', lineHeight: 1.55, display: 'flex', gap: 7 }}>
                  <HelpCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    {c && c.tipo === 'manual' && c.nota
                      ? c.nota
                      : 'Este ingrediente no aparece en ningún albarán. Escribe su precio real de compra, sacado de un albarán o de la tarifa de tu proveedor. No pongas un número a ojo: con un precio inventado, el coste del plato miente.'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 170px' }}>
                    <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--textSoft)', textTransform: 'uppercase' }}>Precio por {e.unidad} (€)</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={preciosManual[e.id] || ''}
                      onChange={ev => setPreciosManual(prev => ({ ...prev, [e.id]: ev.target.value }))}
                      style={{ width: '100%', marginTop: 5, padding: '13px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 16, fontWeight: 700, boxSizing: 'border-box' }}
                    />
                  </div>
                  <div style={{ flex: '2 1 240px' }}>
                    <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--textSoft)', textTransform: 'uppercase' }}>¿De dónde sale? (albarán o proveedor)</label>
                    <input
                      type="text"
                      placeholder="Ej.: tarifa de La Huerta, dic. 2026"
                      value={origenesManual[e.id] || ''}
                      onChange={ev => setOrigenesManual(prev => ({ ...prev, [e.id]: ev.target.value }))}
                      style={{ width: '100%', marginTop: 5, padding: '13px 14px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 14, boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={guardando[e.id] || !precioManualValido}
                  onClick={() => guardar(e.id, preciosManual[e.id])}
                  style={btnGrande({
                    marginTop: 14, width: '100%',
                    background: precioManualValido ? 'linear-gradient(135deg, var(--accent), var(--accentDeep))' : 'var(--bg)',
                    color: precioManualValido ? '#fff' : 'var(--textSoft)',
                    border: precioManualValido ? 'none' : '1px solid var(--border)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                  })}
                >
                  <PencilLine size={17} /> {guardando[e.id] ? 'Guardando…' : 'Guardar este precio'}
                </button>
              </div>
            )}

            {errores[e.id] && (
              <div style={{ marginTop: 12, fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>{errores[e.id]}</div>
            )}
          </div>
        );
      })}

      {pendientes.length === 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--successSoft)', border: '1px solid var(--success)', borderRadius: 14, padding: '16px 18px', fontSize: 14.5, fontWeight: 700 }}>
          <CheckCircle2 size={20} style={{ color: 'var(--success)' }} />
          Nada por confirmar: todos los ingredientes de la carta tienen precio real.
        </div>
      )}
    </div>
  );
}
