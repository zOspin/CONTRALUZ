import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../data/bandeja';

/** La bandeja existe solo si el proyecto de Supabase esta configurado. */
export const hayBandeja = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/**
 * Guarda una cotizacion del formulario. Va con fetch directo para que los
 * visitantes no descarguen el cliente de Supabase.
 */
export async function guardarCotizacion(fila) {
  if (!hayBandeja) return false;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/cotizaciones`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(fila),
  });
  return res.ok;
}

/** Hay sesion del estudio guardada en este navegador (sin cargar Supabase). */
export function haySesionGuardada() {
  if (!hayBandeja) return false;
  try {
    return Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
  } catch {
    return false;
  }
}

let cliente = null;
/** El cliente de Supabase, cargado solo para la bandeja y el aviso del menu. */
export async function supabase() {
  if (!hayBandeja) return null;
  if (!cliente) {
    const { createClient } = await import('@supabase/supabase-js');
    cliente = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return cliente;
}

// Aviso entre la bandeja y el sobre del menu: la sesion o las leidas cambiaron.
export const CAMBIO_BANDEJA = 'contraluz:bandeja';
export const avisarCambio = () => window.dispatchEvent(new Event(CAMBIO_BANDEJA));
