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

const MOD_MODULOS = [
  { id: 'creditos', nombre: 'Créditos' },
  { id: 'pagos', nombre: 'Pagos' },
  { id: 'compras', nombre: 'Compras' },
  { id: 'contratos', nombre: 'Contratos' }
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
/** Las tareas de los otros módulos, como nuevas. `inicio` es la hora en que arranca la demostración. */
function modSembrar(inicio) {
  return MOD_TAREAS.map(([id, titulo, tercero, negocio, valor, etapa, asig, hace, plazo, inicia, datos, documentos]) => ({
    id, modulo: { CR: 'creditos', CO: 'compras', CT: 'contratos' }[id.slice(0, 2)], titulo, tercero, negocio, valor, etapa, asig, ini: inicio - hace, plazoMin: plazo, inicia, datos, documentos,
    vista: false, cerrada: null, hist: [{ h: inicio - hace - 20, u: inicia, a: 'Inició el trámite', d: '' }, { h: inicio - hace, u: 'sistema', a: 'Asignó la tarea', d: titulo }]
  }));
}
/** Mismo semáforo de Pagos, sin el cierre bancario: esas tareas no dependen del banco. */
function modPlazo(t, ahora, tiempos, duracion) {
  if (t.cerrada) return { nivel: 0, porcentaje: 100, texto: t.cerrada.como === 'aprobar' ? 'Aprobada' : 'Devuelta', cerrada: true };
  const usado = ahora - t.ini, resta = t.plazoMin - usado;
  return {
    nivel: resta <= 0 ? 3 : resta <= tiempos.advertencia ? 2 : resta <= tiempos.informativa ? 1 : 0, porcentaje: Math.min(100, usado / t.plazoMin * 100), cerrada: false,
    texto: resta > 0 ? `Quedan ${duracion(resta)}` : resta === 0 ? 'Venció ahora' : `Vencida hace ${duracion(-resta)}`
  };
}
const modVerbo = t => t.etapa === 2 ? 'Aprobar' : 'Completar';
/** Cierra la tarea. Devuelve el error, o texto vacío si quedó hecha. */
function modResolver(t, como, nota, u, h) {
  if (t.cerrada || t.asig !== u) return 'Esta tarea ya no está a su cargo.';
  if (como === 'devolver' && nota.trim().length < 10) return 'Explique qué se debe corregir, con al menos 10 caracteres.';
  t.cerrada = { como, u, h };
  t.hist.push({ h, u, a: como === 'aprobar' ? (t.etapa === 2 ? 'Aprobó la tarea' : 'Completó la tarea') : 'Devolvió la tarea', d: nota.trim() });
  return '';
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
  { id: 'tramites', nombre: 'Créditos, compras y contratos', icono: 'doc', opciones: [
    modOpcion('creditos', 'Créditos en trámite', 'Etapa, responsable y valor de cada crédito', { ir: ['consulta', 'creditos'] }),
    modOpcion('compras', 'Compras en trámite', 'Etapa, responsable y valor de cada compra', { ir: ['consulta', 'compras'] }),
    modOpcion('contratos', 'Contratos en trámite', 'Etapa, responsable y valor de cada contrato', { ir: ['consulta', 'contratos'] }),
    modOpcion('vigencias', 'Vencimiento de contratos y pólizas', 'Qué vence pronto y con quién')] },
  { id: 'bancos', nombre: 'Saldos y bancos', icono: 'banco', opciones: [
    modOpcion('saldos', 'Saldos por cuenta', 'Saldo, comprometido y disponible de cada negocio', { ir: ['consulta', 'saldos'] }),
    modOpcion('extracto', 'Movimientos bancarios', 'Entradas y salidas de cada cuenta'),
    modOpcion('conciliaciones', 'Conciliaciones', 'Partidas pendientes por cuenta y mes')] },
  { id: 'contable', nombre: 'Contabilidad e impuestos', icono: 'grafica', opciones: [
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
  return tareas.filter(t => t.modulo === id).map(t => [t.id, t.titulo, t.tercero, t.cerrada ? (t.cerrada.como === 'aprobar' ? 'Aprobada' : 'Devuelta') : MOD_ETAPAS[t.modulo][t.etapa], t.responsable, t.valor]);
}

export { MOD_MODULOS, MOD_ETAPAS, MOD_PENDIENTE, MOD_TAREAS, modSembrar, modPlazo, modVerbo, modResolver, MOD_VENCE, modOpcion, MOD_TRANSACCIONES, MOD_CONSULTAS, modFiltrar, modTransacciones, MOD_COLUMNAS, MOD_COLUMNAS_TRAMITE, modColumnas, modConsulta, modFilas };
