import React, { useMemo } from 'react';
import { AlertTriangle, ArrowRight, BellRing, CalendarClock, CheckCircle2, Copy, MessageCircle, PiggyBank, ShieldAlert, TrendingDown } from 'lucide-react';
import { calcularAvisos, fmtCantidad, fmtEur, textoReclamacion, textoResumen, urlWhatsApp, UMBRAL_MARGEN_MINIMO } from '../utils/avisos';
import { fmtPct } from '../utils/calculos';

// Avisos (Fase 4 del PLAN-PERFECTO, en su versión honesta de hoy):
// la app todavía no puede mandar WhatsApp sola — no hay WhatsApp
// Business conectado ni teléfonos de proveedores guardados — así que
// los avisos se calculan aquí dentro, con los datos reales cargados,
// y el envío lo hace la persona con su propio WhatsApp: los botones
// abren el selector de chats con el texto ya escrito. Nada se envía
// solo y nada se escribe en la base de datos.
export default function AvisosView({ albaranesData = [], platosData = [], setView, setSelectedId, setSelectedPlatoId }) {
  const avisos = useMemo(() => calcularAvisos(albaranesData, platosData), [albaranesData, platosData]);
  const { sobreprecios, comprasVencidas, duplicados, noRentan, preciosPendientes, recomendacion } = avisos;

  const tarjeta = {
    background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16,
    padding: '18px 20px', boxShadow: 'var(--shadow-sm)', minWidth: 0
  };
  const boton = {
    display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 16px',
    borderRadius: 10, fontSize: 13.5, fontWeight: 800, cursor: 'pointer',
    background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)'
  };
  const botonWhatsApp = {
    ...boton, background: '#25D366', border: '1px solid #25D366', color: '#fff',
    boxShadow: '0 2px 8px rgba(37, 211, 102, 0.3)'
  };
  const tituloSeccion = {
    fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase',
    color: 'var(--textSoft)', margin: '6px 0 12px'
  };
  const sinAvisos = {
    display: 'flex', alignItems: 'center', gap: 9, fontSize: 14, fontWeight: 600,
    color: 'var(--textSoft)', background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: 14, padding: '14px 18px'
  };

  const abrirWhatsApp = (texto) => window.open(urlWhatsApp(texto), '_blank');

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 26, maxWidth: 980 }}>

      {/* RESUMEN: una sola recomendación, el total pagado de más y el
          gasto del periodo cargado. El botón no envía nada solo: abre
          el WhatsApp de la persona con el resumen ya escrito. */}
      <section>
        <div style={tarjeta}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
            <BellRing size={19} style={{ color: 'var(--accent)' }} />
            <div style={{ fontSize: 17, fontWeight: 900 }}>Resumen de avisos</div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 28px', fontSize: 14, color: 'var(--textSoft)', lineHeight: 1.55 }}>
            <span>Compras cargadas: <strong style={{ color: 'var(--text)' }}>{fmtEur(avisos.gastoTotal)} €</strong> en {avisos.numAlbaranes} albaranes.</span>
            {sobreprecios.length > 0
              ? <span>Pagado de más: <strong style={{ color: 'var(--danger)' }}>{fmtEur(avisos.sobrecosteTotal)} €</strong> en {sobreprecios.length} compras con sobreprecio.</span>
              : <span>Sin sobreprecios que reclamar.</span>}
          </div>
          {recomendacion ? (
            <div style={{ marginTop: 14, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '13px 16px', fontSize: 14.5, lineHeight: 1.55 }}>
              <strong>Lo primero:</strong> {recomendacion.texto}
            </div>
          ) : (
            <div style={{ marginTop: 14, fontSize: 14.5, lineHeight: 1.55, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
              Todo en orden: no hay nada que reclamar ni que corregir con los datos de hoy.
            </div>
          )}
          <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" style={botonWhatsApp} onClick={() => abrirWhatsApp(textoResumen(avisos))}>
              <MessageCircle size={16} /> Enviar el resumen por WhatsApp
            </button>
          </div>
          <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--textSoft)', lineHeight: 1.5 }}>
            El botón abre tu WhatsApp con el texto ya escrito y tú eliges a quién se lo mandas.
            La app no envía nada por su cuenta.
          </div>
        </div>
      </section>

      {/* SOBREPRECIOS: una tarjeta por compra, de más a menos euros */}
      <section>
        <div style={tituloSeccion}>Sobreprecios por reclamar</div>
        {sobreprecios.length === 0 ? (
          <div style={sinAvisos}>
            <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
            Sin subidas nuevas que reclamar.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {sobreprecios.map((s, idx) => (
              <div key={`${s.albaranId}-${s.producto}-${idx}`} style={{ ...tarjeta, border: '1px solid rgba(217, 119, 6, 0.45)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16.5, fontWeight: 900, lineHeight: 1.3 }}>{s.producto}</div>
                    <div style={{ fontSize: 13, color: 'var(--textSoft)', marginTop: 3 }}>
                      {s.proveedor} · albarán {s.numero} · {s.fecha}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--danger)' }}>{fmtEur(s.sobrecoste)} €</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--textSoft)' }}>DE MÁS EN ESTA COMPRA</div>
                  </div>
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)', marginTop: 10 }}>
                  Pagaste <strong style={{ color: 'var(--text)' }}>{fmtEur(s.precioUnit)} €</strong> y la media de ese producto
                  en tus compras es {fmtEur(s.media)} €. Con {fmtCantidad(s.cantidad)} unidades/kilos, salen los {fmtEur(s.sobrecoste)} € de arriba.
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  <button type="button" style={botonWhatsApp} onClick={() => abrirWhatsApp(textoReclamacion(s))}>
                    <MessageCircle size={15} /> Reclamar por WhatsApp
                  </button>
                  <button
                    type="button"
                    style={boton}
                    onClick={() => { setSelectedId(s.albaranId); setView('detalle'); }}
                  >
                    Ver el albarán <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* COMPRAS HABITUALES QUE NO HAN ENTRADO: ritmo calculado del
          histórico real de albaranes (mediana de días entre compras,
          vencido si el tiempo desde la última supera el ritmo × 1,5).
          Sin euros: no es un pedido sugerido, es un "esto solías
          comprarlo y no ha entrado". */}
      <section>
        <div style={tituloSeccion}>Compras habituales que no han entrado</div>
        {comprasVencidas.length === 0 ? (
          <div style={sinAvisos}>
            <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
            Nada vencido: tus compras habituales van a su ritmo.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {comprasVencidas.map(c => (
              <div key={c.producto} style={tarjeta}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16.5, fontWeight: 900, lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CalendarClock size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} /> {c.producto}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--textSoft)', marginTop: 3 }}>
                      Última compra cargada: {c.ultimaFecha}{c.proveedor ? ` · ${c.proveedor}` : ''}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--danger)' }}>{c.diasDesde} días</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--textSoft)' }}>SIN COMPRAR (RITMO: CADA ~{Math.round(c.ritmoDias)} DÍAS)</div>
                  </div>
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)', marginTop: 10 }}>
                  Lo has comprado {c.numCompras} veces, cada ~{Math.round(c.ritmoDias)} días, y sueles pedir
                  ~{fmtCantidad(c.cantidadHabitual)} cada vez. O toca pedirlo, o faltan albaranes por subir:
                  esto sale solo de los que tienes cargados.
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    style={boton}
                    onClick={() => { setSelectedId(c.ultimoAlbaranId); setView('detalle'); }}
                  >
                    Ver la última compra <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 10, lineHeight: 1.5 }}>
          El criterio, sin letra pequeña: productos comprados en 3 o más fechas distintas cuyo tiempo
          desde la última compra supera vez y media su ritmo habitual (la mediana de días entre compras).
        </div>
      </section>

      {/* POSIBLES ALBARANES DUPLICADOS: mismo proveedor, misma fecha y
          mismo importe. Solo se detecta y se enseña el par lado a
          lado; borrar es decisión de la persona y aquí no se borra
          nada. Si es el mismo papel dos veces, el gasto total de la
          app está inflado justo en ese importe. */}
      <section>
        <div style={tituloSeccion}>Posibles albaranes duplicados</div>
        {duplicados.length === 0 ? (
          <div style={sinAvisos}>
            <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
            Sin posibles duplicados: ningún proveedor tiene dos albaranes con la misma fecha y el mismo importe.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {duplicados.map((d, idx) => (
              <div key={`${d.a.id}-${d.b.id}-${idx}`} style={{ ...tarjeta, border: '1px solid rgba(217, 119, 6, 0.45)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16.5, fontWeight: 900, lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Copy size={18} style={{ color: 'var(--warning, #d97706)', flexShrink: 0 }} />
                      {d.a.proveedor} · {d.a.fecha}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--textSoft)', marginTop: 3 }}>
                      Dos albaranes con el mismo importe el mismo día. Si es el mismo subido dos veces,
                      ese dinero está contado dos veces en tus totales.
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--danger)' }}>{fmtEur(d.importe)} €</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--textSoft)' }}>EN CADA UNO DE LOS DOS</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
                  {[d.a, d.b].map(alb => (
                    <div key={alb.id} style={{ flex: '1 1 260px', minWidth: 0, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px' }}>
                      <div style={{ fontSize: 15, fontWeight: 900 }}>Albarán {alb.numero}</div>
                      <div style={{ fontSize: 13, color: 'var(--textSoft)', marginTop: 2 }}>{alb.fecha} · {fmtEur(alb.importe)} €</div>
                      <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 3 }}>
                        {(alb.items || []).map((it, i) => (
                          <div key={i} style={{ fontSize: 13, color: 'var(--textSoft)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                            <span style={{ minWidth: 0 }}>{it.producto}</span>
                            <span style={{ whiteSpace: 'nowrap' }}>{fmtCantidad(it.cantidad)} × {fmtEur(it.precioUnit)} €</span>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        style={{ ...boton, marginTop: 12 }}
                        onClick={() => { setSelectedId(alb.id); setView('detalle'); }}
                      >
                        Ver este albarán <ArrowRight size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                {(d.lineasCoinciden || d.numerosParecidos) && (
                  <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)', marginTop: 12 }}>
                    {d.lineasCoinciden && <>Las líneas coinciden una a una: mismos productos, cantidades y precios. </>}
                    {d.numerosParecidos && <>Y los números solo difieren en un dígito ({d.a.numero} / {d.b.numero}), el error típico al leer el número de un papel. </>}
                    Todo apunta a que es el mismo albarán contado dos veces.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 10, lineHeight: 1.5 }}>
          La app solo lo señala, no borra nada: si al mirarlos ves que es el mismo papel, el borrado
          lo decides tú. El criterio, sin letra pequeña: mismo proveedor, misma fecha y mismo importe total.
        </div>
      </section>

      {/* PLATOS QUE NO RENTAN: solo los de coste fiable */}
      <section>
        <div style={tituloSeccion}>Platos que no rentan</div>
        {noRentan.length === 0 ? (
          <div style={sinAvisos}>
            <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
            Ningún plato con el coste fiable está por debajo del margen mínimo del {UMBRAL_MARGEN_MINIMO} %.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {noRentan.map(p => (
              <div key={p.platoId} style={tarjeta}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16.5, fontWeight: 900, lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <TrendingDown size={18} style={{ color: 'var(--danger)', flexShrink: 0 }} /> {p.nombre}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--textSoft)', marginTop: 3 }}>
                      Coste fiable: todos sus ingredientes tienen precio real.
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--danger)' }}>{fmtPct(p.margenPct)}</div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--textSoft)' }}>MARGEN (MÍNIMO {UMBRAL_MARGEN_MINIMO} %)</div>
                  </div>
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)', marginTop: 10 }}>
                  Se vende a {fmtEur(p.pvp)} € y cuesta {fmtEur(p.coste)} € hacerlo: el coste de ingredientes
                  es el {fmtPct(p.foodCostPct)} del precio. O sube el precio, o se ajusta la receta, o ese plato trabaja para poco.
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    style={boton}
                    onClick={() => { setSelectedPlatoId(p.platoId); setView('receta'); }}
                  >
                    Ver el escandallo <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ fontSize: 12.5, color: 'var(--textSoft)', marginTop: 10, lineHeight: 1.5, display: 'flex', gap: 7 }}>
          <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>Solo se juzgan los platos con el coste completo. A los que les falta algún precio no se les puede echar la cuenta: su margen saldría más bonito de lo que es.</span>
        </div>
      </section>

      {/* PRECIOS POR CONFIRMAR: un solo aviso agregado */}
      <section>
        <div style={tituloSeccion}>Precios por confirmar</div>
        {preciosPendientes.platosSinFiabilidad === 0 ? (
          <div style={sinAvisos}>
            <CheckCircle2 size={18} style={{ color: 'var(--success)', flexShrink: 0 }} />
            La carta entera tiene precios reales: todos los márgenes son de fiar.
          </div>
        ) : (
          <div style={tarjeta}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <PiggyBank size={22} style={{ color: 'var(--warning, #d97706)', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 16.5, fontWeight: 900, lineHeight: 1.35 }}>
                  A {preciosPendientes.platosSinFiabilidad} de {preciosPendientes.platosConReceta} platos les falta algún precio
                </div>
                <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--textSoft)', marginTop: 6 }}>
                  Son {preciosPendientes.ingredientesSinPrecio} ingredientes sin precio real, y mientras tanto su coste
                  cuenta como cero: los márgenes de esos platos salen inflados. Se confirman de uno en uno,
                  con el candidato y su origen cuando sale de un albarán tuyo.
                </div>
                <button
                  type="button"
                  style={{ ...boton, marginTop: 14, background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))', color: '#fff', border: 'none' }}
                  onClick={() => setView('precios')}
                >
                  Confirmar precios ahora <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* QUÉ FALTA PARA QUE ESTO SEA AUTOMÁTICO (honestidad de producto) */}
      <section>
        <div style={{ ...tarjeta, background: 'var(--bg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 14.5, fontWeight: 800, marginBottom: 8 }}>
            <AlertTriangle size={17} style={{ color: 'var(--textSoft)' }} />
            Cómo funcionan estos avisos hoy
          </div>
          <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--textSoft)' }}>
            Los avisos se calculan dentro de la app con los datos que ya tienes cargados, y el envío por
            WhatsApp lo haces tú con tu propio número: el botón abre tu WhatsApp con el texto escrito y
            eliges el contacto. Para que los avisos lleguen solos —el del lunes a las nueve y el de cada
            subida en el momento— hará falta conectar un WhatsApp Business (la API oficial o un proveedor
            tipo Twilio) con el número del restaurante y las plantillas de mensaje aprobadas. Hasta
            entonces, nada se manda sin que lo veas tú primero.
          </div>
        </div>
      </section>
    </div>
  );
}
