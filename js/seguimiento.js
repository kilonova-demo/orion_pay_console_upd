/* ==========================================================================
   ORION · Comentarios, prórrogas y autorización en bloque
   Acordado el 21 de diciembre:
   - Un comentario se agrega en cualquier momento y no detiene el reloj.
   - Una prórroga da unos minutos más al plazo de la etapa ("5 minuticos más")
     y queda en el historial con su motivo. Una devolución no reinicia el tiempo.
   - Al vencer el plazo no se desactiva nada: se pide un comentario obligatorio
     que explique el retraso (ver bloqueJustificar y decidir en app.js).
   - Quien autoriza puede firmar varias operaciones a la vez.
   ========================================================================== */
'use strict';

const PRORROGAS = [15, 30, 60];

/** Comentarios y prórrogas de la operación, del más reciente al más antiguo. */
function bloqueComentarios(o) {
  const c = o.hist.filter(h => ['Comentó', 'Dio prórroga', 'Justificó el retraso'].includes(h.a));
  if (!c.length) return '';
  return `<h3>Comentarios y prórrogas</h3><ul class="comentarios">${[...c].reverse().map(h => `<li class="comentarios__item comentarios__item--${h.a === 'Comentó' ? 'nota' : h.a === 'Dio prórroga' ? 'prorroga' : 'retraso'}">
    ${ico(h.a === 'Comentó' ? 'comentario' : h.a === 'Dio prórroga' ? 'prorroga' : 'critica')}<div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))} · ${hora(h.h)}</small><p>${esc(h.d)}</p></div></li>`).join('')}</ul>`;
}

/** Formulario en el pie del detalle: no cambia la etapa ni detiene el reloj. */
function formularioSeguimiento(id) {
  const o = op(id), prorrogar = abierta(o) && o.asig && (esJefe() || o.asig === S.usuario);
  $('#dlg-pie').innerHTML = `<form class="decision" id="form-seguimiento" data-id="${id}" novalidate><h3 tabindex="-1">Comentar o prorrogar</h3>
    <p class="texto-suave">Se puede hacer en cualquier momento. El reloj no se detiene.</p>
    <div class="opciones" role="radiogroup" aria-label="Qué desea registrar">
      <label class="opcion"><input type="radio" name="clase" value="comentario" data-seguimiento="1" checked><span>Comentario <small>Queda en el historial</small></span></label>
      ${prorrogar ? `<label class="opcion"><input type="radio" name="clase" value="prorroga" data-seguimiento="1"><span>Prórroga <small>Más tiempo para esta etapa</small></span></label>` : ''}</div>
    <div id="seg-minutos"></div>
    <div class="campo"><label for="seg-texto">Comentario</label><textarea id="seg-texto" rows="2" maxlength="500" aria-required="true" aria-describedby="seg-error" placeholder="Por ejemplo: el proveedor envía la factura corregida a las 3:00 p. m."></textarea><p class="campo__error" id="seg-error" hidden></p></div>
    <div class="decision__botones">${boton('Volver', 'volver', 'seguimiento', 'suave')}<button type="submit" class="boton boton--primario">Guardar</button></div></form>`;
  $('#form-seguimiento h3').focus();
}
function pintarSeguimiento(clase) {
  $('#seg-minutos').innerHTML = clase === 'prorroga' ? `<fieldset class="opciones opciones--fila"><legend>Minutos adicionales</legend>${PRORROGAS.map((m, i) => `<label class="opcion"><input type="radio" name="minutos" value="${m}" ${i ? '' : 'checked'}><span>${m} min</span></label>`).join('')}</fieldset>` : '';
  $('label[for="seg-texto"]').textContent = clase === 'prorroga' ? 'Motivo de la prórroga' : 'Comentario';
}
function confirmarSeguimiento(f) {
  const o = op(f.dataset.id), txt = $('#seg-texto').value.trim(), datos = new FormData(f);
  if (txt.length < 10) {
    const e = $('#seg-error'); e.hidden = false; e.textContent = 'Escriba al menos 10 caracteres.';
    $('#seg-texto').setAttribute('aria-invalid', 'true'); return $('#seg-texto').focus();
  }
  if (datos.get('clase') === 'prorroga') {
    const m = Number(datos.get('minutos'));
    o.prorroga = (o.prorroga || 0) + m; o.nivelPrevio = 0; o.recordada = 0;
    anotar(o, S.usuario, 'Dio prórroga', `${m} minutos más en la etapa ${nombreEtapa(o.etapa)}. ${txt}`);
    alertar(o, 1, `Prórroga de ${m} minutos`, [o.asig], `Aviso a ${nombre(o.asig)}`);
    aviso('exito', 'Prórroga registrada', `${o.id} tiene ${m} minutos más. Queda en el historial.`, o.id);
  } else {
    anotar(o, S.usuario, 'Comentó', txt);
    aviso('exito', 'Comentario guardado', 'Lo ven todas las personas que atienden la operación.', o.id);
  }
  verOperacion(o.id);
}

/* ---- Autorización en bloque ---- */
function dialogoMasivo() {
  const ops = S.elegidas.map(op).filter(o => o && o.etapa === 'autorizacion' && firmaPendiente(o, S.usuario));
  if (!ops.length) return;
  const total = ops.reduce((s, o) => s + valor(o), 0), vencidas = ops.filter(debeJustificar);
  Object.assign(dlg.dataset, { op: '', nivel: '' });
  mostrar(dlg, cabezaDlg(`Autorizar ${plural(ops.length, 'operación', 'operaciones')}`, `Suman ${dinero(total)}`) + `
  <form class="dialogo__form" id="form-masivo" novalidate><div class="dialogo__cuerpo">
    <ul class="masivo__lista">${ops.map(o => `<li><span><strong>${o.id}</strong><small>${esc(PROVEEDORES[o.proveedor].nombre)} · ${esc(tipoDe(o).nombre)}</small></span><span class="cifra">${dinero(valor(o))}</span></li>`).join('')}</ul>
    ${vencidas.length ? `<div class="campo"><label for="mas-retraso">Por qué se vencieron ${vencidas.map(o => o.id).join(', ')}</label><textarea id="mas-retraso" rows="2" maxlength="500" aria-required="true" aria-describedby="mas-error"></textarea><p class="campo__error" id="mas-error" hidden></p></div>` : ''}
    <p class="texto-suave">Su firma queda en cada operación. Las que necesitan otra firma siguen esperándola.</p></div>
    <footer class="dialogo__pie">${boton('Cancelar', 'cerrar', '', 'suave')}<button type="submit" class="boton boton--primario">${ico('check')}Autorizar ${ops.length}</button></footer></form>`);
}
function confirmarMasivo() {
  const ops = S.elegidas.map(op).filter(o => o && o.etapa === 'autorizacion' && firmaPendiente(o, S.usuario)), r = $('#mas-retraso');
  if (r && r.value.trim().length < 10) { const e = $('#mas-error'); e.hidden = false; e.textContent = 'Explique por qué se vencieron, con al menos 10 caracteres.'; r.setAttribute('aria-invalid', 'true'); return r.focus(); }
  cerrarDialogos();
  ops.forEach(o => { if (r && debeJustificar(o)) { anotar(o, S.usuario, 'Justificó el retraso', r.value.trim()); o.justificada = true; } autorizar(o, 'Autorización en bloque'); });
  S.elegidas = [];
  aviso('exito', `${plural(ops.length, 'operación autorizada', 'operaciones autorizadas')}`, 'Las que ya tienen todas sus firmas pasaron a tesorería.');
  pintarTodo();
}

const ACCIONES_SEGUIMIENTO = {
  seguimiento: id => formularioSeguimiento(id),
  'autorizar-masivo': () => dialogoMasivo()
};
