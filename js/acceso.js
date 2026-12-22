/* ==========================================================================
   ORION · Acceso
   1 Propuestas de entrada (corporativa, modular, recorrido)
   2 Inicio de sesión con usuario y contraseña, y sus validaciones
   En la maqueta todos los usuarios usan la contraseña CLAVE_DEMO.
   ========================================================================== */
'use strict';

const CLAVE_DEMO = 'Orion2026';
const INTENTOS_MAX = 3;          // después se bloquea el acceso un momento
const BLOQUEO_SEG = 30;          // en producción serían minutos; aquí, segundos para no frenar la demo
const usuarioDe = u => llano(USUARIOS[u].nombre).replace(' ', '.');

/* ---------- 1. Propuestas de entrada ---------- */
const INTROS = ['corporativa', 'modular', 'recorrido'];
function elegirIntro(k) {
  if (!INTROS.includes(k)) k = INTROS[0];
  const acceso = $('#acceso');
  acceso.dataset.intro = k;
  $$('.intro__elegir [data-intro]').forEach(b => b.setAttribute('aria-pressed', b.dataset.intro === k));
  $$('.intro').forEach(a => a.hidden = !a.classList.contains('intro--' + k));
  try { localStorage.setItem('orion-intro', k); } catch { /* sin almacenamiento */ }
}
$('.intro__elegir').addEventListener('click', e => { const b = e.target.closest('[data-intro]'); if (b) elegirIntro(b.dataset.intro); });
elegirIntro(new URLSearchParams(location.search).get('intro') || (() => { try { return localStorage.getItem('orion-intro'); } catch { return null; } })());

/* ---------- 2. Inicio de sesión ---------- */
const acceso = { intentos: 0, hasta: 0, reloj: 0 };

/** Usuarios de la demostración: un clic llena el formulario. */
$('#acc-demo').innerHTML = Object.keys(USUARIOS).filter(u => ['psalazar', 'emoreno', 'mcastro', 'lgomez', 'jrios'].includes(u))
  .map(u => `<li><button type="button" class="enlace" data-demo="${u}">${usuarioDe(u)}</button><span>${USUARIOS[u].rol}</span></li>`).join('');
$('#acc-demo').addEventListener('click', e => {
  const b = e.target.closest('[data-demo]'); if (!b) return;
  $('#acc-usuario').value = usuarioDe(b.dataset.demo); $('#acc-clave').value = CLAVE_DEMO;
  limpiarErrores(); $('#acc-entrar').focus();
});

function errorCampo(id, txt) {
  const c = $('#' + id), e = $(`#${id}-e`);
  e.hidden = !txt; e.innerHTML = txt ? `${ico('critica')}${esc(txt)}` : '';
  if (txt) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
}
function limpiarErrores() { errorCampo('acc-usuario', ''); errorCampo('acc-clave', ''); $('#acc-resumen').hidden = true; }
function resumen(txt) { const r = $('#acc-resumen'); r.hidden = false; r.className = 'mensaje mensaje--error'; r.innerHTML = `${ico('critica')}<div><strong>No pudimos iniciar sesión</strong><p>${esc(txt)}</p></div>`; r.focus(); }

/** Validaciones: primero el formato de cada campo; después, las credenciales sin decir cuál falló. */
function iniciarSesion(e) {
  e.preventDefault();
  if (Date.now() < acceso.hasta) return;
  limpiarErrores();
  const usuario = $('#acc-usuario').value.trim().toLowerCase(), clave = $('#acc-clave').value;
  let primero = '';
  if (!usuario) { errorCampo('acc-usuario', 'Escriba su usuario.'); primero ||= 'acc-usuario'; }
  else if (!/^[a-z]+\.[a-z]+$/.test(usuario)) { errorCampo('acc-usuario', 'Use el formato nombre.apellido, sin espacios ni tildes.'); primero ||= 'acc-usuario'; }
  if (!clave) { errorCampo('acc-clave', 'Escriba su contraseña.'); primero ||= 'acc-clave'; }
  else if (clave.length < 8) { errorCampo('acc-clave', 'La contraseña tiene al menos 8 caracteres.'); primero ||= 'acc-clave'; }
  if (primero) return $('#' + primero).focus();

  const u = Object.keys(USUARIOS).find(k => usuarioDe(k) === usuario);
  if (!u || clave !== CLAVE_DEMO) {
    acceso.intentos++;
    const quedan = INTENTOS_MAX - acceso.intentos;
    if (quedan > 0) return resumen(`Usuario o contraseña incorrectos. ${quedan === 1 ? 'Le queda 1 intento' : `Le quedan ${quedan} intentos`} antes de bloquear el acceso.`);
    return bloquear();
  }
  acceso.intentos = 0; $('#acc-clave').value = '';
  iniciar(u);
}
/** Tras varios intentos fallidos el botón se desactiva y muestra la cuenta regresiva. */
function bloquear() {
  acceso.hasta = Date.now() + BLOQUEO_SEG * 1000; acceso.intentos = 0;
  const b = $('#acc-entrar'); b.disabled = true;
  resumen(`Por seguridad bloqueamos el acceso durante ${BLOQUEO_SEG} segundos. Si no recuerda su contraseña, use "¿Olvidó su contraseña?".`);
  clearInterval(acceso.reloj);
  const pinta = () => {
    const s = Math.ceil((acceso.hasta - Date.now()) / 1000);
    if (s <= 0) { clearInterval(acceso.reloj); b.disabled = false; b.innerHTML = `Iniciar sesión ${ico('flecha')}`; $('#acc-resumen').hidden = true; return; }
    b.textContent = `Intente de nuevo en ${s} s`;
  };
  pinta(); acceso.reloj = setInterval(pinta, 1000);
}
$('#form-acceso').addEventListener("submit", iniciarSesion);

/* Ver u ocultar la contraseña, y aviso de mayúsculas activadas */
$('#acc-ver').addEventListener('click', () => {
  const c = $('#acc-clave'), ver = c.type === 'password', b = $('#acc-ver');
  c.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', ver);
  b.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
  b.querySelector('use').setAttribute('href', ver ? '#i-ojo-no' : '#i-ojo');
});
['keydown', 'keyup'].forEach(t => $('#acc-clave').addEventListener(t, e => { if (e.getModifierState) $('#acc-mayus').hidden = !e.getModifierState('CapsLock'); }));
['acc-usuario', 'acc-clave'].forEach(id => $('#' + id).addEventListener('input', () => errorCampo(id, '')));
$('#acc-olvido').addEventListener('click', () => resumenInfo());
function resumenInfo() {
  const r = $('#acc-resumen'); r.hidden = false; r.className = 'mensaje mensaje--info';
  r.innerHTML = `${ico('info')}<div><strong>Recuperar contraseña</strong><p>En producción le llegará un enlace a su correo corporativo. En esta maqueta use la contraseña de la demostración.</p></div>`;
}
