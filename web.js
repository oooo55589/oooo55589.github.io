'use strict';

const $ = (s) => document.querySelector(s);
const todos = (s) => [...document.querySelectorAll(s)];
function crear(etiqueta, texto, clase) {
  const el = document.createElement(etiqueta);
  if (texto) el.textContent = texto;
  if (clase) el.className = clase;
  return el;
}

/* Día y noche */
const raiz = document.documentElement;
const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');
const esNoche = () => (raiz.dataset.tema ?? (sistemaOscuro.matches ? 'oscuro' : 'claro')) === 'oscuro';
const rotular = () => { $('#luz span').textContent = esNoche() ? 'Hacer de día' : 'Hacer de noche'; };
let finCambio;
function cambiarTema() {
  const tema = esNoche() ? 'claro' : 'oscuro';
  raiz.classList.add('cambiando');
  clearTimeout(finCambio);
  finCambio = setTimeout(() => raiz.classList.remove('cambiando'), 900);
  ponerTema(tema);
  try { localStorage.setItem('tema', tema); } catch { /* sin almacenamiento, no se recuerda */ }
  rotular();
}
$('#luz').addEventListener('click', cambiarTema);
sistemaOscuro.addEventListener('change', rotular);
rotular();
$('#luz').hidden = false;

/* Normas del pueblo */
const calle = $('.calle');
const aviso = $('.aviso');
const sistemaQuieto = matchMedia('(prefers-reduced-motion: reduce)');
const animado = () => matchMedia($('#animacion').media).matches;
let finNorma;
let turno = 0;

function particulas(clase, cuantas) {
  if (!animado()) return;
  const lluvia = crear('div', '', 'lluvia');
  lluvia.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < cuantas; i++) {
    const p = crear('i', '', clase);
    // Repartidas por todo el ancho, con un poco de azar
    p.style.setProperty('--x', `${((i + Math.random() * .8) / cuantas) * 96}%`);
    p.style.setProperty('--retraso', `${Math.random() * 2.5}s`);
    p.style.setProperty('--giro', `${Math.random() * 60 - 30}deg`);
    lluvia.append(p);
  }
  calle.append(lluvia);
}

const NORMAS = [
  ['En este pueblo, los martes llueven croquetas.', () => particulas('croqueta', 24)],
  ['En este pueblo, la gravedad se paga cada mes. Hoy la han cortado.', () => calle.classList.add('sin-gravedad')],
  ['En este pueblo nieva hacia arriba.', () => particulas('copo', 40)],
  ['En este pueblo, el sol tiene interruptor.', cambiarTema],
];

function recoger() {
  clearTimeout(finNorma);
  calle.classList.remove('sin-gravedad');
  $('.lluvia')?.remove();
  aviso.textContent = '';
}

$('#norma').addEventListener('click', () => {
  recoger();
  void calle.offsetWidth; // para que la animación vuelva a empezar
  const [frase, cumplir] = NORMAS[turno++ % NORMAS.length];
  aviso.textContent = frase;
  cumplir();
  finNorma = setTimeout(recoger, 5000);
});
$('#norma').hidden = false;

/* Si el sistema pide menos movimiento, solo se anima cuando el visitante lo activa aquí */
function rotularMovimiento() {
  $('#mover').hidden = !sistemaQuieto.matches;
  $('#mover').textContent = animado() ? 'Parar animaciones' : 'Activar animaciones';
}
$('#mover').addEventListener('click', () => {
  const si = !animado();
  recoger();
  ponerMovimiento(si);
  try { localStorage.setItem('animaciones', si ? 'si' : 'no'); } catch { /* sin almacenamiento, no se recuerda */ }
  rotularMovimiento();
});
sistemaQuieto.addEventListener('change', rotularMovimiento);
rotularMovimiento();

/* Herramientas: buscador */
const llano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const buscar = $('#buscar');
const tipo = $('#tipo');
const herramientas = todos('.mod').map((li) => ({
  li,
  texto: llano([...li.querySelectorAll('h4, .autor, .que, dd')].map((e) => e.textContent).join('\n')),
}));

function filtrar() {
  const buscado = llano(buscar.value.trim());
  const voto = $('input[name="filtro"]:checked').id.slice(4);
  let visibles = 0;
  for (const { li, texto } of herramientas) {
    li.hidden = !texto.includes(buscado) || (tipo.value !== '' && li.dataset.tipo !== tipo.value) || (voto !== 'todo' && !li.classList.contains(voto));
    if (!li.hidden) visibles++;
  }
  for (const grupo of todos('.grupo')) {
    grupo.hidden = !grupo.querySelector('.mod:not([hidden])');
  }
  $('#recuento').textContent = `${visibles} de ${herramientas.length} ${herramientas.length === 1 ? 'herramienta' : 'herramientas'}`;
  $('.nada').hidden = visibles > 0;
}

buscar.addEventListener('input', filtrar);
tipo.addEventListener('change', filtrar);
for (const radio of todos('input[name="filtro"]')) radio.addEventListener('change', filtrar);
addEventListener('pageshow', filtrar); // el navegador puede recuperar lo que había escrito
$('#quitar').addEventListener('click', () => {
  buscar.value = '';
  tipo.value = '';
  $('#ver-todo').checked = true;
  filtrar();
  buscar.focus();
});
filtrar();
$('.buscador').hidden = false;

/* Herramientas: comparar */
const MAXIMO = 3;
const barra = $('.barra');
const dialogo = $('#dialogo');
let elegidas = [];
const nombre = (li) => li.querySelector('h4').textContent;

const casillas = herramientas.map(({ li }) => {
  const etiqueta = crear('label', '', 'comparar');
  const casilla = crear('input');
  casilla.type = 'checkbox';
  casilla.autocomplete = 'off';
  casilla.setAttribute('aria-label', `Comparar ${nombre(li)}`);
  casilla.addEventListener('change', () => {
    elegidas = casilla.checked ? [...elegidas, casilla] : elegidas.filter((c) => c !== casilla);
    pintarBarra();
  });
  etiqueta.append(casilla, 'Comparar');
  li.querySelector('.ficha').append(etiqueta);
  return casilla;
});

function pintarBarra() {
  for (const c of casillas) c.disabled = !c.checked && elegidas.length >= MAXIMO;
  barra.hidden = !elegidas.length;
  $('#elegidas').textContent = elegidas.map((c) => nombre(c.closest('.mod'))).join(', ');
  $('#comparar').disabled = elegidas.length < 2;
}

// Deja sitio para que la barra no tape ni el pie ni lo que tiene el foco
new ResizeObserver(() => {
  const hueco = barra.hidden ? '' : `${barra.offsetHeight + 8}px`;
  raiz.style.scrollPaddingBottom = hueco;
  document.body.style.paddingBottom = hueco;
}).observe(barra);

document.addEventListener('focusin', (e) => {
  if (!barra.hidden && !barra.contains(e.target) && !dialogo.contains(e.target)
    && e.target.getBoundingClientRect().bottom > barra.getBoundingClientRect().top) {
    e.target.scrollIntoView({ block: 'nearest' });
  }
});

$('#vaciar').addEventListener('click', () => {
  const primera = elegidas[0];
  for (const c of elegidas) c.checked = false;
  elegidas = [];
  pintarBarra();
  (primera.closest('[hidden]') || !primera.offsetParent ? buscar : primera).focus();
});

const FILAS = [
  ['Tipo', (li) => li.dataset.tipo],
  ['Recomendación', (li) => li.querySelector('.cartel').textContent],
  ['Qué hace', (li) => li.querySelector('.que').textContent],
  ...['Por qué', 'Para quién', 'La pega'].map((titulo, i) => [titulo, (li) => li.querySelectorAll('dd')[i].textContent]),
];

function celda(etiqueta, texto, alcance) {
  const el = crear(etiqueta, texto);
  if (alcance) el.scope = alcance;
  return el;
}

$('#comparar').addEventListener('click', () => {
  const lis = elegidas.map((c) => c.closest('.mod'));
  const tabla = crear('table');
  const cabeza = tabla.createTHead().insertRow();
  cabeza.append(crear('td'), ...lis.map((li) => celda('th', nombre(li), 'col')));
  const cuerpo = tabla.createTBody();
  for (const [titulo, valor] of FILAS) {
    cuerpo.insertRow().append(celda('th', titulo, 'row'), ...lis.map((li) => celda('td', valor(li))));
  }
  $('.desliza').replaceChildren(tabla);
  dialogo.showModal();
});
$('#cerrar').addEventListener('click', () => dialogo.close());
dialogo.addEventListener('close', () => $('#comparar').focus());
