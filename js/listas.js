/* ==========================================================================
   ORION · Listas cautelares
   El proveedor se consulta al registrar la factura. Una posible coincidencia la
   resuelve quien tiene la operación, con su justificación; mientras tanto no
   pasa a autorización. Los nombres de las coincidencias son ficticios.
   ========================================================================== */
'use strict';

const LISTAS_CONSULTADAS = 'OFAC y ONU';
/** Proveedores que se parecen a un registro de las listas. */
const COINCIDENCIAS = {
  P7: { nombre: 'Nordika Import Ltd.', documento: 'Registro extranjero, sin NIT', lista: 'OFAC', porcentaje: 62, motivo: 'Los nombres suenan parecido, pero el documento y el país son distintos.' }
};
const RESULTADO_LISTAS = {
  pendiente: ['Se consulta al enviar el registro', 'reloj'],
  limpia: ['Sin coincidencias', 'escudo'],
  posible: ['Posible coincidencia', 'advertencia'],
  descartada: ['Homonimia descartada', 'escudo'],
  confirmada: ['Coincidencia confirmada', 'critica']
};
const sinConsultar = () => ({ resultado: 'pendiente', h: null, coincidencia: null, resolucion: null });
const textoListas = o => RESULTADO_LISTAS[o.listas.resultado][0];
/** Lo escrito en la revisión: se conserva aunque el formulario se repinte. */
let revision = { homonimo: '', texto: '', error: '' };
const limpiarRevision = () => { revision = { homonimo: '', texto: '', error: '' }; };

/** Busca al proveedor en las listas y avisa a quien debe resolver una posible coincidencia. */
function consultarProveedor(o, h = S.ahora) {
  const c = COINCIDENCIAS[o.proveedor] || null;
  o.listas = { resultado: c ? 'posible' : 'limpia', h, coincidencia: c, resolucion: null };
  anotar(o, 'sistema', 'Consultó listas cautelares', c ? `Posible coincidencia en ${c.lista}, ${c.porcentaje} % de parecido` : 'Sin coincidencias', h);
  if (!c) return;
  alertar(o, 2, 'Posible coincidencia en listas cautelares', [o.asig], `Aviso a ${nombre(o.asig)}`, h);
  escribir(o, nombre(o.asig), `${o.id} necesita su revisión en listas cautelares`, h);
}

/* ---- Bloque: lo usan el detalle y el formulario de complemento ---- */
function bloqueListas(o, titulo = 'h3') {
  const { resultado, h, coincidencia: c, resolucion: r } = o.listas, p = PROVEEDORES[o.proveedor], mia = abierta(o) && o.asig === S.usuario;
  return `<section class="listas listas--${resultado}" id="listas" tabindex="-1" aria-labelledby="listas-titulo">
    <header class="listas__cabeza"><${titulo} id="listas-titulo">Listas cautelares</${titulo}>${mia && resultado !== 'pendiente' ? `<button type="button" class="boton-icono" data-act="consultar-listas" data-id="${o.id}" aria-label="Volver a consultar las listas" data-ayuda="Volver a consultar">${ico('recargar')}</button>` : ''}</header>
    <div class="listas__resultado" role="status">${ico(RESULTADO_LISTAS[resultado][1])}<p><strong>${textoListas(o)}</strong>${h === null ? '' : `<small>${LISTAS_CONSULTADAS}, ${fecha(o.dia || HOY).slice(0, 5)}, ${hora(h)}</small>`}</p></div>
    ${c ? `<dl class="listas__comparacion">${dato('Proveedor', `${esc(p.nombre)}<small>${p.id}</small>`)}${dato(`En la lista ${c.lista}`, `${esc(c.nombre)}<small>${c.documento}</small>`)}</dl><p><strong>${c.porcentaje} % de parecido.</strong> ${c.motivo}</p>` : ''}
    ${r ? `<p class="listas__resolucion">${esc(r.texto)}<small>${nombre(r.u)}, ${hora(r.h)}</small></p>` : ''}
    ${resultado !== 'posible' ? '' : mia ? formularioListas(o) : `<p>La resuelve ${nombre(o.asig)} antes de enviar a autorización.</p>`}</section>`;
}
function formularioListas(o) {
  const { homonimo, texto, error } = revision;
  const opcion = (v, t) => `<label><input type="radio" name="homonimo" value="${v}" data-listas="homonimo" ${homonimo === v ? 'checked' : ''}>${t}</label>`;
  return `<form id="form-listas" data-id="${o.id}" novalidate>
    <fieldset class="listas__opciones"><legend>¿Es la misma persona o empresa?</legend>${opcion('si', 'No, solo se parecen')}${opcion('no', 'Sí, detener el pago')}</fieldset>
    <div class="campo"><label for="listas-texto">Justificación</label><textarea id="listas-texto" rows="3" maxlength="500" data-listas="texto" aria-required="true" placeholder="Qué comparó y qué encontró" ${error ? 'aria-invalid="true" aria-describedby="listas-error"' : ''}>${esc(texto)}</textarea></div>
    <p class="campo__error" id="listas-error" role="alert" ${error ? '' : 'hidden'}>${error}</p>
    <button type="submit" class="boton ${homonimo === 'no' ? 'boton--peligro-solido' : 'boton--primario'}">${homonimo === 'no' ? 'Detener el pago' : 'Guardar resolución'}</button></form>`;
}
/** Repinta solo este bloque, en el detalle o en el formulario. */
function pintarListas() {
  const el = $('#listas'); if (!el) return;
  const o = dlg.open ? op(dlg.dataset.op) : S.borrador, caja = el.parentElement, activo = document.activeElement;
  const foco = el.contains(activo) ? activo.id ? '#' + activo.id : activo.dataset.act ? `[data-act="${activo.dataset.act}"]` : activo.name ? `[name="${activo.name}"]:checked` : '' : '';
  const plantilla = document.createElement('template'); plantilla.innerHTML = bloqueListas(o, $('#listas-titulo').tagName.toLowerCase());
  el.replaceWith(plantilla.content);
  (foco && $(foco, caja))?.focus({ preventScroll: true });
}
/** El borrador es una copia: se actualiza junto con la operación. */
function actualizarListas(o) {
  if (S.borrador?.id === o.id) S.borrador.listas = clonar(o.listas);
}
function consultarListas(id) {
  const o = op(id); o.listas.h = S.ahora;
  anotar(o, S.usuario, 'Volvió a consultar listas cautelares', textoListas(o));
  actualizarListas(o); pintarListas();
  aviso('info', 'Listas consultadas', `${textoListas(o)}. El resultado no cambió.`);
}
/** Descarta la homonimia o, si es la misma persona o empresa, detiene el pago. */
function resolverListas(f) {
  const o = op(f.dataset.id), texto = revision.texto.trim();
  revision.error = !revision.homonimo ? 'Elija si es la misma persona o empresa.' : texto.length < 10 ? 'Explique qué comparó, con al menos 10 caracteres.' : '';
  if (revision.error) { pintarListas(); return $(revision.homonimo ? '#listas-texto' : '[name="homonimo"]').focus(); }
  const homonimo = revision.homonimo === 'si';
  Object.assign(o.listas, { resultado: homonimo ? 'descartada' : 'confirmada', resolucion: { u: S.usuario, h: S.ahora, texto } });
  anotar(o, S.usuario, homonimo ? 'Descartó la coincidencia en listas' : 'Confirmó la coincidencia en listas', texto);
  limpiarRevision(); actualizarListas(o);
  if (homonimo) {
    delete S.errores.listas;
    aviso('exito', 'Coincidencia descartada', 'Ya puede enviarla a autorización.');
    if (S.vista === 'operacion') pintarFormulario(); else { pintarListas(); pintarTodo(); }
    return $('#listas').focus({ preventScroll: true });
  }
  o.motivo = `Coincidencia confirmada en listas cautelares. ${texto}`; mover(o, 'rechazada', null);
  alertar(o, 3, 'Pago detenido por coincidencia en listas cautelares', [o.quien.registro], 'Escalada a Edgar Moreno');
  escribir(o, 'Edgar Moreno', `${o.id} se detuvo por coincidencia en listas cautelares`);
  aviso('advertencia', 'Pago detenido', 'La operación quedó cerrada y jefatura recibió el aviso.');
  S.sucio = false; S.borrador = null; cerrarDialogos(); S.vista = 'bandeja'; pintarTodo(); entrar();
}
const ACCIONES_LISTAS = { 'consultar-listas': consultarListas };
