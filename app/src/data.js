// Este archivo solo guarda helpers de presentación. Los arrays de
// datos de muestra que vivían aquí (albaranes, proveedores y locales
// inventados, con sus importes) se borraron: ningún dato de ejemplo
// debe quedar a mano para acabar pintado como si fuera real. Todos
// los datos de la app vienen de Supabase vía useAppData.

// Helpers
const avatarPalette = ['#3B6EA5','#8B5E3C','#5C8A66','#A05C6B','#6B6191','#9C7C3E'];
export function getInitials(name) { 
  return name.split(' ').filter(w=>w.length>2||/^[A-ZÁÉÍÓÚ]/.test(w)).slice(0,2).map(w=>w[0]).join('').toUpperCase().slice(0,2) || name.slice(0,2).toUpperCase(); 
}
export function getAvatarBg(name) { 
  let h=0; 
  for(const ch of name) h = (h*31 + ch.charCodeAt(0)) % avatarPalette.length; 
  return avatarPalette[h]; 
}

export function getStatusMeta(estado) {
  if (estado === 'validado') return { label:'Validado', color:'var(--success)', bg:'var(--successSoft)' };
  if (estado === 'incidencia') return { label:'Incidencia', color:'var(--danger)', bg:'var(--dangerSoft)' };
  return { label:'Pendiente revisión', color:'var(--warning)', bg:'var(--warningSoft)' };
}
