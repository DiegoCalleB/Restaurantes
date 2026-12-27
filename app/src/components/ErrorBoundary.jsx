import React from 'react';

// Límite de error de pantalla: si una vista revienta al renderizar
// (un cálculo que falla, un módulo perezoso que no carga…), la app
// enseña un mensaje humano y un botón para volver al Panel en vez de
// quedarse con la página en blanco. El error NO se traga en silencio:
// queda registrado en la consola con su pila, para poder diagnosticarlo.
// Con `silencioso` el fallo solo se registra y no se pinta nada (pensado
// para el widget flotante del ChefBot, que no debe tapar la app).
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Ha fallado una pantalla:', error, info);
  }

  handleVolver = () => {
    this.setState({ error: null });
    if (this.props.onVolver) this.props.onVolver();
  };

  render() {
    if (this.state.error) {
      if (this.props.silencioso) return null;
      return (
        <div style={{ padding: 20, background: 'rgba(239, 68, 68, 0.08)', color: 'var(--text)', borderRadius: 12, border: '1px solid rgba(239, 68, 68, 0.35)', margin: '20px 0' }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Esta pantalla ha fallado al cargar</div>
          <div style={{ fontSize: 13, color: 'var(--textSoft)', marginBottom: 12 }}>
            Ha habido un problema enseñando esta parte de la app. Tus datos están a salvo: no se ha guardado ni borrado nada.
          </div>
          <button
            onClick={this.handleVolver}
            style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, cursor: 'pointer' }}
          >
            Volver al Panel
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
