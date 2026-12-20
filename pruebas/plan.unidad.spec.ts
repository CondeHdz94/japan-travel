// Las cuentas de Plan (src/lib/plan.ts): funciones puras, sin servidor ni navegador.

import { expect, test } from '@playwright/test';
import { RESERVAS } from '../src/data/plan';
import { SEMILLAS } from '../src/data/lugares';
import { VENTANAS_VIAJE, ventanaDe } from '../src/data/ventanas';
import { contarVentanas, type Marca, type Persona } from '../src/lib/decisiones';
import {
  armarTramo,
  fechasVisa,
  festivosColombia,
  horaCali,
  mesesQueSirven,
  proponerTramos,
  sePuedeCerrar,
  sumarHabiles,
  sumarMeses,
  ventasDe,
} from '../src/lib/plan';

const grupo = (...nombres: string[]): Persona[] => nombres.map((nombre, i) => ({ id: i + 1, nombre }));
const [A, B, C] = grupo('Ana', 'Beto', 'Caro');
const m = (p: Persona, t: string, c: string, v = 1): Marca => ({ p: p.id, t, c, v });

test.describe('fechas', () => {
  test('festivos de Colombia 2027: los de octubre a diciembre coinciden con el calendario publicado', () => {
    const f = festivosColombia(2027);
    const finDeAnio = [...f.keys()].filter((d) => d >= '2027-10-01');
    expect(finDeAnio).toEqual(['2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25']);
    // Semana Santa 2027: la Pascua es el 28 de marzo
    expect(f.get('2027-03-25')).toBe('Jueves Santo');
    expect(f.get('2027-03-26')).toBe('Viernes Santo');
    expect(f.size).toBe(18);
  });

  test('meses y días hábiles', () => {
    expect(sumarMeses('2027-11-01', -3)).toBe('2027-08-01');
    expect(sumarMeses('2027-05-31', -3)).toBe('2027-02-28');
    // del viernes 5 de noviembre, dos hábiles atrás: jueves 4 y miércoles 3
    expect(sumarHabiles('2027-11-05', -2)).toBe('2027-11-03');
    // el lunes 15 de noviembre es festivo: un hábil después del viernes 12 es el martes 16
    expect(sumarHabiles('2027-11-12', 1)).toBe('2027-11-16');
  });

  test('la hora de Japón pasada a Cali: catorce horas antes, y puede caer el día anterior', () => {
    expect(horaCali('2027-10-10', '10:00')).toEqual({ dia: '2027-10-09', hora: '20:00' });
    expect(horaCali('2027-09-10', '14:00')).toEqual({ dia: '2027-09-10', hora: '00:00' });
    expect(horaCali('2027-10-01', '18:00')).toEqual({ dia: '2027-10-01', hora: '04:00' });
  });
});

test.describe('tramos', () => {
  test('un tramo cuenta sus días hábiles y los festivos de los dos países', () => {
    const t = armarTramo('2027-11-01');
    expect(t.hasta).toBe('2027-11-15');
    // 11 días entre semana, menos los festivos del 1 y el 15
    expect(t.habiles).toBe(9);
    expect(t.festivosCo.map((f) => f.dia)).toEqual(['2027-11-01', '2027-11-15']);
    expect(t.festivosJp.map((f) => f.jp)).toEqual(['文化の日']);
  });

  test('otoño en noviembre: tres tramos, todos dentro del mes, sin repetirse', () => {
    const { tramos, ajustado } = proponerTramos(ventanaDe('otono'), [11]);
    expect(ajustado).toBe(false);
    expect(tramos).toHaveLength(3);
    expect(tramos[0].desde).toBe('2027-11-01');
    expect(tramos.at(-1)!.hasta).toBe('2027-11-30');
    for (const t of tramos) {
      expect(t.desde >= '2027-11-01' && t.hasta <= '2027-11-30').toBe(true);
    }
    for (let i = 1; i < tramos.length; i++) {
      expect(tramos[i].desde > tramos[i - 1].desde).toBe(true);
    }
    expect(tramos[0].motivos).toContain('temprano');
    expect(tramos.at(-1)!.motivos).toContain('tarde');
  });

  test('si en los meses comunes no caben 15 días, se proponen en toda la ventana', () => {
    // otoño con solo diciembre: del 1 al 7 no caben 15 días
    const { tramos, ajustado } = proponerTramos(ventanaDe('otono'), [12]);
    expect(ajustado).toBe(true);
    expect(tramos.length).toBeGreaterThan(0);
    expect(tramos[0].desde).toBe('2027-10-20');
  });

  test('todas las ventanas tienen tramos de 15 días', () => {
    for (const v of VENTANAS_VIAJE) expect(proponerTramos(v, []).tramos.length, v.id).toBeGreaterThan(0);
  });

  test('los meses que le sirven a todos, o los que más marcaron', () => {
    const marcas = [m(A, 'mes', 'nov'), m(A, 'mes', 'oct'), m(B, 'mes', 'nov'), m(C, 'mes', 'nov'), m(C, 'mes', 'dic')];
    expect(mesesQueSirven([A, B, C], marcas)).toMatchObject({ meses: [11], todos: true });
    const sinComun = [m(A, 'mes', 'oct'), m(B, 'mes', 'nov'), m(C, 'mes', 'nov')];
    expect(mesesQueSirven([A, B, C], sinComun)).toMatchObject({ meses: [11], todos: false });
    expect(mesesQueSirven([A, B, C], []).meses).toEqual([]);
  });
});

test.describe('cerrar', () => {
  const ranking = (marcas: Marca[], ps = [A, B, C]) => contarVentanas(ps, marcas);

  test('se cierra cuando todos votaron la que va adelante y nadie dijo que no', () => {
    const todos = [m(A, 'ventana', 'otono', 2), m(B, 'ventana', 'otono', 2), m(C, 'ventana', 'otono', 1)];
    expect(sePuedeCerrar([A, B, C], ranking(todos))).toMatchObject({ puede: true, ventana: 'otono' });
  });

  test('no se cierra si falta alguien, si hay empate o si es temprano', () => {
    const falta = [m(A, 'ventana', 'otono', 2), m(B, 'ventana', 'otono', 2), m(C, 'ventana', 'verano', 1)];
    expect(sePuedeCerrar([A, B, C], ranking(falta))).toMatchObject({ puede: false, porque: 'faltan' });
    const empate = [m(A, 'ventana', 'otono', 2), m(A, 'ventana', 'verano', 2)];
    expect(sePuedeCerrar([A], ranking(empate, [A]))).toMatchObject({ puede: false, porque: 'empate' });
    expect(sePuedeCerrar([A, B, C], ranking([m(A, 'ventana', 'otono', 2)]))).toMatchObject({ puede: false, porque: 'temprano' });
  });
});

test.describe('calendario', () => {
  test('visa y tiquetes, contados desde la salida', () => {
    expect(fechasVisa('2027-11-01')).toEqual({
      // tres meses antes de llegar a Japón, que se cuenta dos días después de salir
      pedirDesde: '2027-08-03',
      // 13 hábiles antes del 1 de noviembre (sin contar el 18 de octubre, festivo)
      pedirHasta: '2027-10-12',
      // 13 hábiles de estudio desde el 3 de agosto (sin contar el 16, festivo de la Asunción)
      comprarDesde: '2027-08-23',
    });
  });

  test('las boletas: Ghibli sale el 10 del mes anterior a las 10 de Japón, que en Cali es el 9 por la noche', () => {
    const ghibli = RESERVAS.find((r) => r.lugar === 'museo-ghibli')!;
    expect(ventasDe(ghibli, { desde: '2027-11-01', hasta: '2027-11-15' })).toEqual([
      { para: 11, japon: { dia: '2027-10-10', hora: '10:00' }, cali: { dia: '2027-10-09', hora: '20:00' } },
    ]);
    // un viaje que cruza de mes necesita las boletas de los dos
    expect(ventasDe(ghibli, { desde: '2027-10-25', hasta: '2027-11-08' }).map((v) => v.para)).toEqual([10, 11]);
  });

  test('cada reserva es de un lugar del catálogo', () => {
    const ids = new Set(SEMILLAS.map((l) => l.id));
    for (const r of RESERVAS) expect(ids.has(r.lugar), r.lugar).toBe(true);
  });
});
