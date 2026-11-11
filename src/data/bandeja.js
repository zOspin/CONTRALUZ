/**
 * Bandeja de cotizaciones (Supabase). Los dos datos salen del proyecto en
 * supabase.com: Project Settings > API.
 *
 * La clave `anon` es publica por diseno: solo deja hacer lo que permiten las
 * reglas de supabase/cotizaciones.sql (crear cotizaciones, nada mas). La clave
 * `service_role` NUNCA va aqui.
 *
 * Mientras esten vacios, el formulario solo envia al correo y /bandeja avisa
 * que falta conectarla.
 */
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';
