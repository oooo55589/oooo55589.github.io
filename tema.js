// Pone el tema y el movimiento guardados antes de pintar, para que no haya destello. web.js usa ponerTema.
function ponerTema(tema) {
  if (tema !== 'claro' && tema !== 'oscuro') return;
  document.documentElement.dataset.tema = tema;
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = tema === 'oscuro' ? '#16204a' : '#7ccbff';
}

function ponerMovimiento(si) {
  const hoja = document.querySelector('#animacion');
  if (hoja) hoja.media = si ? 'all' : '(prefers-reduced-motion: no-preference)';
}

try { ponerTema(localStorage.getItem('tema')); ponerMovimiento(localStorage.getItem('animaciones') === 'si'); } catch { /* sin almacenamiento, manda el sistema */ }
