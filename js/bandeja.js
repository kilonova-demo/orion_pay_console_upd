/* ==========================================================================
   ORION · Lista de Mis tareas, orden por columnas y recorrido del detalle
   Pedido del 22-dic-2026. El alcance son muchas transacciones, así que:
   - Cada persona filtra su bandeja por proveedor, negocio, tipo, etapa o alerta,
     y puede agruparla para tratar juntas las de un mismo proveedor.
   - Cierre en bloque: elige muchas (una a una, por grupo o todas) y las cierra
     de una vez. Autorizar, enviar a la siguiente etapa o confirmar el pago, según
     su perfil. Lo que todavía pide datos se abre una a una.
   - Se ve como lista (por defecto) o en tabla, con 10 tareas por página.
   - La casilla va a la derecha y la acción en bloque aparece abajo al elegir.
   - Las tablas se ordenan con las flechas de cada encabezado.
   - El detalle tiene Anterior y Siguiente, en el orden en que se ve la tabla.
   ========================================================================== */
'use strict';

const BANDEJA_VACIA = { q: '', proveedor: '', negocio: '', tipo: '', etapa: '', urgencia: '', alerta: '', agrupar: '' };
const CAMPOS_BANDEJA = ['proveedor', 'negocio', 'tipo', 'etapa', 'urgencia'];

/* ---- Orden por columnas ---- */
const ORDEN_ETAPAS = ['registro', 'devuelta', 'complemento', 'autorizacion', 'pagar', 'pagada', 'rechazada'];
const COMPARAR = {
  // Plazo ascendente = lo más urgente primero; las cerradas al final
  plazo: (a, b) => abierta(b) - abierta(a) || (abierta(a) ? porUrgencia(a, b) : b.id.localeCompare(a.id)),
  operacion: (a, b) => a.id.localeCompare(b.id),
  proveedor: (a, b) => terceroDe(a).localeCompare(terceroDe(b), 'es'),
  etapa: (a, b) => ORDEN_ETAPAS.indexOf(a.etapa) - ORDEN_ETAPAS.indexOf(b.etapa),
  responsable: (a, b) => (a.asig ? nombre(a.asig) : '').localeCompare(b.asig ? nombre(b.asig) : '', 'es'),
  valor: (a, b) => valor(a) - valor(b)
};
/** Los atajos del selector «Ordenar por» del tablero equivalen a una columna y un sentido. */
const ORDEN_ATAJOS = { urgencia: ['plazo', 'asc'], valor: ['valor', 'desc'], recientes: ['operacion', 'desc'] };

function ordenarPor(l, tabla) {
  const { col, dir } = S.ordenCol[tabla], f = COMPARAR[col], s = dir === 'desc' ? -1 : 1;
  return [...l].sort((a, b) => s * f(a, b) || COMPARAR.plazo(a, b));
}
/** Encabezado con flechas. Sin columna, es un encabezado normal. */
function encabezado(tabla, col, texto, clase = '') {
  if (!col) return `<th role="columnheader" scope="col" class="${clase}">${texto}</th>`;
  const o = S.ordenCol[tabla], activo = o.col === col;
  const dice = activo ? (o.dir === 'asc' ? 'ascending' : 'descending') : 'none';
  return `<th role="columnheader" scope="col" class="${clase}" aria-sort="${dice}"><button type="button" class="orden ${activo ? `orden--${o.dir}` : ''}" data-act="ordenar" data-id="${tabla}:${col}" title="Ordenar por ${texto.toLowerCase()}">${texto}<span class="orden__flechas" aria-hidden="true"><i></i><i></i></span></button></th>`;
}
function cambiarOrden(id) {
  const [tabla, col] = id.split(':'), o = S.ordenCol[tabla];
  S.ordenCol[tabla] = { col, dir: o.col === col ? (o.dir === 'asc' ? 'desc' : 'asc') : col === 'valor' ? 'desc' : 'asc' };
  if (tabla === 'ops') S.orden = Object.entries(ORDEN_ATAJOS).find(([, [c, d]]) => c === col && d === S.ordenCol.ops.dir)?.[0] || 'columna';
  pintarTodo();
}
function elegirAtajoOrden(v) {
  S.orden = v;
  const [col, dir] = ORDEN_ATAJOS[v] || ORDEN_ATAJOS.urgencia;
  S.ordenCol.ops = { col, dir };
  pintarTodo();
}

/* ---- Filtros y grupos de la bandeja ---- */
const CLAVE_GRUPO = {
  proveedor: o => [terceroDe(o), terceroDe(o)],
  negocio: o => [negocioDe(o), negocioDe(o)],
  tipo: o => [tipoTexto(o), tipoTexto(o)],
  etapa: o => [etapaTexto(o), etapaTexto(o)],
  urgencia: o => [modUrgencia(o), modNombreUrgencia(modUrgencia(o))]
};
function filtrarBandeja(l) {
  const b = S.band, q = llano(b.q.trim()), niveles = MOD_VENCE.find(([k]) => k === b.alerta)?.[2];
  return l.filter(o => CAMPOS_BANDEJA.every(k => !b[k] || CLAVE_GRUPO[k](o)[0] === b[k])
    && (!niveles || !nivel(o).fin && niveles.includes(nivel(o).n))
    && (!q || llano(`${o.id} ${terceroDe(o)} ${o.modulo ? '' : `${PROVEEDORES[o.proveedor].id} ${o.prefijo}-${o.numero}`} ${asuntoDe(o)}`).includes(q)));
}
const hayFiltrosBandeja = () => Object.entries(S.band).some(([k, v]) => k !== 'agrupar' && v);
/** Siempre a la vista: buscar, ordenar y vencimiento. Los demás filtros se despliegan. */
function filtrosBandeja(l) {
  const b = S.band, { col, dir } = S.ordenCol.bandeja, tabla = S.vistaBandeja === 'tabla';
  // Solo se ofrecen los valores que hay en la lista
  const unicos = k => [...new Map(l.map(CLAVE_GRUPO[k])).entries()].sort((x, y) => x[1].localeCompare(y[1], 'es'));
  const sel = (k, t, pares, todos = 'Todos') => `<label class="filtro">${t}<select id="b-${k}" data-band="${k}"><option value="">${todos}</option>${pares.map(([v, n]) => `<option value="${esc(v)}" ${b[k] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  const atajo = Object.keys(ORDEN_ATAJOS).find(k => ORDEN_ATAJOS[k][0] === col && ORDEN_ATAJOS[k][1] === dir);
  const activos = [...CAMPOS_BANDEJA, 'agrupar'].filter(k => b[k]).length;
  return `<div class="correo__barra" role="search" aria-label="Filtrar sus tareas">
    <label class="correo__buscar"><span class="solo-lector">Buscar</span><span class="buscar">${ico('buscar')}<input id="b-q" type="search" data-band="q" value="${esc(b.q)}" placeholder="Número, tercero o asunto"></span></label>
    ${tabla ? '' : `<label class="cola__orden">Ordenar por <select id="b-orden" data-band-orden>${[['urgencia', 'Vencimiento'], ['valor', 'Mayor valor'], ['recientes', 'Más recientes'], ...(atajo ? [] : [['', 'Columna del encabezado']])].map(([k, t]) => `<option value="${k}" ${k === (atajo || '') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`}
    <button type="button" class="boton boton--suave boton--chico" data-act="mt-filtros" data-id="" aria-expanded="${S.mt.filtros}" aria-controls="correo-filtros">${ico('filtro')}${activos ? `Más filtros (${activos})` : 'Más filtros'}</button></div>
    ${S.mt.filtros ? `<div class="filtros filtros--bandeja" id="correo-filtros">${sel('proveedor', 'Tercero', unicos('proveedor'))}${sel('negocio', 'Negocio', unicos('negocio'))}${sel('tipo', 'Tipo de operación', unicos('tipo'))}${sel('etapa', 'Etapa', unicos('etapa'), 'Todas')}${sel('urgencia', 'Urgencia', CFG_URGENCIAS, 'Todas')}
    ${sel('agrupar', 'Agrupar por', [['proveedor', 'Tercero'], ['negocio', 'Negocio'], ['tipo', 'Tipo de operación'], ['etapa', 'Etapa'], ['urgencia', 'Urgencia']], 'Sin agrupar')}</div>` : ''}
    <div class="correo__segunda">${atajosVence(l)}${hayFiltrosBandeja() || b.agrupar ? boton('Quitar filtros', 'band-limpiar', '', 'texto boton--chico', 'x') : ''}
      <div class="selector" role="group" aria-label="Ver las tareas como">${[['tarjetas', 'Lista'], ['tabla', 'Tabla']].map(([k, t]) => `<button type="button" data-act="band-vista" data-id="${k}" aria-pressed="${S.vistaBandeja === k}">${t}</button>`).join('')}</div></div>`;
}

/* ---- Cierre en bloque ---- */
const CIERRES = {
  autorizar: { verbo: 'Autorizar', hecho: ['operación autorizada', 'operaciones autorizadas'] },
  enviar: { verbo: 'Enviar a la siguiente etapa', hecho: ['operación enviada', 'operaciones enviadas'] },
  pagar: { verbo: 'Confirmar el pago', hecho: ['pago confirmado', 'pagos confirmados'] }
};
/** Lista para enviar: sus datos ya pasan la validación (el motivo del retraso se pide en el bloque). */
const listaParaEnviar = o => !Object.keys(validar(clonar(o))).some(k => k !== 'justificacion');
/** Qué puede cerrar la persona de una vez; null si hay que abrirla. */
function cierreDe(o, u = S.usuario) {
  if (o.modulo) return null; // los otros módulos se resuelven una a una
  if (o.etapa === 'autorizacion' && firmaPendiente(o, u)) return 'autorizar';
  if (o.asig !== u || !abierta(o)) return null;
  if (o.etapa === 'pagar') return puede('pagar') ? 'pagar' : null;
  return ['registro', 'complemento', 'devuelta'].includes(o.etapa) && listaParaEnviar(o) ? 'enviar' : null;
}
const visiblesBandeja = () => ordenarPor(filtrarBandeja(tareasEnTipo()), 'bandeja');
const cerrablesDe = l => l.filter(o => cierreDe(o)).map(o => o.id);
function elegir(ids, si) { S.elegidas = si ? [...new Set([...S.elegidas, ...ids])] : S.elegidas.filter(x => !ids.includes(x)); }
const casilla = (atrib, todas, algunas, dice) => `<input type="checkbox" ${atrib} ${todas ? 'checked' : ''} ${!todas && algunas ? 'data-mixta' : ''} aria-label="${dice}">`;

/** Lo que pide atención en una operación: vencida, listas cautelares o el motivo de la devolución. */
const motivosDe = o => o.modulo ? (o.motivo ? `<p class="cola__motivo">${ico('devolver')}<span>${esc(o.motivo)}</span></p>` : '') : `${debeJustificar(o) ? `<p class="cola__motivo cola__motivo--vencida">${ico('comentario')}Vencida: explique el motivo al continuar</p>` : ''}${o.listas.resultado === 'posible' ? `<p class="cola__motivo cola__motivo--listas">${ico('escudo')}Posible coincidencia en listas cautelares</p>` : ''}${o.etapa === 'devuelta' ? `<p class="cola__motivo">${ico('devolver')}<span>${esc(o.motivo)}</span></p>` : ''}`;
/** Va al final de la fila, a la derecha. Lo que pide datos no se elige: se abre. */
function casillaDe(o) {
  const c = cierreDe(o);
  return c ? `<label class="cola__casilla" title="Elegir"><input type="checkbox" data-elegir="${o.id}" ${S.elegidas.includes(o.id) ? 'checked' : ''} aria-label="Elegir ${o.id} para ${CIERRES[c].verbo.toLowerCase()}"></label>` : '<span class="cola__casilla" aria-hidden="true"></span>';
}
const claseFilaBandeja = o => `${S.vivo.recien === o.id ? 'recien' : ''} ${S.elegidas.includes(o.id) ? 'fila--elegida' : ''} ${o.vista || !abierta(o) ? '' : 'fila--nueva'}`;
/** Urgencia distinta de Medio, quién la tiene abierta y, en las del equipo, a cargo de quién está. */
const chipsDe = o => `${modUrgencia(o) === 'medio' ? '' : chipUrgencia(o)}${chipPresencia(o.id)}${S.mt.modulo === 'equipo' ? `<span class="a-cargo">${ico('persona')}${esc(o.modulo ? nombre(o.asig) : responsable(o))}</span>` : ''}`;
const chipTarea = o => o.modulo ? `<span class="etapa">${ico('doc')}${etapaTexto(o)}</span>` : chipEtapa(o);
/** Un renglón de la lista. Toda la fila abre el detalle; la acción y la casilla quedan encima. */
function tarjetaBandeja(o) {
  const v = nivel(o), k = v.fin ? { clave: 'atiempo', icono: 'check' } : NIVELES[v.n];
  return `<li class="cola__fila cola__fila--${k.clave} ${claseFilaBandeja(o)}"><i class="correo__punto correo__punto--${moduloDe(o)}" title="${MOD_MODULOS.find(m => m.id === moduloDe(o)).nombre}"></i>
    <div class="cola__dato"><button type="button" class="cola__abrir" data-act="ver" data-id="${o.id}" aria-label="Abrir ${o.id}: ${esc(asuntoDe(o))}">${esc(asuntoDe(o))}</button><small>${esc(terceroDe(o))}</small>
      <small><span>${o.id}</span> · <span>${esc(negocioDe(o))}</span> · <span>${esc(tipoTexto(o))}</span></small>${motivosDe(o)}<div class="cola__chips">${chipTarea(o)}${chipsDe(o)}</div></div>
    ${plazo(o, true, true)}<span class="cola__valor">${dinero(valor(o))}</span><div class="cola__accion">${accionBandeja(o)}</div>${casillaDe(o)}</li>`;
}
function filaBandeja(o) {
  const td = (t, h, c = '') => `<td role="cell" data-col="${t}" class="${c}">${h}</td>`, v = nivel(o);
  return `<tr role="row" class="${v.fin ? '' : `fila--${NIVELES[v.n].clave}`} ${claseFilaBandeja(o)}">${td('Plazo', plazo(o))}
    ${td('Operación', `<button type="button" class="enlace" data-act="ver" data-id="${o.id}">${o.id}</button><small>${esc(asuntoDe(o))}</small><small class="tipo-op">${esc(tipoTexto(o))}</small>${motivosDe(o)}`)}
    ${td('Tercero', `${esc(terceroDe(o))}<small>${esc(negocioDe(o))}</small>`)}${td('Etapa', `<div class="cola__chips">${chipTarea(o)}${chipsDe(o)}</div>`)}
    ${td('Valor neto', `<span class="cifra">${dinero(valor(o))}</span>`, 'der')}${td('Acciones', accionBandeja(o))}${td('Elegir', casillaDe(o))}</tr>`;
}
function tablaBandeja(todas) {
  const l = visiblesBandeja(), puedenCerrar = cerrablesDe(l), tarjetas = S.vistaBandeja === 'tarjetas';
  S.recorrido = l.map(o => o.id);
  S.elegidas = S.elegidas.filter(id => todas.some(o => o.id === id && cierreDe(o)));
  const filtros = filtrosBandeja(todas);
  if (!l.length) return filtros + vacio('Ninguna tarea coincide', 'Quite un filtro o busque con otro dato.');
  const suma = S.elegidas.map(op).reduce((s, o) => s + valor(o), 0);
  const marcadas = puedenCerrar.filter(id => S.elegidas.includes(id)).length;
  const conteo = `<div class="cola__barra"><p class="texto-suave" role="status">${l.length === todas.length ? plural(todas.length, 'tarea', 'tareas') : `${l.length} de ${todas.length} tareas`}</p>${puedenCerrar.length ? `<label class="masiva__todas">Elegir las ${puedenCerrar.length} que puede cerrar${casilla('data-elegir-todas', marcadas === puedenCerrar.length, marcadas > 0, 'Elegir todas')}</label>` : ''}</div>`;
  // Aparece al elegir y se queda abajo, a la vista, mientras se recorre la lista
  const masiva = S.elegidas.length ? `<div class="masiva masiva--fija" role="region" aria-label="Cierre en bloque"><p class="masiva__suma" aria-live="polite"><strong>${plural(S.elegidas.length, 'elegida', 'elegidas')}</strong> · ${dinero(suma)}</p>
      ${boton('Quitar selección', 'mt-ninguna', '', 'texto boton--chico')}${boton(`Cerrar seleccionadas (${S.elegidas.length})`, 'cerrar-masivo', '', 'primario boton--chico', 'check')}</div>` : '';
  // Agrupadas: cada grupo con su total y una casilla para elegirlo entero
  const grupos = new Map();
  if (S.band.agrupar) l.forEach(o => { const [k, t] = CLAVE_GRUPO[S.band.agrupar](o); (grupos.get(k) ?? grupos.set(k, { t, ops: [] }).get(k)).ops.push(o); });
  const enOrden = S.band.agrupar ? [...grupos.values()].flatMap(g => g.ops) : l;
  S.recorrido = enOrden.map(o => o.id); // Siguiente sigue el orden en pantalla
  // Máximo 10 por página. Al cambiar un filtro, el orden o la persona se vuelve a la primera
  const pag = S.pagBandeja, clave = JSON.stringify([S.band, S.mt.modulo, S.ordenCol.bandeja, S.usuario]);
  if (clave !== pag.clave) Object.assign(pag, { clave, n: 1 });
  pag.n = Math.max(1, Math.min(pag.n, Math.ceil(l.length / pag.por)));
  const pagina = enOrden.slice((pag.n - 1) * pag.por, pag.n * pag.por);
  const cabezaGrupo = (k, g) => {
    const ids = cerrablesDe(g.ops), si = ids.filter(id => S.elegidas.includes(id)).length;
    return `<span class="grupo__titulo"><strong>${esc(g.t)}</strong></span>
        <span class="grupo__datos">${plural(g.ops.length, 'tarea', 'tareas')} · ${dinero(g.ops.reduce((s, o) => s + valor(o), 0))}${ids.length ? ` · ${plural(ids.length, 'lista', 'listas')} para cerrar` : ''}</span>${ids.length ? `<label class="cola__casilla">${casilla(`data-elegir-grupo="${esc(k)}"`, si === ids.length, si > 0, `Elegir el grupo ${g.t}`)}</label>` : ''}`;
  };
  const bloques = S.band.agrupar ? [...grupos].map(([k, g]) => [cabezaGrupo(k, g), g.ops.filter(o => pagina.includes(o))]).filter(([, ops]) => ops.length) : [['', pagina]];
  const cuerpo = tarjetas
    ? bloques.map(([cabeza, ops]) => `${cabeza ? `<div class="cola__grupo">${cabeza}</div>` : ''}<ul class="cola">${ops.map(tarjetaBandeja).join('')}</ul>`).join('')
    : `<div class="tabla-marco"><table class="tabla tabla--bandeja" role="table"><caption class="solo-lector">Tareas a su cargo. Use las flechas de los encabezados para ordenar.</caption>
  <thead role="rowgroup"><tr role="row">${encabezado('bandeja', 'plazo', 'Plazo')}${encabezado('bandeja', 'operacion', 'Operación')}${encabezado('bandeja', 'proveedor', 'Tercero')}${encabezado('bandeja', 'etapa', 'Etapa')}${encabezado('bandeja', 'valor', 'Valor neto', 'der')}${encabezado('bandeja', '', 'Acciones')}<th role="columnheader" scope="col"><span class="solo-lector">Elegir</span></th></tr></thead>
  ${bloques.map(([cabeza, ops]) => `<tbody role="rowgroup" class="${cabeza ? 'grupo' : ''}">${cabeza ? `<tr role="row" class="grupo__cabeza"><th role="rowheader" scope="rowgroup" colspan="7">${cabeza}</th></tr>` : ''}${ops.map(filaBandeja).join('')}</tbody>`).join('')}</table></div>`;
  queueMicrotask(() => $$('[data-mixta]').forEach(c => { c.indeterminate = true; }));
  return `${filtros}${conteo}${cuerpo}${l.length > pag.por ? paginado(l.length, pag, 'band-pagina', false, 'tareas') : ''}${masiva}`;
}
function irAPaginaBandeja(n) {
  S.pagBandeja.n = +n; $('#cola').innerHTML = colaTareas();
  $('.correo__lista').scrollIntoView({ block: 'start' }); $('#t-cola').focus({ preventScroll: true });
  $('#voz-suave').textContent = `Página ${S.pagBandeja.n}`;
}

function dialogoCierre() {
  const ops = S.elegidas.map(op).filter(o => o && cierreDe(o));
  if (!ops.length) return;
  const total = ops.reduce((s, o) => s + valor(o), 0), vencidas = ops.filter(debeJustificar);
  const porTipo = Object.keys(CIERRES).map(k => [k, ops.filter(o => cierreDe(o) === k)]).filter(([, l]) => l.length);
  Object.assign(dlg.dataset, { op: '', nivel: '' });
  mostrar(dlg, cabezaDlg(`Cerrar ${plural(ops.length, 'operación', 'operaciones')}`, `Suman ${dinero(total)}`) + `
  <form class="dialogo__form" id="form-masivo" novalidate><div class="dialogo__cuerpo">
    ${porTipo.map(([k, l]) => `<h3 class="masivo__titulo">${CIERRES[k].verbo} · ${l.length}</h3><ul class="masivo__lista">${l.map(o => `<li><span><strong>${o.id}</strong><small>${esc(PROVEEDORES[o.proveedor].nombre)} · ${esc(tipoDe(o).nombre)}</small></span><span class="cifra">${dinero(valor(o))}</span></li>`).join('')}</ul>`).join('')}
    ${vencidas.length ? `<div class="campo"><label for="mas-retraso">Por qué se vencieron ${vencidas.map(o => o.id).join(', ')}</label><textarea id="mas-retraso" rows="2" maxlength="500" aria-required="true" aria-describedby="mas-error"></textarea><p class="campo__error" id="mas-error" hidden></p></div>` : ''}
    <p class="texto-suave">Cada operación queda con su propio registro en el historial. Las que necesitan otra firma siguen esperándola.</p></div>
    <footer class="dialogo__pie">${boton('Cancelar', 'cerrar', '', 'suave')}<button type="submit" class="boton boton--primario">${ico('check')}Cerrar ${ops.length}</button></footer></form>`);
}
function confirmarCierre() {
  const ops = S.elegidas.map(op).filter(o => o && cierreDe(o)), r = $('#mas-retraso');
  if (r && r.value.trim().length < 10) { const e = $('#mas-error'); e.hidden = false; e.textContent = 'Explique por qué se vencieron, con al menos 10 caracteres.'; r.setAttribute('aria-invalid', 'true'); return r.focus(); }
  cerrarDialogos();
  const cuenta = {}, antes = S.vivo.callado, lote = `LOTE-${String(S.ahora).padStart(4, '0')}`;
  S.vivo.callado = true; // un solo aviso al final, no uno por operación
  ops.forEach((o, i) => {
    const c = cierreDe(o);
    if (r && debeJustificar(o)) { anotar(o, S.usuario, 'Justificó el retraso', r.value.trim()); o.justificada = true; }
    if (c === 'autorizar') autorizar(o, 'Cierre en bloque');
    else if (c === 'pagar') pagar(o, `${lote}-${i + 1}`, HOY);
    else if (pasoDe(o) === 'registro') enviarRegistro(o); else enviarComplemento(o);
    cuenta[c] = (cuenta[c] || 0) + 1;
  });
  S.vivo.callado = antes; S.elegidas = [];
  aviso('exito', `${plural(ops.length, 'operación cerrada', 'operaciones cerradas')}`, Object.entries(cuenta).map(([k, n]) => `${n} ${n === 1 ? CIERRES[k].hecho[0] : CIERRES[k].hecho[1]}`).join(', ') + '.');
  pintarTodo();
}

/* ---- Anterior y Siguiente en el detalle ---- */
function recorridoDe(id) {
  const i = S.recorrido.indexOf(id);
  if (i < 0 || S.recorrido.length < 2) return '';
  const ir = (j, t, icono) => j >= 0 && j < S.recorrido.length ? `<button type="button" class="boton boton--suave boton--chico" data-act="ver" data-id="${S.recorrido[j]}" aria-label="${t}: ${S.recorrido[j]}">${t === 'Anterior' ? ico(icono) : ''}${t}${t === 'Siguiente' ? ico(icono) : ''}</button>` : `<button type="button" class="boton boton--suave boton--chico" disabled>${t}</button>`;
  return `<nav class="dialogo__recorrido" aria-label="Recorrer las operaciones de la tabla">${ir(i - 1, 'Anterior', 'atras')}<span>${i + 1} de ${S.recorrido.length}</span>${ir(i + 1, 'Siguiente', 'flecha')}</nav>`;
}

const ACCIONES_BANDEJA = {
  ordenar: cambiarOrden,
  'band-vista': v => { S.vistaBandeja = v; guardarLista('orion-vista-bandeja', v); pintarTodo(); },
  'band-pagina': irAPaginaBandeja,
  'cerrar-masivo': dialogoCierre,
  'autorizar-masivo': dialogoCierre,
  'band-limpiar': () => { S.band = { ...BANDEJA_VACIA }; pintarTodo(); }
};
