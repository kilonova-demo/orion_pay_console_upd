/* ==========================================================================
   ORION · Tipos de operación (tipologías)
   Acordado en las sesiones del 21 de diciembre: un proceso (Pago a proveedores)
   tiene varios tipos de operación. Cada tipo prende o apaga secciones del
   formulario, define su tiempo objetivo y si requiere autorización. Reemplaza
   a los "tipos de movimiento" de otros sistemas.
   Jefatura lo cambia en Configuración › Tipos de operación.
   ========================================================================== */
'use strict';

/* Secciones que un tipo puede pedir. Las básicas (fideicomiso, beneficiario,
   moneda y valor) van siempre y no aparecen aquí. */
const SECCIONES = {
  factura:      { nombre: 'Factura',                  detalle: 'Documento, CUFE, fechas y soporte' },
  liquidacion:  { nombre: 'Liquidación tributaria',   detalle: 'Conceptos, IVA y retenciones' },
  contrato:     { nombre: 'Contrato',                 detalle: 'Número de contrato u orden de pago' },
  presupuesto:  { nombre: 'Presupuesto',              detalle: 'Rubro y disponibilidad presupuestal' },
  anticipo:     { nombre: 'Anticipo',                 detalle: 'Porcentaje y fecha de legalización' },
  amortizacion: { nombre: 'Amortización de anticipo', detalle: 'Qué anticipo se legaliza y cuánto' },
  servicio:     { nombre: 'Servicio público',         detalle: 'Cuenta del servicio y fecha límite' },
  autorizacion: { nombre: 'Autorización',             detalle: 'Firmas según el monto' }
};

/* plazos: minutos por etapa. Si un tipo no los trae, usa los de "Tiempos y alertas". */
const TIPOLOGIAS_INICIALES = {
  PSC: { nombre: 'Pago sin contrato ni presupuesto', detalle: 'Facturas de bienes y servicios',          secciones: ['factura', 'liquidacion', 'autorizacion'] },
  PCO: { nombre: 'Pago con contrato',                detalle: 'Actas y cuotas de un contrato',            secciones: ['factura', 'liquidacion', 'contrato', 'autorizacion'] },
  PCP: { nombre: 'Pago con contrato y presupuesto',  detalle: 'Exige disponibilidad presupuestal',        secciones: ['factura', 'liquidacion', 'contrato', 'presupuesto', 'autorizacion'], firmasMin: 2 },
  ANT: { nombre: 'Anticipo',                         detalle: 'Giro antes de recibir la factura',         secciones: ['contrato', 'anticipo', 'autorizacion'], plazos: { registro: 20, complemento: 20, autorizacion: 20, devuelta: 20, pagar: 20 } },
  LEG: { nombre: 'Legalización de anticipo',         detalle: 'Factura que amortiza un anticipo',         secciones: ['factura', 'liquidacion', 'contrato', 'amortizacion', 'autorizacion'] },
  SPU: { nombre: 'Servicios públicos',               detalle: 'Agua, energía y gas. Sin autorización',    secciones: ['factura', 'servicio'], plazos: { registro: 10, complemento: 10, autorizacion: 10, devuelta: 10, pagar: 10 } },
  GIR: { nombre: 'Giro sin factura',                 detalle: 'Restitución de aportes y otros giros',     secciones: ['autorizacion'], plazos: { registro: 20, complemento: 20, autorizacion: 20, devuelta: 20, pagar: 20 } }
};

/* Firmas según el monto, para los tipos que piden autorización. Ejemplo para validar con el cliente. */
const REGLAS_FIRMAS = [
  { hasta: 10000000, firmas: 1 },
  { hasta: Infinity, firmas: 2 }
];

/* Datos de ejemplo de las secciones nuevas */
const RUBROS = ['2.1.01 Obra civil', '2.1.02 Equipos', '2.2.05 Servicios profesionales', '2.3.10 Mantenimiento'];
const ANTICIPOS = [
  { id: 'ANT-0088', texto: 'ANT-0088 · Constructora Andina S.A.S.', saldo: 20000000 },
  { id: 'ANT-0091', texto: 'ANT-0091 · Suministros Eléctricos del Valle S.A.S.', saldo: 12500000 }
];

const tipoDe = o => S.tipologias[o.tipo] || S.tipologias.PSC;
const tiene = (o, seccion) => tipoDe(o).secciones.includes(seccion);
/** Cuántas firmas pide la operación: ninguna si su tipo no exige autorización. */
function firmasRequeridas(o) {
  if (!tiene(o, 'autorizacion')) return 0;
  const v = valor(o), regla = REGLAS_FIRMAS.find(r => v <= r.hasta);
  return Math.max(regla.firmas, tipoDe(o).firmasMin || 0);
}
/** Con una firma basta la autorizadora; con dos firma también jefatura. */
const firmantes = n => n === 0 ? [] : n === 1 ? ['lgomez'] : [...AUTORIZADORES];
const tiempoObjetivo = t => ['registro', 'complemento', ...(t.secciones.includes('autorizacion') ? ['autorizacion'] : []), 'pagar'].reduce((s, e) => s + (t.plazos?.[e] ?? S.tiempos.plazos[e]), 0);
const textoFirmas = n => n === 0 ? 'Sin autorización' : n === 1 ? '1 firma' : `${n} firmas`;

/* ---- Configuración › Tipos de operación: matriz para prender y apagar secciones ---- */
function formularioTipologias() {
  const t = S.config.tipos ||= clonar(S.tipologias);
  return `<form id="form-tipologias" novalidate>
    <p class="texto-suave">Marque qué pide cada tipo de operación. El formulario de <strong>Nueva operación</strong> muestra solo esas secciones. Fideicomiso, beneficiario, moneda y valor van siempre.</p>
    <div class="tabla-marco"><table class="tabla-gerencia matriz"><caption class="solo-lector">Secciones que pide cada tipo de operación</caption>
      <thead><tr><th scope="col">Tipo de operación</th>${Object.entries(SECCIONES).map(([k, s]) => `<th scope="col"><span class="matriz__titulo" data-ayuda="${s.detalle}">${s.nombre}</span></th>`).join('')}<th scope="col" class="der">Tiempo objetivo</th></tr></thead>
      <tbody>${Object.entries(t).map(([id, x]) => `<tr><th scope="row"><strong>${x.nombre}</strong><small>${x.detalle}</small></th>
        ${Object.keys(SECCIONES).map(k => `<td class="matriz__celda"><input type="checkbox" name="${id}" value="${k}" ${x.secciones.includes(k) ? 'checked' : ''} aria-label="${x.nombre}: ${SECCIONES[k].nombre}"></td>`).join('')}
        <td class="der">${duracion(tiempoObjetivo(x))}<small>${x.secciones.includes('autorizacion') ? 'Firmas según monto' : 'Sin autorización'}</small></td></tr>`).join('')}</tbody></table></div>
    <h2>Firmas según el monto</h2>
    <ul class="reglas-firmas">${REGLAS_FIRMAS.map((r, i) => `<li>${ico('escudo')}<span>${i ? `Más de ${dinero(REGLAS_FIRMAS[i - 1].hasta)}` : `Hasta ${dinero(r.hasta)}`}</span><strong>${textoFirmas(r.firmas)}</strong></li>`).join('')}<li>${ico('info')}<span>Pago con contrato y presupuesto</span><strong>Siempre 2 firmas</strong></li></ul>
    <p class="campo__error" id="tipologias-error" role="alert" hidden></p>
    <div class="tiempos__acciones">${boton('Volver a los valores iniciales', 'tipologias-iniciales')}<button type="submit" class="boton boton--primario">Guardar tipos de operación</button></div></form>`;
}
function guardarTipologias(form) {
  const t = S.config.tipos, f = new FormData(form);
  Object.keys(t).forEach(id => { t[id].secciones = f.getAll(id); });
  S.tipologias = clonar(t); S.config.tipos = null;
  pintarTodo(); aviso('exito', 'Tipos de operación guardados', 'Nueva operación ya pide las secciones marcadas.');
}
const ACCIONES_TIPOLOGIAS = {
  'tipologias-iniciales': () => { S.config.tipos = clonar(TIPOLOGIAS_INICIALES); pintarTodo(); }
};
