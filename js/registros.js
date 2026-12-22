/* ==========================================================================
   ORION · Registros de las tablas de configuración
   Acciones homologadas en todas las tablas (Iniciativas parte 2, 21-dic-2026):
   - Ver (lupa): detalle del registro e historial de cambios.
   - Editar (lápiz): el mismo formulario; Guardar dice qué cambió.
   - Eliminar (papelera): siempre con confirmación. Un registro que ya se usó
     no se borra: se deshabilita con el interruptor, como las listas de valores.
   - Interruptor de estado: se guarda al instante y queda en el historial.
   Los cambios duran mientras la página esté abierta.
   ========================================================================== */
'use strict';

/** Registros vivos por catálogo, creados la primera vez que se abre la tabla. */
const REGISTROS = {};
function registrosDe(id) {
  if (!REGISTROS[id]) {
    const [, filas] = TABLAS_CATALOGO[id];
    // Los primeros registros de cada tabla ya se usaron en operaciones de la demo
    REGISTROS[id] = filas.map((v, i) => ({ n: i + 1, v: [...v], activo: true, usado: i < 2, hist: [{ h: 7 * 60 + i * 3, u: 'sistema', a: 'Creó el registro', d: 'Carga inicial' }] }));
  }
  return REGISTROS[id];
}
const registro = (id, n) => registrosDe(id).find(r => r.n === +n);
const tituloRegistro = r => r.v[0] || `Registro ${r.n}`;

/** Fila con interruptor de estado y la columna Acciones. */
function filaRegistro(id, r) {
  const t = esc(tituloRegistro(r)), ref = `${id}:${r.n}`;
  return `<tr class="${r.activo ? '' : 'registro--inactivo'}">${r.v.map(v => `<td>${esc(v)}</td>`).join('')}
    <td><button type="button" class="interruptor-fila" role="switch" aria-checked="${r.activo}" data-act="registro-estado" data-id="${ref}" aria-label="${t}: ${r.activo ? 'activo' : 'inactivo'}"><i class="interruptor" aria-hidden="true"></i><span>${r.activo ? 'Activo' : 'Inactivo'}</span></button></td>
    <td class="acciones-registro">
      <button type="button" class="boton-icono" data-act="registro-ver" data-id="${ref}" aria-label="Ver ${t}" title="Ver">${ico('buscar')}</button>
      <button type="button" class="boton-icono" data-act="registro-editar" data-id="${ref}" aria-label="Editar ${t}" title="Editar">${ico('editar')}</button>
      <button type="button" class="boton-icono boton-icono--peligro" data-act="registro-eliminar" data-id="${ref}" aria-label="Eliminar ${t}" title="Eliminar">${ico('papelera')}</button>
    </td></tr>`;
}
function tablaRegistros(id) {
  const [columnas] = TABLAS_CATALOGO[id], q = llano(S.config.busca.trim());
  const l = registrosDe(id).filter(r => llano(r.v.join(' ')).includes(q));
  if (!l.length) return vacio('Sin resultados', 'Pruebe con otra palabra.');
  return `<div class="tabla-marco"><table class="tabla-gerencia tabla-catalogo"><thead><tr>${columnas.map(c => `<th scope="col">${c}</th>`).join('')}<th scope="col">Estado</th><th scope="col" class="acciones-registro">Acciones</th></tr></thead>
    <tbody>${l.map(r => filaRegistro(id, r)).join('')}</tbody></table></div>`;
}

/* ---- Ver ---- */
function verRegistro(ref) {
  const [id, n] = ref.split(':'), r = registro(id, n), [columnas] = TABLAS_CATALOGO[id];
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg(esc(tituloRegistro(r)), `${CATALOGOS.find(c => c.id === id).titulo} · ${r.activo ? 'Activo' : 'Inactivo'}${r.usado ? ' · En uso' : ''}`)
    + `<div class="dialogo__cuerpo"><dl class="datos">${columnas.map((c, i) => dato(c, esc(r.v[i]))).join('')}</dl>
      <h3>Historial de cambios</h3><ol class="linea-tiempo">${[...r.hist].reverse().map(h => `<li class="${h.u === 'sistema' ? 'auto' : ''}"><time>${hora(h.h)}</time><div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))}</small>${h.d ? `<p>${esc(h.d)}</p>` : ''}</div></li>`).join('')}</ol></div>
    <footer class="dialogo__pie">${boton('Cerrar', 'cerrar')}${boton('Editar', 'registro-editar', ref, 'primario', 'editar')}</footer>`);
}

/* ---- Nuevo y Editar ---- */
function editarRegistro(ref) {
  const [id, n] = ref.split(':'), r = n === 'nuevo' ? null : registro(id, n), [columnas] = TABLAS_CATALOGO[id];
  dlg.dataset.op = '';
  mostrar(dlg, cabezaDlg(r ? `Editar ${esc(tituloRegistro(r))}` : 'Nuevo registro', CATALOGOS.find(c => c.id === id).titulo)
    + `<form id="form-registro" data-id="${ref}" novalidate><div class="dialogo__cuerpo"><div class="campos-registro">${columnas.map((c, i) =>
      `<div class="campo"><label for="reg-${i}">${c}</label><input id="reg-${i}" name="c${i}" value="${esc(r ? r.v[i] : '')}" maxlength="120" aria-describedby="reg-${i}-e"><p class="campo__error" id="reg-${i}-e" hidden></p></div>`).join('')}</div></div>
    <footer class="dialogo__pie">${boton('Descartar', 'cerrar')}<button type="submit" class="boton boton--primario">${r ? 'Guardar cambios' : 'Crear registro'}</button></footer></form>`);
  $('#reg-0').focus();
}
function guardarRegistro(form) {
  const [id, n] = form.dataset.id.split(':'), [columnas] = TABLAS_CATALOGO[id];
  const v = columnas.map((_, i) => form.elements['c' + i].value.trim());
  $$('.campo__error', form).forEach(e => { e.hidden = true; });
  $$('input', form).forEach(i => i.removeAttribute('aria-invalid'));
  const vacioEn = v.findIndex(x => !x);
  if (vacioEn >= 0) {
    const e = $(`#reg-${vacioEn}-e`); e.hidden = false; e.innerHTML = `${ico('critica')}Escriba ${columnas[vacioEn].toLowerCase()}.`;
    $(`#reg-${vacioEn}`).setAttribute('aria-invalid', 'true'); return $(`#reg-${vacioEn}`).focus();
  }
  const lista = registrosDe(id), repetido = lista.find(r => String(r.n) !== n && llano(r.v[0]) === llano(v[0]));
  if (repetido) {
    const e = $('#reg-0-e'); e.hidden = false; e.innerHTML = `${ico('critica')}Ya existe un registro con ${columnas[0].toLowerCase()} «${esc(v[0])}».`;
    $('#reg-0').setAttribute('aria-invalid', 'true'); return $('#reg-0').focus();
  }
  if (n === 'nuevo') {
    lista.push({ n: Math.max(0, ...lista.map(r => r.n)) + 1, v, activo: true, usado: false, hist: [{ h: S.ahora, u: S.usuario, a: 'Creó el registro', d: '' }] });
    dlg.close(); pintarTodo();
    return aviso('exito', 'Registro creado', `«${v[0]}» ya aparece en la lista.`);
  }
  const r = registro(id, n), cambios = columnas.filter((_, i) => r.v[i] !== v[i]);
  if (!cambios.length) { dlg.close(); return aviso('info', 'Sin cambios', 'El registro quedó igual.'); }
  r.hist.push({ h: S.ahora, u: S.usuario, a: 'Editó el registro', d: cambios.map(c => { const i = columnas.indexOf(c); return `${c}: «${r.v[i]}» → «${v[i]}»`; }).join(' · ') });
  r.v = v; dlg.close(); pintarTodo();
  aviso('exito', 'Cambios guardados', `${cambios.length === 1 ? 'Cambió' : 'Cambiaron'} ${cambios.join(', ').toLowerCase()}.`);
}

/* ---- Eliminar o deshabilitar ---- */
function eliminarRegistro(ref) {
  const [id, n] = ref.split(':'), r = registro(id, n), t = esc(tituloRegistro(r));
  dlg.dataset.op = '';
  const cuerpo = r.usado
    ? `<div class="mensaje mensaje--devuelta">${ico('advertencia')}<div><strong>Este registro ya se usó</strong><p>Hay operaciones que lo usan y deben conservarlo para su trazabilidad. Puede deshabilitarlo: deja de aparecer en las listas, pero sigue en el historial.</p></div></div>`
    : `<p>Se eliminará <strong>${t}</strong> de ${esc(CATALOGOS.find(c => c.id === id).titulo.toLowerCase())}. Esta acción no se puede deshacer.</p>`;
  mostrar(dlg, cabezaDlg(r.usado ? `No se puede eliminar ${t}` : `¿Eliminar ${t}?`, 'Confirme la acción')
    + `<div class="dialogo__cuerpo">${cuerpo}</div><footer class="dialogo__pie">${boton('Cancelar', 'cerrar')}${r.usado
      ? (r.activo ? boton('Deshabilitar', 'registro-deshabilitar', ref, 'primario') : '')
      : boton('Eliminar', 'registro-confirmar-eliminar', ref, 'peligro-solido', 'papelera')}</footer>`);
}
function confirmarEliminar(ref) {
  const [id, n] = ref.split(':'), r = registro(id, n);
  REGISTROS[id] = registrosDe(id).filter(x => x !== r);
  dlg.close(); pintarTodo();
  aviso('exito', 'Registro eliminado', `«${tituloRegistro(r)}» ya no está en la lista.`);
}
function cambiarEstadoRegistro(ref, activo) {
  const [id, n] = ref.split(':'), r = registro(id, n);
  r.activo = activo ?? !r.activo;
  r.hist.push({ h: S.ahora, u: S.usuario, a: r.activo ? 'Activó el registro' : 'Deshabilitó el registro', d: r.activo ? 'Vuelve a aparecer en las listas' : 'Deja de aparecer en las listas' });
  if (dlg.open) dlg.close();
  pintar($('#filas-catalogo'), tablaRegistros(id));
  $(`[data-act="registro-estado"][data-id="${ref}"]`)?.focus();
  aviso('exito', r.activo ? 'Registro activo' : 'Registro deshabilitado', `«${tituloRegistro(r)}» ${r.activo ? 'vuelve a aparecer' : 'ya no aparece'} en las listas. El cambio se guardó al instante.`);
}

const ACCIONES_REGISTROS = {
  'registro-ver': verRegistro,
  'registro-editar': editarRegistro,
  'registro-nuevo': id => editarRegistro(`${id}:nuevo`),
  'registro-eliminar': eliminarRegistro,
  'registro-confirmar-eliminar': confirmarEliminar,
  'registro-deshabilitar': ref => cambiarEstadoRegistro(ref, false),
  'registro-estado': ref => cambiarEstadoRegistro(ref)
};
