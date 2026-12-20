// Lo que se puede marcar en cada página, por tipo. La API rechaza cualquier otra clave,
// así que al agregar un papel o una ventana en una página hay que sumarlo aquí también
// (pruebas/paginas.spec.ts avisa si se olvida).

export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const VENTANAS = ['cerezos', 'abril', 'primavera', 'verano', 'otono', 'invierno'];
export const PAPELES = ['pasaporte', 'visa', 'tiquetes', 'hospedajes', 'seguro', 'vjw', 'plata'];
/** Papeles que solo pide una ruta: se marcan en Plan, no en la lista de Requisitos. */
export const PAPELES_DE_RUTA = ['visa-canada'];
/** Las rutas de vuelo («me sirve»): salen de src/data/rutas.ts, que también las pinta. */
export { RUTAS_ID } from './rutas';
