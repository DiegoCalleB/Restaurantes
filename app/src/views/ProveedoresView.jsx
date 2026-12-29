import React, { useState, useMemo } from 'react';
import { getInitials, getAvatarBg } from '../data';
import { AlertTriangle, TrendingUp, TrendingDown, LineChart as ChartIcon, ListOrdered } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { estadisticasProveedores, fmtEur } from '../utils/proveedores';

// Proveedores sin datos de mentira: cada cifra de esta pantalla sale
// de los albaranes cargados (utils/proveedores.js). Fuera la gráfica
// de muestra, la «Var. precio» aleatoria, la «Puntualidad» de adorno
// y el resumen de negociación inventado: lo que no se puede calcular,
// no se pinta.

function fmtPct(n) {
  const signo = n > 0 ? '+' : '';
  return `${signo}${n.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

function BloqueEvolucion({ stats, alto }) {
  if (!stats || stats.compras.length === 0) {
    return <p style={{ fontSize: 13, color: 'var(--textSoft)', margin: 0 }}>Aún no hay albaranes de este proveedor, así que no hay nada que enseñar.</p>;
  }
  if (stats.evolucion.length >= 2) {
    return (
      <div style={{ height: alto, width: '100%', background: 'var(--surface)', padding: '16px 16px 16px 0', borderRadius: 12, border: '1px solid var(--border)' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={stats.evolucion}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--textSoft)' }} dy={10} />
            {/* Sin tickFormatter, Recharts pinta el eje con el número en
                crudo (punto decimal: «6.39»), distinto del resto de la
                pantalla, que va con fmtEur en es-ES. Auditoría visual
                2026-12-26: eje unificado a coma decimal. */}
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--textSoft)' }} dx={-10} width={86} tickFormatter={(v) => fmtEur(v)} />
            <Tooltip
              formatter={(v) => [`${fmtEur(v)} €`, 'Comprado']}
              contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
            />
            <Line type="monotone" dataKey="importe" stroke="var(--accent)" strokeWidth={3} dot={{ r: 4, fill: 'var(--accent)', strokeWidth: 0 }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }
  // Un solo mes con datos: no hay serie que pintar, se listan las compras.
  return (
    <div style={{ background: 'var(--surface)', borderRadius: 12, border: '1px solid var(--border)', padding: '6px 14px' }}>
      {stats.compras.map(c => (
        <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--bg)', fontSize: 13 }}>
          <span>{c.numero} · {c.fecha}</span>
          <strong>{fmtEur(c.importe)} €</strong>
        </div>
      ))}
      <p style={{ fontSize: 12, color: 'var(--textSoft)', margin: '8px 0' }}>Solo hay compras de un mes: cuando haya más meses, aquí saldrá la gráfica de tu gasto mes a mes.</p>
    </div>
  );
}

function BloqueVariaciones({ stats }) {
  if (!stats || stats.variaciones.length === 0) {
    return <p style={{ fontSize: 13, color: 'var(--textSoft)', margin: 0 }}>Ningún producto repetido todavía: cuando le compres dos veces lo mismo, aquí verás si te ha subido el precio.</p>;
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {stats.variaciones.slice(0, 5).map(v => {
        const sube = v.variacionPct > 0;
        return (
          <div key={v.producto} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: '9px 12px', fontSize: 13 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.producto}</div>
              <div style={{ color: 'var(--textSoft)', fontSize: 12 }}>Última compra {fmtEur(v.ultimo)} € · antes {fmtEur(v.mediaPrevias)} € de media · {v.numCompras} compras</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 800, color: sube ? 'var(--danger)' : 'var(--success)', whiteSpace: 'nowrap' }}>
              {sube ? <TrendingUp size={15} /> : <TrendingDown size={15} />}
              {fmtPct(v.variacionPct)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BloqueResumen({ p, stats, setView }) {
  if (!stats || stats.compras.length === 0) {
    return <p style={{ fontSize: 13, color: 'var(--textSoft)', margin: 0 }}>Sin compras registradas con este proveedor.</p>;
  }
  return (
    <div style={{ background: 'var(--surface)', padding: 16, borderRadius: 12, border: '1px solid var(--border)', fontSize: 13, lineHeight: 1.6 }}>
      <p style={{ margin: '0 0 8px 0' }}>Le has comprado <strong>{fmtEur(p.importeTotal)} €</strong> en <strong>{p.numAlbaranes} albaranes</strong>.</p>
      <p style={{ margin: '0 0 8px 0' }}>
        {stats.albaranesConIncidencia > 0
          ? <>{stats.albaranesConIncidencia} de esos albaranes traen alguna incidencia ({stats.lineasMarcadas} líneas marcadas).</>
          : <>Ningún albarán suyo trae incidencias.</>}
      </p>
      {stats.sobreprecioEuros > 0 ? (
        <>
          <p style={{ margin: '0 0 10px 0' }}>En esas líneas has pagado <strong style={{ color: 'var(--danger)' }}>{fmtEur(stats.sobreprecioEuros)} € de más</strong> frente a la media de cada producto.</p>
          {setView && (
            <button
              onClick={() => setView('avisos')}
              style={{ width: '100%', padding: '10px', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}
            >
              Reclamarlo desde Avisos
            </button>
          )}
        </>
      ) : (
        <p style={{ margin: 0 }}>Sin sobreprecios detectados en sus líneas: lo pagado está en línea con la media de cada producto.</p>
      )}
    </div>
  );
}

export default function ProveedoresView({ isAdmin, proveedoresData = [], albaranesData = [], setView }) {
  const [expandedId, setExpandedId] = useState(null);
  const statsPorProveedor = useMemo(
    () => estadisticasProveedores(albaranesData, proveedoresData),
    [albaranesData, proveedoresData]
  );
  const statsDe = (p) => statsPorProveedor.get(p.id || p.nombre);

  return (
    <div>
      {/* VISTA DESKTOP (tabla de proveedores) */}
      <div className="hide-mobile" style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 1px 2px rgba(20,15,10,0.03)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.7fr 0.7fr 1fr 0.9fr 0.9fr 1.3fr', fontSize: 11, fontWeight: 700, color: 'var(--textSoft)', textTransform: 'uppercase', letterSpacing: '0.03em', padding: '14px 22px', background: 'var(--bg)' }}>
          <div>Proveedor</div><div>Albaranes</div><div>Importe total</div><div>Incidencias</div><div>€ de más</div><div>Precio que más se ha movido</div>
        </div>

        {proveedoresData.map((p, i) => {
          const incColor = p.incidenciasPct >= 8 ? 'var(--danger)' : p.incidenciasPct >= 3 ? 'var(--warning)' : 'var(--success)';
          const isExpanded = expandedId === p.id;
          const stats = statsDe(p);
          const vp = stats?.variacionPrincipal;

          return (
            <React.Fragment key={p.id || i}>
              <div
                onClick={() => setExpandedId(isExpanded ? null : p.id)}
                style={{ display: 'grid', gridTemplateColumns: '1.7fr 0.7fr 1fr 0.9fr 0.9fr 1.3fr', alignItems: 'center', padding: '14px 22px', borderTop: '1px solid var(--bg)', fontSize: 13.5, cursor: 'pointer', background: isExpanded ? 'var(--bg)' : 'transparent', transition: 'background 0.2s' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 9, background: getAvatarBg(p.nombre), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>{getInitials(p.nombre)}</div>
                  {p.nombre}
                </div>
                <div>{p.numAlbaranes}</div>
                <div style={{ fontWeight: 600 }}>{fmtEur(p.importeTotal)} €</div>
                <div style={{ color: incColor, fontWeight: 800 }}>{p.incidenciasPct} %</div>
                <div style={{ fontWeight: 700, color: stats && stats.sobreprecioEuros > 0 ? 'var(--danger)' : 'var(--textSoft)' }}>
                  {stats ? `${fmtEur(stats.sobreprecioEuros)} €` : '—'}
                </div>
                <div style={{ fontSize: 12.5 }}>
                  {vp ? (
                    <span>
                      <strong style={{ color: vp.variacionPct > 0 ? 'var(--danger)' : 'var(--success)' }}>{fmtPct(vp.variacionPct)}</strong>
                      {' · '}{vp.producto}
                    </span>
                  ) : <span style={{ color: 'var(--textSoft)' }}>Sin productos repetidos</span>}
                </div>
              </div>

              {/* Panel desplegable: todo calculado de sus albaranes */}
              {isExpanded && (
                <div style={{ padding: '20px 40px', background: 'var(--bg)', borderTop: '1px dashed var(--border)', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', gap: 40, flexWrap: 'wrap' }}>
                    <div style={{ flex: '1 1 340px', minWidth: 0 }}>
                      <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 0, marginBottom: 16 }}>
                        <ChartIcon size={18} color="var(--accent)" />
                        Tu gasto en {p.nombre}, mes a mes
                      </h4>
                      <BloqueEvolucion stats={stats} alto={200} />
                      <h4 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '22px 0 12px 0' }}>
                        <ListOrdered size={17} color="var(--accent)" />
                        Precios que se han movido
                      </h4>
                      <BloqueVariaciones stats={stats} />
                    </div>

                    <div style={{ width: 300, flex: '0 1 300px' }}>
                      <h4 style={{ marginTop: 0, marginBottom: 16 }}>Los números, sin adornos</h4>
                      <BloqueResumen p={p} stats={stats} setView={setView} />
                    </div>
                  </div>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* VISTA MÓVIL (tarjetas de proveedores) */}
      <div className="show-mobile" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {proveedoresData.map((p, i) => {
          const incColor = p.incidenciasPct >= 8 ? 'var(--danger)' : p.incidenciasPct >= 3 ? 'var(--warning)' : 'var(--success)';
          const isExpanded = expandedId === p.id;
          const stats = statsDe(p);
          const vp = stats?.variacionPrincipal;

          return (
            <div
              key={p.id || i}
              style={{
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 14,
                overflow: 'hidden',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div
                onClick={() => setExpandedId(isExpanded ? null : p.id)}
                style={{ padding: 16, cursor: 'pointer' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: getAvatarBg(p.nombre), color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800 }}>
                      {getInitials(p.nombre)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--text)' }}>{p.nombre}</div>
                      <div style={{ fontSize: 12, color: 'var(--textSoft)', fontWeight: 600 }}>{p.numAlbaranes} albaranes registrados</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)' }}>{fmtEur(p.importeTotal)} €</div>
                    <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 700 }}>
                      {isExpanded ? 'Ocultar detalles ▲' : 'Ver análisis ▼'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, padding: '10px 12px', background: 'var(--bg)', borderRadius: 10, textAlign: 'center', fontSize: 11.5 }}>
                  <div>
                    <div style={{ color: 'var(--textSoft)', fontWeight: 600 }}>Incidencias</div>
                    <div style={{ color: incColor, fontWeight: 800, fontSize: 13, marginTop: 2 }}>{p.incidenciasPct} %</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--textSoft)', fontWeight: 600 }}>€ de más</div>
                    <div style={{ color: stats && stats.sobreprecioEuros > 0 ? 'var(--danger)' : 'var(--text)', fontWeight: 800, fontSize: 13, marginTop: 2 }}>
                      {stats ? `${fmtEur(stats.sobreprecioEuros)} €` : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--textSoft)', fontWeight: 600 }}>Precio movido</div>
                    <div style={{ color: vp ? (vp.variacionPct > 0 ? 'var(--danger)' : 'var(--success)') : 'var(--textSoft)', fontWeight: 800, fontSize: 13, marginTop: 2 }}>
                      {vp ? fmtPct(vp.variacionPct) : '—'}
                    </div>
                  </div>
                </div>
                {vp && (
                  <div style={{ fontSize: 11.5, color: 'var(--textSoft)', marginTop: 8, textAlign: 'center' }}>
                    El que más: {vp.producto} (última compra frente a su media anterior)
                  </div>
                )}
              </div>

              {/* Análisis expandido en móvil */}
              {isExpanded && (
                <div style={{ padding: 16, borderTop: '1px dashed var(--border)', background: 'var(--bg)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 12px 0', fontSize: 13.5 }}>
                    <ChartIcon size={16} color="var(--accent)" /> Tu gasto mes a mes
                  </h4>
                  <div style={{ marginBottom: 16 }}>
                    <BloqueEvolucion stats={stats} alto={160} />
                  </div>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 12px 0', fontSize: 13.5 }}>
                    <ListOrdered size={16} color="var(--accent)" /> Precios que se han movido
                  </h4>
                  <div style={{ marginBottom: 16 }}>
                    <BloqueVariaciones stats={stats} />
                  </div>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 12px 0', fontSize: 13.5 }}>
                    <AlertTriangle size={16} color="var(--accent)" /> Los números, sin adornos
                  </h4>
                  <BloqueResumen p={p} stats={stats} setView={setView} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
