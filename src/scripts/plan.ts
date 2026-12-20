// Plan en el navegador: cerrar y reabrir las fechas. La página se arma en el servidor, así que
// después de cada cambio se vuelve a cargar. Al entrar o salir también.

async function enviar(valor: string | null, boton: HTMLButtonElement) {
  const error = boton.closest('.cuerpo')?.querySelector<HTMLElement>('[data-error]');
  boton.disabled = true;
  try {
    const r = await fetch('/api/cerrar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tema: 'fechas', valor }),
    });
    if (r.ok) return location.reload();
    const { error: texto } = await r.json().catch(() => ({ error: '' }));
    if (error) {
      error.textContent = texto || 'No se pudo. Intenta otra vez.';
      error.hidden = false;
    }
  } catch {
    if (error) {
      error.textContent = 'Sin conexión: no se pudo guardar.';
      error.hidden = false;
    }
  }
  boton.disabled = false;
}

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-cerrar-fechas], [data-reabrir-fechas]');
  if (!b) return;
  enviar(b.dataset.cerrarFechas ?? null, b);
});

document.addEventListener('grupo:sesion', () => location.reload());

