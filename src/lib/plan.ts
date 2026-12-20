// Las cuentas de Plan, sin base de datos ni DOM: qué tramos de 15 días caben en la ventana que va
// ganando, cuántos días de vacaciones gasta cada uno, cuándo hay que hacer cada cosa y cuándo
// salen las boletas que se agotan. Las fechas son textos «AAAA-MM-DD» y se cuentan en UTC, para
// que la zona horaria del servidor no corra ningún día.

import { DIAS_VIAJE, FESTIVOS_JAPON, type Reserva } from '../data/plan';
import { ventanaDe } from '../data/ventanas';
import { contarVentanas, lider, quorum, temprano, type ConteoVentana, type Marca, type Persona } from './decisiones';

export type Dia = string;

const fecha = (d: Dia) => new Date(`${d}T00:00:00Z`);
const texto = (t: Date): Dia => t.toISOString().slice(0, 10);
export const sumarDias = (d: Dia, n: number): Dia => texto(new Date(fecha(d).getTime() + n * 86_400_000));
/** 0 = domingo … 6 = sábado. */
export const diaSemana = (d: Dia) => fecha(d).getUTCDay();
export const mesDe = (d: Dia) => Number(d.slice(5, 7));
export const diasEntre = (a: Dia, b: Dia) => Math.round((fecha(b).getTime() - fecha(a).getTime()) / 86_400_000);

/** El mismo día, `n` meses antes o después (el 31 cae al último día del mes si no existe). */
export function sumarMeses(d: Dia, n: number): Dia {
  const t = fecha(d);
  const dia = t.getUTCDate();
  const destino = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + n, 1));
  const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate();
  destino.setUTCDate(Math.min(dia, ultimo));
  return texto(destino);
}

// ───── festivos de Colombia (Ley 51 de 1983, la «Ley Emiliani») ─────

/** Domingo de Pascua (algoritmo gregoriano anónimo). */
function pascua(anio: number): Dia {
  const a = anio % 19;
  const b = Math.floor(anio / 100);
  const c = anio % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

/** El lunes siguiente, si no cae en lunes. */
const alLunes = (d: Dia) => sumarDias(d, (8 - diaSemana(d)) % 7);

const cache = new Map<number, Map<Dia, string>>();

/** Los festivos de Colombia de un año: día → nombre. */
export function festivosColombia(anio: number): Map<Dia, string> {
  const ya = cache.get(anio);
  if (ya) return ya;
  const f = (mmdd: string) => `${anio}-${mmdd}`;
  const p = pascua(anio);
  const lista: [Dia, string][] = [
    [f('01-01'), 'Año Nuevo'],
    [alLunes(f('01-06')), 'Reyes Magos'],
    [alLunes(f('03-19')), 'San José'],
    [sumarDias(p, -3), 'Jueves Santo'],
    [sumarDias(p, -2), 'Viernes Santo'],
    [f('05-01'), 'Día del Trabajo'],
    [sumarDias(p, 43), 'Ascensión'],
    [sumarDias(p, 64), 'Corpus Christi'],
    [sumarDias(p, 71), 'Sagrado Corazón'],
    [alLunes(f('06-29')), 'San Pedro y San Pablo'],
    [f('07-20'), 'Independencia'],
    [f('08-07'), 'Batalla de Boyacá'],
    [alLunes(f('08-15')), 'Asunción'],
    [alLunes(f('10-12')), 'Día de la Raza'],
    [alLunes(f('11-01')), 'Todos los Santos'],
    [alLunes(f('11-11')), 'Independencia de Cartagena'],
    [f('12-08'), 'Inmaculada Concepción'],
    [f('12-25'), 'Navidad'],
  ];
  const m = new Map(lista.sort(([a], [b]) => a.localeCompare(b)));
  cache.set(anio, m);
  return m;
}

export const festivoColombia = (d: Dia) => festivosColombia(Number(d.slice(0, 4))).get(d);
/** Día hábil en Colombia: de lunes a viernes y no festivo. */
export const habil = (d: Dia) => diaSemana(d) % 6 !== 0 && !festivoColombia(d);

/** `n` días hábiles antes (negativo) o después de `d`. */
export function sumarHabiles(d: Dia, n: number): Dia {
  const paso = n < 0 ? -1 : 1;
  let x = d;
  for (let k = 0; k < Math.abs(n); ) {
    x = sumarDias(x, paso);
    if (habil(x)) k++;
  }
  return x;
}

// ───── los meses que le sirven al grupo ─────

/**
 * Los meses en que pueden todos los que marcaron meses. Si no hay ninguno en común, los que más
 * marcaron (y `todos` es falso). Sin nadie que haya marcado, la lista va vacía: no filtra nada.
 */
export function mesesQueSirven(personas: Persona[], marcas: Marca[]) {
  const ids = new Set(personas.map((p) => p.id));
  const porMes = new Map<number, Set<number>>();
  for (const m of marcas)
    if (m.t === 'mes' && m.v === 1 && ids.has(m.p)) {
      const n = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'].indexOf(m.c) + 1;
      if (n > 0) porMes.set(n, (porMes.get(n) ?? new Set()).add(m.p));
    }
  const marcaron = personas.filter((p) => [...porMes.values()].some((s) => s.has(p.id)));
  const tope = Math.max(0, ...[...porMes.values()].map((s) => s.size));
  const meses = tope ? [...porMes].filter(([, s]) => s.size === tope).map(([n]) => n).sort((a, b) => a - b) : [];
  return { meses, todos: tope > 0 && tope === marcaron.length, marcaron };
}

// ───── los tramos de viaje ─────

export interface Tramo {
  /** Sale de Cali. */
  desde: Dia;
  /** Vuelve a Cali. */
  hasta: Dia;
  /** Días hábiles en Colombia que se van en el viaje: los de vacaciones que se piden. */
  habiles: number;
  festivosCo: { dia: Dia; nombre: string }[];
  festivosJp: { dia: Dia; nombre: string; jp: string }[];
  /** Por qué se propone: el primero que cabe, el último o el que menos vacaciones gasta. */
  motivos: ('temprano' | 'menos' | 'medio' | 'tarde')[];
}

export function armarTramo(desde: Dia, dias = DIAS_VIAJE): Omit<Tramo, 'motivos'> {
  const hasta = sumarDias(desde, dias - 1);
  const festivosCo: Tramo['festivosCo'] = [];
  const festivosJp: Tramo['festivosJp'] = [];
  let habiles = 0;
  for (let k = 0; k < dias; k++) {
    const d = sumarDias(desde, k);
    if (habil(d)) habiles++;
    const co = festivoColombia(d);
    if (co) festivosCo.push({ dia: d, nombre: co });
    const jp = FESTIVOS_JAPON[d];
    if (jp) festivosJp.push({ dia: d, ...jp });
  }
  return { desde, hasta, habiles, festivosCo, festivosJp };
}

/**
 * Hasta tres tramos de `dias` días dentro de la ventana, en los meses que le sirven al grupo:
 * el primero que cabe, el último y el que menos días hábiles gasta (si empatan, el más centrado).
 * Dos que salen con menos de cinco días de diferencia son el mismo: se juntan sus motivos.
 * Si en esos meses no caben `dias` seguidos, se proponen en toda la ventana (`ajustado`).
 */
export function proponerTramos(ventana: { desde: Dia; hasta: Dia }, meses: number[], dias = DIAS_VIAJE) {
  const salidas = (filtro: number[]) => {
    const xs: Dia[] = [];
    const sirve = (d: Dia) => !filtro.length || filtro.includes(mesDe(d));
    for (let d = ventana.desde; diasEntre(d, ventana.hasta) >= dias - 1; d = sumarDias(d, 1)) {
      let ok = true;
      for (let k = 0; k < dias && ok; k++) ok = sirve(sumarDias(d, k));
      if (ok) xs.push(d);
    }
    return xs;
  };
  let posibles = salidas(meses);
  const ajustado = !posibles.length && meses.length > 0;
  if (ajustado) posibles = salidas([]);
  if (!posibles.length) return { tramos: [] as Tramo[], ajustado };

  const armados = posibles.map((d) => armarTramo(d, dias));
  const menosHabiles = Math.min(...armados.map((t) => t.habiles));
  const centro = (posibles.length - 1) / 2;
  const menos = armados
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.habiles === menosHabiles)
    .sort((a, b) => Math.abs(a.i - centro) - Math.abs(b.i - centro) || a.i - b.i)[0].t;

  const elegidos: Tramo[] = [];
  const sumar = (t: Omit<Tramo, 'motivos'>, motivo: Tramo['motivos'][number]) => {
    const cerca = elegidos.find((e) => Math.abs(diasEntre(e.desde, t.desde)) < 5);
    if (cerca) cerca.motivos.push(motivo);
    else elegidos.push({ ...t, motivos: [motivo] });
  };
  sumar(menos, 'menos');
  sumar(armados[0], 'temprano');
  sumar(armados.at(-1)!, 'tarde');
  // «el que menos gasta» solo dice algo si de verdad gasta menos que los otros propuestos
  const unico = elegidos.filter((t) => t.habiles === menosHabiles).length === 1;
  // si empata con otro, el del centro queda como «el del medio»
  if (!unico)
    for (const t of elegidos) {
      const otros = t.motivos.filter((m) => m !== 'menos');
      t.motivos = otros.length || !t.motivos.includes('menos') ? otros : ['medio'];
    }
  return { tramos: elegidos.sort((a, b) => a.desde.localeCompare(b.desde)), ajustado };
}

// ───── cerrar las fechas ─────

/**
 * Las fechas se pueden cerrar cuando la ventana que va adelante la votaron todos, nadie dijo
 * «No puedo» y no está empatada. Si no, `porque` dice qué falta.
 */
export function sePuedeCerrar(personas: Persona[], ranking: ConteoVentana[]) {
  const votaron = personas.filter((p) => ranking.some((v) => !v.faltan.includes(p))).length;
  const { primera, empatadas } = lider(ranking);
  if (!personas.length || temprano(votaron, personas.length)) return { puede: false, porque: 'temprano' as const };
  if (empatadas.length) return { puede: false, porque: 'empate' as const };
  if (!primera) return { puede: false, porque: 'ninguna' as const };
  if (primera.faltan.length) return { puede: false, porque: 'faltan' as const, faltan: primera.faltan };
  return { puede: true, porque: null, ventana: primera.id };
}

// ───── el calendario hacia atrás ─────

/** Una hora de Japón (UTC+9) pasada a la de Cali (UTC−5): catorce horas antes. */
export function horaCali(dia: Dia, hora: string): { dia: Dia; hora: string } {
  const [h, m] = hora.split(':').map(Number);
  let hh = h - 14;
  let d = dia;
  if (hh < 0) {
    hh += 24;
    d = sumarDias(dia, -1);
  }
  return { dia: d, hora: `${String(hh).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
}

/** Cuándo salen las boletas de un lugar para los meses que toca el viaje, en hora de Cali. */
export function ventasDe(r: Reserva, tramo: { desde: Dia; hasta: Dia }) {
  const meses = [...new Set([tramo.desde.slice(0, 7), tramo.hasta.slice(0, 7)])];
  return meses.map((mm) => {
    const venta = sumarMeses(`${mm}-01`, -r.mesesAntes);
    const diaJapon = `${venta.slice(0, 7)}-${String(r.dia).padStart(2, '0')}`;
    return { para: Number(mm.slice(5, 7)), japon: { dia: diaJapon, hora: r.hora }, cali: horaCali(diaJapon, r.hora) };
  });
}

/**
 * Las fechas de la visa y los tiquetes, contadas desde la salida. Reglas de la Embajada del Japón
 * (itpr_es/preguntasvisas.html, actualizada el 26 mar 2026 y leída el 20 dic 2026): se pide desde tres meses
 * antes de llegar y hasta 13 días hábiles antes de salir; el estudio toma 13 días hábiles.
 */
export function fechasVisa(salida: Dia) {
  // los tres meses se cuentan desde la llegada a Japón, no desde la salida: el vuelo y las 14 horas
  // de diferencia hacen que se llegue uno o dos días después. Se cuentan dos, para nunca pedirla antes de tiempo
  const pedirDesde = sumarMeses(sumarDias(salida, 2), -3);
  return {
    pedirDesde,
    pedirHasta: sumarHabiles(salida, -13),
    // el estudio toma 13 días hábiles (antes eran 10): los tiquetes se compran con la visa aprobada
    comprarDesde: sumarHabiles(pedirDesde, 13),
  };
}

// ───── todo junto ─────

/**
 * Lo que Plan arma con los votos: la ventana que va adelante (si ya hay una clara), los meses que
 * sirven, los tramos propuestos y si las fechas se pueden cerrar. Lo usan la página y la API.
 */
export function planDelGrupo(personas: Persona[], marcas: Marca[]) {
  const ranking = contarVentanas(personas, marcas);
  const { primera, empatadas } = lider(ranking);
  const votaron = quorum(personas, marcas, 'ventana').votaron.length;
  const esTemprano = temprano(votaron, personas.length);
  const ventana = !esTemprano && !empatadas.length && primera ? ventanaDe(primera.id) : null;
  const meses = mesesQueSirven(personas, marcas);
  const propuesta = ventana ? proponerTramos(ventana, meses.meses) : { tramos: [] as Tramo[], ajustado: false };
  return { ranking, primera, empatadas, esTemprano, votaron, ventana, meses, ...propuesta, cerrar: sePuedeCerrar(personas, ranking) };
}
