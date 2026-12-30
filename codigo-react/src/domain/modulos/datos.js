/* ==========================================================================
   ORION · Módulos: tareas, transacciones y consultas
   Pedido del 23-dic-2026. Este archivo lo comparten las dos versiones: se edita
   aquí y se copia a React con: node herramientas/sincronizar.cjs

   - Mis tareas reúne lo asignado en todos los módulos. Pagos es el proceso real de
     la maqueta; Créditos, Compras y Contratos son tareas de ejemplo.
   - Transacciones y Consultas son dos cuadrículas de opciones por grupo.
   Opción: ir [clase, id] = funciona hoy; sin ir = pendiente de definición.
     permiso   quién puede abrirla        sin   qué se dice a quien no puede
   ========================================================================== */
/* eslint-disable */
import { CFG_ROLES, CFG_URGENCIAS, CFG_FLUJO_COMPROBANTE } from '../configuracion/datos';
import { cfgRegistros, cfgPermisosDe } from '../configuracion/logica';

const MOD_MODULOS = [
  { id: 'creditos', nombre: 'Créditos' },
  { id: 'pagos', nombre: 'Pagos' },
  { id: 'compras', nombre: 'Compras' },
  { id: 'contratos', nombre: 'Contratos' },
  { id: 'comprobantes', nombre: 'Comprobantes' }
];
const MOD_ETAPAS = {
  creditos: ['Solicitud', 'Análisis', 'Aprobación', 'Desembolso'],
  compras: ['Solicitud', 'Cotización', 'Aprobación', 'Orden de compra'],
  contratos: ['Borrador', 'Revisión', 'Aprobación', 'Firma']
};
const MOD_PENDIENTE = 'El flujo, los campos y las reglas de este módulo son una propuesta. Falta definirlos con negocio.';

/* [folio, título, tercero, negocio, valor, etapa, responsable, minutos desde que llegó, plazo en minutos, quien la inició, datos, documentos] */
const MOD_TAREAS = [
  ['CR-2041', 'Aprobar crédito de capital de trabajo', 'Textiles del Oriente S.A.S.', 'Fondo Vivienda Alameda', 180000000, 2, 'lgomez', 190, 120, 'mcastro', [['Plazo solicitado', '24 meses'], ['Garantía', 'Pagaré y codeudor']], ['Solicitud firmada.pdf', 'Estados financieros.pdf']],
  ['CR-2044', 'Aprobar ampliación de cupo', 'Constructora Andina S.A.S.', 'Fideicomiso Torre Prado', 95000000, 2, 'emoreno', 100, 120, 'cortiz', [['Cupo actual', '$ 150.000.000'], ['Garantía', 'Cesión de derechos']], ['Solicitud firmada.pdf']],
  ['CR-2047', 'Analizar crédito para maquinaria', 'Suministros Eléctricos del Valle S.A.S.', 'P.A. Vía del Norte', 62000000, 1, 'mcastro', 95, 120, 'dpena', [['Plazo solicitado', '36 meses'], ['Garantía', 'Prenda sobre el equipo']], ['Solicitud firmada.pdf', 'Cotización del equipo.pdf']],
  ['CR-2049', 'Analizar crédito de libre inversión', 'Juan Camilo Restrepo Díaz', 'Fondo Vivienda Alameda', 14000000, 1, 'mruiz', 40, 240, 'snino', [['Plazo solicitado', '12 meses'], ['Garantía', 'Pagaré']], ['Solicitud firmada.pdf']],
  ['CR-2036', 'Desembolsar crédito aprobado', 'Inmobiliaria Puerta Norte S.A.', 'Fideicomiso Torre Prado', 48000000, 3, 'jrios', 80, 120, 'mcastro', [['Plazo aprobado', '18 meses'], ['Cuenta de abono', 'Bancolombia, corriente ****3056']], ['Pagaré firmado.pdf', 'Acta de aprobación.pdf']],
  ['CO-0312', 'Comparar cotizaciones de iluminación', 'Suministros Eléctricos del Valle S.A.S.', 'P.A. Vía del Norte', 27500000, 1, 'mcastro', 130, 240, 'cortiz', [['Cotizaciones recibidas', '3 de 3'], ['Entrega', '15 días']], ['Cotizaciones.pdf']],
  ['CO-0315', 'Aprobar compra de equipos de cómputo', 'Importadora Nórdica S.A.S.', 'Fondo Vivienda Alameda', 38900000, 2, 'lgomez', 95, 120, 'dpena', [['Cantidad', '12 equipos'], ['Entrega', '8 días']], ['Cuadro comparativo.pdf', 'Cotización elegida.pdf']],
  ['CO-0317', 'Comparar cotizaciones de papelería', 'Importadora Nórdica S.A.S.', 'Fideicomiso Torre Prado', 3200000, 1, 'dpena', 25, 240, 'avelez', [['Cotizaciones recibidas', '2 de 3'], ['Entrega', '5 días']], ['Cotizaciones.pdf']],
  ['CT-0128', 'Revisar contrato de arrendamiento', 'Inmobiliaria Puerta Norte S.A.', 'Fideicomiso Torre Prado', 64000000, 1, 'mcastro', 30, 240, 'dpena', [['Vigencia', '12 meses'], ['Inicio', '01/01/2027']], ['Borrador del contrato.pdf', 'Certificado de tradición.pdf']],
  ['CT-0131', 'Aprobar contrato de interventoría', 'Pardo y Asociados S.A.S.', 'P.A. Vía del Norte', 118000000, 2, 'emoreno', 45, 240, 'mruiz', [['Vigencia', '8 meses'], ['Pólizas', 'Cumplimiento y calidad']], ['Contrato revisado.pdf', 'Pólizas.pdf']],
  ['CT-0133', 'Aprobar otrosí de vigilancia', 'Seguridad Integral del Caribe Ltda.', 'P.A. Vía del Norte', 21600000, 2, 'lgomez', 20, 240, 'cortiz', [['Cambio', 'Prórroga de 3 meses'], ['Contrato base', 'CTO-0053']], ['Otrosí.pdf']],
  ['CT-0134', 'Revisar contrato de mantenimiento', 'Juan Camilo Restrepo Díaz', 'P.A. Parque Solar La Mesa', 9600000, 1, 'cortiz', 15, 240, 'mcastro', [['Vigencia', '6 meses'], ['Inicio', '15/01/2027']], ['Borrador del contrato.pdf']]
];
/* ==========================================================================
   Comprobantes contables (sesión del 28-dic-2026)
   El recorrido sale de Configuración › Flujos y automatizaciones:
   - Tipos de comprobante: si pasa por revisión, por autorización, por las dos o por ninguna.
   - Etapas del flujo: etapas propias del cliente, entre las que ya existen.
   - Roles por etapa: quién atiende cada una, y desde y hasta qué monto.
   - Asignación automática: qué pasa si la tarea se vence.
   El recorrido se fija al enviar: un cambio posterior no altera lo que ya va en camino.
   ========================================================================== */
/* [folio, título, código del tipo, tercero, negocio, valor, etapa, prepara, a cargo, minutos desde que llegó, urgencia, datos, documentos] */
const CB_SEMILLAS = [
  ['CB-0101', 'Ajuste de rendimientos de noviembre', '0001', 'Bancolombia S.A.', 'Fideicomiso Torre Prado', 18400000, 'elaboracion', 'mcastro', 'mcastro', 25, 'medio', [['Débito', '1110 Bancos'], ['Crédito', '4150 Rendimientos']], ['Extracto de noviembre.pdf']],
  ['CB-0102', 'Causación de honorarios de diciembre', '0002', 'Pardo y Asociados S.A.S.', 'Fideicomiso Torre Prado', 7200000, 'elaboracion', 'mcastro', 'mcastro', 20, 'medio', [['Débito', '5110 Honorarios'], ['Crédito', '2335 Costos por pagar']], ['Cuenta de cobro.pdf']],
  ['CB-0103', 'Reclasificación de cuenta de gastos', '0003', 'Importadora Nórdica S.A.S.', 'P.A. Vía del Norte', 1350000, 'elaboracion', 'mcastro', 'mcastro', 15, 'baja', [['Débito', '5195 Diversos'], ['Crédito', '5110 Honorarios']], ['Memorando.pdf']],
  ['CB-0104', 'Ajuste de centavos', '0004', 'Bancolombia S.A.', 'Fondo Vivienda Alameda', 480, 'elaboracion', 'mcastro', 'mcastro', 10, 'baja', [['Débito', '5395 Ajustes'], ['Crédito', '1110 Bancos']], ['Conciliación.pdf']],
  ['CB-0096', 'Ajuste de comisión fiduciaria', '0001', 'Constructora Andina S.A.S.', 'Fideicomiso Torre Prado', 26500000, 'revision', 'mcastro', 'cortiz', 70, 'urgente', [['Débito', '5115 Comisiones'], ['Crédito', '2335 Costos por pagar']], ['Liquidación de la comisión.pdf']],
  ['CB-0097', 'Ajuste de anticipo legalizado', '0001', 'Suministros Eléctricos del Valle S.A.S.', 'P.A. Vía del Norte', 12500000, 'revision', 'cortiz', 'mcastro', 40, 'medio', [['Débito', '1520 Equipos'], ['Crédito', '1330 Anticipos']], ['Acta de legalización.pdf']],
  ['CB-0093', 'Causación de arriendo de bodega', '0002', 'Inmobiliaria Puerta Norte S.A.', 'Fideicomiso Torre Prado', 11500000, 'autorizacion', 'dpena', 'lgomez', 112, 'medio', [['Débito', '5120 Arrendamientos'], ['Crédito', '2335 Costos por pagar']], ['Factura.pdf']],
  ['CB-0094', 'Ajuste de valorización de inversiones', '0001', 'Fondo Vivienda Alameda', 'Fondo Vivienda Alameda', 64000000, 'autorizacion', 'snino', 'emoreno', 30, 'medio', [['Débito', '1205 Inversiones'], ['Crédito', '4150 Rendimientos']], ['Valorización.pdf']]
];
const CB_ELABORACION = 'elaboracion';
const CB_FINAL = 'contabilizacion';
const cbTipo = t => cfgRegistros('tipos-comprobante').find(r => r.v.codigo === t.tipo)?.v || {};
const cbNombreTipo = t => `${t.tipo} · ${cbTipo(t).descripcion || 'Tipo de comprobante'}`;
/** Etapas que recorre un comprobante de este tipo, en orden. Las etapas propias solo aplican si el tipo tiene algún control. */
function cbRecorrido(tipo) {
  const l = cfgRegistros('etapas').filter(r => r.v.flujo === CFG_FLUJO_COMPROBANTE).sort((a, b) => String(a.v.orden).localeCompare(String(b.v.orden), 'es', { numeric: true })), control = tipo.revision || tipo.autorizacion;
  const pasa = r => r.v.clave === CB_ELABORACION || r.v.clave === CB_FINAL || r.activo && (r.v.clave === 'revision' ? tipo.revision : r.v.clave === 'autorizacion' ? tipo.autorizacion : control);
  const pasos = l.filter(pasa).map(r => ({ clave: r.v.clave || `propia-${r.n}`, nombre: r.v.etapa })), en = k => pasos.find(p => p.clave === k);
  return [en(CB_ELABORACION), ...pasos.filter(p => ![CB_ELABORACION, CB_FINAL].includes(p.clave)), en(CB_FINAL)];
}
/** Quiénes pueden atender una etapa: por su rol, el monto y el permiso. gente: [{ id, grupo }] */
function cbCandidatos(t, paso, gente) {
  const roles = cfgRegistros('roles-etapa').filter(r => r.activo && r.v.flujo === CFG_FLUJO_COMPROBANTE && r.v.etapa === paso.nombre && t.valor >= (+r.v.minimo || 0) && (r.v.monto === '' || t.valor <= +r.v.monto)).map(r => CFG_ROLES.find(x => x[1] === r.v.rol)?.[0]);
  const permiso = { revision: 'cb-revisar', autorizacion: 'cb-autorizar' }[paso.clave], misma = cbTipo(t).misma;
  const l = gente.filter(g => roles.includes(g.grupo) && (!permiso || cfgPermisosDe(g.grupo).includes(permiso))).map(g => g.id);
  // Quien ya intervino no vuelve a decidir, salvo que el tipo lo permita
  return misma ? l : l.filter(u => u !== t.inicia && !t.decidieron.includes(u));
}
const cbRegla = () => cfgRegistros('asignacion').find(r => r.v.clave === 'comprobantes');
const cbAnotar = (t, h, u, a, d = '') => t.hist.push({ h, u, a, d });
/** Pasa a la etapa siguiente. ctx: { gente, carga(u), nombre(u) }. Devuelve el error, si nadie puede atenderla. */
function cbAvanzar(t, u, h, ctx) {
  const i = t.etapa + 1, paso = t.pasos[i];
  if (paso.clave === CB_FINAL) {
    t.etapa = i; t.cerrada = { como: 'contabilizar', u, h };
    cbAnotar(t, h, 'sistema', 'Contabilizó el comprobante', `Número ${t.tipo}-2026-${t.id.slice(3)}`);
    return '';
  }
  const l = cbCandidatos(t, paso, ctx.gente);
  if (!l.length) return `Nadie puede atender ${paso.nombre} por este valor. Revise Configuración › Roles por etapa.`;
  const a = cbTipo(t).misma && l.includes(t.inicia) ? t.inicia : l.sort((x, y) => ctx.carga(x) - ctx.carga(y))[0];
  Object.assign(t, { etapa: i, asig: a, ini: h, vista: false, avisada: false });
  cbAnotar(t, h, 'sistema', 'Asignó la tarea', `${paso.nombre}, a ${ctx.nombre(a)}`);
  return '';
}
const cbHecho = t => ({ revision: 'Revisó el comprobante', autorizacion: 'Autorizó el comprobante' })[t.pasos[t.etapa].clave] || `Aprobó ${t.pasos[t.etapa].nombre}`;
/** Enviar, aprobar, devolver o rechazar. */
function cbResolver(t, como, nota, u, h, ctx) {
  const puede = p => cfgPermisosDe(ctx.gente.find(g => g.id === u)?.grupo).includes(p), elabora = t.etapa === 0;
  if (como !== 'aprobar' && nota.trim().length < 10) return `Explique ${como === 'devolver' ? 'qué se debe corregir' : 'por qué se rechaza'}, con al menos 10 caracteres.`;
  if (elabora) {
    if (!puede('cb-elaborar')) return 'Su rol no puede enviar comprobantes. Lo cambia jefatura en Permisos por rol.';
    const antes = { pasos: t.pasos, plazoMin: t.plazoMin };
    t.pasos = cbRecorrido(cbTipo(t)); t.plazoMin = +cbTipo(t).plazo || t.plazoMin; t.decidieron = [];
    const directo = t.pasos.length === 2, error = directo ? '' : !cbCandidatos(t, t.pasos[1], ctx.gente).length && `Nadie puede atender ${t.pasos[1].nombre} por este valor. Revise Configuración › Roles por etapa.`;
    if (error) { Object.assign(t, antes); return error; }
    cbAnotar(t, h, u, directo ? 'Envió a contabilizar' : t.motivo ? 'Corrigió y envió' : 'Envió el comprobante', nota.trim()); t.motivo = '';
    return cbAvanzar(t, u, h, ctx);
  }
  if (como === 'aprobar') {
    const n = t.hist.length, previos = t.decidieron, sigue = t.pasos[t.etapa].nombre;
    cbAnotar(t, h, u, cbHecho(t), nota.trim()); t.decidieron = [...previos, u];
    const error = cbAvanzar(t, u, h, ctx);
    if (error) { t.hist.length = n; t.decidieron = previos; }
    return error && `${error} ${sigue} sigue a su cargo.`;
  }
  if (como === 'devolver') {
    cbAnotar(t, h, u, 'Devolvió el comprobante', nota.trim());
    Object.assign(t, { etapa: 0, asig: t.inicia, ini: h, motivo: nota.trim(), vista: false, avisada: false });
    return '';
  }
  if (!puede('cb-rechazar')) return 'Su rol no puede rechazar comprobantes. Lo cambia jefatura en Permisos por rol.';
  cbAnotar(t, h, u, 'Rechazó el comprobante', nota.trim());
  t.cerrada = { como: 'rechazar', u, h };
  return '';
}
/** A quién se le puede pasar una tarea: misma etapa, mismo grupo y sin quien ya la tiene. */
function modRelevos(t, gente) {
  if (t.modulo === 'comprobantes' && t.etapa > 0) return cbCandidatos(t, t.pasos[t.etapa], gente).filter(u => u !== t.asig);
  const g = gente.find(x => x.id === t.asig)?.grupo, firman = ['autoriza', 'jefe'];
  return t.modulo === 'comprobantes' ? [] : gente.filter(x => (x.grupo === g || firman.includes(g) && firman.includes(x.grupo)) && x.id !== t.asig && x.id !== t.inicia).map(x => x.id);
}
function modReasignar(t, a, u, h, nombre) {
  cbAnotar(t, h, u, u === a ? 'Tomó la tarea' : 'Reasignó', `De ${nombre(t.asig)} a ${nombre(a)}`);
  Object.assign(t, { asig: a, vista: false }); // el plazo no se reinicia
}
/**
 * Lo que se acaba de vencer. Los comprobantes se pasan solos a otra persona si la regla lo pide;
 * en los demás casos se avisa para reasignar. Devuelve [{ t, de, a }]; a vacío = solo se avisó.
 */
function modVencidas(tareas, ahora, ctx) {
  const regla = cbRegla();
  return tareas.filter(t => !t.cerrada && !t.avisada && ahora - t.ini >= t.plazoMin).map(t => {
    const de = t.asig, h = t.ini + t.plazoMin, auto = t.modulo === 'comprobantes' && regla?.activo && regla.v.vence === 'Reasignar automáticamente';
    const a = auto ? modRelevos(t, ctx.gente).sort((x, y) => ctx.carga(x) - ctx.carga(y))[0] || '' : '';
    t.avisada = true;
    if (a) { cbAnotar(t, h, 'sistema', 'Reasignó por vencimiento', `De ${ctx.nombre(de)} a ${ctx.nombre(a)}`); Object.assign(t, { asig: a, vista: false }); }
    else cbAnotar(t, h, 'sistema', 'Avisó para reasignar', `Venció a cargo de ${ctx.nombre(de)}`);
    return { t, de, a };
  });
}
/* ---- Urgencia a criterio y presencia ---- */
const modUrgencia = o => o.urgencia || 'medio';
const modPesoUrgencia = o => ({ urgente: 0, medio: 1, baja: 2 })[modUrgencia(o)];
const modNombreUrgencia = k => CFG_URGENCIAS.find(u => u[0] === k)[1];
/** Quién tiene abierto un detalle. Se libera al cerrarlo o a los cinco minutos sin actividad. */
const MOD_PRESENCIA_MIN = 5;
const MOD_PRESENCIA = [['PAG-000133', 'emoreno', 2], ['PAG-000132', 'lgomez', 1], ['PAG-000145', 'emoreno', 3], ['CB-0097', 'cortiz', 1]];
const modPresencia = inicio => Object.fromEntries(MOD_PRESENCIA.map(([id, u, hace]) => [id, { u, h: inicio - hace }]));
/** La otra persona que lo tiene abierto, si la hay. */
const modAbiertaPor = (presencia, id, u, ahora) => { const p = presencia[id]; return p && p.u !== u && ahora - p.h < MOD_PRESENCIA_MIN ? p : null; };

/** Etapas de una tarea: las de su módulo o las de su propio recorrido. */
const modEtapas = t => t.pasos ? t.pasos.map(p => p.nombre) : MOD_ETAPAS[t.modulo];

/** Las tareas de los otros módulos, como nuevas. `inicio` es la hora en que arranca la demostración. */
function modSembrar(inicio) {
  const comprobantes = CB_SEMILLAS.map(([id, titulo, tipo, tercero, negocio, valor, clave, inicia, asig, hace, urgencia, datos, documentos]) => {
    // Los que ya van en camino conservan el recorrido con que se enviaron
    const pasos = cbRecorrido({ '0001': { revision: true, autorizacion: true }, '0002': { autorizacion: true }, '0004': { revision: true } }[tipo] || {}), etapa = pasos.findIndex(p => p.clave === clave), ini = inicio - hace;
    const hist = [{ h: ini - (etapa ? 40 : 0), u: inicia, a: 'Elaboró el comprobante', d: '' }];
    if (etapa) hist.push({ h: ini - 30, u: inicia, a: 'Envió el comprobante', d: '' });
    if (etapa === 2) hist.push({ h: ini, u: inicia === 'mruiz' ? 'avelez' : 'mruiz', a: 'Revisó el comprobante', d: '' });
    if (etapa) hist.push({ h: ini, u: 'sistema', a: 'Asignó la tarea', d: pasos[etapa].nombre });
    return { id, modulo: 'comprobantes', tipo, titulo, tercero, negocio, valor, pasos, etapa, asig, ini, plazoMin: 120, inicia, urgencia, datos, documentos, decidieron: etapa === 2 ? ['mruiz'] : [], motivo: '', vista: false, avisada: false, cerrada: null, hist };
  });
  return [...comprobantes, ...MOD_TAREAS.map(([id, titulo, tercero, negocio, valor, etapa, asig, hace, plazo, inicia, datos, documentos]) => ({
    id, modulo: { CR: 'creditos', CO: 'compras', CT: 'contratos' }[id.slice(0, 2)], titulo, tercero, negocio, valor, etapa, asig, ini: inicio - hace, plazoMin: plazo, inicia, datos, documentos, urgencia: 'medio', motivo: '',
    vista: false, avisada: false, cerrada: null, hist: [{ h: inicio - hace - 20, u: inicia, a: 'Inició el trámite', d: '' }, { h: inicio - hace, u: 'sistema', a: 'Asignó la tarea', d: titulo }]
  }))];
}
const modCierre = t => ({ aprobar: 'Aprobada', devolver: 'Devuelta', contabilizar: 'Contabilizado', rechazar: 'Rechazado' })[t.cerrada.como];
/** Mismo semáforo de Pagos, sin el cierre bancario: esas tareas no dependen del banco. */
function modPlazo(t, ahora, tiempos, duracion) {
  if (t.cerrada) return { nivel: 0, porcentaje: 100, texto: modCierre(t), cerrada: true };
  const usado = ahora - t.ini, resta = t.plazoMin - usado;
  return {
    nivel: resta <= 0 ? 3 : resta <= tiempos.advertencia ? 2 : resta <= tiempos.informativa ? 1 : 0, porcentaje: Math.min(100, usado / t.plazoMin * 100), cerrada: false,
    texto: resta > 0 ? `Quedan ${duracion(resta)}` : resta === 0 ? 'Venció ahora' : `Vencida hace ${duracion(-resta)}`
  };
}
function modVerbo(t) {
  if (t.modulo !== 'comprobantes') return t.etapa === 2 ? 'Aprobar' : 'Completar';
  if (t.etapa === 0) return cbRecorrido(cbTipo(t)).length === 2 ? 'Contabilizar' : 'Enviar';
  return { revision: 'Aprobar revisión', autorizacion: 'Autorizar' }[t.pasos[t.etapa].clave] || 'Aprobar';
}
/** Qué más puede hacer quien la tiene a cargo, además de aprobar. */
const modAcciones = t => t.modulo !== 'comprobantes' ? ['devolver'] : t.etapa === 0 ? [] : ['rechazar', 'devolver'];
/** Cierra la tarea. Devuelve el error, o texto vacío si quedó hecha. */
function modResolver(t, como, nota, u, h, ctx) {
  if (t.cerrada || t.asig !== u) return 'Esta tarea ya no está a su cargo.';
  if (t.modulo === 'comprobantes') return cbResolver(t, como, nota, u, h, ctx);
  if (como === 'devolver' && nota.trim().length < 10) return 'Explique qué se debe corregir, con al menos 10 caracteres.';
  t.cerrada = { como, u, h };
  t.hist.push({ h, u, a: como === 'aprobar' ? (t.etapa === 2 ? 'Aprobó la tarea' : 'Completó la tarea') : 'Devolvió la tarea', d: nota.trim() });
  return '';
}
/** Qué se le dice a la persona al terminar: [título, detalle]. */
function modResultado(t, como, nombre) {
  if (t.modulo !== 'comprobantes') return [como === 'aprobar' ? 'Tarea finalizada' : 'Tarea devuelta', `${t.id}. La encuentra en Consultas.`];
  if (t.cerrada) return t.cerrada.como === 'rechazar' ? ['Comprobante rechazado', `${t.id} quedó cerrado.`] : ['Comprobante contabilizado', `${t.id} terminó su recorrido.`];
  return como === 'devolver' ? ['Comprobante devuelto', `${nombre(t.asig)} recibió el motivo.`] : ['Comprobante enviado', `${nombre(t.asig)} continúa en ${t.pasos[t.etapa].nombre}.`];
}
/** Atajos de vencimiento de Mis tareas: qué niveles reúne cada uno. */
const MOD_VENCE = [['vencida', 'Vencidas', [3]], ['pronto', 'Por vencer', [1, 2]], ['atiempo', 'A tiempo', [0]]];

const modOpcion = (id, nombre, detalle, x = {}) => ({ id, nombre, detalle, ...x });
/* Los tipos de operación de Pagos se agregan solos, desde Configuración */
const MOD_TRANSACCIONES = [
  { id: 'pagos', nombre: 'Pagos y gastos', icono: 'billete', tipos: true, opciones: [
    modOpcion('recurrentes', 'Pagos recurrentes', 'Se repiten en una fecha fija, como arriendos y vigilancia'),
    modOpcion('nota-debito', 'Notas débito', 'Ajustes a favor sobre una factura de proveedor')] },
  { id: 'ingresos', nombre: 'Ingresos y recaudos', icono: 'baja', opciones: [
    modOpcion('factura-venta', 'Facturas de venta', 'Cobro de comisiones y servicios'),
    modOpcion('recaudo', 'Recaudos recibidos', 'Dinero que entra y a qué factura o negocio se aplica'),
    modOpcion('aporte', 'Aportes de fideicomitentes', 'Recursos que llegan a un fideicomiso'),
    modOpcion('factura-frecuente', 'Facturas frecuentes', 'Cobros que se emiten cada mes'),
    modOpcion('nota-credito', 'Notas crédito', 'Anulan o corrigen una factura de venta')] },
  { id: 'creditos', nombre: 'Créditos', icono: 'grafica', opciones: [
    modOpcion('solicitud-credito', 'Solicitud de crédito', 'Inicia el análisis de un crédito nuevo'),
    modOpcion('desembolso', 'Desembolso', 'Giro de un crédito aprobado'),
    modOpcion('abono', 'Abono o pago de cuota', 'Aplica un pago a capital e intereses'),
    modOpcion('reestructuracion', 'Reestructuración', 'Cambia el plazo o la cuota de un crédito')] },
  { id: 'compras', nombre: 'Compras y contratos', icono: 'carrito', opciones: [
    modOpcion('cotizacion', 'Cotizaciones', 'Pide y compara ofertas'),
    modOpcion('orden-compra', 'Órdenes de compra', 'Compromete la compra con el proveedor'),
    modOpcion('recepcion', 'Recepción de bienes', 'Confirma lo que llegó frente a la orden'),
    modOpcion('contrato', 'Contratos', 'Elaboración, revisión y firma'),
    modOpcion('otrosi', 'Otrosíes', 'Prórrogas, adiciones y cambios a un contrato')] },
  { id: 'tesoreria', nombre: 'Tesorería y bancos', icono: 'banco', opciones: [
    modOpcion('traslado', 'Traslado entre cuentas', 'Mueve recursos entre cuentas del mismo negocio'),
    modOpcion('lote', 'Lotes de pago', 'Arma el archivo de pagos para el banco'),
    modOpcion('conciliacion', 'Conciliación bancaria', 'Cruza el extracto con los registros'),
    modOpcion('inversion', 'Inversiones y retiros', 'Adiciones y retiros en fondos')] },
  { id: 'contabilidad', nombre: 'Contabilidad', icono: 'calculadora', opciones: [
    modOpcion('ajuste', 'Comprobantes de ajuste', 'Asientos manuales con su soporte'),
    modOpcion('causacion', 'Causación', 'Reconoce ingresos y gastos del periodo'),
    modOpcion('activos', 'Activos fijos', 'Altas, bajas y depreciación'),
    modOpcion('cierre', 'Cierre de periodo', 'Bloquea el mes y genera los saldos')] },
  { id: 'terceros', nombre: 'Terceros', icono: 'persona', opciones: [
    modOpcion('vincular', 'Vincular tercero', 'Registra a una persona o empresa y su rol', { ir: ['config', 'vincular'], permiso: 'configurar', sin: 'La abre quien administra la configuración' }),
    modOpcion('actualizar-tercero', 'Actualización de datos', 'Renueva la información según su nivel de exigencia'),
    modOpcion('cuenta-tercero', 'Cuentas bancarias', 'Registra y valida la cuenta de un beneficiario')] }
];
const MOD_CONSULTAS = [
  { id: 'operacion', nombre: 'Operaciones y pagos', icono: 'billete', opciones: [
    modOpcion('operaciones', 'Estado de las operaciones', 'En qué etapa va cada pago y quién lo tiene', { ir: ['consulta', 'operaciones'] }),
    modOpcion('egresos', 'Comprobantes de egreso', 'Pagos confirmados con su referencia bancaria', { ir: ['consulta', 'egresos'] }),
    modOpcion('historico', 'Histórico de movimientos', 'Quién hizo qué, y a qué hora', { ir: ['vista', 'historico'] })] },
  { id: 'cartera', nombre: 'Cuentas por pagar y por cobrar', icono: 'calculadora', opciones: [
    modOpcion('por-pagar', 'Cuentas por pagar', 'Lo que falta pagar a cada proveedor', { ir: ['consulta', 'por-pagar'] }),
    modOpcion('por-cobrar', 'Cuentas por cobrar', 'Facturas de venta sin recaudo'),
    modOpcion('edades', 'Cartera por edades', 'Saldos según los días de vencimiento')] },
  { id: 'tramites', nombre: 'Créditos, compras, contratos y comprobantes', icono: 'doc', opciones: [
    modOpcion('comprobantes', 'Comprobantes en trámite', 'Etapa, responsable y valor de cada comprobante', { ir: ['consulta', 'comprobantes'] }),
    modOpcion('creditos', 'Créditos en trámite', 'Etapa, responsable y valor de cada crédito', { ir: ['consulta', 'creditos'] }),
    modOpcion('compras', 'Compras en trámite', 'Etapa, responsable y valor de cada compra', { ir: ['consulta', 'compras'] }),
    modOpcion('contratos', 'Contratos en trámite', 'Etapa, responsable y valor de cada contrato', { ir: ['consulta', 'contratos'] }),
    modOpcion('vigencias', 'Vencimiento de contratos y pólizas', 'Qué vence pronto y con quién')] },
  { id: 'bancos', nombre: 'Saldos y bancos', icono: 'banco', opciones: [
    modOpcion('saldos', 'Saldos por cuenta', 'Saldo, comprometido y disponible de cada negocio', { ir: ['consulta', 'saldos'] }),
    modOpcion('extracto', 'Movimientos bancarios', 'Entradas y salidas de cada cuenta'),
    modOpcion('conciliaciones', 'Conciliaciones', 'Partidas pendientes por cuenta y mes')] },
  { id: 'contable', nombre: 'Contabilidad e impuestos', icono: 'grafica', opciones: [
    modOpcion('saldos-contables', 'Saldos contables', 'Saldos propios y consolidados de cada negocio', { ir: ['consulta', 'saldos-contables'] }),
    modOpcion('retenciones', 'Retenciones practicadas', 'Fuente, IVA e ICA por proveedor', { ir: ['consulta', 'retenciones'] }),
    modOpcion('diario', 'Libro diario', 'Asientos contables por fecha'),
    modOpcion('auxiliar', 'Auxiliar por tercero', 'Movimientos de una cuenta contable'),
    modOpcion('balance', 'Balance de prueba', 'Saldos por cuenta al cierre'),
    modOpcion('certificados', 'Certificados de retención', 'Documento anual para cada proveedor')] },
  { id: 'control', nombre: 'Terceros y control', icono: 'escudo', opciones: [
    modOpcion('terceros', 'Terceros', 'Datos, documentos y roles de cada tercero', { ir: ['config', 'terceros'], permiso: 'configurar', sin: 'La abre quien administra la configuración' }),
    modOpcion('resultados', 'Resultados y cumplimiento', 'Indicadores del mes y tiempos de servicio', { ir: ['vista', 'gerencia'], permiso: 'analizar', sin: 'La abre gerencia' }),
    modOpcion('listas', 'Consultas en listas cautelares', 'Resultado y sustento de cada revisión')] }
];
/** Deja las opciones que coinciden con lo buscado y con el filtro: todas, listas (funcionan) o definir (pendientes). */
function modFiltrar(grupos, q, ver, llano) {
  const palabras = llano(q).split(/\s+/).filter(Boolean);
  return grupos.map(g => ({ ...g, opciones: g.opciones.filter(o => (ver === 'todas' || (ver === 'listas') === !!o.ir) && palabras.every(p => llano(`${o.nombre} ${o.detalle} ${g.nombre}`).includes(p))) })).filter(g => g.opciones.length);
}
/** Transacciones con los tipos de operación de Pagos que estén configurados. */
const modTransacciones = tipologias => MOD_TRANSACCIONES.map(g => g.tipos ? { ...g, opciones: [...Object.entries(tipologias).map(([id, t]) => modOpcion(id, t.nombre, t.detalle, { ir: ['nueva', id], permiso: 'registrar', sin: 'La registra cuentas por pagar' })), ...g.opciones] } : g);

/* ---- Consultas que ya funcionan. Columna: [título, tipo]; tipo: texto, valor o folio ---- */
const MOD_COLUMNAS = {
  operaciones: [['Operación', 'folio'], ['Proveedor'], ['Negocio'], ['Etapa'], ['Responsable'], ['Valor neto', 'valor']],
  egresos: [['Egreso'], ['Operación', 'folio'], ['Proveedor'], ['Negocio'], ['Referencia bancaria'], ['Valor neto', 'valor']],
  'por-pagar': [['Proveedor'], ['Operaciones', 'numero'], ['En autorización', 'valor'], ['Por pagar', 'valor'], ['Total pendiente', 'valor']],
  saldos: [['Negocio'], ['Banco'], ['Cuenta'], ['Saldo', 'valor'], ['Comprometido', 'valor'], ['Disponible', 'valor']],
  retenciones: [['Proveedor'], ['Base', 'valor'], ['Retención en la fuente', 'valor'], ['Retención de IVA', 'valor'], ['Retención de ICA', 'valor'], ['Total retenido', 'valor']]
};
const MOD_COLUMNAS_TRAMITE = [['Folio', 'folio'], ['Trámite'], ['Tercero'], ['Etapa'], ['Responsable'], ['Valor', 'valor']];
const modColumnas = id => MOD_COLUMNAS[id] || MOD_COLUMNAS_TRAMITE;
const modConsulta = id => MOD_CONSULTAS.flatMap(g => g.opciones).find(o => o.id === id && o.ir && o.ir[0] === 'consulta');
/**
 * Filas de una consulta, en el orden de sus columnas.
 * ops: [{ id, proveedor, negocio, etapa, etapaNombre, responsable, valor, egreso, ref, base, rf, riva, rica }]
 * cuentas: [{ negocio, banco, cuenta, saldo, comprometido }] · tareas: las de modSembrar, con responsable
 */
function modFilas(id, { ops, cuentas, tareas }) {
  const porProveedor = (l, sumar) => [...l.reduce((m, o) => m.set(o.proveedor, sumar(m.get(o.proveedor) || [0, 0, 0, 0], o)), new Map())];
  if (id === 'operaciones') return ops.map(o => [o.id, o.proveedor, o.negocio, o.etapaNombre, o.responsable, o.valor]);
  if (id === 'egresos') return ops.filter(o => o.etapa === 'pagada').map(o => [o.egreso, o.id, o.proveedor, o.negocio, o.ref, o.valor]);
  if (id === 'por-pagar') return porProveedor(ops.filter(o => !['pagada', 'rechazada'].includes(o.etapa)), (s, o) => [s[0] + 1, s[1] + (o.etapa === 'autorizacion' ? o.valor : 0), s[2] + (o.etapa === 'pagar' ? o.valor : 0), s[3] + o.valor]).map(([p, s]) => [p, ...s]);
  if (id === 'saldos') return cuentas.map(c => [c.negocio, c.banco, c.cuenta, c.saldo, c.comprometido, c.saldo - c.comprometido]);
  if (id === 'retenciones') return porProveedor(ops.filter(o => o.etapa === 'pagada'), (s, o) => [s[0] + o.base, s[1] + o.rf, s[2] + o.riva, s[3] + o.rica]).map(([p, s]) => [p, ...s, s[1] + s[2] + s[3]]);
  return tareas.filter(t => t.modulo === id).map(t => [t.id, t.titulo, t.tercero, t.cerrada ? modCierre(t) : modEtapas(t)[t.etapa], t.responsable, t.valor]);
}

/* ---- Saldos contables (HU-033): propios y consolidados, en una sola pantalla. Datos de ejemplo ----
   Decisiones del 30-dic-2026: solo se consolidan negocios con la misma moneda (OQ-101)
   y los consolidados se consultan aquí (OQ-103). Monedas distintas queda como mejora futura. */
const SC_NEGOCIOS = {
  'CO-1000': { nombre: 'Consolidado Grupo Constructor', moneda: 'COP', consolidador: true },
  'FA-1021': { nombre: 'Fideicomiso Torre Prado', moneda: 'COP', cierre: 'Mensual', padre: 'CO-1000' },
  'FG-3310': { nombre: 'P.A. Vía del Norte', moneda: 'COP', cierre: 'Mensual', padre: 'CO-1000' },
  'FP-4102': { nombre: 'Fondo Vivienda Alameda', moneda: 'COP', cierre: 'Diario', padre: 'FG-3310' },
  'FE-5005': { nombre: 'P.A. Energía Caribe', moneda: 'USD', cierre: 'Mensual', padre: 'FG-3310' }
};
const SC_CUENTAS = { 1: 'Activos', 11: 'Efectivo y bancos', 1110: 'Bancos', 111005: 'Cuenta corriente', 111010: 'Cuenta en moneda extranjera', 13: 'Deudores', 1305: 'Clientes', 130505: 'Clientes nacionales', 2: 'Pasivos', 22: 'Proveedores', 2205: 'Proveedores nacionales', 220505: 'Facturas por pagar', 3: 'Patrimonio', 31: 'Capital', 3105: 'Aportes', 310505: 'Aportes de fideicomitentes', 4: 'Ingresos', 41: 'Ingresos operacionales', 4155: 'Actividades inmobiliarias', 415505: 'Arrendamientos y ventas', 5: 'Gastos', 51: 'Gastos de administración', 5135: 'Servicios', 513505: 'Vigilancia y aseo' };
const SC_CENTROS = { '01': 'Administración', '0101': 'Oficina', '0102': 'Sala de ventas', '02': 'Obra', '0201': 'Etapa 1', '0202': 'Etapa 2' };
const SC_PERIODOS = { '2026-10': 'Octubre 2026', '2026-11': 'Noviembre 2026', '2026-12': 'Diciembre 2026' };
/* Comprobantes contabilizados: [negocio, fecha, [[cuenta, valor (débito + · crédito −), tercero, centro, moneda extranjera, valor en ella]]] */
const SC_COMPROBANTES = [
  ['FA-1021', '2026-09-10', [[111005, 850000000, 'Bancolombia'], [310505, -850000000, 'Grupo Constructor S.A.S.']]],
  ['FA-1021', '2026-10-15', [[513505, 24000000, 'Seguridad Integral del Caribe Ltda.', '0101'], [513505, 16000000, 'Seguridad Integral del Caribe Ltda.', '0102'], [220505, -40000000, 'Seguridad Integral del Caribe Ltda.']]],
  ['FA-1021', '2026-11-12', [[220505, 40000000, 'Seguridad Integral del Caribe Ltda.'], [111005, -40000000, 'Bancolombia']]],
  ['FA-1021', '2026-12-04', [[130505, 180000000, 'Inmobiliaria Puerta Norte S.A.'], [415505, -180000000, 'Inmobiliaria Puerta Norte S.A.', '0102']]],
  ['FA-1021', '2026-12-10', [[111010, 40000000, 'Davivienda', '', 'USD', 10000], [111005, -40000000, 'Bancolombia']]],
  ['FG-3310', '2026-09-20', [[111005, 410000000, 'Banco de Bogotá'], [310505, -410000000, 'Grupo Constructor S.A.S.']]],
  ['FG-3310', '2026-11-18', [[513505, 60000000, 'Constructora Andina S.A.S.', '0201'], [513505, 35000000, 'Constructora Andina S.A.S.', '0202'], [220505, -95000000, 'Constructora Andina S.A.S.']]],
  ['FG-3310', '2026-12-09', [[220505, 50000000, 'Constructora Andina S.A.S.'], [111005, -50000000, 'Banco de Bogotá']]],
  ['FP-4102', '2026-10-05', [[111005, 265000000, 'Davivienda'], [310505, -265000000, 'Grupo Constructor S.A.S.']]],
  ['FP-4102', '2026-12-05', [[130505, 50000000, 'Pardo y Asociados S.A.S.'], [415505, -50000000, 'Pardo y Asociados S.A.S.', '0102']]],
  ['FP-4102', '2026-12-15', [[111005, 20000000, 'Davivienda'], [130505, -20000000, 'Pardo y Asociados S.A.S.']]],
  ['FE-5005', '2026-10-08', [[111005, 120000, 'Bancolombia Panamá'], [310505, -120000, 'Grupo Constructor S.A.S.']]],
  ['FE-5005', '2026-12-03', [[513505, 4500.5, 'Suministros Eléctricos del Valle S.A.S.', '0201'], [111005, -4500.5, 'Bancolombia Panamá']]]
];
const SC_VISTAS = { propios: { cuenta: 'Por cuenta', tercero: 'Por tercero', centro: 'Por centro de costo', extranjera: 'Moneda extranjera' }, consolidados: { cuenta: 'Por cuenta', negocio: 'Por negocio' } };
const SC_VALORES = ['Saldo inicial', 'Movimientos débito', 'Movimientos crédito', 'Saldo final'];
const scDebajo = id => Object.keys(SC_NEGOCIOS).filter(n => SC_NEGOCIOS[n].padre === id).flatMap(n => [n, ...scDebajo(n)]);
/** Qué negocios suma un consolidado y cuáles quedan fuera por su moneda. */
function scAlcance(id) {
  const { moneda, consolidador } = SC_NEGOCIOS[id], l = [...(consolidador ? [] : [id]), ...scDebajo(id)];
  return { suma: l.filter(n => SC_NEGOCIOS[n].moneda === moneda), fuera: l.filter(n => SC_NEGOCIOS[n].moneda !== moneda) };
}
const scValor = (n, moneda) => `${n < 0 ? '-' : ''}${moneda === 'COP' ? '$' : moneda}\u00a0${Math.abs(n).toLocaleString('es-CO', { minimumFractionDigits: moneda === 'COP' ? 0 : 2, maximumFractionDigits: moneda === 'COP' ? 0 : 2 })}`;
/** Filtros al elegir un negocio: vuelve a Por cuenta, y un consolidador abre en Consolidados. */
const scElegir = (f, negocio) => ({ ...f, negocio, ver: SC_NEGOCIOS[negocio]?.consolidador ? 'consolidados' : 'propios', vista: 'cuenta', cuenta: '' });
const scCambiarVer = (f, ver) => ({ ...f, ver, vista: 'cuenta', cuenta: '' });
const SC_FILTROS = { negocio: '', ver: 'propios', vista: 'cuenta', periodo: '2026-12', fecha: '2026-12-15', cuenta: '' };
/** Qué controles se muestran para lo elegido. */
function scControles(f) {
  const n = SC_NEGOCIOS[f.negocio];
  return { conVer: !!n && scDebajo(f.negocio).length > 0, sinPropios: !!n?.consolidador, porFecha: !!n && f.ver === 'propios' && n.cierre === 'Diario', conCuenta: ['tercero', 'centro'].includes(f.vista), vistas: SC_VISTAS[f.ver] };
}
/** Saldos de lo elegido: { error, columnas, filas: [{ nivel, textos, valores }], moneda, suma, fuera }. */
function scSaldos(f) {
  const n = SC_NEGOCIOS[f.negocio];
  if (!n) return { error: ['Seleccione un negocio', 'Elija uno de la lista para ver sus saldos.'] };
  const { porFecha } = scControles(f);
  if (porFecha && !/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)) return { error: ['Indique la fecha', 'Complete el dato para consultar.'] };
  const desde = `${porFecha ? f.fecha.slice(0, 7) : f.periodo}-01`, hasta = porFecha ? f.fecha : `${f.periodo}-31`;
  const juntos = f.ver === 'consolidados', { suma, fuera } = juntos ? scAlcance(f.negocio) : { suma: [f.negocio], fuera: [] };
  const lineas = SC_COMPROBANTES.filter(c => suma.includes(c[0]) && c[1] <= hasta).flatMap(([negocio, fecha, l]) => l.map(([cuenta, valor, tercero, centro = '', moneda = '', ext = 0]) => ({ negocio, antes: fecha < desde, cuenta: String(cuenta), valor, tercero, centro, moneda, ext })));
  const cuatro = (l, k = 'valor') => { const s = p => l.filter(p).reduce((t, x) => t + x[k], 0), i = s(x => x.antes), d = s(x => !x.antes && x[k] > 0), c = -s(x => !x.antes && x[k] < 0); return [i, d, c, i + d - c]; };
  const filas = [], poner = (nivel, textos, l, extra) => { const v = cuatro(l), e = extra ? cuatro(l, 'ext') : []; if ([...v, ...e].some(x => x)) filas.push({ nivel, textos, valores: [...v.map(x => scValor(x, n.moneda)), ...e.map(x => scValor(x, extra))] }); };
  const cuentas = Object.keys(SC_CUENTAS).sort(), titulo = c => `${c} · ${SC_CUENTAS[c]}`, unicos = (l, k) => [...new Set(l.map(x => x[k]))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
  const deCuenta = c => lineas.filter(x => x.cuenta.startsWith(c)), movimiento = cuentas.filter(c => c.length === 6 && (!f.cuenta || c === f.cuenta));
  if (f.vista === 'cuenta') cuentas.forEach(c => poner([1, 2, 4, 6].indexOf(c.length), [titulo(c)], deCuenta(c)));
  if (f.vista === 'tercero') movimiento.forEach(c => unicos(deCuenta(c), 'tercero').forEach(t => poner(0, [titulo(c), t], deCuenta(c).filter(x => x.tercero === t))));
  if (f.vista === 'centro') movimiento.forEach(c => Object.keys(SC_CENTROS).sort().forEach(k => poner(k.length / 2 - 1, [titulo(c), `${k} · ${SC_CENTROS[k]}`], deCuenta(c).filter(x => x.centro.startsWith(k)))));
  if (f.vista === 'extranjera') unicos(lineas, 'moneda').forEach(m => poner(0, [m], lineas.filter(x => x.moneda === m), m));
  if (f.vista === 'negocio') cuentas.filter(c => c.length === 1).forEach(c => { poner(0, [titulo(c), 'Consolidado'], deCuenta(c)); suma.forEach(id => poner(1, [titulo(c), SC_NEGOCIOS[id].nombre], deCuenta(c).filter(x => x.negocio === id))); });
  const textos = { cuenta: ['Cuenta'], tercero: ['Cuenta', 'Tercero'], centro: ['Cuenta', 'Centro de costo'], extranjera: ['Moneda'], negocio: ['Cuenta', 'Negocio'] }[f.vista];
  const nombres = l => l.map(id => SC_NEGOCIOS[id].nombre);
  return { textos, valores: f.vista === 'extranjera' ? [...SC_VALORES, ...SC_VALORES.map(v => `${v} (extranjera)`)] : SC_VALORES, filas, moneda: n.moneda, suma: juntos ? nombres(suma) : [], fuera: fuera.map(id => `No se suma ${SC_NEGOCIOS[id].nombre}: su moneda es ${SC_NEGOCIOS[id].moneda}.`) };
}
/** Cuentas que se pueden elegir en Por tercero y Por centro de costo. */
const scCuentas = () => Object.entries(SC_CUENTAS).filter(([c]) => c.length === 6).map(([c, t]) => [c, `${c} · ${t}`]);

export { MOD_MODULOS, MOD_ETAPAS, MOD_PENDIENTE, MOD_TAREAS, CB_SEMILLAS, CB_ELABORACION, CB_FINAL, cbTipo, cbNombreTipo, cbRecorrido, cbCandidatos, cbRegla, cbAnotar, cbAvanzar, cbHecho, cbResolver, modRelevos, modReasignar, modVencidas, modUrgencia, modPesoUrgencia, modNombreUrgencia, MOD_PRESENCIA_MIN, MOD_PRESENCIA, modPresencia, modAbiertaPor, modEtapas, modSembrar, modCierre, modPlazo, modVerbo, modAcciones, modResolver, modResultado, MOD_VENCE, modOpcion, MOD_TRANSACCIONES, MOD_CONSULTAS, modFiltrar, modTransacciones, MOD_COLUMNAS, MOD_COLUMNAS_TRAMITE, modColumnas, modConsulta, modFilas, SC_NEGOCIOS, SC_CUENTAS, SC_CENTROS, SC_PERIODOS, SC_COMPROBANTES, SC_VISTAS, SC_VALORES, scDebajo, scAlcance, scValor, scElegir, scCambiarVer, SC_FILTROS, scControles, scSaldos, scCuentas };
