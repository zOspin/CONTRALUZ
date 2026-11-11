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
export const SUPABASE_URL = 'https://aoeucxgjxlcitjqygtcq.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvZXVjeGdqeGxjaXRqcXlndGNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzOTk5NzEsImV4cCI6MjEwOTk3NTk3MX0.iH9m-1PBQe-QpprDM-pI00rlQOqTcX0iEK_3ao7b8rQ';
