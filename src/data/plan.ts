// Datos fijos de Plan: festivos de Japón, cuándo abren las reservas de los lugares que más se
// agotan y lo que ya tiene precio. Las cuentas están en src/lib/plan.ts.

/** Cuántos días dura el viaje, de la salida de Cali a la vuelta. */
export const DIAS_VIAJE = 15;

/** Festivos nacionales de Japón (Oficina del Gabinete). Los de 2028 se publican en febrero de 2027. */
export const FESTIVOS_JAPON: Record<string, { nombre: string; jp: string }> = {
  '2027-01-01': { nombre: 'Año Nuevo', jp: '元日' },
  '2027-01-11': { nombre: 'Día de la Mayoría de Edad', jp: '成人の日' },
  '2027-02-11': { nombre: 'Fundación Nacional', jp: '建国記念の日' },
  '2027-02-23': { nombre: 'Cumpleaños del Emperador', jp: '天皇誕生日' },
  '2027-03-21': { nombre: 'Equinoccio de primavera', jp: '春分の日' },
  '2027-03-22': { nombre: 'Festivo trasladado', jp: '休日' },
  '2027-04-29': { nombre: 'Día de Shōwa', jp: '昭和の日' },
  '2027-05-03': { nombre: 'Día de la Constitución', jp: '憲法記念日' },
  '2027-05-04': { nombre: 'Día Verde', jp: 'みどりの日' },
  '2027-05-05': { nombre: 'Día de los Niños', jp: 'こどもの日' },
  '2027-07-19': { nombre: 'Día del Mar', jp: '海の日' },
  '2027-08-11': { nombre: 'Día de la Montaña', jp: '山の日' },
  '2027-09-20': { nombre: 'Día del Respeto a los Mayores', jp: '敬老の日' },
  '2027-09-23': { nombre: 'Equinoccio de otoño', jp: '秋分の日' },
  '2027-10-11': { nombre: 'Día del Deporte', jp: 'スポーツの日' },
  '2027-11-03': { nombre: 'Día de la Cultura', jp: '文化の日' },
  '2027-11-23': { nombre: 'Día del Trabajo', jp: '勤労感謝の日' },
};

/**
 * Lugares del catálogo cuya boleta sale en una fecha fija y se agota. Todas las boletas de un mes
 * salen juntas: el día `dia` del mes que queda `mesesAntes` antes del mes de la visita, a la
 * `hora` de Japón. Solo se ponen las leídas en la página oficial del lugar.
 */
export interface Reserva {
  lugar: string;
  mesesAntes: number;
  dia: number;
  /** Hora de Japón, «HH:MM». */
  hora: string;
  como: string;
  fuente: string;
  /** ok: la regla está escrita en la página oficial; warn: sale de un caso, por confirmar. */
  e: 'ok' | 'warn';
}

export const RESERVAS: Reserva[] = [
  {
    lugar: 'museo-ghibli',
    mesesAntes: 1,
    dia: 10,
    hora: '10:00',
    como: 'Por Lawson Ticket. Salen todas las del mes de una vez y vuelan.',
    fuente: 'https://www.ghibli-museum.jp/en/tickets/',
    e: 'ok',
  },
  {
    lugar: 'ghibli-park',
    mesesAntes: 2,
    dia: 10,
    hora: '14:00',
    como: 'Por Lawson Ticket o Klook, una compra por tipo de boleta al mes. El parque avisa que las fechas pueden cambiar.',
    fuente: 'https://ghibli-park.jp/en/ticket/',
    e: 'ok',
  },
  {
    lugar: 'pokemon-cafe',
    mesesAntes: 1,
    dia: 1,
    hora: '18:00',
    como: 'En el sitio oficial del café. No hay regla fija: cada mes lo anuncian en sus noticias (para diciembre de 2026 abrió el 1 de noviembre a las 6 p. m.).',
    fuente: 'https://www.pokemon-cafe.jp/en/cafe/news/',
    e: 'warn',
  },
];

/** Lo que ya tiene precio. `e` dice si salió de la fuente oficial. */
export const COSTOS = {
  visa: { dice: 'Gratis', e: 'ok' as const, nota: 'La Embajada no le cobra el trámite a colombianos.' },
  jrPass: {
    yenes: 80_000,
    nota: 'Clase normal, comprado en línea. Sirve para casi todos los trenes de JR, pero el Nozomi y el Mizuho piden un tiquete especial aparte.',
    fuente: 'https://japanrailpass.net/en/purchase/price/',
  },
  turista: {
    yenes: 234_000,
    nota: 'Lo que gastó en promedio cada turista en Japón entre julio y septiembre de 2026, sin contar el tiquete: hospedaje, comida, transporte y compras. Es un promedio de turistas de todos los países y de cualquier duración: sirve de referencia, no de presupuesto.',
    fuente: 'https://www.mlit.go.jp/kankocho/tokei_hakusyo/gaikokujinshohidoko.html',
  },
};

export const FUENTES_PLAN: [string, string][] = [
  ['Oficina del Gabinete de Japón · festivos nacionales', 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html'],
  ['Festivos de Colombia (Ley 51 de 1983), cotejados con festivos.com.co', 'https://www.festivos.com.co/2027'],
  ['Museo Ghibli · boletas', 'https://www.ghibli-museum.jp/en/tickets/'],
  ['Ghibli Park · boletas', 'https://ghibli-park.jp/en/ticket/'],
  ['Pokémon Cafe · noticias de reservas', 'https://www.pokemon-cafe.jp/en/cafe/news/'],
  ['Japan Rail Pass · precios', 'https://japanrailpass.net/en/purchase/price/'],
  ['Agencia de Turismo de Japón · gasto de los turistas', 'https://www.mlit.go.jp/kankocho/tokei_hakusyo/gaikokujinshohidoko.html'],
  ['KAYAK · vuelos Bogotá–Tokio (precios vistos el 17 dic 2026)', 'https://www.kayak.com.co/flight-routes/Bogota-El-Dorado-BOG/Tokio-TYO'],
  ['Aviacionline · Turkish Estambul–Bogotá–Panamá (marzo 2025)', 'https://aviacionline.com/mas-capacidad-y-eficiencia-llega-el-a350-900-a-la-ruta-estambul-bogota'],
];
