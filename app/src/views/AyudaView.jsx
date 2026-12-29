import React from 'react';
import { ArrowRight, BellRing, BookOpen, ChefHat, FileText, HelpCircle, LayoutDashboard, MessageCircle, PiggyBank, UploadCloud, Users } from 'lucide-react';

// Ayuda: la guía rápida de la app, dentro de la app. Es solo texto y
// botones de navegación: no lee ni escribe datos. Los nombres de
// pantallas y botones que se citan son los reales de la app, y las
// limitaciones se dicen tal cual, sin vender humo.
export default function AyudaView({ setView, vistaDemo }) {
  const tarjeta = {
    background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16,
    padding: '18px 20px', boxShadow: 'var(--shadow-sm)', minWidth: 0
  };
  const tituloTarjeta = {
    display: 'flex', alignItems: 'center', gap: 9, fontSize: 16.5, fontWeight: 900, marginBottom: 8
  };
  const texto = { fontSize: 14.5, lineHeight: 1.6, color: 'var(--textSoft)' };
  const importa = {
    marginTop: 12, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 12,
    padding: '12px 15px', fontSize: 14, lineHeight: 1.55
  };
  const boton = {
    display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 15px', marginTop: 14,
    borderRadius: 10, fontSize: 13.5, fontWeight: 800, cursor: 'pointer',
    background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text)'
  };
  const tituloSeccion = {
    fontSize: 12, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase',
    color: 'var(--textSoft)', margin: '4px 0 0'
  };

  const ir = (destino) => { if (setView) setView(destino); };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 980 }}>

      {/* QUÉ ES ESTO */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <BookOpen size={19} style={{ color: 'var(--accent)' }} />
          <span>Esto, en dos frases</span>
        </div>
        <div style={texto}>
          Esta app sirve para saber dos cosas sin volverte loco con papeles: cuánto te están
          cobrando de más los proveedores y qué platos te dejan dinero de verdad. Cada albarán
          que entra actualiza solo lo que cuesta cada plato, y la app te avisa cuando algo se tuerce.
        </div>
        <div style={{ ...texto, marginTop: 10 }}>
          Se entra con el enlace y ya está, sin contraseñas ni instalaciones. La primera vez
          puede tardar unos segundos en cargar, es normal. Arriba tienes el selector de{' '}
          <strong style={{ color: 'var(--text)' }}>Local</strong> (quédate en el tuyo) y un botón
          de sol y luna para el modo claro u oscuro. En el móvil, la barra de abajo te lleva a lo
          de cada día, y con <strong style={{ color: 'var(--text)' }}>«Más»</strong> se abre el menú completo.
        </div>
        <div style={importa}>
          <strong>Los datos que ves cargados.</strong> La carta y los precios de venta son los
          reales del restaurante. Los albaranes, los proveedores y las compras son datos de
          ejemplo, cargados para enseñar cómo trabaja la app: los sobreprecios y los avisos
          salen de esas compras de ejemplo. Con los albaranes reales de cada semana, todo se
          calcula igual, pero con las cifras de verdad.
        </div>
        <div style={importa}>
          <strong>Las dos vistas.</strong> La app tiene una vista <strong>Básica</strong> —el núcleo
          y nada más: Panel, Avisos, Albaranes, Proveedores, Escandallos y Precios por Confirmar,
          que es la que usarás el 95 % del tiempo— y una vista <strong>Completa</strong>, con todo
          lo anterior más los extras: carta QR, alérgenos, pedidos, facturas, ChefBot y marketing.
          Se cambia con el interruptor <strong>«Vista: Básica / Completa»</strong> del menú lateral.
        </div>
      </section>

      <div style={tituloSeccion}>Pantalla a pantalla</div>

      {/* PANEL */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <LayoutDashboard size={19} style={{ color: 'var(--accent)' }} />
          <span>Panel — lo primero que miras</span>
        </div>
        <div style={texto}>
          Es la portada. Arriba del todo hay una sección que se llama{' '}
          <strong style={{ color: 'var(--text)' }}>«Lo que te está costando dinero»</strong>, y es lo
          único que tienes que leer con calma. Trae cuatro tarjetas, cada una con su botón para ir
          a hacer algo: cuánto llevas comprado y cuánto se ha pagado de más; la subida que más te
          cuesta, con el nombre de la compra; los platos a vigilar, los de menor margen; y si los
          números son de fiar, es decir, cuántos platos tienen el coste completo. Más abajo queda
          el panel de siempre: el margen bruto medio, los proveedores a los que más compras y la
          salud económica de la carta.
        </div>
        <div style={importa}>
          <strong>Lo que importa:</strong> no te leas el panel entero. Lee las cuatro tarjetas de
          arriba y pulsa el botón de la que duela más.
        </div>
        <button type="button" style={boton} onClick={() => ir('dashboard')}>
          Ir al Panel <ArrowRight size={15} />
        </button>
      </section>

      {/* ALBARANES */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <FileText size={19} style={{ color: 'var(--accent)' }} />
          <span>Albaranes — cada compra, comprobada</span>
        </div>
        <div style={texto}>
          La lista de todo lo que ha entrado: número, proveedor, fecha, importe y estado. El
          control que importa es el desplegable <strong style={{ color: 'var(--text)' }}>«Estado»</strong>:
          ponlo en <strong style={{ color: 'var(--text)' }}>«Con Incidencias»</strong> y verás solo los
          albaranes donde algo no cuadra. Tocas uno y se abre su detalle, con la foto del albarán a
          un lado y las líneas al otro. Las líneas problemáticas vienen marcadas con el motivo
          escrito, por ejemplo un sobreprecio con el precio pagado y la media de ese producto.
        </div>
        <div style={texto}>
          Cuando un albarán tiene incidencias, arriba sale el botón{' '}
          <strong style={{ color: 'var(--text)' }}>«Reclamar por WhatsApp»</strong>: abre tu WhatsApp
          con la reclamación ya escrita —albarán, fecha y cada incidencia— y tú eliges el contacto
          del proveedor. La app no manda nada por su cuenta.
        </div>
        <div style={importa}>
          <strong>La subida, en directo.</strong> En «Subir Albarán» haces la foto con la cámara
          o eliges un archivo, con vista previa para girarla si sale torcida, y el lector
          automático saca proveedor, líneas e importes sin teclear nada. Dos consejos de
          la casa: foto nítida y papel lo más recto
          posible, que se lee mucho mejor; y si una lectura falla, no se guarda nada y se
          puede reintentar con otra foto, sin miedo a duplicar.
        </div>
        <button type="button" style={boton} onClick={() => ir('albaranes')}>
          Ir a Albaranes <ArrowRight size={15} />
        </button>
      </section>

      {/* PROVEEDORES */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <Users size={19} style={{ color: 'var(--accent)' }} />
          <span>Proveedores — quién te trata bien y quién no</span>
        </div>
        <div style={texto}>
          Una fila por proveedor con lo que cuenta: cuántos albaranes suyos hay, cuánto le has
          comprado en total, qué porcentaje de sus albaranes ha traído alguna incidencia y cuántos
          euros de más suman sus sobreprecios. Ese porcentaje va en verde, ámbar o rojo según lo
          serio que sea. Y al tocar un proveedor se despliega su análisis, todo calculado de sus
          albaranes de verdad: tu gasto mes a mes, los precios que se han movido (última compra
          frente a la media de las anteriores, solo en productos que le has comprado más de una
          vez) y el resumen con sus incidencias y sus euros de más.
        </div>
        <div style={importa}>
          <strong>Lo que importa:</strong> si un proveedor acumula incidencias o te va subiendo
          precios, aquí se ve de un vistazo, con los números en la mano: es tu argumento cuando
          te sientes a negociar.
        </div>
        <button type="button" style={boton} onClick={() => ir('proveedores')}>
          Ir a Proveedores <ArrowRight size={15} />
        </button>
      </section>

      {/* ESCANDALLOS */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <ChefHat size={19} style={{ color: 'var(--accent)' }} />
          <span>Escandallos — lo que cuesta cada plato</span>
        </div>
        <div style={texto}>
          Aquí vive la carta con sus números: cada plato con su foto, su{' '}
          <strong style={{ color: 'var(--text)' }}>coste</strong> (lo que cuestan sus ingredientes),
          su <strong style={{ color: 'var(--text)' }}>PVP</strong> (lo que cobras) y su{' '}
          <strong style={{ color: 'var(--text)' }}>margen</strong>. El coste sale de tus compras
          reales: cada ingrediente se valora al precio de tu última compra de ese producto, así que
          cuando un proveedor sube un precio, el coste del plato se mueve solo. Dentro de cada plato
          verás su receta línea a línea, y si el margen cae por debajo del 65 % sale una alerta de{' '}
          <strong style={{ color: 'var(--text)' }}>«Margen bajo»</strong> que te sugiere a qué PVP
          habría que ponerlo para recuperarlo.
        </div>
        <div style={texto}>
          Y está la fiabilidad, que es la idea clave de toda la app: si el plato tiene todos los
          precios, dice <strong style={{ color: 'var(--text)' }}>«Coste fiable»</strong>. Si le falta
          alguno, lo dice tal cual —«este coste todavía no es de fiar: te faltan X precios»— y esos
          ingredientes salen marcados como <strong style={{ color: 'var(--text)' }}>«Sin precio»</strong>.
          Un ingrediente sin precio cuenta como cero, así que un plato al que le faltan precios
          parece más rentable de lo que es.
        </div>
        <div style={importa}>
          <strong>El Simulador de Menú</strong> (pestaña «Simulador Menú») sirve para el menú del
          día: pones el precio del menú, eliges primero y segundo, añades lo que estimes de bebida,
          pan y postre, y te dice el coste y el margen de esa combinación antes de imprimir nada.
        </div>
        <button type="button" style={boton} onClick={() => ir('platos')}>
          Ir a Escandallos <ArrowRight size={15} />
        </button>
      </section>

      {/* PRECIOS POR CONFIRMAR */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <PiggyBank size={19} style={{ color: 'var(--accent)' }} />
          <span>Precios por Confirmar — diez minutos que lo arreglan casi todo</span>
        </div>
        <div style={texto}>
          Los ingredientes que entran en tus platos pero no tienen precio real están aquí, en
          tarjetas, de uno en uno. Si la app ha encontrado ese producto en tus propios albaranes,
          te enseña el candidato con su origen —de qué albarán sale, de qué proveedor y de cuándo—
          y se confirma con el botón grande <strong style={{ color: 'var(--text)' }}>«Sí, es ese»</strong>.
          Si no es ese, «No, es otro precio» y lo escribes tú. Y si no aparece en ningún albarán,
          escribes el precio real de la tarifa de tu proveedor, con su unidad y de dónde sale; sin
          un número mayor que cero, no se guarda. A veces la tarjeta pregunta antes de decidir,
          por ejemplo qué corte es una carne, con sus precios a elegir.
        </div>
        <div style={importa}>
          <strong>Regla de la casa:</strong> ningún precio se guarda sin que lo confirmes tú, y la
          app jamás se inventa uno. Cada precio confirmado hace fiables los platos que usan ese
          ingrediente, y en la cabecera de la pantalla ves cómo sube el contador de platos fiables.
        </div>
        <button type="button" style={boton} onClick={() => ir('precios')}>
          Ir a Precios por Confirmar <ArrowRight size={15} />
        </button>
      </section>

      {/* AVISOS */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <BellRing size={19} style={{ color: 'var(--accent)' }} />
          <span>Avisos — la app te lo junta todo</span>
        </div>
        <div style={texto}>
          Está en el menú con una insignia roja con el número de avisos activos: no tienes ni que
          entrar para saber si hay algo. Dentro, todo se calcula con tus datos en el momento: el{' '}
          <strong style={{ color: 'var(--text)' }}>resumen</strong>, con lo que llevas comprado, lo
          pagado de más y una sola recomendación bajo el rótulo{' '}
          <strong style={{ color: 'var(--text)' }}>«Lo primero»</strong>, que es la acción que más
          dinero mueve; los <strong style={{ color: 'var(--text)' }}>sobreprecios por reclamar</strong>,
          una tarjeta por compra cara, de más a menos euros; los{' '}
          <strong style={{ color: 'var(--text)' }}>platos que no rentan</strong>, solo los de coste
          fiable con margen por debajo del 65 %, porque a los que les faltan precios no se les puede
          echar la cuenta sin mentir; el aviso de precios por confirmar, con su botón para ir a
          arreglarlo; y las <strong style={{ color: 'var(--text)' }}>compras habituales que no han
          entrado</strong>: productos que compras cada pocos días (3 o más veces en tus albaranes)
          y cuyo tiempo desde la última compra cargada supera vez y media su ritmo habitual. Cada
          una dice cada cuánto lo compras, cuánto hace de la última y cuánto sueles pedir — todo
          sale de tus albaranes cargados, así que si no has subido los últimos, este aviso también
          te avisa de eso. No es un pedido hecho: es un «esto solía entrar y no ha entrado».
        </div>
        <div style={importa}>
          <strong>Que quede claro:</strong> la app <strong>no manda WhatsApps sola</strong>. Los
          botones de «Enviar el resumen por WhatsApp» y «Reclamar por WhatsApp» preparan el texto y
          abren tu WhatsApp; eliges tú el contacto y tú le das a enviar. Si un día se conecta un
          WhatsApp Business del restaurante, los avisos podrán llegar solos; hoy, no, y preferimos decirlo.
        </div>
        <button type="button" style={boton} onClick={() => ir('avisos')}>
          Ir a Avisos <ArrowRight size={15} />
        </button>
      </section>

      {/* VISTA COMPLETA */}
      <section style={tarjeta}>
        <div style={tituloTarjeta}>
          <UploadCloud size={19} style={{ color: 'var(--accent)' }} />
          <span>Lo de la vista Completa, en una línea cada cosa</span>
        </div>
        <div style={{ ...texto, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span><strong style={{ color: 'var(--text)' }}>Carta Digital &amp; QR:</strong> genera el QR de tu carta para las mesas y te deja ver cómo la verán los clientes.</span>
          <span><strong style={{ color: 'var(--text)' }}>Carta de Alérgenos UE:</strong> las fichas de alérgenos de tus platos, como pide el Reglamento UE 1169/2011.</span>
          <span><strong style={{ color: 'var(--text)' }}>Pedidos sugeridos:</strong> lo que está a punto de acabarse según el stock mínimo de cada ingrediente, listo para pedir por WhatsApp.</span>
          <span><strong style={{ color: 'var(--text)' }}>Conciliación de facturas:</strong> cruza la factura mensual del proveedor con los albaranes recibidos, por si te cobran algo que no entró.</span>
          <span><strong style={{ color: 'var(--text)' }}>ChefBot:</strong> un asistente de chat —botón flotante en el ordenador, pestaña central en el móvil— al que le preguntas por tus datos.</span>
          <span><strong style={{ color: 'var(--text)' }}>Marketing e Instagram y Prensa y medios:</strong> ayuda para textos de Instagram y para contactar con prensa, generados con IA.</span>
        </div>
        <div style={importa}>
          Todo esto es guarnición. El corazón es lo de arriba: albaranes, escandallos, precios y avisos.
          {vistaDemo === 'basica' && ' Estás en la vista Básica: para ver estos módulos, cambia a Completa con el interruptor del menú lateral.'}
        </div>
      </section>

      <div style={tituloSeccion}>Cada semana, en 3 pasos</div>

      {/* CADA SEMANA */}
      <section style={tarjeta}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[
            ['Mira la insignia de Avisos.', 'Si hay número, entra y quédate con «Lo primero»: es la única acción que de verdad mueve dinero esa semana.'],
            ['Reclama el sobreprecio más grande.', 'Un toque en «Reclamar por WhatsApp», eliges al proveedor y envías. Son dos minutos y es dinero que ya pagaste de más.'],
            ['Confirma dos o tres precios.', 'En Precios por Confirmar, con un café. Cada semana que pasa, más platos con el coste de verdad y menos márgenes de mentira.']
          ].map(([titulo, cuerpo], i) => (
            <div key={titulo} style={{ display: 'flex', gap: 13, alignItems: 'flex-start' }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, var(--accent), var(--accentDeep))', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900
              }}>{i + 1}</div>
              <div style={{ fontSize: 14.5, lineHeight: 1.55, color: 'var(--textSoft)' }}>
                <strong style={{ color: 'var(--text)' }}>{titulo}</strong> {cuerpo}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div style={tituloSeccion}>Preguntas de las de verdad</div>

      {/* FAQ */}
      <section style={tarjeta}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800, marginBottom: 5 }}>
              <HelpCircle size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              ¿Por qué este margen no me cuadra, si sale altísimo?
            </div>
            <div style={texto}>
              Casi seguro que a ese plato le falta algún precio. Un ingrediente sin precio cuenta
              como cero, así que el coste sale más bajo de lo real y el margen se infla solo. La
              propia app te lo avisa en el plato: hasta que no diga «Coste fiable», ese margen es
              provisional. Cuando dudes entre dos números, cree el que diga «Coste fiable».
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800, marginBottom: 5 }}>
              <MessageCircle size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              ¿Los WhatsApp se mandan solos?
            </div>
            <div style={texto}>
              No. La app escribe el texto —la reclamación con sus cifras o el resumen de avisos— y
              abre tu WhatsApp con él puesto. El contacto lo eliges tú y a enviar le das tú. Nada
              sale de aquí sin que lo veas antes.
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800, marginBottom: 5 }}>
              <UploadCloud size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              ¿El lector de albaranes funciona de verdad?
            </div>
            <div style={texto}>
              Sí. Subes la foto y la app saca sola proveedor, líneas e importes. Como
              cualquier lector, acierta más con la foto
              nítida y el papel recto, y si una lectura sale mal no se guarda nada: se repite
              la foto y listo. Todo lo demás que has visto en esta guía funciona igual con
              los datos cargados.
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
