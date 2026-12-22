/* ==========================================================================
   ORION · Comprobante contable y reportes
   1 Asientos contables · 2 Comprobante · 3 Visor y hojas · 4 Reporte de la
   operación · 5 Reporte de gerencia
   El PDF lo genera el navegador desde su diálogo de impresión.
   ========================================================================== */
'use strict';

/* ======================== 1. Asientos contables ========================
   Las cuentas son un ejemplo del plan de cuentas colombiano. */
/** Por concepto: cuenta del gasto o activo, su nombre y la cuenta de la retención en la fuente. */
const CUENTAS = {
  SERV: ['51451001', 'Mantenimiento y reparaciones', '23652501'],
  HON: ['51102501', 'Honorarios, asesoría jurídica', '23651501'],
  OBRA: ['15160501', 'Construcciones en curso', '23654001'],
  VIG: ['51350501', 'Servicio de vigilancia', '23652501'],
  COMP: ['14550101', 'Materiales y repuestos', '23654001'],
  ARR: ['51201001', 'Arrendamientos', '23653001']
};
const DIAN = ['DIAN', 'NIT 800.197.268-4'], HACIENDA = ['Secretaría de Hacienda', ''];
const asiento = ([cuenta, titulo], [tercero, nit], [debito, credito], detalle = '', centro = '') => ({ cuenta, titulo, tercero, nit, debito, credito, detalle, centro });
/** "19 % de $ 1.000": la tarifa se deduce del valor, así sirve para varias líneas. */
const tarifa = (v, base, por = 100) => base ? `${decimal(v / base * por)} ${por === 100 ? '%' : 'por mil'} de ${dinero(base)}` : '';

/** La factura (causación) reconoce la deuda; el pago (egreso) la cancela. */
function comprobantesDe(o) {
  const p = PROVEEDORES[o.proveedor], tercero = [p.nombre, p.id], r = liquidar(o), banco = cuentaNegocio(o.cuentaOrigen), gmf = Math.round(r.neto * GMF_POR_MIL / 1000);
  const retencion = (CUENTAS[o.lineas[0].concepto] || CUENTAS.SERV)[2], porPagar = ['23350501', 'Cuentas por pagar a proveedores'];
  const armar = (tipo, titulo, numero, contabilizado, lineas) => { const asientos = lineas.filter(a => a.debito || a.credito); return { tipo, titulo, numero, contabilizado, asientos, total: asientos.reduce((s, a) => s + a.debito, 0) }; };
  return {
    causacion: armar('causacion', 'Causación de la factura', `CXP-2026-${o.id.slice(4)}`, pasoDe(o) !== 'registro' && o.etapa !== 'rechazada', [
      ...o.lineas.map(l => asiento(CUENTAS[l.concepto] || CUENTAS.SERV, tercero, [num(l.base), 0], l.desc, l.cc || 'Por definir')),
      asiento(['24081001', 'IVA descontable'], tercero, [r.iva, 0], tarifa(r.iva, r.base)),
      asiento([retencion, 'Retención en la fuente'], DIAN, [0, r.rf], tarifa(r.rf, r.base)),
      asiento(['23670101', 'Retención de IVA'], DIAN, [0, r.riva], tarifa(r.riva, r.iva)),
      asiento(['23680101', 'Retención de ICA'], HACIENDA, [0, r.rica], tarifa(r.rica, r.base, 1000)),
      asiento(porPagar, tercero, [0, r.neto], 'Neto a pagar')]),
    egreso: armar('egreso', 'Egreso por pago a proveedor', o.pago?.egreso || 'Número al pagar', !!o.pago, [
      asiento(porPagar, tercero, [r.neto, 0], o.numero ? `Cancela la factura ${o.prefijo}-${o.numero}` : ''),
      asiento(['51159501', 'Gravamen a los movimientos financieros'], DIAN, [gmf, 0], tarifa(gmf, r.neto, 1000), '100 Administración'),
      asiento(['11100501', 'Bancos nacionales'], [banco ? `${banco.banco} ${banco.num}` : 'Cuenta por definir', ''], [0, r.neto + gmf], 'Giro más gravamen')])
  };
}

/* ============================ 2. Comprobante ============================ */
const comprobante = c => `<section class="comprobante"><header class="comprobante__cabeza"><div><h4>${c.titulo}</h4><small>${c.numero}</small></div>
    <span class="comprobante__estado ${c.contabilizado ? 'comprobante__estado--listo' : ''}">${ico(c.contabilizado ? 'check' : 'reloj')}${c.contabilizado ? 'Contabilizado' : 'Vista previa'}</span></header>
  <table class="comprobante__tabla"><thead><tr><th scope="col">Cuenta</th><th scope="col">Débito</th><th scope="col">Crédito</th></tr></thead>
    <tbody>${c.asientos.map(a => `<tr><th scope="row">${a.titulo}<small>${[a.cuenta, `${esc(a.tercero)} ${a.nit}`.trim(), a.centro && `Centro ${esc(a.centro)}`].filter(Boolean).join(' · ')}${a.detalle ? `<span class="comprobante__detalle">${esc(a.detalle)}</span>` : ''}</small></th><td>${a.debito ? dinero(a.debito) : ''}</td><td>${a.credito ? dinero(a.credito) : ''}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Sumas iguales</th><td>${dinero(c.total)}</td><td>${dinero(c.total)}</td></tr></tfoot></table></section>`;
/** Bloque de la pestaña Liquidación, con la factura y el pago por separado. */
function bloqueContable(o, tipo = o.pago ? 'egreso' : 'causacion') {
  return `<section class="contable" id="contable"><header class="panel__cabeza"><h3>Comprobante contable</h3><div class="selector" role="group" aria-label="Comprobante">${[['causacion', 'Factura'], ['egreso', 'Pago']].map(([k, t]) => `<button type="button" data-act="comprobante" data-id="${k}" aria-pressed="${tipo === k}">${t}</button>`).join('')}</div></header>
    <p class="texto-suave">${tipo === 'causacion' ? 'Registra la deuda con el proveedor y los impuestos de la factura.' : 'Registra la salida de dinero del banco y deja la deuda en cero.'}</p>${comprobante(comprobantesDe(o)[tipo])}</section>`;
}

/* =========================== 3. Visor y hojas =========================== */
const visor = $('#visor');
const logoCliente = (compacto = false) => `<p class="logo-cliente ${compacto ? 'logo-cliente--compacto' : ''}"><img class="logo-cliente__simbolo" src="${CLIENTE.simbolo}" alt="" width="36" height="36"><span class="logo-cliente__texto"><strong>${CLIENTE.nombre}</strong><span>${CLIENTE.lema}</span></span></p>`;
/** Se abre encima de todo: al cerrarlo, la persona sigue donde estaba. */
function abrirVisor(titulo, archivo, hojas) {
  visor.dataset.archivo = archivo;
  visor.innerHTML = `<header class="visor__barra"><h2 id="visor-titulo">${titulo}</h2><small class="visor__ayuda">En el diálogo que se abre, elija Guardar como PDF</small>${boton('Descargar PDF', 'descargar', '', 'primario', 'descargar')}<button type="button" class="boton-icono" data-act="cerrar-visor" aria-label="Cerrar reporte">${ico('x')}</button></header>
    <div class="visor__hojas" tabindex="0" role="region" aria-label="Vista previa del reporte">${hojas}</div>`;
  visor.showModal();
}
// Al imprimir, las hojas se copian a un contenedor propio: un diálogo no se reparte bien en varias páginas
addEventListener('beforeprint', () => { if (visor.open) $('#impresion').innerHTML = $('.visor__hojas').innerHTML; });
addEventListener('afterprint', () => { $('#impresion').innerHTML = ''; });
function descargarPdf() {
  const anterior = document.title; document.title = visor.dataset.archivo; // nombre que propone el navegador
  print(); document.title = anterior;
}
/** Hoja tamaño carta con las marcas del cliente y de ORION. Siempre es clara, aunque la plataforma esté en tema oscuro. */
const hoja = ({ tipo, titulo, dice, dato, de }, pagina, cuerpo) => `<article class="hoja-reporte" data-theme="light" aria-label="Página ${pagina} de ${de}">
  <header class="hoja-reporte__cabeza"><div class="hoja-reporte__marcas">${logoCliente()}<img class="hoja-reporte__orion" src="img/ORION_logo_negativo.svg" alt="ORION, by Kilonova Soft"></div>
    <div class="hoja-reporte__titulo"><div><p>${tipo}</p><h2>${titulo}</h2></div><div class="hoja-reporte__dato">${dice}<strong>${dato}</strong></div></div></header>
  <div class="hoja-reporte__cuerpo">${cuerpo}</div>
  <footer class="hoja-reporte__pie"><p>${CLIENTE.razonSocial}, ${CLIENTE.nit}. Generado por ORION el ${fecha(HOY)}.<br>Documento de prototipo con datos ficticios, sin validez contable ni tributaria.</p><p>Página ${pagina} de ${de}</p></footer></article>`;
const columnas = (...secciones) => `<div class="reporte__columnas">${secciones.map(([t, c]) => seccion(t, c)).join('')}</div>`;
const seccion = (t, c) => `<section><h3>${t}</h3>${c}</section>`;

/* ===================== 4. Reporte de la operación =====================
   La primera hoja se lee de un vistazo: quién pagó, a quién, cuánto y por qué.
   La segunda es el comprobante de egreso y la tercera, la causación. */
function reporteOperacion(o) {
  const n = NEGOCIOS[o.negocio], p = PROVEEDORES[o.proveedor], r = liquidar(o), { causacion, egreso } = comprobantesDe(o), dia = o.dia || HOY;
  const origen = cuentaNegocio(o.cuentaOrigen), destino = cuentaProveedor(o), cuenta = c => c ? `${c.banco} ${c.tipo} ${c.num}` : 'Cuenta por definir', alPagar = 'Al confirmar el pago';
  const cabeza = { tipo: o.pago ? 'Comprobante de egreso' : 'Reporte de operación en curso', titulo: o.pago?.egreso || o.id, dice: o.pago ? 'Pagado' : `Neto a pagar · ${nombreEtapa(o.etapa)}`, dato: dinero(r.neto), de: 3 };
  const ultima = (...a) => [...o.hist].reverse().find(h => a.includes(h.a));
  const registro = ultima('Registró la factura', 'Corrigió el registro'), complemento = ultima('Completó la instrucción de pago', 'Corrigió la instrucción de pago'), pago = ultima('Confirmó el pago');
  const pasos = [['Registró', registro?.u, registro?.h], ['Completó', complemento?.u, complemento?.h], ...o.firmas.map((f, i) => [`Firma ${i + 1}`, f.u, f.h]), ['Pagó', pago?.u, pago?.h]];
  const fila = (t, v, fuerte) => `<tr class="${fuerte ? 'reporte__suma' : ''}"><th scope="row">${t}</th><td>${v < 0 ? '− ' + dinero(-v) : dinero(v)}</td></tr>`;
  const datos = (l, cuatro) => `<dl class="reporte__datos ${cuatro ? 'reporte__datos--4' : ''}">${l.map(([t, v]) => dato(t, esc(v))).join('')}</dl>`;

  const resumen = `<p class="reporte__frase"><strong>${esc(n.nombre)}</strong> ${o.pago ? 'pagó' : 'pagará'} <strong>${dinero(r.neto)}</strong> a <strong>${esc(p.nombre)}</strong> por ${esc(o.lineas.map(l => l.desc).join(', '))}.</p>
    <section class="reporte__cuentas"><div><small>Sale de</small><strong>${esc(n.nombre)}</strong>${n.nit}<br>${cuenta(origen)}</div>${ico('flecha')}<div><small>Llega a</small><strong>${esc(p.nombre)}</strong>${p.id}<br>${cuenta(destino)}</div></section>
    ${seccion('Quién participó', `<ol class="reporte__pasos">${pasos.map(([t, u, h]) => `<li class="${h ? 'reporte__paso--hecho' : ''}">${ico(h ? 'check' : 'reloj')}<strong>${t}</strong>${u ? `<span>${nombre(u)}</span>` : ''}<small>${h ? hora(h) : 'Pendiente'}</small></li>`).join('')}</ol>`)}
    ${columnas(['Cómo se calculó el valor', `<table class="reporte__cuenta"><tbody>${fila('Base', r.base)}${fila('IVA', r.iva)}${fila('Total factura', r.total, true)}${fila('Retención en la fuente', -r.rf)}${fila('Retención de IVA', -r.riva)}${fila('Retención de ICA', -r.rica)}${fila('Neto a pagar', r.neto, true)}</tbody></table>`],
      ['Datos del pago', datos([['Documento', o.numero ? `${TIPOS_DOC[o.tipoDoc]} ${o.prefijo}-${o.numero}` : 'Por registrar'], ['Emisión', fecha(o.fEmision)], ['Vencimiento', fecha(o.fVenc)], ['Contrato', o.contrato || 'No aplica'], ['Medio de pago', MEDIOS[o.medio]], ['Operación', o.id], ['Listas cautelares', textoListas(o) + (o.listas.resolucion ? `, ${nombre(o.listas.resolucion.u)}` : '')], ['Fecha de pago', fecha(o.pago?.fecha || o.fecha)], ['Referencia bancaria', o.pago?.ref || alPagar]])])}`;
  const hojaEgreso = `${seccion('Comprobante contable de egreso', '<p>Registra la salida de dinero del banco y deja en cero la deuda con el proveedor.</p>')}
    ${datos([['Fecha contable', fecha(dia)], ['Periodo', `${mayuscula(nombreMes(dia.slice(0, 7)))} ${dia.slice(0, 4)}`], ['Unidad contable', `${o.negocio} ${n.nombre}`], ['Moneda', 'COP, tasa 1,00'], ['Origen', 'Automático, desde Pago a proveedores'], ['Respuesta del banco', o.pago ? 'Transacción exitosa' : alPagar], ['Referencia bancaria', o.pago?.ref || alPagar], ['Tercero principal', `${p.nombre}, ${p.id}`]], true)}
    ${comprobante(egreso)}<p><strong>Son:</strong> ${pesosEnLetras(egreso.total)} moneda corriente.</p>
    <section class="reporte__notas"><h3>Para leerlo</h3><ul><li>Del banco sale un valor mayor al neto porque incluye el gravamen de 4 por mil. Aplica según la exención de cada negocio.</li><li>Un comprobante contabilizado no se edita: se corrige con uno de reverso.</li><li>Las cuentas son un ejemplo; cada entidad usa su plan de cuentas.</li></ul></section>`;
  const hojaCausacion = `${seccion('Anexo: causación de la factura', '<p>Registra la deuda con el proveedor. El egreso de la hoja anterior la cancela.</p>')}${comprobante(causacion)}${o.cufe ? `<p class="reporte__cufe"><strong>Código de la factura electrónica (CUFE):</strong> ${esc(o.cufe)}</p>` : ''}`;
  return hoja(cabeza, 1, resumen) + hoja(cabeza, 2, hojaEgreso) + hoja(cabeza, 3, hojaCausacion);
}

/* ======================== 5. Reporte de gerencia ======================== */
function reporteGerencia(r) {
  const cabeza = { tipo: 'Resultados del mes · Pago a proveedores', titulo: `${mayuscula(nombreMes(r.mes))} ${r.mes.slice(0, 4)}`, dice: 'Completadas a tiempo', dato: porciento(r.actual.cumplimiento), de: 2 };
  return hoja(cabeza, 1, `<p>${alcanceMes(r)}</p>${indicadores(r)}${columnas(['Evolución por mes', evolucion(r)], ['Qué explica el resultado', lecturasMes(r.lecturas)])}`)
    + hoja(cabeza, 2, `${seccion('Cumplimiento por día', calendarioMes(r))}${columnas(['Llegadas por día de la semana', barrasSemana(r.semana)], ['Por qué se pasó el plazo', barrasCausas(r.causas)])}${seccion('Desempeño por analista', tablaEquipo(r.equipo))}`);
}

const ACCIONES_REPORTE = {
  comprobante: k => { $('#contable').outerHTML = bloqueContable(op(dlg.dataset.op), k); $(`[data-act="comprobante"][data-id="${k}"]`).focus(); },
  reporte: id => { const o = op(id); abrirVisor(`Reporte de ${o.id}`, `ORION_${o.pago ? 'Comprobante_' + o.pago.egreso : 'Operacion_' + o.id}`, reporteOperacion(o)); },
  descargar: descargarPdf, 'cerrar-visor': () => visor.close()
};
