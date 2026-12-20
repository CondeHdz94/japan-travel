// Por dónde volar de Cali a Tokio. Las usan Requisitos (la lista de rutas) y Plan (los vuelos
// para las fechas que se van armando). No hay vuelos directos Colombia–Japón.

/** ¿Todos los del grupo tienen visa americana? Mientras no, las rutas por EE. UU. quedan por fuera.
 *  En diciembre de 2026 se cuenta con que nadie la tiene; si eso cambia, se vuelve una pregunta
 *  por persona en Requisitos. */
export const VISA_EEUU_TODOS = false;

export type Estado = 'ok' | 'warn';

export interface Ruta {
  id: string;
  via: string;
  cod: string;
  d: string;
  e: Estado;
  veredicto: string;
  tono: 'ok' | 'warn' | 'soft';
  /** Pide una visa para la escala. La americana nadie la tiene y tarda meses: en Plan sale tachada.
   *  La de tránsito canadiense sale en semanas: la ruta sirve, y quien la marque ve el trámite. */
  pideVisa?: 'eeuu' | 'canada';
  /** Para Plan: el camino desde Cali, la duración y el precio que se vio. */
  camino?: string[];
  tiempo?: string;
  /** Lo que se vio en un buscador: aproximado, con fecha y de dónde salió. */
  /** idaYVuelta null: el buscador no dejaba claro si era ida y vuelta o solo ida. */
  precio?: { cop: number; idaYVuelta: boolean | null; dice: string };
  /** Lo que hay que llenar o tener para esa escala. */
  papeles?: string;
}

export const RUTAS: Ruta[] = [
  {
    id: 'eeuu',
    via: 'Estados Unidos',
    cod: 'MIA · DFW · LAX',
    d: 'Suelen ser los tiquetes más baratos, pero EE. UU. exige visa incluso para hacer escala. Nadie del grupo la tiene.',
    e: 'ok',
    veredicto: 'Descartada',
    tono: 'warn',
    pideVisa: 'eeuu',
  },
  {
    id: 'europa',
    via: 'Europa',
    cod: 'MAD · CDG · AMS · FRA',
    d: 'Colombianos entran sin visa al espacio Schengen. Bogotá–Madrid/París/Ámsterdam/Fráncfort y de ahí a Tokio. Viaje largo (28–35 h). El permiso ETIAS de la Unión Europea todavía no tiene fecha de arranque: revisar antes de comprar.',
    e: 'warn',
    veredicto: 'La más segura',
    tono: 'ok',
    camino: ['Cali', 'Bogotá', 'Madrid', 'Tokio'],
    tiempo: 'De 30 a 46 h desde Bogotá, según la escala',
    precio: { cop: 5_906_406, idaYVuelta: true, dice: 'Iberia por Madrid, desde Bogotá' },
    papeles: 'Sin visa para la escala. El ETIAS europeo todavía no arranca: revisar antes de comprar.',
  },
  {
    id: 'estambul',
    via: 'Estambul',
    cod: 'IST',
    d: 'Turkish Airlines vuela desde Bogotá y conecta a Tokio. Según Cancillería, Turquía no exige visa ni visa de tránsito a colombianos.',
    e: 'warn',
    veredicto: 'Buena alternativa',
    tono: 'ok',
    camino: ['Cali', 'Bogotá', 'Estambul', 'Tokio'],
    tiempo: 'Por confirmar: en 2025 el vuelo de Bogotá paraba en Panamá',
    precio: { cop: 7_003_809, idaYVuelta: true, dice: 'Turkish por Estambul, desde Bogotá' },
    papeles: 'Turquía no pide visa ni visa de tránsito. La parada en Panamá: por confirmar.',
  },
  {
    id: 'mexico',
    via: 'Ciudad de México',
    cod: 'MEX',
    d: 'Aeroméxico tiene vuelo directo México–Tokio: es la ruta más corta. No piden visa, pero hay que llenar un prerregistro electrónico obligatorio antes de viajar, y los controles a colombianos son duros (más de 50.000 inadmitidos en 2024).',
    e: 'warn',
    veredicto: 'Corta, con riesgo',
    tono: 'soft',
    camino: ['Cali', 'Bogotá', 'México', 'Tokio'],
    tiempo: 'La más corta: México–Narita es directo (horario de 2026 por confirmar)',
    precio: { cop: 3_404_047, idaYVuelta: false, dice: 'Aeroméxico, desde Bogotá' },
    papeles: 'Prerregistro electrónico obligatorio, y controles duros a colombianos.',
  },
  {
    id: 'canada',
    via: 'Canadá',
    cod: 'YYZ · YVR',
    d: 'Colombia está en la lista de países que necesitan visa para Canadá: hasta para una escala de 48 horas o menos se necesita visa de tránsito. No aplica ningún programa de tránsito sin visa. A diferencia de la americana, sale en semanas, no en meses.',
    e: 'ok',
    veredicto: 'Pide visa de tránsito',
    tono: 'soft',
    pideVisa: 'canada',
    camino: ['Cali', 'Bogotá', 'Toronto', 'Tokio'],
    tiempo: 'Unas 24 h 30 desde Bogotá, con escala en Toronto. Air Canada vuela diario Toronto–Haneda desde septiembre de 2027',
    precio: { cop: 4_739_230, idaYVuelta: null, dice: 'Air Canada por Toronto, desde Bogotá (visto el 20 dic)' },
    papeles: 'Visa de tránsito canadiense, aunque no se salga del aeropuerto. Sale en semanas, con huellas en el centro de visas. El costo está por confirmar.',
  },
];

export const RUTAS_ID = RUTAS.map((r) => r.id);

/** De dónde salen los precios de arriba: un buscador, no la aerolínea. Por eso son aproximados. */
export const PRECIOS_VISTOS = {
  fuente: 'KAYAK',
  url: 'https://www.kayak.com.co/flight-routes/Bogota-El-Dorado-BOG/Tokio-TYO',
  cuando: '17 de diciembre de 2026',
  fechas: 'viajes entre diciembre de 2026 y abril de 2027',
};

/** Búsqueda de vuelos de Cali a Tokio (cualquier aeropuerto) para unas fechas. */
export const buscarVuelos = (ida: string, vuelta: string) =>
  `https://www.kayak.com.co/flights/CLO-TYO/${ida}/${vuelta}?sort=price_a`;
