/* ==========================================================================
   ORION · Bandeja de trabajo, orden por columnas y recorrido del detalle
   Pedido del 22-dic-2026. El alcance son muchas transacciones, así que:
   - Cada persona filtra su bandeja por proveedor, negocio, tipo, etapa o alerta,
     y puede agruparla para tratar juntas las de un mismo proveedor.
   - Cierre en bloque: elige muchas (una a una, por grupo o todas) y las cierra
     de una vez. Autorizar, enviar a la siguiente etapa o confirmar el pago, según
     su perfil. Lo que todavía pide datos se abre una a una.
   - Las tablas se ordenan con las flechas de cada encabezado.
   - El detalle tiene Anterior y Siguiente, en el orden en que se ve la tabla.
   ========================================================================== */
'use strict';

const BANDEJA_VACIA = { q: '', proveedor: '', negocio: '', tipo: '', etapa: '', alerta: '', agrupar: '' };

/* ---- Orden por columnas ---- */
const ORDEN_ETAPAS = ['registro', 'devuelta', 'complemento', 'autorizacion', 'pagar', 'pagada', 'rechazada'];
const COMPARAR = {
  // Plazo ascendente = lo más urgente primero; las cerradas al final
  plazo: (a, b) => abierta(b) - abierta(a) || (abierta(a) ? porUrgencia(a, b) : b.id.localeCompare(a.id)),
  operacion: (a, b) => a.id.localeCompare(b.id),
  proveedor: (a, b) => PROVEEDORES[a.proveedor].nombre.localeCompare(PROVEEDORES[b.proveedor].nombre, 'es'),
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
  proveedor: o => [o.proveedor, PROVEEDORES[o.proveedor].nombre],
  negocio: o => [o.negocio, NEGOCIOS[o.negocio].nombre],
  tipo: o => [o.tipo, tipoDe(o).nombre],
  etapa: o => [o.etapa, nombreEtapa(o.etapa)]
};
const ALERTAS_BANDEJA = [['vencida', 'Vencidas'], ['3', NIVELES[3].nombre], ['2', NIVELES[2].nombre], ['1', NIVELES[1].nombre], ['0', NIVELES[0].nombre]];
function filtrarBandeja(l) {
  const b = S.band, q = llano(b.q.trim());
  return l.filter(o => (!b.proveedor || o.proveedor === b.proveedor) && (!b.negocio || o.negocio === b.negocio) && (!b.tipo || o.tipo === b.tipo) && (!b.etapa || o.etapa === b.etapa)
    && (!b.alerta || (b.alerta === 'vencida' ? debeJustificar(o) : nivel(o).n === +b.alerta))
    && (!q || llano(`${o.id} ${PROVEEDORES[o.proveedor].nombre} ${PROVEEDORES[o.proveedor].id} ${o.prefijo}-${o.numero} ${o.lineas[0].desc}`).includes(q)));
}
const hayFiltrosBandeja = () => Object.entries(S.band).some(([k, v]) => k !== 'agrupar' && v);
function filtrosBandeja(l) {
  const b = S.band;
  // Solo se ofrecen los valores que hay en la bandeja
  const unicos = k => [...new Map(l.map(CLAVE_GRUPO[k])).entries()].sort((x, y) => x[1].localeCompare(y[1], 'es'));
  const sel = (k, t, pares, todos = 'Todos') => `<label class="filtro">${t}<select id="b-${k}" data-band="${k}"><option value="">${todos}</option>${pares.map(([v, n]) => `<option value="${esc(v)}" ${b[k] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  return `<div class="filtros filtros--bandeja" role="search" aria-label="Filtrar su bandeja">
    <label class="filtro filtro--buscar">Buscar<span class="buscar">${ico('buscar')}<input id="b-q" type="search" data-band="q" value="${esc(b.q)}" placeholder="Número, proveedor, NIT o factura"></span></label>
    ${sel('proveedor', 'Proveedor', unicos('proveedor'))}${sel('negocio', 'Negocio', unicos('negocio'))}${sel('tipo', 'Tipo de operación', unicos('tipo'))}
    ${sel('etapa', 'Etapa', unicos('etapa'), 'Todas')}${sel('alerta', 'Alerta', ALERTAS_BANDEJA, 'Todas')}
    ${sel('agrupar', 'Agrupar por', [['proveedor', 'Proveedor'], ['negocio', 'Negocio'], ['tipo', 'Tipo de operación'], ['etapa', 'Etapa']], 'Sin agrupar')}
    ${hayFiltrosBandeja() || b.agrupar ? boton('Quitar filtros', 'band-limpiar', '', 'texto', 'x') : ''}</div>`;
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
  if (o.etapa === 'autorizacion' && firmaPendiente(o, u)) return 'autorizar';
  if (o.asig !== u || !abierta(o)) return null;
  if (o.etapa === 'pagar') return puede('pagar') ? 'pagar' : null;
  return ['registro', 'complemento', 'devuelta'].includes(o.etapa) && listaParaEnviar(o) ? 'enviar' : null;
}
const visiblesBandeja = () => ordenarPor(filtrarBandeja(tareas(S.usuario)), 'bandeja');
const cerrablesDe = l => l.filter(o => cierreDe(o)).map(o => o.id);
function elegir(ids, si) { S.elegidas = si ? [...new Set([...S.elegidas, ...ids])] : S.elegidas.filter(x => !ids.includes(x)); }
const casilla = (atrib, todas, algunas, dice) => `<input type="checkbox" ${atrib} ${todas ? 'checked' : ''} ${!todas && algunas ? 'data-mixta' : ''} aria-label="${dice}">`;

function tablaBandeja(todas) {
  const l = visiblesBandeja(), puedenCerrar = cerrablesDe(l);
  S.recorrido = l.map(o => o.id);
  S.elegidas = S.elegidas.filter(id => todas.some(o => o.id === id && cierreDe(o)));
  const filtros = filtrosBandeja(todas);
  if (!l.length) return filtros + vacio('Ninguna operación coincide', 'Quite un filtro o busque con otro dato.');
  const elegidas = S.elegidas.map(op), suma = elegidas.reduce((s, o) => s + valor(o), 0);
  const marcadas = puedenCerrar.filter(id => S.elegidas.includes(id)).length;
  const masiva = puedenCerrar.length ? `<div class="masiva" role="region" aria-label="Cierre en bloque">
      <label class="masiva__todas">${casilla('data-elegir-todas', marcadas === puedenCerrar.length, marcadas > 0, 'Elegir todas')}Elegir las ${plural(puedenCerrar.length, 'que puede cerrar', 'que puede cerrar')}${hayFiltrosBandeja() ? ' con estos filtros' : ''}</label>
      <p class="masiva__suma" aria-live="polite">${S.elegidas.length ? `${plural(S.elegidas.length, 'elegida', 'elegidas')} · ${dinero(suma)}` : 'Elija una a una, por grupo o todas'}</p>
      ${boton(`Cerrar seleccionadas (${S.elegidas.length})`, 'cerrar-masivo', '', 'primario boton--chico', 'check', S.elegidas.length ? '' : 'disabled')}</div>`
    : `<p class="masiva masiva--nota">${ico('info')}Estas operaciones todavía piden datos: ábralas una a una con Editar.</p>`;
  const td = (t, h, c = '') => `<td role="cell" data-col="${t}" class="${c}">${h}</td>`;
  const fila = o => {
    const p = PROVEEDORES[o.proveedor], n = nivel(o), c = cierreDe(o);
    return `<tr role="row" class="fila--${NIVELES[n.n].clave} ${S.vivo.recien === o.id ? 'recien' : ''} ${S.elegidas.includes(o.id) ? 'fila--elegida' : ''}">
    ${td('Elegir', c ? `<input type="checkbox" data-elegir="${o.id}" ${S.elegidas.includes(o.id) ? 'checked' : ''} aria-label="Elegir ${o.id} para ${CIERRES[c].verbo.toLowerCase()}">` : `<span class="sin-bloque" title="Ábrala para completar sus datos">—</span>`)}
    ${td('Plazo', plazo(o))}${td('Operación', `<button type="button" class="enlace" data-act="ver" data-id="${o.id}">${o.id}</button><small>${esc(o.lineas[0].desc)}</small><small class="tipo-op">${esc(tipoDe(o).nombre)}</small>${debeJustificar(o) ? `<p class="cola__motivo cola__motivo--vencida">${ico('comentario')}Vencida: explique el motivo al continuar</p>` : ''}${o.listas.resultado === 'posible' ? `<p class="cola__motivo cola__motivo--listas">${ico('escudo')}Posible coincidencia en listas cautelares</p>` : ''}${o.etapa === 'devuelta' ? `<p class="cola__motivo">${ico('devolver')}${esc(o.motivo)}</p>` : ''}`)}
    ${td('Proveedor', `${esc(p.nombre)}<small>${esc(NEGOCIOS[o.negocio].nombre)}</small>`)}${td('Etapa', chipEtapa(o))}
    ${td('Valor neto', `<span class="cifra">${dinero(valor(o))}</span>`, 'der')}${td('Acciones', accionBandeja(o))}</tr>`;
  };
  // Agrupadas: cada grupo con su total y una casilla para elegirlo entero
  let cuerpo;
  if (S.band.agrupar) {
    const grupos = new Map();
    l.forEach(o => { const [k, t] = CLAVE_GRUPO[S.band.agrupar](o); (grupos.get(k) ?? grupos.set(k, { t, ops: [] }).get(k)).ops.push(o); });
    S.recorrido = [...grupos.values()].flatMap(g => g.ops.map(o => o.id)); // Siguiente sigue el orden en pantalla
    cuerpo = [...grupos].map(([k, g]) => {
      const ids = cerrablesDe(g.ops), si = ids.filter(id => S.elegidas.includes(id)).length;
      return `<tbody role="rowgroup" class="grupo"><tr role="row" class="grupo__cabeza"><th role="rowheader" scope="rowgroup" colspan="7"><span class="grupo__titulo">${ids.length ? casilla(`data-elegir-grupo="${esc(k)}"`, si === ids.length, si > 0, `Elegir el grupo ${g.t}`) : ''}<strong>${esc(g.t)}</strong></span>
        <span class="grupo__datos">${plural(g.ops.length, 'operación', 'operaciones')} · ${dinero(g.ops.reduce((s, o) => s + valor(o), 0))}${ids.length ? ` · ${plural(ids.length, 'lista', 'listas')} para cerrar` : ''}</span></th></tr>${g.ops.map(fila).join('')}</tbody>`;
    }).join('');
  } else cuerpo = `<tbody role="rowgroup">${l.map(fila).join('')}</tbody>`;
  queueMicrotask(() => $$('[data-mixta]').forEach(c => { c.indeterminate = true; }));
  return `${filtros}${masiva}<p class="texto-suave tabla-conteo" role="status">${l.length === todas.length ? plural(l.length, 'operación', 'operaciones') : `${l.length} de ${todas.length} operaciones`}</p>
  <div class="tabla-marco"><table class="tabla tabla--bandeja" role="table"><caption class="solo-lector">Operaciones a su cargo. Use las flechas de los encabezados para ordenar.</caption>
  <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col"><span class="solo-lector">Elegir</span></th>${encabezado('bandeja', 'plazo', 'Plazo')}${encabezado('bandeja', 'operacion', 'Operación')}${encabezado('bandeja', 'proveedor', 'Proveedor')}${encabezado('bandeja', 'etapa', 'Etapa')}${encabezado('bandeja', 'valor', 'Valor neto', 'der')}${encabezado('bandeja', '', 'Acciones')}</tr></thead>
  ${cuerpo}</table></div>`;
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
  'cerrar-masivo': dialogoCierre,
  'autorizar-masivo': dialogoCierre,
  'band-limpiar': () => { S.band = { ...BANDEJA_VACIA }; pintarTodo(); }
};
