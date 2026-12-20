import type { APIRoute } from 'astro';
import { db, estado } from '../../lib/db';
import { planDelGrupo } from '../../lib/plan';
import { json, sesion } from '../../lib/sesion';

export const prerender = false;

/**
 * Cierra las fechas del viaje en uno de los tramos que propone Plan, o las reabre (`valor: null`).
 * Cerrar solo se puede cuando la ventana que va adelante la votaron todos y nadie dijo que no;
 * reabrir, siempre. Cualquiera del grupo puede hacer las dos cosas: queda quién fue.
 */
export const POST: APIRoute = async ({ request, cookies }) => {
  const yo = sesion(cookies);
  if (!yo) return json({ error: 'Entra primero con tu nombre.' }, 401);

  const body = await request.json().catch(() => null);
  const { tema, valor } = body ?? {};
  if (tema !== 'fechas') return json({ error: 'No hay nada que cerrar con ese nombre.' }, 400);

  const c = await db();
  if (valor === null) {
    await c.execute({ sql: 'DELETE FROM cierres WHERE tema = ?', args: [tema] });
    return json({ ok: true });
  }
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return json({ error: 'Fecha inválida.' }, 400);

  const { yo: persona, personas, marcas } = await estado(yo);
  if (!persona) return json({ error: 'Entra primero con tu nombre.' }, 401);
  const plan = planDelGrupo(personas, marcas);
  if (!plan.cerrar.puede)
    return json({ error: 'Todavía no se pueden cerrar: falta que todos voten la ventana que va adelante.' }, 409);
  if (!plan.tramos.some((t) => t.desde === valor))
    return json({ error: 'Esas fechas ya no están entre las propuestas. Recarga la página.' }, 409);

  await c.execute({
    sql: `INSERT INTO cierres (tema, valor, persona) VALUES (?, ?, ?)
          ON CONFLICT (tema) DO UPDATE SET valor = excluded.valor, persona = excluded.persona, cuando = CURRENT_TIMESTAMP`,
    args: [tema, valor, yo],
  });
  return json({ ok: true });
};
