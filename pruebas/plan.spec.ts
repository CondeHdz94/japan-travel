// Plan en el navegador: privacidad, los tramos con los votos del grupo, cerrar y reabrir las
// fechas, el calendario hacia atrás y las boletas de lo que alguien selló. Las cuentas en sí se
// prueban en plan.unidad.spec.ts; la API de cerrar, en api.spec.ts.

import { abrir, desborde, entrarEn, expect, test, type Viajero } from './ayudas';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('intro', '1'));
});

/** El grupo de hoy: todos le dan 好 a Otoño y pueden en noviembre. */
async function todosEnOtono(vs: Viajero[]) {
  for (const v of vs) {
    await v.marcar('ventana', 'otono', 2);
    await v.marcar('mes', 'nov', 1);
  }
}

test('sin sesión no se ve nada del grupo, solo cómo se arma', async ({ page, grupo }) => {
  const ana = await grupo.entrar('Ana');
  await todosEnOtono([ana]);
  await abrir(page, '/plan', 'no');
  await expect(page.locator('.sin-sesion')).toBeVisible();
  await expect(page.locator('.acta, .tramos, .linea')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText('Ana');
  await expect(page.getByRole('heading', { name: 'Cómo se arma' })).toBeVisible();
});

test('sin ventana clara, las fechas dicen qué falta y no hay calendario', async ({ page, grupo }) => {
  await grupo.entrar('Ana');
  await grupo.entrar('Beto');
  await entrarEn(page, 'Caro');
  await abrir(page, '/plan', 'si');
  await expect(page.locator('#fechas-t')).toHaveText('Todavía no hay fechas');
  await expect(page.locator('.tramo')).toHaveCount(0);
  await expect(page.locator('.linea')).toHaveCount(0);
  // los vuelos no dependen de los votos: siempre están; sin Estados Unidos, con Canadá
  await expect(page.locator('.ruta')).toHaveCount(4);
  await expect(page.locator('.fuera s')).toHaveText(['Estados Unidos']);
  await expect(page.locator('.ruta[data-ruta=canada]')).toContainText('Pide visa de tránsito');
});

test('con todos en otoño y noviembre: tres tramos en noviembre que se pueden cerrar', async ({ page, grupo }) => {
  const [a, b] = await Promise.all(['Ana', 'Beto'].map((n) => grupo.entrar(n)));
  await entrarEn(page, 'Caro');
  const caro = await grupo.entrar('Caro');
  await todosEnOtono([a, b, caro]);

  await abrir(page, '/plan', 'si');
  await expect(page.locator('#fechas-t')).toHaveText('15 días en noviembre');
  const tramos = page.locator('.tramos .tramo');
  await expect(tramos).toHaveCount(3);
  await expect(tramos.first().locator('.rango')).toHaveText('1 – 15 nov');
  await expect(tramos.last().locator('.rango')).toHaveText('16 – 30 nov');
  await expect(tramos.first()).toContainText('9 días hábiles de vacaciones');
  // cada tramo busca vuelos de sus fechas
  await expect(tramos.first().locator('.pie a')).toHaveAttribute('href', /CLO-TYO\/2027-11-01\/2027-11-15/);
  await expect(page.locator('[data-cerrar-fechas]')).toHaveCount(3);
  expect(await desborde(page)).toBeLessThanOrEqual(0);

  // el calendario se cuenta desde la salida más temprana
  await expect(page.locator('[data-paso="visa-desde"] .cuando b')).toHaveText('3 ago');
  await expect(page.locator('[data-paso="pasaporte"]')).toHaveClass(/proximo/);

  // cerrar: queda una sola tarjeta, con quién cerró, y todo se cuenta desde ahí
  await page.locator('[data-cerrar-fechas="2027-11-16"]').click();
  await expect(page.locator('.tramo.cerrado')).toBeVisible();
  await expect(page.locator('.tramo.cerrado .rango')).toContainText('16 – 30 nov');
  await expect(page.locator('.tramo.cerrado .motivo')).toContainText('Cerradas por ti');
  await expect(page.locator('.acta > div').first()).toContainText('cerradas');
  // sale el 16 nov, llega el 18: tres meses antes
  await expect(page.locator('[data-paso="visa-desde"] .cuando b')).toHaveText('18 ago');

  // y cualquiera la reabre
  await page.locator('[data-reabrir-fechas]').click();
  await expect(page.locator('.tramos .tramo')).toHaveCount(3);
});

test('si a alguien le falta votar la ventana, no se puede cerrar y dice quién falta', async ({ page, grupo }) => {
  const [a, b] = await Promise.all(['Ana', 'Beto'].map((n) => grupo.entrar(n)));
  await entrarEn(page, 'Caro');
  await todosEnOtono([a, b]);
  await abrir(page, '/plan', 'si');
  await expect(page.locator('.tramos .tramo').first()).toBeVisible();
  await expect(page.locator('[data-cerrar-fechas]')).toHaveCount(0);
  await expect(page.locator('section[aria-labelledby="fechas-t"] .nota').first()).toContainText('Para cerrar fechas falta tu voto en Otoño.');
});

test('las boletas que se agotan salen solo para lo que alguien selló, con su sello', async ({ page, grupo }) => {
  const ana = await grupo.entrar('Ana');
  await entrarEn(page, 'Beto');
  const beto = await grupo.entrar('Beto');
  await todosEnOtono([ana, beto]);
  await ana.marcar('lugar', 'museo-ghibli', 1);

  await abrir(page, '/plan', 'si');
  const ghibli = page.locator('[data-paso="boletas-museo-ghibli-11"]');
  await expect(ghibli).toBeVisible();
  await expect(ghibli.locator('.cuando b')).toHaveText('9 oct');
  await expect(ghibli).toContainText('8 p. m. hora de Cali');
  await expect(ghibli.locator('.quieren .sello-p')).toHaveCount(1);
  await expect(page.locator('[data-paso^="boletas-ghibli-park"]')).toHaveCount(0);
  await expect(page.locator('section[aria-labelledby="orden-t"]')).toContainText('Ghibli Park y Pokémon Cafe también tienen boletas');
});

test('marcar Canadá suma la visa canadiense al orden, en vivo y sin mover las rutas', async ({ page, grupo }) => {
  const ana = await grupo.entrar('Ana');
  await entrarEn(page, 'Beto');
  const beto = await grupo.entrar('Beto');
  await todosEnOtono([ana, beto]);

  await abrir(page, '/plan', 'si');
  const canada = page.locator('.ruta[data-ruta=canada]');
  const paso = page.locator('[data-paso="visa-canada"]');
  // los sellos de todos ya tienen su puesto (en tenue): nadie marcó, el paso no se ve
  await expect(canada.locator('.sirve .sello-p.fantasma')).toHaveCount(2);
  await expect(paso).toBeHidden();
  await expect(page.locator('[data-paso="tiquetes"]')).toContainText('y la canadiense, si se va por Canadá');

  const antes = await canada.boundingBox();
  await canada.getByRole('button', { name: 'Me sirve' }).click();
  await expect(canada.getByRole('button', { name: 'Me sirve' })).toHaveAttribute('aria-pressed', 'true');
  await expect(paso).toBeVisible();
  await expect(paso.locator('.cuando b')).toHaveText('3 ago');
  // solo mi sello (el de Ana no: ella no va por Canadá), en tenue porque todavía no la tengo
  await expect(paso.locator('.quieren .sello-p:visible')).toHaveCount(1);
  await expect(paso.locator('.quieren .sello-p.fantasma:visible')).toHaveCount(1);
  expect((await canada.boundingBox())!.height).toBe(antes!.height);
  expect(await desborde(page)).toBeLessThanOrEqual(0);

  // «Ya la tengo»: mi sello se llena
  await paso.getByRole('button', { name: 'Ya la tengo' }).click();
  await expect(paso.locator('.quieren .sello-p:not(.fantasma):visible')).toHaveCount(1);
  await expect(paso.locator('.quieren .sello-p.fantasma:visible')).toHaveCount(0);

  // al recargar sigue ahí, y al quitarla se va
  await page.reload();
  await expect(paso).toBeVisible();
  await canada.getByRole('button', { name: 'Me sirve' }).click();
  await expect(paso).toBeHidden();
});

test('en la visa y los tiquetes se ve quién ya los tiene; los que faltan no salen antes de tiempo', async ({ page, grupo }) => {
  const ana = await grupo.entrar('Ana');
  await entrarEn(page, 'Beto');
  const beto = await grupo.entrar('Beto');
  await todosEnOtono([ana, beto]);
  await ana.marcar('papel', 'visa', 1);

  await abrir(page, '/plan', 'si');
  const visa = page.locator('[data-paso="visa-desde"]');
  await expect(visa.locator('.sello-p:not(.fantasma)')).toHaveCount(1);
  // la visa se pide desde agosto de 2027: a Beto todavía no le falta
  await expect(visa.locator('.sello-p.fantasma')).toHaveCount(0);
  await expect(page.locator('[data-paso="tiquetes"] .sello-p')).toHaveCount(0);

  // con los dos, el paso queda hecho
  await beto.marcar('papel', 'visa', 1);
  await page.reload();
  await expect(visa).toHaveClass(/hecho/);
});

test('en Requisitos la visa canadiense la ven todos, pero solo la marca quien va por Canadá', async ({ page, grupo }) => {
  const ana = await grupo.entrar('Ana');
  await entrarEn(page, 'Beto');
  await ana.marcar('ruta', 'canada', 1);

  await abrir(page, '/requisitos', 'si');
  const item = page.locator('[data-marca="papel:visa-canada"]');
  // Beto no va por Canadá: ve a Ana (le falta, en tenue) y el aviso, no el botón
  await expect(item.locator('.sello-p:visible')).toHaveCount(1);
  await expect(item.locator('.sello-p.fantasma')).toHaveCount(1);
  await expect(item.getByRole('button', { name: 'Ya la tengo' })).toBeHidden();
  await expect(item.getByRole('link', { name: /Vas por Canadá/ })).toBeVisible();
  const alto = (await item.boundingBox())!.height;

  // Ana ya la tiene: su sello se llena, y nada se mueve
  await ana.marcar('papel', 'visa-canada', 1);
  await page.reload();
  await expect(item.locator('.sello-p:not(.fantasma)')).toHaveCount(1);
  expect((await item.boundingBox())!.height).toBe(alto);

  // Beto marca Canadá en Plan: ahora le sale el botón en Requisitos, y su sello en tenue
  await abrir(page, '/plan', 'si');
  await page.locator('.ruta[data-ruta=canada]').getByRole('button', { name: 'Me sirve' }).click();
  await expect(page.locator('.ruta[data-ruta=canada] [data-poner]')).toHaveAttribute('aria-pressed', 'true');
  await abrir(page, '/requisitos', 'si');
  await expect(item.getByRole('button', { name: 'Ya la tengo' })).toBeVisible();
  await expect(item.locator('.sello-p')).toHaveCount(2);
  expect((await item.boundingBox())!.height).toBe(alto);
  expect(await desborde(page)).toBeLessThanOrEqual(0);
});
