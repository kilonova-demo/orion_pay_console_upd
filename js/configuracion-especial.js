/* ==========================================================================
   ORION · Configuración: pantallas que no son solo una tabla
   Parámetros generales, editor de mensajes, calendario de festivos y el
   asistente para vincular un tercero.
   ========================================================================== */
'use strict';

/* ========================== Parámetros generales ========================== */
function listaParametros() {
  const { q, solo, cerrados } = S.config.par;
  const grupos = CFG_PARAMETROS.map(g => ({ ...g, lista: g.lista.filter(x => cfgTocan(q, `${x.nombre} ${x.detalle}`) && (!solo || !cfgBloqueo(x))) })).filter(g => g.lista.length);
  if (!grupos.length) return vacio('Sin resultados', 'Pruebe con otra palabra o quite un filtro.');
  return grupos.map(g => { const abierto = !!q || !cerrados.includes(g.grupo); return `<section class="acordeon"><h3><button type="button" data-act="par-grupo" data-id="${g.grupo}" aria-expanded="${abierto}">${ico('flecha')}<span>${g.grupo}</span><small>${g.modulo} · ${plural(g.lista.length, 'parámetro', 'parámetros')}</small></button></h3>
    ${abierto ? `<ul>${g.lista.map(x => { const b = cfgBloqueo(x); return `<li class="${b ? 'parametro--fijo' : ''}"><div><strong>${esc(x.nombre)}</strong>${x.pend ? pendiente : ''}<p>${esc(x.detalle)}</p>${b ? `<small>${ico('candado')}${esc(b)}</small>` : ''}</div><span class="parametro__valor">${esc(cfgTextoParametro(x))}</span>
      ${b ? `<button type="button" class="boton boton--suave boton--chico" aria-disabled="true" data-ayuda="${esc(b)}">Modificar</button>` : boton('Modificar', 'par-editar', x.id, 'suave boton--chico', '', `aria-label="Modificar ${esc(x.nombre)}"`)}</li>`; }).join('')}</ul>` : ''}</section>`; }).join('');
}
const vistaParametros = () => `<div class="catalogo__barra">${autocompletar('busca-par', 'parametros', 'Buscar un parámetro', 'Buscar un parámetro', S.config.par.q)}
  <label class="casilla"><input type="checkbox" id="par-solo" data-par-solo ${S.config.par.solo ? 'checked' : ''}>Solo modificables</label><span class="catalogo__botones">${boton('Expandir todo', 'par-todos', 'abrir', 'texto')}${boton('Contraer todo', 'par-todos', 'cerrar', 'texto')}</span></div><div id="lista-parametros">${listaParametros()}</div>`;
function editarParametro(id) {
  const x = cfgParametro(id);
  nuevoForm('parametro', { id, v: { valor: x.valor, motivo: '' }, campos: () => [cfgCampo('valor', x.tipo === 'si' ? 'Activado' : 'Valor', x.tipo, { req: 1, ops: cfgOpsParametro(x), ayuda: x.detalle, pend: x.pend }), cfgCampo('motivo', 'Motivo', 'area', { req: 1, max: 500, ayuda: 'De 5 a 500 caracteres. Queda en la bitácora de cambios.' })] });
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg('Modificar parámetro', esc(x.nombre)) + `<form id="form-parametro" class="dialogo__form" novalidate><div class="dialogo__cuerpo">${cajaCampos('parametro')}</div><footer class="dialogo__pie">${boton('Cancelar', 'cerrar')}<button type="submit" class="boton boton--primario">Guardar</button></footer></form>`);
  $('#parametro-valor').focus();
}
function guardarParametro() {
  const F = CFG_FORMS.parametro, res = cfgGuardarParametro(F.id, F.v.valor, F.v.motivo, contexto());
  if (res.errores) return mostrarErrores('parametro', res.errores);
  dlg.close(); pintarTodo();
  if (res.cambio) aviso('exito', 'Proceso Exitoso.', 'El cambio quedó en la bitácora.'); else aviso('info', 'Sin cambios', 'El parámetro quedó igual.');
}

/* ============================ Editor de mensajes ============================ */
function editorMensaje(r) {
  const en = S.config.msgEn, k = en ? 'propioEn' : 'propio', clave = `${r.n}:${k}`;
  if (S.config.msgClave !== clave) Object.assign(S.config, { msgClave: clave, msgTexto: r.v[k] || r.v[en ? 'originalEn' : 'original'], msgError: '' });
  const vars = cfgVariables(r), original = r.v[en ? 'originalEn' : 'original'];
  return `<form id="form-mensaje" novalidate><div class="selector" role="group" aria-label="Idioma del mensaje">${[['', 'Español'], ['1', 'Inglés']].map(([v, t]) => `<button type="button" data-act="msg-idioma" data-id="${v}" aria-pressed="${!!v === !!en}">${t}</button>`).join('')}</div>
    <dl class="datos editor-mensaje__datos">${dato('Mensaje original', esc(original))}${dato('Código', esc(r.v.codigo))}${dato('Módulo', esc(r.v.modulo))}${dato('Estado HTTP', r.v.http)}</dl>
    <div class="campo"><label for="msg-texto">Mensaje que ve el usuario</label><textarea id="msg-texto" data-msg rows="3" maxlength="500" ${S.config.msgError ? 'aria-invalid="true"' : ''} aria-describedby="msg-error">${esc(S.config.msgTexto)}</textarea><p class="campo__error" id="msg-error" ${S.config.msgError ? '' : 'hidden'}>${ico('critica')}<span>${esc(S.config.msgError)}</span></p></div>
    ${vars.length ? `<h3>Datos que puede incluir</h3><ul class="variables">${vars.map(x => `<li><code>{${x.k}}</code><span>${esc(x.que)}<small>Ejemplo: ${esc(x.ejemplo)}${x.obligatoria ? ' · Obligatorio' : ''}</small></span>${boton('Insertar', 'msg-insertar', x.k, 'suave boton--chico')}</li>`).join('')}</ul>` : ''}
    <h3>Vista previa</h3><div class="mensaje mensaje--error">${ico('critica')}<p id="msg-vista">${esc(cfgEjemploMensaje(r, S.config.msgTexto))}</p></div>
    <div class="tiempos__acciones">${r.v[k] ? boton('Restaurar original', 'msg-restaurar', r.n) : ''}<button type="submit" class="boton boton--primario">Guardar mensaje</button></div></form>`;
}
function guardarMensaje(texto = S.config.msgTexto) {
  const { n } = S.config.padre, r = cfgRegistro('mensajes', n), igual = texto === r.v[S.config.msgEn ? 'originalEn' : 'original'];
  if (texto !== '' && !texto.trim() || S.config.msgTexto.trim() === '' && texto === S.config.msgTexto) { S.config.msgError = 'Escriba el mensaje o restaure el original.'; pintarTodo(); return $('#msg-texto').focus(); }
  const e = cfgGuardarMensaje(n, S.config.msgEn, igual ? '' : texto, contexto());
  S.config.msgError = e; if (!e) S.config.msgClave = '';
  pintarTodo();
  if (e) return $('#msg-texto').focus();
  aviso('exito', 'Proceso Exitoso.', texto && !igual ? 'Se guardó el mensaje. El cambio quedó en la historia.' : 'Se restauró el mensaje original. El cambio quedó en la historia.');
}

/* ============================== Días festivos ============================== */
function vistaFestivos() {
  const cal = S.config.fest.modo === 'calendario';
  return `<div class="selector selector-cfg" role="group" aria-label="Cómo ver los festivos">${[['lista', 'Lista'], ['calendario', 'Calendario']].map(([k, t]) => `<button type="button" data-act="fest-modo" data-id="${k}" aria-pressed="${S.config.fest.modo === k}">${t}</button>`).join('')}</div>${cal ? calendarioFestivos() : tablaCfg('festivos')}`;
}
function calendarioFestivos() {
  const { anio, pais } = S.config.fest, paises = cfgOpcionesFiltro('festivos', 'pais'), l = Object.fromEntries(cfgRegistros('festivos').filter(r => r.v.pais === pais && r.v.fecha.startsWith(anio)).map(r => [r.v.fecha, r]));
  const mes = m => { const p = `${anio}-${String(m).padStart(2, '0')}`, dias = new Date(Date.UTC(+anio, m, 0)).getUTCDate(), hueco = (new Date(`${p}-01T12:00:00Z`).getUTCDay() + 6) % 7;
    return `<section class="anio__mes"><h3>${mayuscula(nombreMes(p))}</h3><ol>${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<li class="anio__nombre" aria-hidden="true">${d}</li>`).join('')}${'<li aria-hidden="true"></li>'.repeat(hueco)}${Array.from({ length: dias }, (_, i) => { const d = `${p}-${String(i + 1).padStart(2, '0')}`, r = l[d]; return r ? `<li><button type="button" data-act="cfg-ver" data-id="festivos:${r.n}" data-ayuda="${esc(r.v.descripcion)}" aria-label="${esc(r.v.descripcion)}, ${fechaLarga(d)}">${i + 1}</button></li>` : `<li class="${(hueco + i) % 7 > 4 ? 'anio__fin' : ''}">${i + 1}</li>`; }).join('')}</ol></section>`; };
  return `<div class="catalogo__barra"><label class="filtro">País<select id="fest-pais" data-fest="pais">${paises.map(p => `<option ${p === pais ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
    <div class="anio__paso"><button type="button" class="boton-icono" data-act="fest-anio" data-id="-1" aria-label="Año anterior">${ico('atras')}</button><strong aria-live="polite">${anio}</strong><button type="button" class="boton-icono" data-act="fest-anio" data-id="1" aria-label="Año siguiente">${ico('flecha')}</button></div>
    <p>${plural(Object.keys(l).length, 'festivo', 'festivos')}</p><span class="catalogo__botones">${boton('Nuevo festivo', 'cfg-nuevo', 'festivos', 'primario', 'mas')}</span></div><div class="anio">${Array.from({ length: 12 }, (_, i) => mes(i + 1)).join('')}</div>`;
}

/* ============================= Vincular tercero ============================= */
const PASOS_VINCULAR = ['Identificar', 'Elegir roles', 'Completar datos', 'Revisar'];
const vinculacionNueva = () => ({ paso: 1, n: null, buscado: false, roles: [], cap: cfgCapturaVacia(), hecho: null });
/** Formularios del asistente. Se crean al empezar una vinculación. */
function prepararVincular() {
  S.config.vin = vinculacionNueva();
  const t = CFG_TABLAS.terceros, claves = ['pais', 'persona', 'tipoDoc', 'documento'], cap = S.config.vin.cap;
  nuevoForm('vbusca', { v: { pais: 'Colombia', persona: '', tipoDoc: '', documento: '' }, campos: () => claves.map(k => t.campos.find(c => c.k === k)), alCambiar: () => { if (S.config.vin.buscado) { S.config.vin.buscado = false; S.config.vin.n = null; pintarTodo(); } } });
  nuevoForm('vfin', { v: cap.financiera, campos: () => CFG_FINANCIERA });
  nuevoForm('vdir', { v: Object.fromEntries(CFG_DIRECCION_TERCERO.map(c => [c.k, c.inicial ?? ''])), campos: () => CFG_DIRECCION_TERCERO, asistente() { return hayAsistente(this.v.pais); }, alCambiar(k) { if (k === 'pais') this.v.ciudad = ''; }, opciones(c) { return c.k === 'ciudad' ? cfgCiudadesDe(this.v.pais) : cfgOpciones(c, this.v); } });
  nuevoForm('vcon', { v: { tipo: '', valor: '' }, campos: () => CFG_CONTACTO_TERCERO });
  nuevoForm('vatr', { v: cap.atributos, campos: () => cfgAtributosDe(S.config.vin.roles) });
}
function vistaVincular() {
  if (!S.config.vin) prepararVincular();
  const v = S.config.vin;
  if (v.hecho) return `<div class="vincular__fin">${ico(v.hecho.estado === 'Incompleto' ? 'info' : 'check')}<h2>${v.hecho.estado === 'Incompleto' ? 'Los roles quedaron incompletos' : 'Tercero vinculado'}</h2><p>${esc(cfgTitulo('terceros', cfgRegistro('terceros', v.n)))} · ${etiquetaEstado(v.hecho.estado)}</p>
    <p class="texto-suave">${{ Incompleto: `${v.hecho.faltan === 1 ? 'Falta 1 requisito' : `Faltan ${v.hecho.faltan} requisitos`}. Puede completarlos después desde esta misma pantalla.`, 'Pendiente de aprobación': 'El nivel de exigencia pide que otra persona apruebe la vinculación.', Activo: 'Los roles ya se pueden usar.' }[v.hecho.estado]}</p>
    <div class="tiempos__acciones">${boton('Vincular otro', 'vin-otro')}${boton('Ver tercero', 'vin-ver', v.n, 'primario')}</div></div>`;
  return `<ol class="pasos-cfg">${PASOS_VINCULAR.map((p, i) => `<li class="${i + 1 < v.paso ? 'hecho' : ''}" ${i + 1 === v.paso ? 'aria-current="step"' : ''}><span>${i + 1 < v.paso ? ico('check') : i + 1}</span>${p}</li>`).join('')}</ol>${[pasoIdentificar, pasoRoles, pasoDatos, pasoRevisar][v.paso - 1](v)}`;
}
const pieVincular = (atras, sigue, extra = '') => `<div class="tiempos__acciones">${atras ? boton('Atrás', 'vin-paso', '-1') : ''}${sigue ? boton(sigue, sigue === 'Guardar vinculación' ? 'vin-guardar' : 'vin-paso', '1', 'primario', '', extra) : ''}</div>`;
function pasoIdentificar(v) {
  const r = v.n && cfgRegistro('terceros', v.n), suyos = r ? cfgRolesDe(r.n) : [];
  return `<form id="form-vincular" novalidate><h2>¿A quién va a vincular?</h2><p class="texto-suave">Busque primero por documento. Si el tercero ya existe, se reutiliza y solo se pedirá lo que falte.</p>${cajaCampos('vbusca')}<div class="tiempos__acciones"><button type="submit" class="boton boton--${v.buscado ? 'suave' : 'primario'}">${ico('buscar')}Buscar</button></div></form>
    ${v.buscado && r ? `<div class="mensaje mensaje--info vincular__hallado">${ico('persona')}<div><strong>${esc(cfgTitulo('terceros', r))}</strong><p>${esc(cfgTexto('terceros', CFG_TABLAS.terceros.campos.find(c => c.k === 'documento'), r))} · Nivel ${esc(r.v.nivel)} · ${suyos.length ? `Roles: ${suyos.map(x => `${esc(x.v.rol)} (${x.v.estado.toLowerCase()})`).join(', ')}` : 'Sin roles asignados'}</p></div></div>${r.activo ? pieVincular(false, 'Continuar') : '<p class="texto-suave">Este tercero está inactivo. Actívelo en Terceros para asignarle roles.</p>'}` : ''}
    ${v.buscado && !r ? `<div class="mensaje mensaje--info vincular__hallado">${ico('info')}<div><strong>No existe un tercero con este documento</strong><p>Créelo primero; luego podrá asignarle producto y rol.</p></div></div><div class="tiempos__acciones">${boton('Crear tercero', 'vin-crear', '', 'primario', 'mas')}</div>` : ''}`;
}
function pasoRoles(v) {
  const l = cfgRolesPosibles(v.n), lineas = [...new Set(l.map(x => x.linea))], imp = v.roles.length ? cfgImpacto(v.n, v.roles) : null;
  return `<h2>¿En qué productos va a participar el tercero?</h2><p class="texto-suave">Puede elegir varios roles a la vez. Lo que se pida en el siguiente paso depende de esta elección.</p><div class="vincular__lineas">${lineas.map(li => `<fieldset><legend>${esc(li)}</legend>${l.filter(x => x.linea === li).map(x => { const listo = x.ya && x.ya.v.estado !== 'Incompleto'; return `<label class="casilla"><input type="checkbox" id="vin-rol-${x.n}" data-vin-rol="${x.n}" ${v.roles.includes(x.n) ? 'checked' : ''} ${listo ? 'disabled' : ''}><span>${esc(x.nombre)}<small>Nivel ${esc(x.nivel)}${x.ya ? ` · ${listo ? 'Ya asignado' : 'Por completar'}` : ''}</small></span></label>`; }).join('')}</fieldset>`).join('')}</div>
    ${imp ? `<div class="mensaje mensaje--info">${ico('info')}<div><strong>${imp.antes === imp.despues ? `Conserva el nivel ${esc(imp.antes)}` : `El nivel pasa de ${esc(imp.antes)} a ${esc(imp.despues)}`}</strong><p>${imp.agrega.length ? `Agrega: ${imp.agrega.join(', ').toLowerCase()}. ` : ''}Se actualiza cada ${imp.meses} meses.${imp.aprobacion ? ' Requiere aprobación.' : ''}</p></div></div>` : ''}
    <p class="campo__error" id="vin-error" ${v.error ? '' : 'hidden'} role="alert">${ico('critica')}<span>${esc(v.error)}</span></p>${pieVincular(true, 'Continuar')}`;
}
function pasoDatos(v) {
  const nivel = cfgNivel(cfgImpacto(v.n, v.roles).despues), { direcciones: d, contactos: c } = v.cap;
  const lista = (l, cual, txt) => l.length ? `<ul class="vincular__lista">${l.map((x, i) => `<li><span>${esc(txt(x))}</span><button type="button" class="boton-icono" data-act="vin-quitar" data-id="${cual}:${i}" aria-label="Quitar ${esc(txt(x))}" title="Quitar">${ico('papelera')}</button></li>`).join('')}</ul>` : '';
  return `<h2>Complete lo que falta</h2><div class="vincular__datos"><div>
      ${nivel.financiera ? `<section><h3>Información financiera</h3>${cajaCampos('vfin')}</section>` : ''}
      ${nivel.direcciones ? `<section><h3>Direcciones</h3>${lista(d, 'direcciones', x => `${x.linea1}${x.linea2 ? `, ${x.linea2}` : ''}. ${x.ciudad}, ${x.pais}`)}<form id="form-vdir" novalidate>${cajaCampos('vdir')}<div class="tiempos__acciones"><button type="submit" class="boton boton--suave">${ico('mas')}Agregar dirección</button></div></form></section>` : ''}
      ${nivel.contacto ? `<section><h3>Información de contacto</h3>${lista(c, 'contactos', x => `${x.tipo}: ${x.valor}`)}<form id="form-vcon" novalidate>${cajaCampos('vcon')}<div class="tiempos__acciones"><button type="submit" class="boton boton--suave">${ico('mas')}Agregar contacto</button></div></form></section>` : ''}
      ${CFG_FORMS.vatr.campos().length ? `<section><h3>Atributos del rol</h3>${cajaCampos('vatr')}</section>` : ''}
    </div><aside id="vin-requisitos">${requisitosVincular(v)}</aside></div>${pieVincular(true, 'Continuar')}`;
}
const requisitosVincular = v => { const l = cfgRequisitos(v.n, v.roles, v.cap); return `<h2>Requisitos <small>${l.filter(x => x.hecho).length} de ${l.length}</small></h2><ul class="requisitos">${l.map(x => `<li class="${x.hecho ? 'hecho' : ''}">${ico(x.hecho ? 'check' : 'reloj')}<span>${esc(x.nombre)}<small>${x.origen}${x.hecho ? '' : ' · Falta'}</small>${x.pend ? pendiente : ''}</span></li>`).join('')}</ul><p class="texto-suave">Puede seguir aunque falten datos: los roles quedan incompletos.</p>`; };
function pasoRevisar(v) {
  const imp = cfgImpacto(v.n, v.roles), faltan = cfgRequisitos(v.n, v.roles, v.cap).filter(x => !x.hecho), t = cfgRegistro('terceros', v.n);
  return `<h2>Revise antes de guardar</h2><p class="texto-suave">Puede guardar aunque falten datos: el rol queda pendiente hasta completarlo.</p><dl class="datos">${dato('Tercero', esc(cfgTitulo('terceros', t)))}${dato('Roles', v.roles.map(n => esc(cfgRegistro('roles-vinculados', n).v.nombre)).join(', '))}${dato('Nivel de exigencia', esc(imp.despues))}${dato('Próxima actualización', `En ${imp.meses} meses`)}${dato('Direcciones', v.cap.direcciones.length)}${dato('Contactos', v.cap.contactos.length)}${dato('Quedará en estado', etiquetaEstado(faltan.length ? 'Incompleto' : imp.aprobacion ? 'Pendiente de aprobación' : 'Activo'))}</dl>
    ${faltan.length ? `<div class="mensaje mensaje--info vincular__hallado">${ico('info')}<div><strong>Falta por completar</strong><p>${faltan.map(x => esc(x.nombre)).join(', ')}.</p></div></div>` : ''}${pieVincular(true, 'Guardar vinculación')}`;
}
function buscarVincular() {
  const F = CFG_FORMS.vbusca, v = S.config.vin, errores = cfgValidar('terceros', cfgCompletar('terceros', { ...F.v }), null), propios = Object.fromEntries(['pais', 'persona', 'tipoDoc', 'documento'].filter(k => errores[k] && errores[k] !== 'Ya existe un registro con este valor.').map(k => [k, errores[k]]));
  if (Object.keys(propios).length) return mostrarErrores('vbusca', propios);
  Object.assign(v, { buscado: true, n: cfgBuscarTercero(F.v)?.n ?? null }); pintarTodo();
}
function agregarVincular(f, a) {
  const F = CFG_FORMS[f], errores = {};
  F.campos().forEach(c => { const x = F.v[c.k]; if (x || c.req) { const e = cfgErrorCampo(c, x); if (e) errores[c.k] = e; } });
  if (f === 'vcon' && !errores.valor) { const e = cfgErrorContacto(F.v); if (e) errores.valor = e; }
  if (Object.keys(errores).length) return mostrarErrores(f, errores);
  S.config.vin.cap[a].push({ ...F.v }); F.campos().forEach(c => { F.v[c.k] = c.inicial ?? ''; }); F.errores = {};
  pintarTodo();
}
function pasarVincular(d) {
  const v = S.config.vin; v.error = '';
  if (+d > 0 && v.paso === 2 && !v.roles.length) { v.error = 'Elija al menos un rol.'; return pintarTodo(); }
  if (+d > 0 && v.paso === 3) for (const f of ['vfin', 'vatr']) {
    const errores = {}; CFG_FORMS[f].campos().forEach(c => { const x = CFG_FORMS[f].v[c.k]; if (x !== '' && x != null) { const e = cfgErrorCampo(c, x); if (e) errores[c.k] = e; } });
    if (Object.keys(errores).length && $(`#campos-${f}`)) return mostrarErrores(f, errores);
  }
  v.paso += +d; pintarTodo(); entrar();
}

/* ================================ Entradas ================================ */
function entradaEspecial(t) {
  const d = t.dataset;
  if ('parSolo' in d) { S.config.par.solo = t.checked; pintar($('#lista-parametros'), listaParametros()); return true; }
  if ('msg' in d) { S.config.msgTexto = t.value; $('#msg-vista').textContent = cfgEjemploMensaje(cfgRegistro('mensajes', S.config.padre.n), t.value); return true; }
  if (d.fest) { S.config.fest[d.fest] = t.value; pintarTodo(); return true; }
  if (d.vinRol) { const v = S.config.vin, n = +d.vinRol; v.error = ''; v.roles = t.checked ? [...v.roles, n] : v.roles.filter(x => x !== n); pintarTodo(); return true; }
  return false;
}
/** Los requisitos se marcan mientras se completan los datos. */
document.addEventListener('input', () => { const el = $('#vin-requisitos'); if (el) el.innerHTML = requisitosVincular(S.config.vin); });

const ACCIONES_ESPECIALES = {
  'par-grupo': g => { const p = S.config.par; p.cerrados = p.cerrados.includes(g) ? p.cerrados.filter(x => x !== g) : [...p.cerrados, g]; pintar($('#lista-parametros'), listaParametros()); },
  'par-todos': x => { S.config.par.cerrados = x === 'abrir' ? [] : CFG_PARAMETROS.map(g => g.grupo); pintar($('#lista-parametros'), listaParametros()); },
  'par-editar': editarParametro,
  'msg-idioma': v => { S.config.msgEn = !!v; pintarTodo(); },
  'msg-insertar': k => { const t = $('#msg-texto'), a = t.selectionStart; t.setRangeText(`{${k}}`, a, t.selectionEnd, 'end'); t.focus(); entradaEspecial(t); },
  'msg-restaurar': () => guardarMensaje(''),
  'fest-modo': k => { S.config.fest.modo = k; pintarTodo(); },
  'fest-anio': d => { S.config.fest.anio = String(+S.config.fest.anio + +d); pintarTodo(); },
  'vin-paso': pasarVincular,
  'vin-crear': () => editarCfg('terceros', null, { ...CFG_FORMS.vbusca.v }),
  'vin-quitar': ref => { const [k, i] = ref.split(':'); S.config.vin.cap[k].splice(+i, 1); pintarTodo(); },
  'vin-guardar': () => { const v = S.config.vin; v.hecho = cfgGuardarVinculacion(v.n, v.roles, v.cap, contexto()); pintarTodo(); entrar(); aviso('exito', 'Vinculación guardada', 'Los roles ya aparecen en el tercero.'); },
  'vin-otro': () => { prepararVincular(); pintarTodo(); entrar(); },
  'vin-ver': n => { S.config.vin = null; Object.assign(S.config, { id: 'terceros', tabla: 'terceros' }); abrirDetalle('terceros', n, 'tercero-roles'); }
};
const FORMULARIOS_ESPECIALES = { 'form-parametro': guardarParametro, 'form-mensaje': () => guardarMensaje(), 'form-vincular': buscarVincular, 'form-vdir': () => agregarVincular('vdir', 'direcciones'), 'form-vcon': () => agregarVincular('vcon', 'contactos') };
