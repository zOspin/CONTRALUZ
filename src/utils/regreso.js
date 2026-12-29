/**
 * Memoria de la navegacion: en que punto quedo cada pagina visitada, para volver
 * ahi y no al inicio. Cada entrada del historial tiene un numero (`idx`, lo pone
 * react-router); con el se guarda { ruta, y, filtro }. Vive en sessionStorage:
 * aguanta una recarga y se borra al cerrar la pestana.
 */
const CLAVE = 'contraluz:pasos';
let pasos = {};
try {
  pasos = JSON.parse(window.sessionStorage.getItem(CLAVE)) ?? {};
} catch {
  // Sin almacenamiento: la memoria dura lo que dure la pagina abierta.
}

// Lo que esta pasando con la navegacion actual; lo escribe useRegreso.
export const viaje = { primera: true, vuelve: false, cambia: false };

export const pasoActual = () => window.history.state?.idx ?? 0;
export const leerPaso = (n = pasoActual()) => pasos[n];
export function anotarPaso(n, datos) {
  pasos[n] = { ...pasos[n], ...datos };
}
export function nuevoPaso(n, ruta) {
  pasos[n] = { ruta, y: 0 };
}
export function guardarPasos() {
  try {
    window.sessionStorage.setItem(CLAVE, JSON.stringify(pasos));
  } catch {
    // Igual que arriba.
  }
}

/** Cuantos pasos atras quedo el inicio (negativo), o 0 si no se paso por el. */
export function pasosHastaInicio() {
  const n = pasoActual();
  for (let i = n - 1; i >= 0; i--) if (pasos[i]?.ruta === '/') return i - n;
  return 0;
}
