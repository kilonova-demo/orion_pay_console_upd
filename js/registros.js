/* ==========================================================================
   ORION · Tablas de configuración: columnas, filtros, orden y acciones
   Todas las tablas usan estas mismas piezas (configuracion-datos.js dice qué
   columnas y campos tiene cada una; configuracion-logica.js, las reglas):
   - Ver (lupa), Editar (lápiz) y Eliminar (papelera, con confirmación). Lo que
     no se permite se muestra apagado y explica por qué.
   - Un registro en uso no se borra: se deshabilita con el interruptor.
   - Los formularios usan CFG_FORMS: cada uno guarda sus valores y sus errores.
   ========================================================================== */
'use strict';

const contexto = () => ({ u: S.usuario, nombre: nombre(S.usuario), h: S.ahora, momento: `${HOY} ${String(Math.floor(S.ahora / 60) % 24).padStart(2, '0')}:${String(Math.floor(S.ahora % 60)).padStart(2, '0')}` });
/** Registro al que pertenece una tabla de detalle. */
const padreDe = id => CFG_TABLAS[id].padre ? S.config.padre?.n ?? null : null;
const vistaDe = id => S.config.vistas[`${id}:${padreDe(id) ?? ''}`] ||= cfgVistaInicial(id);
const pendiente = '<span class="en-definicion">Pendiente de definición</span>';
const avisoPendiente = txt => txt ? `<div class="mensaje mensaje--pendiente">${ico('info')}<div><strong>Pendiente de definición</strong><p>${esc(txt)}</p></div></div>` : '';
const etiquetaEstado = v => `<span class="estado-cfg estado-cfg--${cfgPlano(v).split(' ')[0]}">${esc(v)}</span>`;

/* ================================= Tabla ================================= */
function encabezadoCfg(id, k, texto, clase = '') {
  const o = vistaDe(id), activo = o.col === k;
  return `<th scope="col" class="${clase}" aria-sort="${activo ? (o.dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" class="orden ${activo ? `orden--${o.dir}` : ''}" data-act="cfg-ordenar" data-id="${id}:${k}" title="Ordenar por ${esc(texto.toLowerCase())}">${esc(texto)}<span class="orden__flechas" aria-hidden="true"><i></i><i></i></span></button></th>`;
}
function celdaCfg(id, c, r) {
  const v = cfgValor(c, r), t = esc(cfgTexto(id, c, r));
  if (c.enLinea && !cfgAplica(c, r.v)) return '<td><span class="texto-suave">No aplica</span></td>';
  if (c.enLinea) return `<td><button type="button" class="interruptor-fila" role="switch" aria-checked="${!!v}" data-act="cfg-enlinea" data-id="${id}:${r.n}:${c.k}" aria-label="${esc(cfgTitulo(id, r))}, ${c.t}"><i class="interruptor" aria-hidden="true"></i></button></td>`;
  if (c.tipo === 'si') return `<td>${v ? `<span class="si-cfg">${ico('check')}Sí</span>` : '<span class="texto-suave">No</span>'}</td>`;
  if (c.tipo === 'estado') return `<td>${etiquetaEstado(v)}</td>`;
  if (c.sub) return `<td>${t}<small class="celda-sub">${esc(r.v[c.sub])}</small></td>`;
  return `<td class="${['decimal', 'numero'].includes(c.tipo) ? 'cifra' : ''}">${t}</td>`;
}
/** Botón de acción. Con motivo queda apagado y lo explica al señalarlo o enfocarlo. */
const accionFila = (act, ref, dice, icono, titulo, motivo = '', clase = '') => motivo
  ? `<button type="button" class="boton-icono ${clase}" aria-disabled="true" data-ayuda="${esc(motivo)}" aria-label="${dice} ${titulo}. ${esc(motivo)}">${ico(icono)}</button>`
  : `<button type="button" class="boton-icono ${clase}" data-act="${act}" data-id="${ref}" aria-label="${dice} ${titulo}" title="${dice}">${ico(icono)}</button>`;
function accionesFila(id, r) {
  const t = CFG_TABLAS[id], ref = `${id}:${r.n}`, titulo = esc(cfgTitulo(id, r));
  return `<td class="acciones-registro">${(t.extra || []).map(([act, dice, i]) => accionFila('cfg-probar', `${act}:${r.n}`, dice, i, titulo)).join('')}
    ${accionFila('cfg-ver', ref, 'Ver', 'buscar', titulo)}${accionFila('cfg-editar', ref, 'Editar', 'editar', titulo, cfgSinEditar(id))}${accionFila('cfg-eliminar', ref, 'Eliminar', 'papelera', titulo, cfgSinEliminar(id, r), 'boton-icono--peligro')}</td>`;
}
function filaCfg(id, r) {
  const t = CFG_TABLAS[id], ref = `${id}:${r.n}`;
  return `<tr class="${t.estado && !r.activo ? 'registro--inactivo' : ''}">${cfgColumnas(id, r.p).map(c => celdaCfg(id, c, r)).join('')}
    ${t.estado ? `<td><button type="button" class="interruptor-fila" role="switch" aria-checked="${r.activo}" data-act="cfg-activo" data-id="${ref}" aria-label="${esc(cfgTitulo(id, r))}: ${r.activo ? 'activo' : 'inactivo'}"><i class="interruptor" aria-hidden="true"></i><span>${r.activo ? 'Activo' : 'Inactivo'}</span></button></td>` : ''}
    ${accionesFila(id, r)}</tr>`;
}
const hayFiltros = v => !!v.q || Object.values(v.filtros).some(Boolean);
function filasTabla(id) {
  const t = CFG_TABLAS[id], v = vistaDe(id), p = padreDe(id), todas = cfgListar(id, v, p);
  if (!todas.length) return hayFiltros(v) ? vacio('Sin resultados', 'Pruebe con otra palabra o quite un filtro.') : vacio('Todavía no hay registros', t.nuevo ? `Use «${t.nuevo}» para agregar el primero.` : 'Aparecerán aquí cuando existan.');
  v.pag = Math.max(1, Math.min(v.pag, Math.ceil(todas.length / v.por)));
  const l = todas.slice((v.pag - 1) * v.por, v.pag * v.por);
  return `<div class="tabla-marco"><table class="tabla-gerencia tabla-catalogo"><caption class="solo-lector">${esc(t.nombre)}. Use las flechas de los encabezados para ordenar.</caption>
    <thead><tr>${cfgColumnas(id, p).map(c => encabezadoCfg(id, c.k, c.t)).join('')}${t.estado ? encabezadoCfg(id, 'activo', 'Estado') : ''}<th scope="col" class="acciones-registro">Acciones</th></tr></thead>
    <tbody>${l.map(r => filaCfg(id, r)).join('')}</tbody></table></div>${paginadoCfg(id, todas.length, v)}`;
}
function paginadoCfg(id, total, v) {
  const paginas = Math.ceil(total / v.por), ir = (p, txt, dice) => `<button type="button" data-act="cfg-pagina" data-id="${id}:${p}" aria-label="${dice}" ${p < 1 || p > paginas ? 'disabled' : ''}>${txt}</button>`;
  return `<nav class="paginado" aria-label="Páginas de la tabla"><label class="paginado__por">Mostrar <select id="por-${id}" data-cfg-por="${id}">${[10, 20, 30, 40, 50, 100].map(x => `<option ${x === v.por ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <p>${(v.pag - 1) * v.por + 1}–${Math.min(total, v.pag * v.por)} de ${total} registros</p>
    ${paginas > 1 ? `<div class="paginado__botones">${ir(v.pag - 1, ico('atras'), 'Página anterior')}${numeros(v.pag, paginas).map(x => x ? `<button type="button" data-act="cfg-pagina" data-id="${id}:${x}" aria-label="Página ${x}" ${x === v.pag ? 'aria-current="page"' : ''}>${x}</button>` : '<span aria-hidden="true">…</span>').join('')}${ir(v.pag + 1, ico('flecha'), 'Página siguiente')}</div>` : ''}</nav>`;
}
/** Búsqueda, filtros, botón de alta y tabla. */
function tablaCfg(id) {
  const t = CFG_TABLAS[id], v = vistaDe(id), p = padreDe(id), sinNuevo = cfgSinNuevo(id, p);
  const selector = (k, et, ops, valor, todos) => `<label class="filtro">${esc(et)}<select id="filtro-${id}-${k}" data-cfg-filtro="${id}:${k}">${todos ? '<option value="">Todos</option>' : ''}${ops.map(o => `<option ${o === valor ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  return `${avisoPendiente(t.pend)}${t.aviso ? `<div class="mensaje mensaje--info">${ico('info')}<p>${esc(t.aviso)}</p></div>` : ''}
    <div class="catalogo__barra">${autocompletar(`busca-${id}`, `tabla:${id}`, 'Buscar en la lista', `Buscar en ${t.nombre}`, v.q)}
      ${t.selector ? selector('*', CFG_TABLAS[id].campos.find(c => c.k === t.selector).t, CFG_NOMBRES_FLUJO, v.selector) : ''}
      ${cfgFiltros(id).map(([k, et]) => selector(k, et, cfgOpcionesFiltro(id, k, p), v.filtros[k], true)).join('')}
      ${(t.casillas || []).map(([k, et]) => `<label class="casilla"><input type="checkbox" id="casilla-${id}-${k}" data-cfg-casilla="${id}:${k}" ${v.casillas[k] ? 'checked' : ''}>${esc(et)}</label>`).join('')}
      <span class="catalogo__botones">${boton('Limpiar', 'cfg-limpiar', id, 'texto')}${t.copiar ? boton(t.copiar, 'cfg-copiar', id) : ''}${t.nuevo && !sinNuevo ? boton(t.nuevo, 'cfg-nuevo', id, 'primario', 'mas') : ''}</span></div>
    ${sinNuevo || t.irA?.[2] ? `<p class="catalogo__nota">${esc(sinNuevo || t.irA[2])}</p>` : ''}<div id="tabla-${id}">${filasTabla(id)}</div>`;
}
const pintarTabla = id => { const el = $(`#tabla-${id}`); if (el) pintar(el, filasTabla(id)); };

/* ============================= Autocompletado ============================= */
/** Campo de búsqueda con sugerencias. fuente = global · parametros · tabla:<id> · campo:<formulario>:<campo> */
const autocompletar = (id, fuente, muestra, dice, valor = '', extra = '') => `<div class="autocompletar"><span class="buscar">${ico('buscar')}<input id="${id}" type="text" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lista" data-auto="${fuente}" value="${esc(valor)}" placeholder="${esc(muestra)}" ${dice ? `aria-label="${esc(dice)}"` : ''} ${extra}></span><ul class="autocompletar__lista" id="${id}-lista" role="listbox" hidden></ul></div>`;
const AUTO = { input: null, l: [], i: -1 };
const FUENTES_AUTO = {
  global: q => cfgBuscarTodo(q),
  parametros: q => q.trim() ? cfgParametros().filter(x => cfgTocan(q, `${x.nombre} ${x.detalle}`)).map(x => ({ texto: x.nombre, detalle: cfgTextoParametro(x) })) : [],
  tabla: (q, id) => cfgSugerencias(id, q, padreDe(id), vistaDe(id)),
  campo: (q, f, k) => { const F = CFG_FORMS[f], c = F.campos().find(x => x.k === k), todas = F.opciones(c), igual = todas.some(o => o.label === q); return todas.filter(o => igual || cfgTocan(q, o.label)).map(o => ({ texto: o.label, valor: o.value })); }
};
const ELEGIR_AUTO = {
  global: x => abrirResultado(x.ir),
  parametros: (x, input) => { input.value = S.config.par.q = x.texto; pintar($('#lista-parametros'), listaParametros()); },
  tabla: (x, input, id) => { input.value = x.texto; Object.assign(vistaDe(id), { q: x.texto, pag: 1 }); pintarTabla(id); },
  campo: (x, input, f, k) => { input.value = x.texto; cambiarCampo(f, k, x.valor); }
};
function sugerir(input) {
  const [fuente, ...args] = input.dataset.auto.split(':'), ul = $(`#${CSS.escape(input.id)}-lista`);
  Object.assign(AUTO, { input, l: FUENTES_AUTO[fuente](input.value, ...args), i: -1 });
  const vacia = fuente === 'campo' && !AUTO.l.length;
  let grupo = '';
  ul.innerHTML = vacia ? '<li class="autocompletar__grupo" role="presentation">No hay opciones con ese texto</li>' : AUTO.l.map((x, i) => {
    const cabeza = x.grupo && x.grupo !== grupo ? `<li class="autocompletar__grupo" role="presentation">${x.grupo}</li>` : ''; grupo = x.grupo;
    return `${cabeza}<li role="option" id="${input.id}-o${i}" data-auto-i="${i}" aria-selected="false"><span>${esc(x.texto)}</span>${x.detalle ? `<small>${esc(x.detalle)}</small>` : ''}</li>`;
  }).join('');
  ul.hidden = !AUTO.l.length && !vacia;
  // Dentro de un diálogo la lista flota sobre él, para que no se corte
  if (input.closest('dialog')) { const r = input.getBoundingClientRect(), abajo = innerHeight - r.bottom > 220; Object.assign(ul.style, { position: 'fixed', left: `${r.left}px`, right: 'auto', width: `${r.width}px`, top: abajo ? `${r.bottom + 4}px` : 'auto', bottom: abajo ? 'auto' : `${innerHeight - r.top + 4}px`, maxHeight: '13rem' }); }
  input.setAttribute('aria-expanded', !ul.hidden); input.removeAttribute('aria-activedescendant');
}
function cerrarSugerencias() {
  const { input } = AUTO; if (!input) return;
  const ul = $(`#${CSS.escape(input.id)}-lista`); if (ul) ul.hidden = true;
  input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); AUTO.input = null;
}
function elegirSugerencia(i) {
  const { input, l } = AUTO, x = l[i]; if (!x) return;
  const [fuente, ...args] = input.dataset.auto.split(':');
  cerrarSugerencias(); ELEGIR_AUTO[fuente](x, input, ...args);
}
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.dataset?.auto) return;
  const abierta = AUTO.input === t && t.getAttribute('aria-expanded') === 'true';
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!abierta) return sugerir(t);
    if (!AUTO.l.length) return;
    AUTO.i = (AUTO.i + (e.key === 'ArrowDown' ? 1 : -1) + AUTO.l.length + (AUTO.i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % AUTO.l.length;
    $$('[role="option"]', $(`#${CSS.escape(t.id)}-lista`)).forEach((o, i) => { o.setAttribute('aria-selected', i === AUTO.i); if (i === AUTO.i) { t.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); } });
  } else if (e.key === 'Enter' && abierta) { e.preventDefault(); elegirSugerencia(Math.max(AUTO.i, 0)); }
  else if (e.key === 'Escape' && abierta) { e.preventDefault(); e.stopPropagation(); cerrarSugerencias(); }
});
document.addEventListener('pointerdown', e => {
  const o = e.target.closest('[data-auto-i]');
  if (o) { e.preventDefault(); return elegirSugerencia(+o.dataset.autoI); }
  if (e.target.closest('.autocompletar__lista')) return e.preventDefault();
  if (e.target.dataset?.auto?.startsWith('campo') && e.target.getAttribute('aria-expanded') === 'false') sugerir(e.target);
});
document.addEventListener('scroll', e => { if (AUTO.input && e.target.classList?.contains('dialogo__cuerpo')) cerrarSugerencias(); }, true);
document.addEventListener('focusout', e => {
  const t = e.target; if (!t.dataset?.auto) return;
  if (AUTO.input === t) cerrarSugerencias();
  const [fuente, f, k] = t.dataset.auto.split(':');
  if (fuente !== 'campo' || !CFG_FORMS[f] || !t.isConnected) return;
  // Texto escrito a mano: vale si coincide con una opción; si no, se descarta
  const F = CFG_FORMS[f], c = F.campos().find(x => x.k === k); if (!c) return;
  const ops = F.opciones(c), actual = ops.find(o => o.value === F.v[k]);
  if (actual?.label === t.value) return;
  const igual = t.value && ops.find(o => [o.label, o.value].some(x => cfgPlano(x) === cfgPlano(t.value)));
  t.value = igual ? igual.label : ''; if ((igual?.value ?? '') !== F.v[k]) cambiarCampo(f, k, igual ? igual.value : '');
});

/* =============================== Formularios =============================== */
/* CFG_FORMS[clave] = { v, errores, n, campos(), opciones(c), pinta } */
const CFG_FORMS = {};
const nuevoForm = (clave, x) => CFG_FORMS[clave] = { v: {}, errores: {}, n: null, opciones(c) { return cfgOpciones(c, this.v); }, ...x };
function campoCfg(f, c) {
  const F = CFG_FORMS[f], v = F.v[c.k], id = `${f}-${c.k}`, e = F.errores[c.k], bloqueado = F.n && c.fijo || c.calculado;
  const comun = `id="${id}" data-cfg-campo="${f}:${c.k}" ${e ? 'aria-invalid="true"' : ''} aria-describedby="${id}-a"`, opcional = cfgObligatorio(c, F.v) || c.tipo === 'si' || bloqueado ? '' : ' <span class="opcional">(opcional)</span>';
  const pie = `<div id="${id}-a">${c.ayuda ? `<p class="campo__ayuda">${esc(c.ayuda)}</p>` : ''}${c.pend ? `<p class="campo__ayuda">${pendiente} ${esc(c.pend)}</p>` : ''}${e ? `<p class="campo__error">${ico('critica')}<span>${esc(e)}</span></p>` : ''}</div>`;
  const cabeza = c.seccion ? `<h3 class="campos-registro__seccion">${esc(c.seccion)}</h3>` : '';
  if (c.tipo === 'si') return `${cabeza}<div class="campo campo--si"><label class="casilla"><input type="checkbox" ${comun} ${v ? 'checked' : ''}>${esc(c.t)}</label>${pie}</div>`;
  if (c.tipo === 'varios') { const l = F.opciones(c); return `${cabeza}<fieldset class="campo campo--ancho"><legend>${esc(c.t)}${opcional}</legend>${l.length ? l.map(o => `<label class="casilla"><input type="checkbox" id="${id}-${o.value}" data-cfg-varios="${f}:${c.k}" value="${esc(o.value)}" ${v?.includes(o.value) ? 'checked' : ''}>${esc(o.label)}</label>`).join('') : '<p class="texto-suave">No hay opciones.</p>'}${pie}</fieldset>`; }
  let control;
  if (bloqueado) control = `<input id="${id}" value="${esc((c.calculado ? F.calculado?.()[c.k] : v) || '—')}" readonly aria-describedby="${id}-a">`;
  else if (c.tipo === 'lista') {
    const l = F.opciones(c), espera = c.dep && !F.v[c.dep[0]];
    control = !c.ref && l.length <= 8 ? `<select ${comun}><option value="">${esc(c.vacio || 'Seleccione')}</option>${l.map(o => `<option value="${esc(o.value)}" ${o.value === v ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`
      : autocompletar(id, `campo:${f}:${c.k}`, espera ? 'Primero complete el campo anterior' : c.vacio || 'Escriba para buscar', '', l.find(o => o.value === v)?.label || '', `${espera ? 'disabled' : ''} ${e ? 'aria-invalid="true"' : ''} aria-describedby="${id}-a"`);
  } else if (c.tipo === 'area') control = `<textarea ${comun} rows="2" maxlength="${c.max || 500}">${esc(v)}</textarea>`;
  else control = `<input ${comun} type="${{ numero: 'number', decimal: 'number', fecha: 'date' }[c.tipo] || 'text'}" ${c.tipo === 'decimal' ? 'step="any"' : ''} ${['texto'].includes(c.tipo) && c.max ? `maxlength="${c.max}"` : ''} ${c.tipo === 'hora' ? 'maxlength="5" inputmode="numeric" placeholder="07:00"' : c.ej ? `placeholder="Ej.: ${esc(c.ej)}"` : ''} value="${esc(v)}">`;
  return `${cabeza}<div class="campo ${c.tipo === 'area' ? 'campo--ancho' : ''}"><label for="${id}">${esc(c.t)}${opcional}</label>${control}${pie}${c.asistente && F.asistente?.() ? asistenteDireccion(f, c.k) : ''}</div>`;
}
const camposCfg = f => CFG_FORMS[f].campos().map(c => campoCfg(f, c)).join('');
const cajaCampos = f => `<div class="campos-registro" id="campos-${f}">${camposCfg(f)}</div>`;
const pintarCampos = f => { const el = $(`#campos-${f}`); if (el) pintar(el, camposCfg(f)); };
function cambiarCampo(f, k, valor) {
  const F = CFG_FORMS[f], c = F.campos().find(x => x.k === k), tenia = F.errores[k];
  F.v[k] = valor; delete F.errores[k];
  // Lo que depende de este campo deja de valer
  F.campos().filter(x => x.dep?.[0] === k || x.filtroPersona && ['pais', 'persona'].includes(k)).forEach(x => { F.v[x.k] = ''; });
  F.alCambiar?.(k);
  if (['lista', 'si'].includes(c?.tipo) || tenia) pintarCampos(f);
}
/** Muestra los errores y lleva el foco al primero. */
function mostrarErrores(f, errores) {
  CFG_FORMS[f].errores = errores; pintarCampos(f);
  $('[aria-invalid="true"]', $(`#campos-${f}`))?.focus();
}

/* ---- Asistente de direcciones (Colombia) ---- */
const CFG_ASISTENTE = () => [
  cfgCampo('via', 'Tipo de vía', 'lista', { req: 1, ops: cfgOpcionesAsistente('Vía') }), cfgCampo('numero', 'Número', 'numero', { req: 1, min: 1 }), cfgCampo('letra', 'Letra', 'texto', { max: 2 }), cfgCampo('bis', 'Bis', 'si'), cfgCampo('cuadrante', 'Cuadrante', 'lista', { ops: ['Norte', 'Sur', 'Este', 'Oeste'], vacio: 'Ninguno' }),
  cfgCampo('generadora', 'Vía generadora', 'numero', { req: 1, min: 1 }), cfgCampo('letra2', 'Letra de la generadora', 'texto', { max: 2 }), cfgCampo('placa', 'Placa', 'numero', { req: 1, min: 0 }), cfgCampo('cuadrante2', 'Cuadrante de la placa', 'lista', { ops: ['Norte', 'Sur', 'Este', 'Oeste'], vacio: 'Ninguno' }), cfgCampo('complemento', 'Complemento', 'lista', { ops: cfgOpcionesAsistente('Unidad'), vacio: 'Ninguno' }), cfgCampo('valor', 'Número del complemento', 'texto', { max: 20 })];
function asistenteDireccion(f, k) {
  CFG_FORMS.armar || nuevoForm('armar', { campos: CFG_ASISTENTE, alCambiar: verArmada });
  return `<details class="asistente-dir" ${CFG_FORMS.armar.abierto ? 'open' : ''}><summary>${ico('asistente')}Armar con el asistente</summary>${cajaCampos('armar')}
    <p class="asistente-dir__vista">Dirección: <strong id="direccion-armada">${esc(cfgArmarDireccion(CFG_FORMS.armar.v)) || '—'}</strong></p>${boton('Usar esta dirección', 'cfg-usar-direccion', `${f}:${k}`, 'suave boton--chico')}</details>`;
}
const verArmada = () => { const el = $('#direccion-armada'); if (el) el.textContent = cfgArmarDireccion(CFG_FORMS.armar.v) || '—'; };
const hayAsistente = pais => cfgParametro('asistenteDir').valor && cfgRegistros('direccion').some(r => r.v.pais === pais && r.v.asistente === 'Colombia (DIAN)');

/* ================================== Ver ================================== */
const historialCfg = r => r.hist.length ? `<h3>Historial de cambios</h3><ol class="linea-tiempo">${[...r.hist].reverse().map(h => `<li class="${h.u === 'sistema' ? 'auto' : ''}"><time>${hora(h.h)}</time><div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))}</small>${h.d ? `<p>${esc(h.d)}</p>` : ''}</div></li>`).join('')}</ol>` : '';
function datosCfg(id, r) {
  const vistos = new Set();
  const l = cfgCampos(id, r.p).filter(c => (c.form === false || cfgAplica(c, r.v)) && c.k !== 'otros' && c.k !== 'capturado' && !vistos.has(c.t) && vistos.add(c.t));
  return `<dl class="datos">${l.map(c => dato(esc(c.t), c.tipo === 'estado' ? etiquetaEstado(r.v[c.k]) : esc(cfgTexto(id, c, r)))).join('')}</dl>`;
}
/** Acciones que permite el estado actual (Estados › Transiciones). */
const botonesEstado = (id, r) => cfgTransiciones(id, r, S.usuario).map(t => t.impide
  ? `<button type="button" class="boton boton--suave" aria-disabled="true" data-ayuda="${esc(t.impide)}">${t.texto}</button>` : boton(t.texto, 'cfg-transitar', `${id}:${r.n}:${t.hacia}`)).join('');
const subtituloCfg = (id, r) => [CFG_TABLAS[id].nombre, CFG_TABLAS[id].estado && (r.activo ? 'Activo' : 'Inactivo'), CFG_TABLAS[id].estado && cfgEnUso(id, r) && 'En uso'].filter(Boolean).join(' · ');
function verCfg(ref) {
  const [id, n] = ref.split(':'), t = CFG_TABLAS[id], r = cfgRegistro(id, n);
  if (t.hijos) return abrirDetalle(id, n);
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg(esc(cfgTitulo(id, r)), subtituloCfg(id, r)) + `<div class="dialogo__cuerpo">${datosCfg(id, r)}${historialCfg(r)}</div>
    <footer class="dialogo__pie">${boton('Cerrar', 'cerrar')}${botonesEstado(id, r)}${t.soloVer || t.sinEditar ? '' : boton('Editar', 'cfg-editar', ref, 'primario', 'editar')}</footer>`);
}
/** Página de un registro con sus tablas de detalle en pestañas. */
function abrirDetalle(id, n, hija = '', q = '') {
  S.config.padre = { tabla: id, n: +n }; S.config.hija = hija;
  if (hija) Object.assign(vistaDe(hija), { q, pag: 1 });
  if (dlg.open) dlg.close();
  ir('catalogo');
}
function detalleCfg() {
  const { tabla: id, n } = S.config.padre, r = cfgRegistro(id, n), t = CFG_TABLAS[id], hija = S.config.hija;
  const propia = id === 'mensajes' ? 'Mensaje' : 'Datos generales', pest = [['', propia], ...t.hijos.map(h => [h, CFG_TABLAS[h].nombre])];
  const cuerpo = hija ? tablaCfg(hija) : id === 'mensajes' ? editorMensaje(r) : `${datosCfg(id, r)}${historialCfg(r)}`;
  return `<div class="detalle-cfg"><div><h2>${esc(cfgTitulo(id, r))}</h2><p class="texto-suave">${subtituloCfg(id, r)}</p></div><div class="detalle-cfg__acciones">${botonesEstado(id, r)}
      ${(t.extra || []).map(([act, dice, i]) => boton(dice, 'cfg-probar', `${act}:${n}`, 'suave', i)).join('')}${id === 'mensajes' ? '' : boton('Editar', 'cfg-editar', `${id}:${n}`, 'primario', 'editar')}</div></div>
    ${pestanasCfg('cfg-hija', pest, hija)}<div role="tabpanel" class="pestana-cfg">${cuerpo}</div>`;
}
const pestanasCfg = (act, l, actual) => `<div class="pestanas pestanas--pagina" role="tablist">${l.map(([k, txt, cuenta]) => `<button type="button" role="tab" data-act="${act}" data-id="${k}" aria-selected="${k === actual}" tabindex="${k === actual ? 0 : -1}">${txt}${cuenta ? ` <small>${cuenta}</small>` : ''}</button>`).join('')}</div>`;

/* ============================= Nuevo y editar ============================= */
function editarCfg(id, n, valores) {
  const t = CFG_TABLAS[id], r = n ? cfgRegistro(id, n) : null, p = r ? r.p : padreDe(id);
  if (!r && t.irA && !valores) return ACCIONES.catalogo(t.irA[0]);
  const f = nuevoForm('registro', { n: r?.n ?? null, v: r ? structuredClone(r.v) : { ...cfgNuevo(id, { p, selector: vistaDe(id).selector }), ...valores }, tabla: id, p,
    campos() { return cfgCamposForm(id, this.v, p); }, calculado() { return cfgCompletar(id, this.v, p); }, asistente: () => false });
  f.despues = valores && (x => { S.config.vin.n = x.n; pintarTodo(); });
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg(r ? `Editar ${esc(cfgTitulo(id, r))}` : esc(t.nuevo), esc(t.nombre))
    + `<form id="form-registro" class="dialogo__form" novalidate><div class="dialogo__cuerpo">${cajaCampos('registro')}</div>
    <footer class="dialogo__pie">${boton('Descartar', 'cerrar')}<button type="submit" class="boton boton--primario">${r ? 'Guardar cambios' : t.irA ? 'Crear tercero' : 'Guardar'}</button></footer></form>`);
  $('#campos-registro :is(input, select, textarea):not([readonly], [disabled])')?.focus();
  cerrarSugerencias();
}
const AVISO_PENDIENTE = ['info', 'Cambio enviado a confirmación', 'Otra persona lo confirma en Configuración › Confirmación de otra persona › Por confirmar. Mientras tanto, todo sigue igual.'];
function guardarCfg() {
  const F = CFG_FORMS.registro, res = cfgGuardar(F.tabla, F.n, F.v, contexto(), F.p);
  if (res.errores) return mostrarErrores('registro', res.errores);
  const titulo = cfgTitulo(F.tabla, res.registro);
  if (res.pendiente) { dlg.close(); pintarTodo(); return aviso(...AVISO_PENDIENTE); }
  if (res.nuevo) { const v = vistaDe(F.tabla); v.pag = cfgPaginaDe(F.tabla, v, F.p, res.registro.n); }
  dlg.close(); pintarTodo(); F.despues?.(res.registro);
  if (res.nuevo) aviso('exito', 'Registro creado', `«${titulo}» ya aparece en la lista.`);
  else if (!res.cambios.length) aviso('info', 'Sin cambios', 'El registro quedó igual.');
  else aviso('exito', 'Cambios guardados', `${res.cambios.length === 1 ? 'Cambió' : 'Cambiaron'} ${res.cambios.join(', ').toLowerCase()}.`);
}

/* ================= Eliminar, deshabilitar y cambiar de estado ================= */
function eliminarCfg(ref) {
  const [id, n] = ref.split(':'), r = cfgRegistro(id, n), t = esc(cfgTitulo(id, r)), usado = cfgEnUso(id, r), puedeApagar = CFG_TABLAS[id].estado && r.activo;
  dlg.dataset.op = '';
  const cuerpo = usado
    ? `<div class="mensaje mensaje--devuelta">${ico('advertencia')}<div><strong>Este registro está en uso</strong><p>${CFG_TABLAS[id].estado ? 'Otros registros lo usan y deben conservarlo. Puede deshabilitarlo: deja de aparecer en las listas, pero sigue en el historial.' : 'Otros registros lo usan. Cámbielos antes de eliminarlo.'}</p></div></div>`
    : `<p>Se eliminará <strong>${t}</strong> de ${esc(CFG_TABLAS[id].nombre.toLowerCase())}. Esta acción no se puede deshacer.</p>`;
  mostrar(dlg, cabezaDlg(usado ? `No se puede eliminar ${t}` : `¿Eliminar ${t}?`, 'Confirme la acción') + `<div class="dialogo__cuerpo">${cuerpo}</div><footer class="dialogo__pie">${boton('Cancelar', 'cerrar')}${usado
    ? (puedeApagar ? boton('Deshabilitar', 'cfg-activo', ref, 'primario') : '') : boton('Eliminar', 'cfg-confirmar-eliminar', ref, 'peligro-solido', 'papelera')}</footer>`);
}
/** Pide el motivo y luego ejecuta la acción. */
function pedirMotivo(titulo, sub, verbo, hacer) {
  nuevoForm('motivo', { v: { motivo: '' }, hacer, campos: () => [cfgCampo('motivo', 'Motivo', 'area', { req: 1, max: 500, ayuda: 'De 5 a 500 caracteres. Queda en el historial.' })] });
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg(titulo, sub) + `<form id="form-motivo" class="dialogo__form" novalidate><div class="dialogo__cuerpo">${cajaCampos('motivo')}</div><footer class="dialogo__pie">${boton('Cancelar', 'cerrar')}<button type="submit" class="boton boton--primario">${verbo}</button></footer></form>`);
  $('#motivo-motivo').focus();
}
function confirmarMotivo() {
  const m = CFG_FORMS.motivo.v.motivo.trim();
  if (m.length < 5) return mostrarErrores('motivo', { motivo: 'Escriba el motivo, de 5 a 500 caracteres.' });
  dlg.close(); CFG_FORMS.motivo.hacer(m);
}
function cambiarActivo(ref) {
  const [id, n] = ref.split(':'), r = cfgRegistro(id, n), t = cfgTitulo(id, r), activo = !r.activo;
  const hacer = (motivo = '') => {
    cfgCambiarActivo(id, n, activo, contexto(), motivo);
    if (dlg.open) dlg.close();
    pintarTodo(); $(`[data-act="cfg-activo"][data-id="${ref}"]`)?.focus();
    if (r.activo !== activo) return aviso(...AVISO_PENDIENTE);
    aviso('exito', activo ? 'Registro activo' : 'Registro deshabilitado', `«${t}» ${activo ? 'vuelve a aparecer' : 'ya no aparece'} en las listas. El cambio se guardó al instante.`);
  };
  if (!activo && CFG_TABLAS[id].motivo) return pedirMotivo(`Deshabilitar ${esc(t)}`, 'Deja de aparecer en las listas, pero sigue en el historial', 'Deshabilitar', hacer);
  hacer();
}
function transitarCfg(ref) {
  const [id, n, hacia] = ref.split(':'), r = cfgRegistro(id, n), t = cfgTransiciones(id, r, S.usuario).find(x => x.hacia === hacia);
  const hacer = (motivo = '') => {
    if (!cfgTransitar(id, n, hacia, contexto(), motivo)) return aviso('advertencia', 'No se pudo cambiar el estado', 'Revise el registro e intente de nuevo.');
    if (dlg.open) dlg.close();
    pintarTodo(); aviso('exito', 'Estado actualizado', `«${cfgTitulo(id, r)}» quedó en ${hacia.toLowerCase()}.`);
  };
  if (t.motivo) return pedirMotivo(`${t.texto}: ${esc(cfgTitulo(id, r))}`, `Pasará a ${hacia.toLowerCase()}`, t.texto, hacer);
  hacer();
}

/* ================================= Pruebas ================================= */
function abrirPrueba(ref) {
  const [cual, n] = ref.split(':'), p = CFG_PRUEBAS[cual], t = cual === 'probar-canal' ? 'canales' : cual === 'vista-direccion' ? 'direccion' : 'identificacion', r = cfgRegistro(t, n);
  nuevoForm('prueba', { cual, n: null, reg: +n, v: Object.fromEntries(p.campos.map(c => [c.k, c.inicial ?? ''])), campos: () => p.campos, asistente: () => hayAsistente(r.v.pais),
    opciones(c) { return cual === 'vista-direccion' && c.k === 'ciudad' ? cfgCiudadesDe(r.v.pais) : cfgOpciones(c, this.v); } });
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg(p.titulo, esc(cfgTitulo(t, r))) + `<form id="form-prueba" class="dialogo__form" novalidate><div class="dialogo__cuerpo">${avisoPendiente(p.pend)}<p class="texto-suave prueba__nota">${p.nota}</p>${cajaCampos('prueba')}<div id="prueba-resultado" role="status"></div></div>
    <footer class="dialogo__pie">${boton('Cerrar', 'cerrar')}<button type="submit" class="boton boton--primario">${p.boton}</button></footer></form>`);
}
function ejecutarPrueba() {
  const F = CFG_FORMS.prueba, res = cfgProbar(F.cual, F.v, F.reg);
  $('#prueba-resultado').innerHTML = '';
  if (res.errores) return mostrarErrores('prueba', res.errores);
  F.errores = {}; pintarCampos('prueba');
  $('#prueba-resultado').innerHTML = `<div class="mensaje ${res.ok ? 'mensaje--exito' : 'mensaje--error'}">${ico(res.ok ? 'check' : 'critica')}<div><strong>${res.titulo}</strong>${res.lineas.map(l => `<p>${esc(l)}</p>`).join('')}</div></div>`;
  $('#prueba-resultado').scrollIntoView({ block: 'nearest' });
}

/* ================================ Entradas ================================ */
/** Atiende lo que se escribe o elige en Configuración. Devuelve true si era suyo. */
function entradaConfiguracion(t) {
  const d = t.dataset;
  if (d.auto) {
    const [fuente, a, b] = d.auto.split(':');
    if (fuente === 'global') { S.config.q = t.value; const l = $('#lista-configuracion'); if (l) pintar(l, listaConfiguracion()); }
    else if (fuente === 'parametros') { S.config.par.q = t.value; pintar($('#lista-parametros'), listaParametros()); }
    else if (fuente === 'tabla') { Object.assign(vistaDe(a), { q: t.value, pag: 1 }); pintarTabla(a); }
    else { CFG_FORMS[a].v[b] = ''; }
    sugerir(t); return true;
  }
  if (d.cfgCampo) { const [f, k] = d.cfgCampo.split(':'); cambiarCampo(f, k, t.type === 'checkbox' ? t.checked : t.value); return true; }
  if (d.cfgVarios) { const [f, k] = d.cfgVarios.split(':'), v = CFG_FORMS[f].v; v[k] = t.checked ? [...(v[k] || []), t.value] : v[k].filter(x => x !== t.value); return true; }
  if (d.cfgFiltro) { const [id, k] = d.cfgFiltro.split(':'), v = vistaDe(id); v.pag = 1; if (k === '*') { v.selector = t.value; v.filtros = {}; } else v.filtros[k] = t.value; pintarTabla(id); return true; }
  if (d.cfgCasilla) { const [id, k] = d.cfgCasilla.split(':'), v = vistaDe(id); v.pag = 1; v.casillas[k] = t.checked; pintarTabla(id); return true; }
  if (d.cfgPor) { Object.assign(vistaDe(d.cfgPor), { por: +t.value, pag: 1 }); pintarTabla(d.cfgPor); return true; }
  return entradaEspecial(t);
}

const ACCIONES_REGISTROS = {
  'cfg-ver': verCfg,
  'cfg-editar': ref => { const [id, n] = ref.split(':'); editarCfg(id, n); },
  'cfg-nuevo': id => editarCfg(id, null),
  'cfg-eliminar': eliminarCfg,
  'cfg-confirmar-eliminar': ref => { const [id, n] = ref.split(':'), t = cfgTitulo(id, cfgRegistro(id, n)); cfgEliminar(id, n); dlg.close(); pintarTodo(); aviso('exito', 'Registro eliminado', `«${t}» ya no está en la lista.`); },
  'cfg-activo': cambiarActivo,
  'cfg-enlinea': ref => {
    const [id, n, k] = ref.split(':'), r = cfgRegistro(id, n), e = cfgCambiarEnLinea(id, n, k, !r.v[k], contexto());
    pintarTabla(id); pintarMarco();
    if (e) aviso('advertencia', 'No se guardó el cambio', e); else if (cfgEnEspera(id, n)) aviso(...AVISO_PENDIENTE); else aviso('exito', 'Cambio guardado', `«${cfgTitulo(id, r)}» se actualizó al instante.`);
  },
  'cfg-transitar': transitarCfg,
  'cfg-ordenar': ref => { const [id, k] = ref.split(':'), v = vistaDe(id); Object.assign(v, { dir: v.col === k && v.dir === 'asc' ? 'desc' : 'asc', col: k }); pintarTabla(id); },
  'cfg-pagina': ref => { const [id, n] = ref.split(':'); vistaDe(id).pag = +n; pintarTabla(id); },
  'cfg-limpiar': id => { const v = vistaDe(id), ini = cfgVistaInicial(id); Object.assign(v, { q: '', filtros: {}, casillas: ini.casillas, pag: 1 }); pintarTodo(); $(`#busca-${id}`)?.focus(); },
  'cfg-hija': k => { S.config.hija = k; pintarTodo(); $(`[data-act="cfg-hija"][data-id="${k}"]`)?.focus(); },
  'cfg-copiar': () => { const n = cfgCopiarLunes(S.config.padre.n, contexto()); pintarTodo(); if (n) aviso('exito', 'Horario copiado', 'Martes a viernes quedaron con las franjas del lunes.'); else aviso('advertencia', 'El lunes no tiene franjas', 'Agregue primero el horario del lunes.'); },
  'cfg-probar': abrirPrueba,
  'cfg-usar-direccion': ref => { const [f, k] = ref.split(':'), t = cfgArmarDireccion(CFG_FORMS.armar.v); if (!t) return aviso('advertencia', 'Faltan datos de la dirección', 'Complete tipo de vía, número, vía generadora y placa.'); CFG_FORMS[f].v[k] = t; delete CFG_FORMS[f].errores[k]; CFG_FORMS.armar = null; pintarCampos(f); $(`#${f}-${k}`)?.focus(); }
};
const FORMULARIOS_REGISTROS = { 'form-registro': guardarCfg, 'form-motivo': confirmarMotivo, 'form-prueba': ejecutarPrueba };
