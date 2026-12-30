/* ==========================================================================
   ORION · Pago a proveedores — Lógica de la maqueta
   Índice: 1 (en utiles.js) · 2 Estado · 3 Reglas (plazos, impuestos, saldos)
           4 Alertas · 5 Transiciones del flujo · 6 Piezas de interfaz
           7 Vistas · 8 Formularios · 9 Diálogos · 10 Tiempo real · 11 Eventos
   ========================================================================== */
'use strict';

/* ============================== 2. Estado ============================== */
const S = {
  usuario: null, vista: 'tablero', ahora: HORA_INICIO,
  ops: [], alertas: [], seq: 130, egresos: 2210,
  filtros: { q: '', etapa: '', asig: '', nivel: '', negocio: '', tipo: '', clase: '', dia: '' },
  archivo: [], pag: { n: 1, por: 10, clave: '' }, menuFijo: false, favoritosCerrados: false, elegidas: [],
  tiempos: structuredClone(TIEMPOS_INICIALES), tipologias: structuredClone(TIPOLOGIAS_INICIALES),
  config: { q: '', tipo: 'general', id: 'tiempos', tabla: '', padre: null, hija: '', vistas: {}, borrador: null, tipos: null, par: { q: '', solo: false, cerrados: [] }, fest: { modo: 'lista', anio: HOY.slice(0, 4), pais: 'Colombia' }, msgEn: false, msgClave: '', msgTexto: '', msgError: '', vin: null },
  gerencia: { mes: HOY.slice(0, 7), vista: 'grafica' },
  orden: 'urgencia', corte: 'negocio', hist: { q: '', u: '' },
  band: { ...BANDEJA_VACIA }, ordenCol: { bandeja: { col: 'plazo', dir: 'asc' }, ops: { col: 'plazo', dir: 'asc' } }, recorrido: [],
  vistaBandeja: leerLista('orion-vista-bandeja') === 'tabla' ? 'tabla' : 'tarjetas', pagBandeja: { n: 1, por: 10, clave: '' },
  presencia: {}, tareas: [], mt: { modulo: '', filtros: false }, cuad: { q: '', ver: 'todas' }, con: { id: 'operaciones', q: '', col: -1, dir: 'asc', n: 1 }, sc: { ...SC_FILTROS },
  borrador: null, errores: {}, sucio: false,
  vivo: { conectado: navigator.onLine, sinc: Date.now(), noticia: '', hasta: 0, eventos: 0, ultima: '', recien: '', callado: false }
};
const FILTROS_VACIOS = { ...S.filtros };
const op = id => S.ops.find(o => o.id === id) || S.archivo.find(o => o.id === id);
/** Lo define Configuración › Permisos por rol. */
const puede = p => cfgPermisosDe(USUARIOS[S.usuario].grupo).includes(p);
const esJefe = () => puede('supervisar');
const esGerencia = () => puede('analizar');
const vistaInicial = () => esGerencia() ? 'gerencia' : esJefe() ? 'tablero' : 'bandeja';
const abierta = o => o.modulo ? !o.cerrada : ETAPAS_ABIERTAS.includes(o.etapa);
const anotar = (o, u, a, d = '', h = S.ahora) => o.hist.push({ h, u, a, d });
const escribir = (o, para, asunto, h = S.ahora) => o.correos.push({ h, para, asunto });

function sembrar() {
  S.ops = []; S.alertas = []; S.seq = 130; S.ahora = HORA_INICIO; S.tareas = modSembrar(HORA_INICIO); S.presencia = modPresencia(HORA_INICIO);
  S.tiempos = structuredClone(TIEMPOS_INICIALES); S.tipologias = structuredClone(TIPOLOGIAS_INICIALES); S.config.borrador = S.config.tipos = null; S.elegidas = [];
  Object.assign(S.vivo, { eventos: 0, hasta: 0, sinc: Date.now() });
  Object.assign(S.filtros, FILTROS_VACIOS);
  SEMILLAS.forEach(([negocio, proveedor, desc, base, etapa, asig, min, x], i) => {
    const p = PROVEEDORES[proveedor], n = NEGOCIOS[negocio], listo = etapa !== 'registro';
    const conInstruccion = ['autorizacion', 'pagar', 'pagada', 'rechazada'].includes(etapa) || x.paso || x.precargada;
    const ini = S.ahora - min, emision = sumarDias(HOY, -4);
    const o = {
      id: 'PAG-' + String(++S.seq).padStart(6, '0'), negocio, proveedor, etapa, asig, ini, paso: x.paso || null,
      tipoDoc: proveedor === 'P3' ? 'DS' : 'FE', prefijo: listo ? 'FV' : '', numero: listo ? String(3300 + i * 17) : '', cufe: listo ? hexadecimal(96) : '',
      fEmision: listo ? emision : '', fRecepcion: HOY, fVenc: listo ? sumarDias(emision, p.plazo) : '', moneda: 'COP',
      contrato: x.contrato || (listo && n.exigeContrato ? 'CTO-0' + (41 + i) : ''),
      rubro: '', cdp: '', pctAnticipo: x.pctAnticipo || '', legalizarAntes: x.legalizarAntes || '', anticipo: '', amortiza: '', cuentaServicio: '', fechaLimite: '',
      lineas: [{ concepto: CONCEPTO_USUAL[proveedor], desc, cc: listo ? n.cc.find(c => desc.endsWith(c.slice(9))) || n.cc.at(-1) : '', base, ivaT: p.respIVA ? 19 : 0 }],
      soporte: listo ? 'factura.pdf, factura.xml' : '', obs: '',
      cuentaOrigen: conInstruccion ? n.cuentas[0].id : '', cuentaBen: conInstruccion ? p.cuentas[0].id : '', medio: 'ACH',
      fecha: conInstruccion ? HOY : '', ref: conInstruccion ? 'Pago ' + desc : '',
      tipo: x.tipo || (n.exigeContrato ? 'PCO' : 'PSC'), firmas: [], motivo: x.motivo || '', pago: null, listas: sinConsultar(), prorroga: 0, justificada: false,
      quien: { registro: x.reg || null, complemento: x.com || (x.paso === 'complemento' ? asig : null) },
      nivelPrevio: 0, vista: false, hist: [], correos: [], recordada: 0, urgencia: x.urgencia || 'medio'
    };
    o.firmas = firmantes(firmasRequeridas(o)).map(u => ({ u, h: null }));
    // Historial coherente con la etapa en la que está cada operación
    const t0 = ini - (listo ? (conInstruccion ? 64 : 26) : 0);
    anotar(o, 'sistema', 'Solicitud recibida', 'Factura enviada por el proveedor', t0);
    if (listo) { anotar(o, x.reg, 'Registró la factura', '', t0 + 26); anotar(o, 'sistema', 'Validó la solicitud', 'Datos completos', t0 + 26); consultarProveedor(o, t0 + 26); }
    if (x.precargada) anotar(o, 'sistema', 'Precargó la instrucción de pago', 'Desde el portal de proveedores. Falta revisarla y enviarla', t0 + 52);
    else if (conInstruccion) anotar(o, x.com || asig, 'Completó la instrucción de pago', 'Enviada a autorización', t0 + 52);
    if (x.motivo) anotar(o, x.por, etapa === 'rechazada' ? 'Rechazó' : 'Pidió corrección', x.motivo, ini);
    if (etapa === 'autorizacion') (x.firmas || []).forEach(u => { const f = o.firmas.find(f => f.u === u); f.h = ini + 22; anotar(o, u, 'Autorizó', `Firma 1 de ${o.firmas.length}`, f.h); });
    if (['pagar', 'pagada'].includes(etapa)) o.firmas.forEach((f, k) => { f.h = ini - 8 + k * 8; anotar(o, f.u, 'Autorizó', `Firma ${k + 1} de ${o.firmas.length}`, f.h); });
    if (etapa === 'pagada') {
      o.pago = { ref: 'BCO' + (40218800 + i * 137), fecha: HOY, egreso: 'EGR-2026-00' + (++S.egresos), h: ini + 12 };
      anotar(o, asig, 'Confirmó el pago', `Referencia ${o.pago.ref}`, ini + 12);
      escribir(o, p.nombre, 'Su pago fue realizado', ini + 12);
    }
    S.ops.push(o);
  });
  sembrarArchivo();
  evaluar(true);
}
/** Pagos de días anteriores: solo aparecen en "Todas las operaciones", no en los totales de hoy. */
function sembrarArchivo() {
  const base = S.ops.filter(o => o.etapa === 'pagada'), texto = { P1: 'Avance de obra', P2: 'Honorarios jurídicos', P3: 'Mantenimiento', P5: 'Materiales eléctricos', P6: 'Arriendo' };
  let dia = HOY;
  S.archivo = Array.from({ length: 60 }, (_, i) => {
    if (i % 5 === 0) do dia = sumarDias(dia, -1); while (!esHabil(dia));
    const o = clonar(base[i % base.length]), ref = 'BCO' + (40218700 - i * 91);
    Object.assign(o, { id: 'PAG-' + String(130 - i).padStart(6, '0'), dia, numero: String(3290 - i * 7), fecha: dia, fRecepcion: dia, fEmision: sumarDias(dia, -4), fVenc: sumarDias(dia, PROVEEDORES[o.proveedor].plazo - 4), correos: [], vista: true });
    Object.assign(o.lineas[0], { desc: `${texto[o.proveedor]}, pago ${60 - i}`, base: 2400000 + (i * 7919 % 48) * 950000 });
    o.ref = 'Pago ' + o.lineas[0].desc; o.pago = { ...o.pago, ref, fecha: dia, egreso: 'EGR-2026-00' + (2210 - i) };
    o.hist.forEach(h => { if (h.a === 'Confirmó el pago') h.d = 'Referencia ' + ref; });
    return o;
  });
}

/* ============================== 3. Reglas ============================== */
/** Plazo de la etapa: el del tipo de operación o el general, más la prórroga que se haya dado. */
const plazoDe = o => cfgPlazoEtapa(o.tipo, o.etapa, o.paso, S.tiempos.plazos) + (o.prorroga || 0);
/** Vencida por su plazo (no por el cierre bancario) y sin explicar todavía por qué. */
const debeJustificar = o => abierta(o) && nivelPlazo(o) === 3 && !o.justificada;
/** Nivel según lo que falta para vencer la etapa. */
function nivelPlazo(o) {
  const resta = o.ini + plazoDe(o) - S.ahora, t = cfgUmbrales(o.tipo, S.tiempos);
  return resta <= 0 ? 3 : resta <= t.advertencia ? 2 : resta <= t.informativa ? 1 : 0;
}
/** Nivel de alerta: el peor entre el plazo de la etapa y el cierre bancario. */
function nivel(o) {
  if (o.modulo) return nivelTarea(o);
  if (!abierta(o)) return { n: 0, pct: 100, txt: o.etapa === 'pagada' ? `Pagada ${o.dia ? fecha(o.dia).slice(0, 5) : hora(o.pago.h)}` : 'Cerrada', fin: true };
  const usado = S.ahora - o.ini, total = plazoDe(o), resta = total - usado, cierre = S.tiempos.cierreBanco - S.ahora;
  const deHoy = !o.fecha || o.fecha <= HOY;
  let n = nivelPlazo(o);
  let txt = resta <= 0 ? (resta === 0 ? 'Venció ahora' : `Vencida hace ${duracion(resta)}`) : `Quedan ${duracion(resta)}`;
  if (deHoy && cierre <= 0) { n = 3; if (resta > 0) txt = 'Pasó el cierre bancario'; }
  else if (deHoy && cierre <= S.tiempos.avisoCierre && n < 2) { n = 2; txt = `Cierre en ${duracion(cierre)}`; }
  return { n, txt, pct: Math.min(100, usado / total * 100) };
}

function liquidar(o) {
  // Los tipos sin liquidación tributaria (anticipos, giros, servicios públicos) pagan el valor tal cual
  if (!tiene(o, 'liquidacion')) {
    const b = o.lineas.reduce((s, l) => s + Math.max(0, num(l.base)), 0);
    return { base: b, iva: 0, rf: 0, riva: 0, rica: 0, amort: 0, ret: 0, total: b, neto: b, lineas: o.lineas.map(l => ({ b: num(l.base), iva: 0, rf: 0, riva: 0, rica: 0 })), notas: ['Este tipo de operación no lleva liquidación tributaria.'] };
  }
  const p = PROVEEDORES[o.proveedor], r = { base: 0, iva: 0, rf: 0, riva: 0, rica: 0, lineas: [], notas: [] };
  o.lineas.forEach((l, i) => {
    const b = Math.max(0, num(l.base)), c = CONCEPTOS[l.concepto];
    const ivaT = p && !p.respIVA ? 0 : num(l.ivaT), iva = Math.round(b * ivaT / 100);
    let rf = 0, riva = 0;
    if (c && p && b > 0) {
      if (p.autoret) r.notas.push(`Línea ${i + 1}: sin retención en la fuente, el proveedor es autorretenedor.`);
      else if (b < c.baseMin) r.notas.push(`Línea ${i + 1}: la base no llega al mínimo de ${dinero(c.baseMin)} para retención en la fuente.`);
      else rf = Math.round(b * c.rf / 100);
    }
    if (p && iva > 0) { if (p.granC) r.notas.push(`Línea ${i + 1}: sin retención de IVA, el proveedor es gran contribuyente.`); else riva = Math.round(iva * RETEIVA_PCT / 100); }
    const rica = c ? Math.round(b * c.ica / 1000) : 0;
    r.base += b; r.iva += iva; r.rf += rf; r.riva += riva; r.rica += rica;
    r.lineas.push({ b, iva, rf, riva, rica });
  });
  if (p && !p.respIVA) r.notas.push('El proveedor no es responsable de IVA.');
  r.total = r.base + r.iva; r.ret = r.rf + r.riva + r.rica;
  r.amort = tiene(o, 'amortizacion') ? Math.min(Math.max(0, num(o.amortiza)), r.total - r.ret) : 0;
  if (r.amort) r.notas.push(`Se descuentan ${dinero(r.amort)} del anticipo ${o.anticipo || ''}.`);
  r.neto = r.total - r.ret - r.amort;
  return r;
}
const valor = o => o.modulo ? o.valor : liquidar(o).neto;
const cuentaNegocio = id => Object.values(NEGOCIOS).flatMap(n => n.cuentas).find(c => c.id === id);
const cuentaProveedor = o => PROVEEDORES[o.proveedor]?.cuentas.find(c => c.id === o.cuentaBen);
function disponible(cuenta, excepto) {
  const c = cuentaNegocio(cuenta);
  return c ? c.saldo - S.ops.filter(o => o.id !== excepto && o.cuentaOrigen === cuenta && ['autorizacion', 'pagar'].includes(o.etapa)).reduce((s, o) => s + valor(o), 0) : 0;
}
const tareas = u => S.ops.filter(o => o.asig === u && abierta(o) || o.etapa === 'autorizacion' && firmaPendiente(o, u));
const firmaPendiente = (o, u) => o.firmas.some(f => f.u === u && !f.h);
const faltan = o => o.firmas.filter(f => !f.h).map(f => f.u);
const responsable = o => o.etapa === 'autorizacion' ? (faltan(o).length > 1 ? 'Faltan ' : 'Falta ') + faltan(o).map(nombre).join(' y ') : o.asig ? nombre(o.asig) : 'Nadie';
const porUrgencia = (a, b) => nivel(b).n - nivel(a).n || modPesoUrgencia(a) - modPesoUrgencia(b) || valor(b) - valor(a);
/** La persona con menos operaciones abiertas del grupo. */
function menosCarga(grupo, ...excluir) {
  return Object.keys(USUARIOS).filter(u => USUARIOS[u].grupo === grupo && !excluir.includes(u)).sort((a, b) => tareas(a).length - tareas(b).length)[0];
}
const ACCION = { registro: 'Registrar', complemento: 'Complementar', devuelta: 'Corregir', pagar: 'Confirmar pago' };

/* ============================== 4. Alertas ============================== */
let idAlerta = 0; // identifica cada alerta para marcarla como leída una a una
function alertar(o, n, msg, para, correo, h = S.ahora) {
  S.alertas.unshift({ id: ++idAlerta, op: o?.id, n, msg, para, correo, h, leida: false });
}
/** Revisa los umbrales; se ejecuta cada vez que avanza el reloj. */
function evaluar(inicial = false) {
  const nuevas = [];
  S.ops.filter(abierta).forEach(o => {
    const t = cfgUmbrales(o.tipo, S.tiempos), sla = nivelPlazo(o), antes = [0, t.informativa, t.advertencia, 0]; // minutos antes de vencer
    const quienes = o.etapa === 'autorizacion' ? faltan(o) : [o.asig], e = nombreEtapa(o.etapa);
    for (let n = o.nivelPrevio + 1; n <= sla; n++) {
      const h = o.ini + plazoDe(o) - antes[n];
      if (n === 1) alertar(o, 1, `${e}: quedan ${antes[n]} min del plazo`, quienes, '', h);
      if (n === 2) {
        alertar(o, 2, `${e}: quedan ${antes[n]} min del plazo`, quienes, 'Recordatorio a ' + quienes.map(nombre).join(' y '), h);
        escribir(o, quienes.map(nombre).join(', '), `Recordatorio: ${o.id} vence en ${antes[n]} min`, h);
        anotar(o, 'sistema', 'Envió recordatorio', 'A ' + quienes.map(nombre).join(' y '), h);
        o.recordada = h;
      }
      if (n === 3) {
        alertar(o, 3, `${e}: venció el plazo de ${duracion(plazoDe(o))}`, quienes, 'Aviso a jefatura para reasignar', h);
        escribir(o, 'Jefatura', `${o.id} está vencida: puede reasignarla`, h);
        anotar(o, 'sistema', 'Avisó para reasignar', 'A jefatura. Queda en Vencidas del equipo', h);
        nuevas.push(o);
      }
      o.vista = false;
    }
    o.nivelPrevio = Math.max(o.nivelPrevio, sla);
    // Recordatorio periódico: queda en historial y correo, sin sumar otra alerta
    while (o.etapa === 'autorizacion' && o.recordada && S.ahora - o.recordada >= S.tiempos.recordatorioCada) {
      o.recordada += S.tiempos.recordatorioCada;
      escribir(o, faltan(o).map(nombre).join(', '), `Recordatorio: ${o.id} espera su autorización`, o.recordada);
      anotar(o, 'sistema', 'Envió recordatorio periódico', 'A ' + faltan(o).map(nombre).join(' y '), o.recordada);
    }
  });
  // Tareas de los otros módulos: los comprobantes vencidos pasan solos a otra persona, si así está configurado
  modVencidas(S.tareas, S.ahora, contextoTareas()).forEach(({ t, de, a }) => {
    const h = t.ini + t.plazoMin;
    alertar(t, a ? 2 : 3, a ? `${modEtapas(t)[t.etapa]}: venció y pasó de ${nombre(de)} a ${nombre(a)}` : `${modEtapas(t)[t.etapa]}: venció el plazo de ${duracion(t.plazoMin)}`, a ? [a, de] : [de], a ? `Aviso a ${nombre(a)}` : 'Aviso a jefatura para reasignar', h);
    if (!inicial && (esJefe() || [de, a].includes(S.usuario))) aviso(a ? 'advertencia' : 'critica', a ? `${t.id} se reasignó por vencimiento` : `${t.id} se venció`, a ? `Pasó de ${nombre(de)} a ${nombre(a)}.` : `${t.tercero} · ${nombre(de)}`, t.id);
  });
  S.ops.forEach(o => o.hist.sort((a, b) => a.h - b.h));
  if (!inicial && !S.avisoCierre && S.ahora >= S.tiempos.cierreBanco - S.tiempos.avisoCierre) {
    S.avisoCierre = true;
    const n = S.ops.filter(abierta).length;
    if (n) { alertar(null, 2, `${plural(n, 'operación sigue abierta', 'operaciones siguen abiertas')} cerca del cierre bancario`, Object.keys(USUARIOS), 'Aviso a todo el equipo'); aviso('advertencia', 'El banco cierra pronto', `${plural(n, 'operación abierta', 'operaciones abiertas')}. Cierre: ${hora(S.tiempos.cierreBanco)}`); }
  }
  S.alertas.sort((a, b) => b.h - a.h);
  const mias = nuevas.filter(o => esVisible(o));
  if (!inicial && mias.length) {
    const uno = mias.length === 1 ? mias[0] : null;
    aviso('critica', uno ? `${uno.id} pasó a crítica` : `${mias.length} operaciones pasaron a críticas`,
      uno ? `${PROVEEDORES[uno.proveedor].nombre} · ${responsable(uno)}` : 'Están al inicio de su lista.', uno && uno.id);
  }
}
const esVisible = o => esJefe() || tareas(S.usuario).includes(o);
const misAlertas = () => S.alertas.filter(a => esJefe() || a.para.includes(S.usuario));

/* ======================= 5. Transiciones del flujo ======================= */
function mover(o, etapa, asig) { Object.assign(o, { etapa, asig, ini: S.ahora, nivelPrevio: 0, vista: false, recordada: 0, prorroga: 0, justificada: false }); }

function enviarRegistro(o) {
  const corrige = o.etapa === 'devuelta';
  o.quien.registro = S.usuario;
  anotar(o, S.usuario, corrige ? 'Corrigió el registro' : 'Registró la factura', dinero(valor(o)));
  anotar(o, 'sistema', corrige ? 'Revalidó la solicitud' : 'Validó la solicitud', 'Datos completos');
  // Sin confirmación de otra persona, quien registra también completa
  const sig = !cfgExige('registrar-complementar') ? S.usuario : o.quien.complemento && o.quien.complemento !== S.usuario ? o.quien.complemento : menosCarga('analista', S.usuario);
  o.motivo = ''; o.paso = null; mover(o, 'complemento', sig);
  anotar(o, 'sistema', 'Asignó el complemento', `A ${nombre(sig)}`);
  consultarProveedor(o);
  alertar(o, 1, 'Nueva operación asignada para complementar', [sig], `Asignación a ${nombre(sig)}`);
  escribir(o, nombre(sig), `${o.id} espera su instrucción de pago`);
  aviso('exito', 'Registro enviado', sig === S.usuario ? 'Usted continúa con la instrucción de pago.' : `${nombre(sig)} continúa con la instrucción de pago.`, o.id);
}
function enviarComplemento(o) {
  const corrige = o.etapa === 'devuelta';
  o.quien.complemento = S.usuario;
  const n = firmasRequeridas(o), quienes = firmantes(n);
  anotar(o, S.usuario, corrige ? 'Corrigió la instrucción de pago' : 'Completó la instrucción de pago', n ? 'Enviada a autorización' : 'Enviada a tesorería');
  anotar(o, 'sistema', corrige ? 'Revalidó la solicitud' : 'Validó la solicitud', `Datos completos y saldo suficiente. ${tipoDe(o).nombre}: ${textoFirmas(n).toLowerCase()}`);
  o.firmas = quienes.map(u => ({ u, h: null })); o.motivo = ''; o.paso = null;
  if (!n) {
    const t = menosCarga('tesoreria'); mover(o, 'pagar', t);
    alertar(o, 1, 'Lista para pagar, sin autorización por su tipo', [t], `Aviso a ${nombre(t)}`);
    escribir(o, nombre(t), `${o.id} está lista para pagar`);
    return aviso('exito', 'Enviada a tesorería', `${tipoDe(o).nombre} no requiere autorización. ${nombre(t)} confirma el pago.`, o.id);
  }
  mover(o, 'autorizacion', null);
  alertar(o, 1, 'Nueva operación por autorizar', [...quienes], 'Aviso a ' + quienes.map(nombre).join(' y '));
  escribir(o, quienes.map(nombre).join(', '), `${o.id} espera su autorización`);
  aviso('exito', 'Enviada a autorización', `${n === 1 ? 'Debe firmar' : 'Deben firmar'} ${quienes.map(nombre).join(' y ')}.`, o.id);
}
function autorizar(o, obs) {
  o.firmas.find(f => f.u === S.usuario).h = S.ahora;
  const quedan = faltan(o);
  anotar(o, S.usuario, 'Autorizó', `Firma ${o.firmas.filter(f => f.h).length} de ${o.firmas.length}` + (obs ? `. ${obs}` : ''));
  if (quedan.length) return aviso('exito', 'Autorización registrada', `Falta la firma de ${quedan.map(nombre).join(' y ')}.`);
  const t = menosCarga('tesoreria'), firmaron = o.firmas.map(f => nombre(f.u)).join(' y ');
  mover(o, 'pagar', t);
  alertar(o, 1, 'Autorizada y lista para pagar', [t, o.quien.registro, o.quien.complemento], `Aviso a ${nombre(t)} y al proveedor`);
  escribir(o, `${nombre(t)}, ${PROVEEDORES[o.proveedor].nombre}`, `${o.id} fue autorizada por ${firmaron}`);
  aviso('exito', 'Operación autorizada', `${nombre(t)} confirma el pago en tesorería.`, o.id);
}
function devolver(o, paso, motivo) {
  const a = o.quien[paso] || menosCarga('analista');
  anotar(o, S.usuario, 'Pidió corrección', motivo);
  o.paso = paso; o.motivo = motivo; mover(o, 'devuelta', a);
  alertar(o, 2, 'Le devolvieron una operación para corregir', [a], `Solicitud de corrección a ${nombre(a)}`);
  escribir(o, nombre(a), `${o.id} requiere corrección: ${motivo}`);
  aviso('advertencia', 'Corrección solicitada', `${nombre(a)} recibió el motivo.`);
}
function rechazar(o, motivo) {
  anotar(o, S.usuario, 'Rechazó', motivo); o.motivo = motivo; mover(o, 'rechazada', null);
  alertar(o, 1, 'La operación fue rechazada', [o.quien.registro, o.quien.complemento], 'Aviso a quienes la tramitaron');
  escribir(o, [o.quien.registro, o.quien.complemento].filter(Boolean).map(nombre).join(', '), `${o.id} fue rechazada: ${motivo}`);
  aviso('advertencia', 'Operación rechazada', 'Quedó cerrada y no podrá pagarse.');
}
function pagar(o, ref, f) {
  cuentaNegocio(o.cuentaOrigen).saldo -= valor(o);
  o.pago = { ref, fecha: f, egreso: 'EGR-2026-00' + (++S.egresos), h: S.ahora };
  anotar(o, S.usuario, 'Confirmó el pago', `Referencia ${ref}. Egreso ${o.pago.egreso}`);
  o.etapa = 'pagada';
  alertar(o, 1, 'Pago confirmado', [o.quien.registro, o.quien.complemento], `Comprobante a ${PROVEEDORES[o.proveedor].nombre}`);
  escribir(o, PROVEEDORES[o.proveedor].nombre, `Su pago por ${dinero(valor(o))} fue realizado`);
  aviso('exito', 'Pago confirmado', `${dinero(valor(o))} a ${PROVEEDORES[o.proveedor].nombre}`, o.id);
}
function reasignar(ids, destino) {
  const deQuien = {};
  ids.forEach(id => {
    const o = op(id), antes = o.asig; deQuien[antes] = 1;
    anotar(o, S.usuario, 'Reasignó', `De ${nombre(antes)} a ${nombre(destino)}`);
    o.asig = destino; // el plazo no se reinicia: la urgencia es la misma
    alertar(o, 1, 'Le reasignaron una operación', [destino], `Asignación a ${nombre(destino)}`);
    escribir(o, nombre(destino), `${o.id} ahora está a su cargo`);
  });
  aviso('exito', `${plural(ids.length, 'operación reasignada', 'operaciones reasignadas')}`, `Ahora a cargo de ${nombre(destino)}. El plazo no se reinicia.`);
}

/* ========================= 6. Piezas de interfaz ========================= */
const chipEtapa = o => `<span class="etapa etapa--${o.etapa}">${ico(ETAPAS[o.etapa].icono)}${nombreEtapa(o.etapa)}</span>`;
/** Semáforo de plazo: icono + texto + barra. Solo late si es crítica y nadie la ha abierto. */
function plazo(o, barra = true, icono = true) {
  const v = nivel(o);
  if (v.fin) return `<span class="plazo plazo--fin">${ico(o.etapa === 'pagada' ? 'check' : 'x')}<span>${v.txt}</span></span>`;
  const k = NIVELES[v.n];
  return `<span class="plazo plazo--${k.clave}">${icono ? `<span class="plazo__icono ${v.n === 3 && !o.vista ? 'late' : ''}">${ico(k.icono)}</span>` : ''}
    <span class="plazo__texto"><strong class="solo-lector">${k.nombre}.</strong> ${v.txt}</span>
    ${barra ? `<span class="plazo__barra" aria-hidden="true"><i style="--p:${v.pct}%"></i></span>` : ''}</span>`;
}
/** Cinturón de Orión: los tres pasos son las tres estrellas; la autorización es el punto ámbar entre la 2 y la 3. */
function cinturon(o) {
  const e = o.etapa, pos = { registro: 0, complemento: 1, autorizacion: 2, pagar: 3, pagada: 4, rechazada: 2 }[e] ?? (o.paso === 'registro' ? 0 : 1);
  const firmas = o.firmas.filter(f => f.h).length, total = ['autorizacion', 'pagar', 'pagada'].includes(e) ? o.firmas.length : firmasRequeridas(o);
  const pasos = [
    ['1', 'Registro', o.quien.registro ? nombre(o.quien.registro) : o.asig && pos === 0 ? nombre(o.asig) : 'Analista'],
    ['2', 'Complemento', pos === 1 ? nombre(o.asig) : o.quien.complemento ? nombre(o.quien.complemento) : 'Otra persona'],
    ['', 'Autorización', total ? `${pos > 2 ? total : firmas} de ${plural(total, 'firma', 'firmas')}` : 'No aplica'],
    ['3', 'Pago', pos >= 3 ? nombre(o.asig) : 'Tesorería']];
  return `<ol class="cinturon" aria-label="Avance de la operación">${pasos.map(([n, t, q], i) => {
    const est = i < pos ? 'hecho' : i === pos ? (e === 'devuelta' ? 'devuelto' : e === 'rechazada' ? 'rechazado' : 'actual') : 'pendiente';
    const dice = { hecho: 'Completado', actual: 'En curso', devuelto: 'Por corregir', rechazado: 'Rechazado', pendiente: 'Pendiente' }[est];
    const dentro = est === 'hecho' ? ico('check') : est === 'devuelto' ? ico('devolver') : est === 'rechazado' ? ico('x') : n || ico('escudo');
    return `<li class="cinturon__paso es-${est} ${n ? '' : 'cinturon__paso--firma'}" ${i === pos ? 'aria-current="step"' : ''}>
      <span class="cinturon__estrella">${dentro}</span><strong>${t}</strong><small>${esc(q)}</small><span class="solo-lector">${dice}</span></li>`;
  }).join('')}</ol>`;
}
const boton = (txt, act, id = '', tipo = 'suave', icono = '', extra = '') =>
  `<button type="button" class="boton boton--${tipo}" data-act="${act}" data-id="${id}" ${extra}>${icono ? ico(icono) : ''}${txt}</button>`;
const vacio = (t, d) => `<div class="vacio">${ico('check')}<strong>${t}</strong><p>${d}</p></div>`;

let relojAviso = 0;
function aviso(tipo, titulo, msg, id) {
  if (S.vivo.callado) return; // lo hizo otra persona del equipo
  const el = document.createElement('div');
  el.className = `aviso aviso--${tipo}`;
  el.innerHTML = `<span class="ficha">${ico({ critica: 'critica', advertencia: 'advertencia', exito: 'check', info: 'info' }[tipo])}</span>
    <div><strong>${esc(titulo)}</strong><p>${esc(msg)}</p>${id ? `<button type="button" class="enlace" data-act="ver" data-id="${id}">Ver operación</button>` : ''}</div>
    <button type="button" class="boton-icono" data-act="cerrar-aviso" aria-label="Cerrar aviso">${ico('x')}</button>`;
  $('#avisos').append(el);
  while ($('#avisos').children.length > 3) $('#avisos').firstChild.remove();
  if (tipo === 'critica') $('#voz').textContent = `${titulo}. ${msg}`; // lo crítico no desaparece solo
  else setTimeout(() => el.remove(), 8000);
}

/** Repinta un contenedor sin perder el foco ni la posición del cursor. */
function pintar(el, html) {
  const a = document.activeElement, dentro = el.contains(a);
  const sel = dentro && (a.id ? '#' + CSS.escape(a.id) : a.dataset.act ? `[data-act="${a.dataset.act}"][data-id="${CSS.escape(a.dataset.id || '')}"]` : '');
  let pos = null; try { pos = a.selectionStart; } catch { /* no aplica */ }
  el.innerHTML = html;
  if (sel) { const n = $(sel, el); if (n) { n.focus({ preventScroll: true }); if (pos != null && n.setSelectionRange) try { n.setSelectionRange(pos, pos); } catch { /* fechas y números */ } } }
}

/* =============================== 7. Vistas =============================== */
/** Numeral de pendientes: toma el color de lo más urgente y late si hay algo crítico sin abrir. */
const numeral = (n, niveles, late, dice) => n ? `<b class="cuenta cuenta--${NIVELES[Math.max(0, ...niveles)].clave} ${late ? 'sonar' : ''}">${n}<span class="solo-lector"> ${dice}</span></b>` : '';
function pintarMarco() {
  const u = USUARIOS[S.usuario], mias = misTareas(S.usuario), nuevas = misAlertas().filter(a => !a.leida), crit = nuevas.filter(a => a.n === 3).length;
  pintar($('#demo-usuario'), Object.entries(USUARIOS).map(([k, v]) => `<option value="${k}" ${k === S.usuario ? 'selected' : ''}>${v.nombre} · ${v.rol}</option>`).join(''));
  $('#demo-usuario').value = S.usuario;
  $('#demo-hora').textContent = hora(S.ahora);
  const item = (v, t, i, cuenta = '') => `<li><button type="button" data-act="ir" data-id="${v}" ${({ catalogo: 'configuracion', operacion: 'bandeja', consulta: 'consultas', historico: 'consultas' }[S.vista] || S.vista) === v ? 'aria-current="page"' : ''}>${ico(i)}<span>${t}</span>${cuenta}</button></li>`;
  const accesos = puede('configurar') ? catalogosFavoritos() : [];
  pintar($('#riel-lista'), (esGerencia() ? item('gerencia', 'Resultados', 'grafica') : '') + (esJefe() ? item('tablero', 'Tablero', 'tablero') : '')
    + (esGerencia() ? '' : item('bandeja', 'Mis tareas', 'bandeja', numeral(mias.length, mias.map(o => nivel(o).n), mias.some(o => nivel(o).n === 3 && !o.vista), 'pendientes')))
    + item('transacciones', 'Transacciones', 'intercambio') + item('consultas', 'Consultas', 'consulta')
    + (puede('configurar') ? item('configuracion', 'Configuración', 'ajustes') : '')
    + (accesos.length ? `<li class="favoritos"><button type="button" data-act="favoritos" data-id="" aria-expanded="${!S.favoritosCerrados}" aria-controls="favoritos-lista">${ico('estrella')}<span>Favoritos</span></button>
      <ul class="favoritos__lista" id="favoritos-lista">${accesos.map(c => `<li><button type="button" data-act="catalogo" data-id="${c.id}" ${S.vista === 'catalogo' && S.config.id === c.id ? 'aria-current="page"' : ''}>${c.titulo}</button></li>`).join('')}</ul></li>` : ''));
  pintar($('#barra-acciones'), `<button type="button" class="barra__alertas" data-act="alertas" data-id="" aria-haspopup="dialog">${ico('campana')}<span>Alertas</span>${numeral(nuevas.length, nuevas.map(a => a.n), crit > 0, `sin leer${crit ? `, ${plural(crit, 'crítica', 'críticas')}` : ''}`)}</button>${usuarioBarra()}`);
  pintarVivo();
  document.title = `${crit ? `(${plural(crit, "crítica", "críticas")}) ` : ''}ORION · Pago a proveedores`;
  return u;
}
function pintarTodo() {
  pintarMarco();
  const c = $('#contenido');
  if (S.vista === 'operacion') return;
  pintar(c, { tablero: vistaTablero, bandeja: vistaBandeja, historico: vistaHistorico, gerencia: vistaGerencia, configuracion: vistaConfiguracion, catalogo: vistaCatalogo, transacciones: vistaCuadricula, consultas: vistaCuadricula, consulta: vistaConsulta }[S.vista]());
  tonoBarra();
}
function ir(v) {
  if (S.vista === 'operacion') { guardarAlSalir(); soltar(); }
  if (v !== S.vista) S.cuad = { q: '', ver: 'todas' };
  S.vista = v; S.borrador = null; pintarTodo(); entrar();
}
let relojEntrada = 0;
function entrar() {
  const c = $('#contenido'); c.classList.remove('entra'); void c.offsetWidth; c.classList.add('entra');
  // La animación es solo para el cambio de vista: si la clase se queda, cada repintado la repite y la página salta
  clearTimeout(relojEntrada); relojEntrada = setTimeout(() => c.classList.remove('entra'), 400);
  window.scrollTo(0, 0); c.focus({ preventScroll: true }); tonoBarra();
}
/** El nombre abre el menú con las preferencias. S.menuUsuario lo conserva abierto aunque la barra se repinte. */
const usuarioBarra = () => {
  const u = USUARIOS[S.usuario], abierto = !!S.menuUsuario;
  const opcion = (act, icono, t, si) => `<button type="button" role="menuitemcheckbox" data-act="${act}" data-id="" aria-checked="${si}">${ico(icono)}<span>${t}</span><i class="interruptor" aria-hidden="true"></i></button>`;
  return `<div class="barra-usuario" id="barra-usuario">
  <button type="button" class="usuario" data-act="menu-usuario" data-id="" aria-haspopup="menu" aria-expanded="${abierto}" aria-controls="menu-usuario"><span class="usuario__cara" aria-hidden="true">${u.ini}</span><span><strong>${u.nombre}</strong><small>${u.rol}</small></span>${ico('flecha', 'usuario__flecha')}</button>
  <div class="menu-usuario" id="menu-usuario" role="menu" aria-label="Preferencias" ${abierto ? '' : 'hidden'}>
    <p class="menu-usuario__sesion" role="presentation">${ico('reloj')}Última sesión <strong>${ULTIMA_SESION[S.usuario]}</strong></p>
    ${opcion('tema', 'luna', 'Tema oscuro', document.documentElement.dataset.theme === 'dark')}
    ${opcion('animacion', 'pausa', 'Pausar animaciones', document.body.dataset.mov === 'no')}
    ${opcion('idioma', 'idioma', 'English', idioma() === 'en')}
    ${opcion('asistente', 'asistente', 'Asistente Orión', !S.sinAsistente)}
    <button type="button" role="menuitem" class="menu-usuario__salir" data-act="salir" data-id="">${ico('salir')}<span>Cerrar sesión</span></button></div></div>`;
};
function menuUsuario(si, devolver = false) {
  if (!!S.menuUsuario === si) return;
  S.menuUsuario = si; const b = $('[data-act="menu-usuario"]');
  b.setAttribute('aria-expanded', si); $('#menu-usuario').hidden = !si;
  if (si) $('#menu-usuario button').focus(); else if (devolver) b.focus();
}
/** La barra es oscura sobre el encabezado azul y clara, translúcida, cuando pasa sobre el contenido. */
function tonoBarra() {
  const sigue = $('.portada')?.nextElementSibling, barra = $('.barra');
  barra.classList.toggle('barra--sobre-contenido', !!sigue && sigue.getBoundingClientRect().top < barra.getBoundingClientRect().bottom);
}
addEventListener('scroll', tonoBarra, { passive: true });
addEventListener('resize', tonoBarra);
/** Fecha de hoy y próximo festivo. El detalle aparece con el cursor, con el teclado y al tocar. */
function fechaJornada() {
  const f = Object.keys(FESTIVOS).find(d => d > HOY);
  return `<div class="portada__fecha"><span>${fechaLarga(HOY)}</span><span class="pastilla">Día hábil</span>${f ? `<button type="button" class="festivo" data-ayuda="${FESTIVOS[f]}, ${fechaLarga(f).toLowerCase()}. ${plural(diasHabilesEntre(HOY, f), 'día hábil', 'días hábiles')} antes. Ese día no hay pagos bancarios.">${ico('calendario')}Próximo festivo <strong>${fechaCorta(f)}</strong></button>` : ''}</div>`;
}
const portada = (titulo, sub, extra = '', clase = '') => `<header class="portada ${clase}">
  <div class="portada__alto">${fechaJornada()}</div>
  <div class="portada__cuerpo"><div><h1>${titulo}</h1><p class="portada__sub">${sub}</p></div>${extra}</div></header>`;

/* ---- Tablero de jefatura ---- */
function textoCierre() {
  const m = S.tiempos.cierreBanco - S.ahora;
  return m > 0 ? `Faltan <strong>${duracion(m)}</strong> para el cierre bancario` : `El banco cerró hace <strong>${duracion(m)}</strong>`;
}
/** Mapa de vencimientos: cada estrella es una operación abierta, ubicada en la hora en que vence. */
function cielo() {
  const desde = 690, hasta = 960, x = m => Math.max(1, Math.min(99, (m - desde) / (hasta - desde) * 100));
  const max = Math.max(...S.ops.map(valor)), marcas = [12, 13, 14, 15, 16];
  return `<figure class="cielo" aria-label="Vencimiento de cada operación abierta. La tabla de abajo contiene los mismos datos.">
    <figcaption>Cuándo vence cada operación</figcaption>
    <div class="cielo__mapa" aria-hidden="true">
      ${ETAPAS_ABIERTAS.map(e => `<div class="cielo__carril"><span>${ETAPAS[e].nombre}</span><div>${S.ops.filter(o => o.etapa === e).map(o => {
        const v = nivel(o), t = 10 + 12 * Math.sqrt(valor(o) / max);
        return `<button type="button" tabindex="-1" class="estrella estrella--${NIVELES[v.n].clave} ${v.n === 3 && !o.vista ? 'late' : ''}" style="left:${x(o.ini + plazoDe(o))}%;--t:${t}px" data-act="ver" data-id="${o.id}" title="${o.id} · ${esc(PROVEEDORES[o.proveedor].nombre)} · ${dinero(valor(o))} · ${v.txt}">${v.n === 3 ? '!' : ''}</button>`;
      }).join('')}</div></div>`).join('')}
      <div class="cielo__tiempo"><i class="cielo__vencido" style="width:${x(S.ahora)}%"></i><i class="cielo__ahora" style="left:${x(S.ahora)}%"><b>Ahora</b></i><i class="cielo__cierre" style="left:${x(S.tiempos.cierreBanco)}%"><b>Cierre</b></i></div>
      <div class="cielo__horas">${marcas.map(h => `<span style="left:${x(h * 60)}%">${hora(h * 60).replace(':00', '')}</span>`).join('')}</div>
    </div>
    <ul class="cielo__leyenda" aria-hidden="true"><li><i class="estrella--critica">!</i>Crítica</li><li><i class="estrella--advertencia"></i>Advertencia</li><li><i></i>En plazo</li><li>Más grande, más valor</li></ul>
  </figure>`;
}
function vistaTablero() {
  const todas = S.ops, pagadas = todas.filter(o => o.etapa === 'pagada'), vivas = todas.filter(o => o.etapa !== 'rechazada');
  const crit = todas.filter(o => nivel(o).n === 3), adv = todas.filter(o => nivel(o).n === 2), pct = Math.round(pagadas.length / vivas.length * 100);
  const avance = `<div class="avance"><div class="avance__barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Operaciones pagadas hoy"><i style="width:${pct}%"></i></div>
    <p><strong>${pagadas.length} de ${vivas.length}</strong> pagadas, ${millones(pagadas.reduce((s, o) => s + valor(o), 0))} de ${millones(vivas.reduce((s, o) => s + valor(o), 0))}</p></div>`;
  return portada('Pagos de hoy', textoCierre() + avance, cielo(), 'portada--tablero') + `
  <section class="kpis kpis--seis" aria-label="Operaciones por etapa. Elija una para filtrar la tabla.">${ETAPAS_TABLERO.map(e => {
    const l = todas.filter(o => o.etapa === e), c = l.filter(o => nivel(o).n === 3).length, a = l.filter(o => nivel(o).n === 2).length;
    const color = !l.length ? 'cero' : { devuelta: 'devuelta', pagada: 'hecho' }[e] || 'pendiente';
    return `<button type="button" class="kpi kpi--${color} ${S.vivo.recien && op(S.vivo.recien).etapa === e ? 'recien' : ''}" data-act="filtrar-etapa" data-id="${e}" aria-pressed="${S.filtros.etapa === e}">
      <span class="kpi__icono">${ico(ETAPAS[e].icono)}</span>
      <span class="kpi__alerta">${c ? `<b class="marca-nivel marca-nivel--critica">${ico('critica')}${c}<span class="solo-lector"> críticas</span></b>` : ''}${a ? `<b class="marca-nivel marca-nivel--advertencia">${ico('advertencia')}${a}<span class="solo-lector"> en advertencia</span></b>` : ''}</span>
      <span class="kpi__dato"><strong>${l.length}</strong> ${ETAPAS[e].nombre}</span>
      <span class="kpi__valor">${l.length ? millones(l.reduce((s, o) => s + valor(o), 0)) : 'Ninguna'}</span>${ico(ETAPAS[e].icono, 'kpi__fondo')}</button>`;
  }).join('')}</section>
  <div class="rejilla-tablero">
    <section class="panel panel--atencion" aria-labelledby="t-atencion"><header class="panel__cabeza"><h2 id="t-atencion">Requieren atención</h2>
      <p>${crit.length || adv.length ? `${crit.length ? plural(crit.length, 'crítica', 'críticas') : 'Ninguna crítica'}, ${adv.length} en advertencia` : 'Todo en plazo'}</p></header>${listaAtencion([...crit, ...adv])}</section>
    <section class="panel" aria-labelledby="t-carga"><header class="panel__cabeza"><h2 id="t-carga">Carga por persona</h2><p>Operaciones abiertas</p></header>${listaCarga()}</section>
    <section class="panel" aria-labelledby="t-corte"><header class="panel__cabeza"><h2 id="t-corte">Abiertas por</h2>
      <div class="selector" role="group" aria-label="Agrupar por">${[['negocio', 'Negocio'], ['tipo', 'Proveedor']].map(([k, t]) => `<button type="button" data-act="corte" data-id="${k}" aria-pressed="${S.corte === k}">${t}</button>`).join('')}</div></header>${listaCorte()}</section>
  </div>
  <section class="panel" aria-labelledby="t-tabla"><header class="panel__cabeza"><h2 id="t-tabla" tabindex="-1">Todas las operaciones</h2><p id="conteo" role="status"></p></header>
    ${barraFiltros()}<div id="resultados">${tablaOps()}</div></section>`;
}
function listaAtencion(l) {
  if (!l.length) return vacio('Nada urgente', 'Las alertas aparecen aquí a ' + S.tiempos.advertencia + ' minutos del vencimiento.');
  l.sort(porUrgencia);
  return `<ul class="atencion">${l.slice(0, 5).map(o => {
    const mia = o.etapa === 'autorizacion' && firmaPendiente(o, S.usuario);
    return `<li class="atencion__fila atencion__fila--${NIVELES[nivel(o).n].clave}"><button type="button" class="atencion__dato" data-act="ver" data-id="${o.id}"><strong>${esc(PROVEEDORES[o.proveedor].nombre)}</strong><small>${o.id} · ${nombreEtapa(o.etapa)} · ${responsable(o)}</small></button>
      <span class="atencion__valor">${dinero(valor(o))}</span>${plazo(o, false)}
      ${mia ? boton('Revisar', 'ver', o.id, 'primario boton--chico', '', `aria-label="Revisar ${o.id}"`) : o.etapa === 'autorizacion' ? boton('Recordar', 'recordar', o.id, 'suave boton--chico', '', `aria-label="Enviar recordatorio de ${o.id}"`) : boton('Reasignar', 'reasignar', o.id, 'suave boton--chico', '', `aria-label="Reasignar ${o.id}"`)}</li>`;
  }).join('')}</ul>${l.length > 5 ? `<button type="button" class="enlace panel__pie" data-act="ver-alertadas">Ver las ${l.length} en la tabla</button>` : ''}`;
}
function listaCarga() {
  const gente = Object.keys(USUARIOS).filter(u => ['analista', 'tesoreria'].includes(USUARIOS[u].grupo)).map(u => ({ u, t: tareas(u) })).sort((a, b) => b.t.length - a.t.length);
  const max = Math.max(5, ...gente.map(g => g.t.length));
  return `<ul class="carga">${gente.map(({ u, t }) => {
    const c = [3, 2].map(n => t.filter(o => nivel(o).n === n).length), resto = t.length - c[0] - c[1];
    const dice = [c[0] && plural(c[0], 'crítica', 'críticas'), c[1] && `${c[1]} en advertencia`].filter(Boolean).join(', ');
    return `<li><button type="button" class="carga__persona" data-act="filtrar-persona" data-id="${u}" aria-pressed="${S.filtros.asig === u}" ${dice ? `title="${dice}"` : ''}>
      <span class="carga__nombre">${nombre(u)}</span><span class="carga__barra" aria-hidden="true" style="--max:${max}">${'<i class="critica"></i>'.repeat(c[0])}${'<i class="advertencia"></i>'.repeat(c[1])}${'<i></i>'.repeat(resto)}</span>
      <span class="carga__numero">${t.length}<span class="solo-lector"> abiertas${dice ? `: ${dice}` : ''}</span></span></button>
      ${t.length >= CARGA_ALTA ? boton('Repartir', 'repartir', u, 'suave boton--chico', '', `aria-label="Repartir la carga de ${nombre(u)}"`) : `<small class="carga__nota">${t.length ? '' : 'Disponible'}</small>`}</li>`;
  }).join('')}</ul>`;
}
const claveCorte = { negocio: o => o.negocio, tipo: o => PROVEEDORES[o.proveedor].tipo };
function listaCorte() {
  const g = {};
  S.ops.filter(abierta).forEach(o => { const k = claveCorte[S.corte](o); (g[k] ??= { n: 0, v: 0 }).n++; g[k].v += valor(o); });
  const l = Object.entries(g).sort((a, b) => b[1].v - a[1].v), max = l[0]?.[1].v || 1;
  return l.length ? `<ul class="corte">${l.map(([k, d]) => `<li><button type="button" data-act="filtrar-corte" data-id="${esc(k)}" aria-pressed="${S.filtros[S.corte] === k}">
    <span>${esc(S.corte === 'negocio' ? NEGOCIOS[k].nombre : k)}</span><strong>${millones(d.v)}</strong><span class="corte__barra" aria-hidden="true"><i style="width:${d.v / max * 100}%"></i></span><small>${plural(d.n, 'operación', 'operaciones')}</small></button></li>`).join('')}</ul>` : vacio('Sin operaciones abiertas', 'Todo lo de hoy quedó cerrado.');
}
function barraFiltros() {
  const f = S.filtros, sel = (k, t, ops) => `<label class="filtro">${t}<select id="f-${k}" data-filtro="${k}"><option value="">Todas</option>${ops.map(([v, n]) => `<option value="${esc(v)}" ${f[k] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  return `<div class="filtros" role="search" aria-label="Filtrar operaciones">
    <label class="filtro filtro--buscar">Buscar<span class="buscar">${ico('buscar')}<input id="f-q" type="search" data-filtro="q" value="${esc(f.q)}" placeholder="Número, proveedor o NIT"></span></label>
    ${sel('etapa', 'Etapa', Object.keys(ETAPAS).map(e => [e, nombreEtapa(e)]))}
    ${sel('dia', 'Fecha', [['hoy', 'Hoy'], ['antes', 'Días anteriores']])}
    ${sel('nivel', 'Alerta', [3, 2, 1, 0].map(n => [String(n), NIVELES[n].nombre]))}
    ${sel('asig', 'Responsable', Object.keys(USUARIOS).map(u => [u, nombre(u)]))}
    ${sel('negocio', 'Negocio', Object.entries(NEGOCIOS).map(([k, n]) => [k, n.nombre]))}
    ${sel('clase', 'Tipo de operación', Object.entries(S.tipologias).map(([k, t]) => [k, t.nombre]))}
    <label class="filtro">Ordenar por<select id="f-orden" data-orden><option value="urgencia">Vencimiento</option><option value="valor" ${S.orden === 'valor' ? 'selected' : ''}>Mayor valor</option><option value="recientes" ${S.orden === 'recientes' ? 'selected' : ''}>Más recientes</option>${S.orden === 'columna' ? '<option value="columna" selected disabled>Columna del encabezado</option>' : ''}</select></label>
    ${Object.values(f).some(Boolean) ? boton('Quitar filtros', 'limpiar', '', 'texto', 'x') : ''}</div>`;
}
function filtradas() {
  const f = S.filtros, q = f.q.trim().toLowerCase();
  const l = [...S.ops, ...S.archivo].filter(o => {
    const p = PROVEEDORES[o.proveedor];
    return (!f.etapa || o.etapa === f.etapa) && (!f.dia || (f.dia === 'antes') === !!o.dia) && (!f.asig || tareas(f.asig).includes(o)) && (!f.nivel || abierta(o) && (f.nivel === '2+' ? nivel(o).n >= 2 : nivel(o).n === +f.nivel)) &&
      (!f.negocio || o.negocio === f.negocio) && (!f.tipo || p.tipo === f.tipo && abierta(o)) && (!f.clase || o.tipo === f.clase) &&
      (!q || `${o.id} ${p.nombre} ${p.id} ${o.prefijo}-${o.numero} ${o.lineas[0].desc}`.toLowerCase().includes(q));
  });
  return ordenarPor(l, 'ops');
}
/** Números visibles: todos si son pocos; si no, primera, última y las vecinas de la actual. */
function numeros(n, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const v = [...new Set([1, n - 1, n, n + 1, total, ...(n < 4 ? [2, 3, 4] : []), ...(n > total - 3 ? [total - 3, total - 2, total - 1] : [])])].filter(x => x > 0 && x <= total).sort((a, b) => a - b);
  return v.flatMap((x, i) => i && x - v[i - 1] > 1 ? [0, x] : [x]); // 0 = puntos suspensivos
}
/** Sin `tamanos` la página es fija y no se ofrece cambiar cuántas filas muestra. */
function paginado(total, pag = S.pag, act = 'pagina', tamanos = true, que = 'operaciones') {
  const { n, por } = pag, paginas = Math.ceil(total / por), ir = (p, t, dice) => `<button type="button" data-act="${act}" data-id="${p}" aria-label="${dice}" ${p < 1 || p > paginas ? 'disabled' : ''}>${t}</button>`;
  return `<nav class="paginado" aria-label="Páginas de ${que}">
    ${tamanos ? `<label class="paginado__por">Mostrar <select id="por-pagina" data-porpagina>${[10, 25, 50].map(x => `<option ${x === por ? 'selected' : ''}>${x}</option>`).join('')}</select></label>` : ''}
    <p>${(n - 1) * por + 1}–${Math.min(total, n * por)} de ${total} ${que} · Página ${n} de ${paginas}</p>
    <div class="paginado__botones">${ir(n - 1, ico('atras'), 'Página anterior')}${numeros(n, paginas).map(x => x ? `<button type="button" data-act="${act}" data-id="${x}" aria-label="Página ${x}" ${x === n ? 'aria-current="page"' : ''}>${x}</button>` : '<span aria-hidden="true">…</span>').join('')}${ir(n + 1, ico('flecha'), 'Página siguiente')}</div></nav>`;
}
function tablaOps() {
  const todas = filtradas(), universo = S.ops.length + S.archivo.length, max = Math.max(1, ...S.ops.map(valor));
  S.recorrido = todas.map(o => o.id); // Anterior y Siguiente siguen este orden
  // Al cambiar un filtro o el orden se vuelve a la primera página
  const clave = JSON.stringify([S.filtros, S.ordenCol.ops, S.usuario]);
  if (clave !== S.pag.clave) Object.assign(S.pag, { clave, n: 1 });
  S.pag.n = Math.max(1, Math.min(S.pag.n, Math.ceil(todas.length / S.pag.por)));
  const l = todas.slice((S.pag.n - 1) * S.pag.por, S.pag.n * S.pag.por);
  queueMicrotask(() => { const c = $('#conteo'); const t = todas.length === universo ? `${universo} operaciones` : `${todas.length} de ${universo} operaciones`; if (c && c.textContent !== t) c.textContent = t; });
  if (!l.length) return vacio('Ninguna operación coincide', 'Quite un filtro o busque con otro dato.');
  const td = (t, h, c = '') => `<td role="cell" data-col="${t}" class="${c}">${h}</td>`;
  return `<div class="tabla-marco"><table class="tabla" role="table"><caption class="solo-lector">Operaciones de pago. Use las flechas de los encabezados para ordenar.</caption>
  <thead role="rowgroup"><tr role="row">${[['plazo', 'Plazo'], ['operacion', 'Operación'], ['proveedor', 'Proveedor'], ['etapa', 'Etapa'], ['responsable', 'Responsable'], ['valor', 'Valor neto', 'der'], ['', 'Acciones']].map(([c, t, k]) => encabezado('ops', c, t, k)).join('')}</tr></thead>
  <tbody role="rowgroup">${l.map(o => { const p = PROVEEDORES[o.proveedor], v = valor(o), n = nivel(o); return `<tr role="row" class="${n.fin ? '' : 'fila--' + NIVELES[n.n].clave} ${S.vivo.recien === o.id ? 'recien' : ''}">
    ${td('Plazo', plazo(o))}${td('Operación', `<button type="button" class="enlace" data-act="ver" data-id="${o.id}">${o.id}</button><small>${esc(o.lineas[0].desc)}</small><small class="tipo-op">${esc(tipoDe(o).nombre)}</small>`)}
    ${td('Proveedor', `${esc(p.nombre)}<small>${esc(NEGOCIOS[o.negocio].nombre)}</small>`)}${td('Etapa', chipEtapa(o))}${td('Responsable', abierta(o) ? responsable(o) : o.etapa === 'pagada' ? nombre(o.asig) : 'Cerrada')}
    ${td('Valor neto', `<span class="cifra">${dinero(v)}</span><span class="peso" aria-hidden="true"><i style="width:${v / max * 100}%"></i></span>${v >= ALTO_VALOR ? '<small>Alto valor</small>' : ''}`, 'der')}
    ${td('Acciones', abierta(o) && (o.asig === S.usuario || o.etapa === 'autorizacion' && firmaPendiente(o, S.usuario)) ? accionBandeja(o) : o.asig && abierta(o) && esJefe() ? boton('Reasignar', 'reasignar', o.id, 'suave boton--chico', '', `aria-label="Reasignar ${o.id}"`) : o.etapa === 'autorizacion' && firmaPendiente(o, S.usuario) ? boton('Revisar', 'ver', o.id, 'primario boton--chico', '', `aria-label="Revisar ${o.id}"`) : boton('Ver', 'ver', o.id, 'suave boton--chico', '', `aria-label="Ver ${o.id}"`))}</tr>`; }).join('')}</tbody></table></div>${paginado(todas.length)}`;
}

/* La vista de Mis tareas está en modulos.js */
/** Acción homologada por perfil: quien registra o complementa edita, quien autoriza revisa y solo tesorería paga. */
function accionBandeja(o) {
  if (S.vista === 'bandeja' && S.mt.modulo === 'equipo') {
    if (esJefe()) return o.modulo ? boton('Reasignar', 'ver', o.id, 'suave boton--chico', 'repartir', `aria-label="Reasignar ${o.id}"`) : o.etapa === 'autorizacion' ? boton('Recordar', 'recordar', o.id, 'suave boton--chico', 'campana', `aria-label="Enviar recordatorio de ${o.id}"`) : boton('Reasignar', 'reasignar', o.id, 'suave boton--chico', 'repartir', `aria-label="Reasignar ${o.id}"`);
    return impideTomar(o) ? boton('Ver', 'ver', o.id, 'suave boton--chico', 'ojo', `aria-label="Ver ${o.id}"`) : boton('Tomar', 'tomar', o.id, 'suave boton--chico', 'persona', `aria-label="Tomar ${o.id}"`);
  }
  if (o.modulo) return boton('Ver', 'ver', o.id, 'suave boton--chico', 'ojo', `aria-label="Ver ${o.id}"`);
  if (o.etapa === 'autorizacion') return boton('Revisar', 'ver', o.id, 'primario boton--chico', 'escudo', `aria-label="Revisar y autorizar ${o.id}"`);
  if (o.etapa === 'pagar') return boton('Pagar', 'trabajar', o.id, 'primario boton--chico', 'billete', `aria-label="Confirmar el pago de ${o.id}"`);
  return boton('Editar', 'trabajar', o.id, 'primario boton--chico', 'editar', `aria-label="Editar ${o.id}"`);
}
/* ---- Histórico ---- */
function filasHistorico() {
  const { q, u } = S.hist, b = q.trim().toLowerCase();
  const l = [...S.ops.flatMap(o => o.hist.map(h => ({ ...h, ref: o.id, de: PROVEEDORES[o.proveedor].nombre, op: true }))), ...CFG_MOVIMIENTOS.map(m => ({ ...m, ref: m.registro, de: m.catalogo }))].filter(h => (!u || h.u === u) && (!b || `${h.ref} ${h.de} ${h.a} ${h.d}`.toLowerCase().includes(b))).sort((x, y) => y.h - x.h);
  return `<p class="texto-suave" role="status">${plural(l.length, 'movimiento', 'movimientos')}${l.length > 60 ? '. Se muestran los 60 más recientes' : ''}</p>` + (l.length ? `<ul class="movimientos">${l.slice(0, 60).map(h => `<li><time>${hora(h.h)}</time><div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))}${h.d ? ` · ${esc(h.d)}` : ''}</small></div><span class="movimientos__op">${esc(h.ref)}<small>${esc(h.de)}</small></span>${h.op ? boton('Ver', 'ver', h.ref, 'suave boton--chico', 'ojo', `aria-label="Ver ${h.ref}"`) : ''}</li>`).join('')}</ul>` : vacio('Sin movimientos', 'Pruebe con otra persona u otro texto.'));
}
const vistaHistorico = () => portada('Histórico', 'Quién hizo qué, y a qué hora. Aquí solo se consulta', '', 'portada--corta') + `
  <section class="panel panel--sube"><header class="panel__cabeza"><div class="migas">${boton('Consultas', 'ir', 'consultas', 'texto', 'atras')}</div></header><div class="filtros" role="search" aria-label="Filtrar el histórico"><label class="filtro filtro--buscar">Buscar<span class="buscar">${ico('buscar')}<input id="h-q" type="search" data-hist="q" value="${esc(S.hist.q)}" placeholder="Operación, catálogo o acción"></span></label>
  <label class="filtro">Persona<select id="h-u" data-hist="u"><option value="">Todas</option>${['sistema', ...Object.keys(USUARIOS)].map(u => `<option value="${u}" ${S.hist.u === u ? 'selected' : ''}>${nombre(u)}</option>`).join('')}</select></label></div><div id="movimientos">${filasHistorico()}</div></section>`;

/* ============================= 8. Formularios ============================= */
const clonar = o => JSON.parse(JSON.stringify(o));
/** Desde Transacciones llega con el tipo ya elegido. */
function nueva(tipo) {
  S.borrador = { id: null, tipo: S.tipologias[tipo] ? tipo : '', rubro: '', cdp: '', pctAnticipo: '', legalizarAntes: '', anticipo: '', amortiza: '', cuentaServicio: '', fechaLimite: '', prorroga: 0, justificada: false, negocio: '', proveedor: '', etapa: 'registro', asig: S.usuario, ini: S.ahora, paso: null, tipoDoc: 'FE', prefijo: '', numero: '', cufe: '', fEmision: '', fRecepcion: HOY, fVenc: '', moneda: 'COP', contrato: '',
    lineas: [{ concepto: '', desc: '', cc: '', base: '', ivaT: 19 }], soporte: '', obs: '', cuentaOrigen: '', cuentaBen: '', medio: 'ACH', fecha: '', ref: '', firmas: [], motivo: '', pago: null, listas: sinConsultar(), quien: { registro: null, complemento: null }, nivelPrevio: 0, vista: false, hist: [], correos: [], recordada: 0, urgencia: 'medio' };
  abrirFormulario();
}
function trabajar(id) {
  const o = op(id);
  if (o.asig !== S.usuario || !abierta(o)) return aviso('info', 'Esta tarea ya no está en sus tareas', 'La lista se actualizó.');
  if (pasoDe(o) === 'pagar' && !puede('pagar')) return aviso('info', 'Solo tesorería confirma pagos', 'Esta operación la paga tesorería.');
  o.vista = true; S.borrador = clonar(o);
  if (pasoDe(o) === 'complemento') sugerirCuentas(S.borrador);
  cerrarDialogos(); abrirFormulario();
}
const pasoDe = o => o.etapa === 'devuelta' ? o.paso : o.etapa;
function abrirFormulario() { soltar(); if (S.borrador.id) ocupar(S.borrador.id); S.vista = 'operacion'; S.errores = {}; S.sucio = false; limpiarRevision(); pintarMarco(); pintarFormulario(); entrar(); }
function sugerirCuentas(d) {
  const n = NEGOCIOS[d.negocio], ok = PROVEEDORES[d.proveedor].cuentas.filter(c => c.estado === 'Validada');
  const pide = k => cfgComplemento(d.tipo, k) !== 'No pide';
  d.cuentaOrigen ||= n.cuentas.length === 1 ? n.cuentas[0].id : ''; if (pide('cuentaBen')) d.cuentaBen ||= ok.length === 1 ? ok[0].id : '';
  d.fecha ||= HOY; if (pide('ref')) d.ref ||= `Pago ${d.prefijo}-${d.numero}`; sugerirMedio(d);
}
const sugerirMedio = d => { const a = cuentaNegocio(d.cuentaOrigen), b = cuentaProveedor(d); if (a && b) d.medio = a.banco === b.banco ? 'MB' : 'ACH'; };

/** Campo con etiqueta, ayuda y error enlazados para lectores de pantalla. */
function campo(id, et, control, { req, ayuda, ancho } = {}) {
  const e = S.errores[id], desc = [e && `${id}-e`, ayuda && `${id}-a`].filter(Boolean).join(' ');
  const attrs = `id="${id}" ${desc ? `aria-describedby="${desc}"` : ''} ${e ? 'aria-invalid="true"' : ''} ${req ? 'aria-required="true"' : ''}`;
  return `<div class="campo ${ancho ? 'campo--' + ancho : ''}"><label for="${id}">${et}${req ? '' : ' <span class="opcional">(opcional)</span>'}</label>${control(attrs)}${e ? `<p class="campo__error" id="${id}-e">${ico('critica')}${esc(e)}</p>` : ''}${ayuda ? `<p class="campo__ayuda" id="${id}-a">${ayuda}</p>` : ''}</div>`;
}
const entrada = (k, v, tipo = 'text', x = '') => a => `<input type="${tipo}" ${a} data-campo="${k}" value="${esc(v)}" ${x}>`;
const lista = (k, v, ops, x = '') => a => `<select ${a} data-campo="${k}" data-repinta ${x}><option value="">Seleccione…</option>${ops.map(([i, t, off]) => `<option value="${esc(i)}" ${String(v) === String(i) ? 'selected' : ''} ${off ? 'disabled' : ''}>${esc(t)}</option>`).join('')}</select>`;

function pintarFormulario() {
  const d = S.borrador, paso = pasoDe(d), n = Object.keys(S.errores).length;
  const firmas = d.tipo ? firmasRequeridas(d) : 2;
  const t = { registro: [d.id ? 'Registrar operación' : 'Nueva operación', 'Elija el tipo de operación: el formulario pide solo lo que ese tipo necesita.'], complemento: ['Completar instrucción de pago', firmas ? `Al terminar, pasa a autorización con ${plural(firmas, 'firma', 'firmas')}.` : 'Este tipo no requiere autorización: al terminar pasa a tesorería.'], pagar: ['Confirmar pago', 'Registre la respuesta del banco para cerrar la operación.'] }[paso];
  const enviar = { registro: 'Enviar a complemento', complemento: firmas ? 'Enviar a autorización' : 'Enviar a tesorería', pagar: 'Registrar resultado' }[paso];
  pintar($('#contenido'), portada(t[0], `${d.id ? `${d.id}. ` : ''}${t[1]}`, '', 'portada--corta') + `
  <div class="operacion"><div class="panel panel--sube operacion__pasos">${cinturon(d)}</div>
  <form class="operacion__form" id="form-op" novalidate>
    ${d.id ? bloquePresencia(d.id) : ''}
    ${n ? `<div class="mensaje mensaje--error" id="resumen-errores" tabindex="-1" role="alert">${ico('critica')}<div><strong>${n === 1 ? 'Falta corregir un dato' : `Falta corregir ${n} datos`}</strong><ul>${Object.entries(S.errores).map(([k, e]) => `<li><a href="#${k}">${esc(e)}</a></li>`).join('')}</ul></div></div>` : ''}
    ${d.etapa === 'devuelta' ? `<div class="mensaje mensaje--devuelta">${ico('devolver')}<div><strong>Corrección solicitada</strong><p>${esc(d.motivo)}</p></div></div>` : ''}
    ${d.id && debeJustificar(op(d.id)) ? bloqueJustificar(d) : ''}
    ${{ registro: formRegistro, complemento: formComplemento, pagar: formPago }[paso](d)}
    <div class="operacion__acciones">${boton(paso === 'pagar' ? 'Volver' : 'Guardar y salir', 'guardar', '', 'suave')}<button type="submit" class="boton boton--primario">${enviar}${ico('flecha')}</button></div>
  </form><div class="operacion__lado">${paso === 'complemento' ? `<div class="panel">${bloqueListas(d, 'h2')}</div>` : ''}${d.tipo || paso !== 'registro' ? `<aside class="liquidacion" id="liquidacion" aria-label="Liquidación">${resumenLiquidacion(d)}</aside>` : ''}</div></div>`);
}
/** Al vencer el plazo no se desactiva nada: se pide explicar por qué, y queda en el historial. */
function bloqueJustificar(d) {
  const o = op(d.id), v = nivel(o);
  return `<fieldset class="panel justificar"><legend>${ico('critica')}Esta operación está vencida</legend><p>${esc(v.txt)}. Puede continuar, pero antes cuéntenos qué pasó: queda en el historial y lo ve jefatura.</p>
    ${campo('justificacion', 'Motivo del retraso', a => `<textarea ${a} data-campo="justificacion" maxlength="500" rows="2" placeholder="Por ejemplo: el banco no respondía, faltaba un soporte del proveedor…">${esc(d.justificacion || '')}</textarea>`, { req: 1 })}</fieldset>`;
}
function resumenLiquidacion(d) {
  const r = liquidar(d), f = (t, v, c = '') => `<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`;
  if (!tiene(d, 'liquidacion')) return `<h2>Valor</h2><dl>${f('Valor a pagar', dinero(r.base), 'liquidacion__corte')}</dl><p class="liquidacion__neto">Neto a pagar <strong>${dinero(r.neto)}</strong></p><p class="liquidacion__nota">${esc(tipoDe(d).nombre)}: sin liquidación tributaria.</p>`;
  return `<h2>Liquidación</h2><dl>${f('Base', dinero(r.base))}${f('IVA', dinero(r.iva))}${f('Total factura', dinero(r.total), 'liquidacion__corte')}${f('Retención en la fuente', '− ' + dinero(r.rf))}${f('Retención de IVA', '− ' + dinero(r.riva))}${f('Retención de ICA', '− ' + dinero(r.rica))}${r.amort ? f('Amortización de anticipo', '− ' + dinero(r.amort)) : ''}</dl>
    <p class="liquidacion__neto">Neto a pagar <strong>${dinero(r.neto)}</strong></p>${r.notas.length ? `<ul class="liquidacion__notas">${r.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<p class="liquidacion__nota">Tarifas de ejemplo, parametrizables.</p>`;
}
/** Paso 1. Primero el tipo de operación: decide qué secciones aparecen. */
function formRegistro(d) {
  const n = NEGOCIOS[d.negocio], p = PROVEEDORES[d.proveedor], t = d.tipo && tipoDe(d), si = k => t && t.secciones.includes(k);
  // Lista desplegable y no tarjetas: los tipos pueden crecer sin alargar la pantalla
  const pide = t && `${esc(t.detalle)}. Pide: ${t.secciones.filter(s => s !== 'autorizacion').map(s => SECCIONES[s].nombre.toLowerCase()).join(', ') || 'solo datos básicos'}; ${si('autorizacion') ? 'firmas según monto' : 'sin autorización'}.`;
  const tipos = `<fieldset class="panel"><legend>Qué va a registrar</legend><div class="campos">${campo('tipo', 'Tipo de operación', lista('tipo', d.tipo, Object.entries(S.tipologias).map(([k, x]) => [k, x.nombre])), { req: 1, ayuda: pide || '' })}
    ${campo('urgencia', 'Urgencia', a => `<select ${a} data-campo="urgencia">${opcionesUrgencia(modUrgencia(d))}</select>`, { req: 1, ancho: 'medio', ayuda: 'A su criterio. El color del plazo se calcula aparte.' })}</div></fieldset>`;
  if (!t) return tipos + `<div class="panel tipos-op__vacio">${vacio('Elija el tipo de operación', 'El formulario pide solo lo que ese tipo necesita, según la configuración.')}</div>`;
  const beneficiario = d.tipo === 'GIR' ? 'Beneficiario' : 'Proveedor';
  return tipos + `<fieldset class="panel"><legend>Quién paga y a quién</legend><div class="campos">
    ${campo('negocio', 'Fideicomiso', lista('negocio', d.negocio, Object.entries(NEGOCIOS).map(([k, v]) => [k, `${v.nombre} (${k})`])), { req: 1, ancho: 'medio', ayuda: n?.exigeContrato && !si('contrato') ? 'Este fideicomiso exige contrato: elija un tipo con contrato.' : '' })}
    ${campo('proveedor', beneficiario, lista('proveedor', d.proveedor, Object.entries(PROVEEDORES).map(([k, v]) => [k, v.nombre])), { req: 1, ancho: 'medio', ayuda: p ? `${p.id}. ${p.respIVA ? 'Responsable de IVA' : 'No responsable de IVA'}${p.autoret ? ', autorretenedor' : ''}${p.granC ? ', gran contribuyente' : ''}.` : '' })}
    ${si('contrato') ? campo('contrato', 'Contrato u orden de pago', entrada('contrato', d.contrato, 'text', 'maxlength="30"'), { req: 1, ancho: 'medio' }) : ''}
    ${campo('moneda', 'Moneda', a => `<select ${a} data-campo="moneda"><option value="COP">Peso colombiano (COP)</option></select>`, { req: 1, ancho: 'medio' })}</div></fieldset>
  ${si('presupuesto') ? `<fieldset class="panel"><legend>Presupuesto</legend><div class="campos">
    ${campo('rubro', 'Rubro presupuestal', lista('rubro', d.rubro, RUBROS.map(r => [r, r])), { req: 1, ancho: 'medio' })}
    ${campo('cdp', 'Disponibilidad (CDP)', entrada('cdp', d.cdp, 'text', 'maxlength="12" placeholder="CDP-000"'), { req: 1, ancho: 'medio', ayuda: 'Certificado de disponibilidad presupuestal.' })}</div></fieldset>` : ''}
  ${si('anticipo') ? `<fieldset class="panel"><legend>Anticipo</legend><div class="campos">
    ${campo('pctAnticipo', 'Porcentaje del contrato', entrada('pctAnticipo', d.pctAnticipo, 'number', 'min="1" max="50" step="1" inputmode="numeric"'), { req: 1, ancho: 'medio', ayuda: 'Máximo 50 %.' })}
    ${campo('legalizarAntes', 'Legalizar antes del', entrada('legalizarAntes', d.legalizarAntes, 'date', `min="${HOY}"`), { req: 1, ancho: 'medio', ayuda: 'Fecha en que debe llegar la factura que lo amortiza.' })}</div></fieldset>` : ''}
  ${si('amortizacion') ? `<fieldset class="panel"><legend>Amortización de anticipo</legend><div class="campos">
    ${campo('anticipo', 'Anticipo que se legaliza', lista('anticipo', d.anticipo, ANTICIPOS.map(x => [x.id, x.texto])), { req: 1, ancho: 'medio', ayuda: d.anticipo ? `Saldo por legalizar: ${dinero(ANTICIPOS.find(x => x.id === d.anticipo).saldo)}` : '' })}
    ${campo('amortiza', 'Valor a amortizar', entrada('amortiza', d.amortiza, 'number', 'min="0" step="1" inputmode="numeric"'), { req: 1, ancho: 'medio', ayuda: 'Se descuenta del neto a pagar.' })}</div></fieldset>` : ''}
  ${si('servicio') ? `<fieldset class="panel"><legend>Servicio público</legend><div class="campos">
    ${campo('cuentaServicio', 'Número de cuenta o referencia del servicio', entrada('cuentaServicio', d.cuentaServicio, 'text', 'maxlength="30"'), { req: 1, ancho: 'medio' })}
    ${campo('fechaLimite', 'Fecha límite de pago', entrada('fechaLimite', d.fechaLimite, 'date'), { req: 1, ancho: 'medio', ayuda: 'Después de esta fecha hay recargo o suspensión.' })}</div></fieldset>` : ''}
  ${si('factura') ? `<fieldset class="panel"><legend>Factura</legend>
    <div class="carga-xml"><p>Cargue el XML y completamos número, CUFE, fechas y valor.</p>${boton('Leer XML de ejemplo', 'xml', '', 'suave', 'doc')}</div><div class="campos">
    ${campo('tipoDoc', 'Tipo de documento', lista('tipoDoc', d.tipoDoc, Object.entries(TIPOS_DOC)), { req: 1, ancho: 'medio' })}
    ${campo('prefijo', 'Prefijo', entrada('prefijo', d.prefijo, 'text', 'maxlength="10"'), { ancho: 'cuarto' })}${campo('numero', 'Número', entrada('numero', d.numero, 'text', 'maxlength="20"'), { req: 1, ancho: 'cuarto' })}
    ${d.tipoDoc === 'CC' ? '' : campo('cufe', d.tipoDoc === 'DS' ? 'CUDE' : 'CUFE', entrada('cufe', d.cufe, 'text', 'maxlength="96" spellcheck="false"'), { req: 1, ayuda: 'Son 96 caracteres; normalmente viene en el XML.' })}
    ${campo('fEmision', 'Emisión', entrada('fEmision', d.fEmision, 'date', `max="${HOY}"`), { req: 1, ancho: 'tercio' })}${campo('fRecepcion', 'Recepción', entrada('fRecepcion', d.fRecepcion, 'date', `max="${HOY}"`), { req: 1, ancho: 'tercio' })}${campo('fVenc', 'Vencimiento', entrada('fVenc', d.fVenc, 'date'), { req: 1, ancho: 'tercio' })}
    ${campo('soporte', 'Soporte (PDF y XML)', a => `<input type="file" ${a} accept=".pdf,.xml" multiple data-soporte>`, { req: 1, ayuda: d.soporte ? `Adjunto: ${esc(d.soporte)}` : 'Sin archivos adjuntos.' })}</div></fieldset>` : ''}
  <fieldset class="panel"><legend>${si('liquidacion') ? 'Conceptos' : 'Valor'}</legend>${d.lineas.map((l, i) => `<div class="campos linea" role="group" aria-label="Concepto ${i + 1}">
    ${si('liquidacion') ? campo(`l${i}-concepto`, 'Concepto', lista(`${i}.concepto`, l.concepto, Object.entries(CONCEPTOS).map(([k, c]) => [k, c.nombre])), { req: 1, ancho: 'medio' }) : ''}${campo(`l${i}-cc`, 'Centro de costo', lista(`${i}.cc`, l.cc, (n?.cc || []).map(c => [c, c])), { req: 1, ancho: 'medio', ayuda: n ? '' : 'Elija antes el fideicomiso.' })}
    ${campo(`l${i}-desc`, 'Descripción', entrada(`${i}.desc`, l.desc, 'text', 'maxlength="200"'), { ancho: 'medio' })}${campo(`l${i}-base`, si('liquidacion') ? 'Valor base' : 'Valor a pagar', entrada(`${i}.base`, l.base, 'number', 'min="0" step="1" inputmode="numeric"'), { req: 1, ancho: 'cuarto' })}
    ${si('liquidacion') ? campo(`l${i}-iva`, 'IVA', a => `<select ${a} data-campo="${i}.ivaT" ${p && !p.respIVA ? 'disabled' : ''}>${[0, 5, 19].map(t => `<option value="${t}" ${(p && !p.respIVA ? 0 : +l.ivaT) === t ? 'selected' : ''}>${t} %</option>`).join('')}</select>`, { req: 1, ancho: 'cuarto' }) : ''}
    ${d.lineas.length > 1 ? boton('Quitar concepto', 'quitar-linea', i, 'texto', 'x', `aria-label="Quitar concepto ${i + 1}"`) : ''}</div>`).join('')}${si('liquidacion') ? boton('Agregar concepto', 'agregar-linea', '', 'suave', 'mas') : ''}</fieldset>
  <fieldset class="panel"><legend>Observaciones</legend>${campo('obs', 'Nota para el equipo', a => `<textarea ${a} data-campo="obs" maxlength="500" rows="3">${esc(d.obs)}</textarea>`)}</fieldset>`;
}
const resumenFactura = d => `<details class="panel previo"><summary>Paso 1, registro: ${esc(tipoDe(d).nombre)}${tiene(d, 'factura') ? ` · ${TIPOS_DOC[d.tipoDoc]} ${esc(d.prefijo)}-${esc(d.numero)}` : ''}</summary>${datosFactura(d)}</details>`;
const dato = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
const datosFactura = o => `<dl class="datos">${dato('Tipo de operación', `${esc(tipoDe(o).nombre)}<small>${esc(tipoDe(o).detalle)}</small>`)}${dato('Fideicomiso', esc(NEGOCIOS[o.negocio].nombre))}${dato('Proveedor', `${esc(PROVEEDORES[o.proveedor].nombre)}<small>${PROVEEDORES[o.proveedor].id}</small>`)}${tiene(o, 'factura') ? dato('Documento', o.numero ? `${TIPOS_DOC[o.tipoDoc]} ${esc(o.prefijo)}-${esc(o.numero)}` : 'Por registrar') + dato('Vencimiento', fecha(o.fVenc)) : ''}${dato('Concepto', esc(o.lineas.map(l => l.desc).join(', ')))}${tiene(o, 'contrato') ? dato('Contrato', esc(o.contrato) || 'Por registrar') : ''}${tiene(o, 'presupuesto') ? dato('Presupuesto', `${esc(o.rubro) || 'Por registrar'}<small>CDP ${esc(o.cdp) || 'pendiente'}</small>`) : ''}${tiene(o, 'anticipo') ? dato('Anticipo', `${esc(o.pctAnticipo) || '—'} % del contrato<small>Legalizar antes del ${fecha(o.legalizarAntes)}</small>`) : ''}${tiene(o, 'amortizacion') ? dato('Amortiza', `${esc(o.anticipo) || 'Por definir'}<small>${dinero(num(o.amortiza))}</small>`) : ''}${tiene(o, 'servicio') ? dato('Servicio', `Cuenta ${esc(o.cuentaServicio) || 'por registrar'}<small>Fecha límite ${fecha(o.fechaLimite)}</small>`) : ''}${tiene(o, 'factura') ? dato('Soporte', esc(o.soporte) || 'Sin adjuntos') : ''}</dl>`;
const datosInstruccion = o => { const a = cuentaNegocio(o.cuentaOrigen), b = cuentaProveedor(o); return a ? `<dl class="datos">${dato('Sale de', `${a.banco} ${a.num}<small>${a.tipo}</small>`)}${b ? dato('Llega a', `${b.banco} ${b.num}<small>${b.tipo}, cuenta validada</small>`) : ''}${cfgComplemento(o.tipo, 'medio') === 'No pide' ? '' : dato('Medio', MEDIOS[o.medio])}${dato('Fecha de pago', fecha(o.fecha))}${o.ref ? dato('Referencia', esc(o.ref)) : ''}${o.soporteComp ? dato('Soporte del pago', esc(o.soporteComp)) : ''}${o.notaTes ? dato('Nota para tesorería', esc(o.notaTes)) : ''}${o.pago ? dato('Confirmación', `${esc(o.pago.ref)}<small>Egreso ${o.pago.egreso}</small>`) : ''}</dl>` : ''; };
function formComplemento(d) {
  const n = NEGOCIOS[d.negocio], p = PROVEEDORES[d.proveedor], v = valor(d), s = d.cuentaOrigen ? disponible(d.cuentaOrigen, d.id) : 0;
  // Qué pide cada tipo: Configuración › Complemento por tipo
  const pide = (k, dibuja) => { const c = cfgComplemento(d.tipo, k); return c === 'No pide' ? '' : dibuja(c === 'Obligatorio' ? 1 : 0); };
  return resumenFactura(d) + `<fieldset class="panel"><legend>De dónde sale y a dónde llega</legend><div class="campos">
    ${campo('cuentaOrigen', 'Cuenta de origen', lista('cuentaOrigen', d.cuentaOrigen, n.cuentas.map(c => [c.id, `${c.banco} ${c.tipo} ${c.num}`])), { req: 1, ancho: 'medio', ayuda: d.cuentaOrigen ? `Disponible: ${dinero(s)}. ${s >= v ? 'Alcanza para este pago.' : 'No alcanza para este pago.'}` : '' })}
    ${pide('cuentaBen', req => campo('cuentaBen', 'Cuenta del proveedor', lista('cuentaBen', d.cuentaBen, p.cuentas.map(c => [c.id, `${c.banco} ${c.tipo} ${c.num}${c.estado === 'Validada' ? '' : ` (${c.estado.toLowerCase()})`}`, c.estado !== 'Validada'])), { req, ancho: 'medio', ayuda: `Titular: ${esc(p.nombre)}. Solo se usan cuentas validadas.` }))}
    ${pide('medio', req => campo('medio', 'Medio de pago', lista('medio', d.medio, Object.entries(MEDIOS)), { req, ancho: 'medio', ayuda: 'Se sugiere según los bancos.' }))}
    ${campo('fecha', 'Fecha de pago', entrada('fecha', d.fecha, 'date', `min="${HOY}"`), { req: 1, ancho: 'medio', ayuda: `Día hábil. Para hoy, antes de las ${hora(S.tiempos.cierreBanco)}` })}
    ${pide('ref', req => campo('ref', 'Referencia para el proveedor', entrada('ref', d.ref, 'text', 'maxlength="80"'), { req, ayuda: 'Aparece en el extracto del proveedor.' }))}
    ${pide('soporteComp', req => campo('soporteComp', 'Soporte del pago', a => `<input type="file" ${a} accept=".pdf" multiple data-soporte="soporteComp">`, { req, ancho: 'medio', ayuda: d.soporteComp ? `Adjunto: ${esc(d.soporteComp)}` : 'Sin archivos adjuntos.' }))}
    ${pide('notaTes', req => campo('notaTes', 'Nota para tesorería', a => `<textarea ${a} data-campo="notaTes" maxlength="300" rows="2">${esc(d.notaTes || '')}</textarea>`, { req }))}</div></fieldset>
  ${(() => { const k = firmasRequeridas(d), q = firmantes(k); return k ? `<section class="panel firmantes"><h2>Quiénes autorizan</h2><p class="texto-suave">${esc(tipoDe(d).nombre)} por ${dinero(v)}: ${plural(k, 'firma', 'firmas')}. ${k === 1 ? 'Recibe' : 'Reciben'} un aviso al enviar.</p><ul>${q.map(u => ({ u })).map(f => `<li><span class="usuario__cara" aria-hidden="true">${USUARIOS[f.u].ini}</span><span><strong>${nombre(f.u)}</strong><small>${USUARIOS[f.u].rol}</small></span></li>`).join('')}</ul></section>` : `<section class="panel firmantes"><h2>Sin autorización</h2><p class="texto-suave">${esc(tipoDe(d).nombre)} pasa directo a tesorería.</p></section>`; })()}`;
}
function formPago(d) {
  const no = d.resultado === 'no';
  return `<section class="panel"><h2>Instrucción autorizada</h2>${datosInstruccion(d)}${listaFirmas(d)}</section>
  <fieldset class="panel"><legend>Respuesta del banco</legend><div class="opciones" role="radiogroup" aria-label="Resultado">
    <label class="opcion"><input type="radio" id="res-si" name="resultado" value="si" ${no ? '' : 'checked'} data-resultado><span>${ico('check')}Pagado</span></label><label class="opcion"><input type="radio" id="res-no" name="resultado" value="no" ${no ? 'checked' : ''} data-resultado><span>${ico('x')}Rechazado por el banco</span></label></div>
    <div class="campos">${no ? campo('motivoBanco', 'Motivo', lista('motivoBanco', d.motivoBanco || '', MOTIVOS_BANCO.map(m => [m, m])), { req: 1, ayuda: 'La operación vuelve a quien completó la instrucción.' })
    : campo('refBanco', 'Referencia bancaria', entrada('refBanco', d.refBanco || '', 'text', 'maxlength="30"'), { req: 1, ancho: 'medio' }) + campo('fechaPago', 'Fecha efectiva', entrada('fechaPago', d.fechaPago ?? HOY, 'date', `max="${HOY}"`), { req: 1, ancho: 'medio' })}</div></fieldset>`;
}

function validar(d) {
  const e = {}, paso = pasoDe(d), n = NEGOCIOS[d.negocio], p = PROVEEDORES[d.proveedor];
  if (d.id && op(d.id) && debeJustificar(op(d.id)) && (d.justificacion || '').trim().length < 10) e.justificacion = 'Explique por qué se venció, con al menos 10 caracteres.';
  if (paso === 'registro') {
    if (!d.tipo) { e.tipo = 'Elija el tipo de operación.'; return e; }
    if (!d.negocio) e.negocio = 'Seleccione el fideicomiso.';
    if (!d.proveedor) e.proveedor = d.tipo === 'GIR' ? 'Seleccione el beneficiario.' : 'Seleccione el proveedor.';
    if (n?.exigeContrato && !tiene(d, 'contrato')) e.negocio = `${n.nombre} exige contrato: elija un tipo de operación con contrato.`;
    if (tiene(d, 'contrato') && !d.contrato.trim()) e.contrato = 'Escriba el contrato u orden de pago.';
    if (tiene(d, 'presupuesto')) { if (!d.rubro) e.rubro = 'Seleccione el rubro presupuestal.'; if (!/^CDP-\d{3,}$/i.test(d.cdp.trim())) e.cdp = 'Escriba la disponibilidad con el formato CDP-000.'; }
    if (tiene(d, 'anticipo')) { if (!(num(d.pctAnticipo) > 0 && num(d.pctAnticipo) <= 50)) e.pctAnticipo = 'El anticipo debe estar entre 1 % y 50 % del contrato.'; if (!d.legalizarAntes) e.legalizarAntes = 'Indique hasta cuándo se legaliza.'; else if (d.legalizarAntes <= HOY) e.legalizarAntes = 'La legalización debe ser posterior a hoy.'; }
    if (tiene(d, 'amortizacion')) { const a = ANTICIPOS.find(x => x.id === d.anticipo); if (!a) e.anticipo = 'Seleccione el anticipo que se legaliza.'; if (!(num(d.amortiza) > 0)) e.amortiza = 'Indique cuánto se amortiza.'; else if (a && num(d.amortiza) > a.saldo) e.amortiza = `El anticipo solo tiene ${dinero(a.saldo)} por legalizar.`; }
    if (tiene(d, 'servicio')) { if (!d.cuentaServicio.trim()) e.cuentaServicio = 'Escriba el número de cuenta del servicio.'; if (!d.fechaLimite) e.fechaLimite = 'Indique la fecha límite de pago.'; }
    if (!tiene(d, 'liquidacion')) {
      d.lineas.forEach((l, i) => { if (!l.cc) e[`l${i}-cc`] = 'Seleccione el centro de costo.'; if (!(num(l.base) > 0)) e[`l${i}-base`] = 'El valor debe ser mayor que cero.'; });
    }
    if (!tiene(d, 'factura')) return e;
    if (!d.tipoDoc) e.tipoDoc = 'Seleccione el tipo de documento.';
    if (!d.numero.trim()) e.numero = 'Escriba el número de la factura.';
    if (d.tipoDoc !== 'CC' && !/^[0-9a-f]{96}$/i.test(d.cufe)) e.cufe = 'El código debe tener 96 caracteres. Puede leerlo del XML.';
    if (!d.fEmision) e.fEmision = 'Indique la fecha de emisión.'; else if (d.fEmision > HOY) e.fEmision = 'La emisión no puede ser posterior a hoy.';
    if (!d.fRecepcion) e.fRecepcion = 'Indique la fecha de recepción.'; else if (d.fRecepcion < d.fEmision || d.fRecepcion > HOY) e.fRecepcion = 'La recepción debe estar entre la emisión y hoy.';
    if (!d.fVenc) e.fVenc = 'Indique el vencimiento.'; else if (d.fVenc < d.fEmision) e.fVenc = 'El vencimiento no puede ser anterior a la emisión.';
    if (!d.soporte) e.soporte = 'Adjunte el soporte de la factura.';
    if (tiene(d, 'liquidacion')) d.lineas.forEach((l, i) => {
      if (!l.concepto) e[`l${i}-concepto`] = `Seleccione el concepto ${i + 1}.`;
      if (!l.cc) e[`l${i}-cc`] = `Seleccione el centro de costo del concepto ${i + 1}.`;
      if (!(num(l.base) > 0)) e[`l${i}-base`] = `El valor base del concepto ${i + 1} debe ser mayor que cero.`;
    });
    const doble = S.ops.find(o => o.id !== d.id && o.etapa !== 'rechazada' && o.proveedor === d.proveedor && o.numero && o.tipoDoc === d.tipoDoc && o.numero === d.numero.trim() && o.prefijo === d.prefijo.trim().toUpperCase());
    if (doble) e.numero = `Esta factura ya existe como ${doble.id}.`;
  } else if (paso === 'complemento') {
    if (d.listas.resultado === 'posible') e.listas = 'Resuelva la posible coincidencia en listas cautelares.';
    if (!d.cuentaOrigen) e.cuentaOrigen = 'Seleccione la cuenta de origen.';
    else if (disponible(d.cuentaOrigen, d.id) < valor(d)) e.cuentaOrigen = `Saldo insuficiente: hay ${dinero(disponible(d.cuentaOrigen, d.id))} disponibles.`;
    const exige = k => cfgComplemento(d.tipo, k) === 'Obligatorio';
    if (exige('cuentaBen') && !d.cuentaBen) e.cuentaBen = 'Seleccione la cuenta del proveedor.';
    if (exige('medio') && !d.medio) e.medio = 'Seleccione el medio de pago.';
    if (!d.fecha) e.fecha = 'Indique la fecha de pago.'; else if (d.fecha < HOY) e.fecha = 'La fecha no puede ser anterior a hoy.';
    else if (!esHabil(d.fecha)) e.fecha = `No es día hábil. El siguiente es ${fecha(siguienteHabil(d.fecha))}.`;
    if (exige('ref') && !d.ref.trim()) e.ref = 'Escriba la referencia para el proveedor.';
    if (exige('soporteComp') && !d.soporteComp) e.soporteComp = 'Adjunte el soporte del pago.';
    if (exige('notaTes') && !d.notaTes?.trim()) e.notaTes = 'Escriba la nota para tesorería.';
  } else if (d.resultado === 'no') { if (!d.motivoBanco) e.motivoBanco = 'Seleccione el motivo del banco.'; }
  else {
    if (!d.refBanco?.trim()) e.refBanco = 'Escriba la referencia bancaria.';
    const f = d.fechaPago ?? HOY;
    if (!f) e.fechaPago = 'Indique la fecha efectiva.'; else if (f > HOY) e.fechaPago = 'La fecha efectiva no puede ser posterior a hoy.';
  }
  return e;
}
/** Lleva el borrador a la lista de operaciones y devuelve la operación real. */
function consolidar(d) {
  d.prefijo = d.prefijo.trim().toUpperCase(); d.numero = d.numero.trim();
  if (!d.id) { d.id = 'PAG-' + String(++S.seq).padStart(6, '0'); anotar(d, S.usuario, 'Creó la operación'); S.ops.push(d); return d; }
  // Solo los datos del formulario: el reloj pudo cambiar alertas o historial mientras tanto
  const real = op(d.id), { hist, correos, nivelPrevio, vista, recordada, listas, prorroga, justificada, justificacion, ...datos } = d;
  return Object.assign(real, datos);
}
function enviarFormulario() {
  const d = S.borrador, paso = pasoDe(d);
  S.errores = validar(d);
  if (Object.keys(S.errores).length) { pintarFormulario(); $('#resumen-errores').focus(); return; }
  const o = consolidar(d); S.sucio = false;
  if (d.justificacion?.trim() && debeJustificar(o)) { anotar(o, S.usuario, 'Justificó el retraso', d.justificacion.trim()); o.justificada = true; }
  if (paso === 'registro') enviarRegistro(o);
  else if (paso === 'complemento') enviarComplemento(o);
  else if (d.resultado === 'no') devolver(o, 'complemento', `El banco rechazó el pago: ${d.motivoBanco.toLowerCase()}.`);
  else pagar(o, d.refBanco.trim(), d.fechaPago ?? HOY);
  delete o.resultado; soltar();
  S.borrador = null; S.vista = 'bandeja'; pintarTodo(); entrar();
}
function guardarAlSalir() {
  const d = S.borrador;
  if (!d || !S.sucio || pasoDe(d) === 'pagar') return;
  S.sucio = false;
  if (!d.tipo || !d.negocio || !d.proveedor) return aviso('info', 'No se guardó la operación', 'Para guardar un borrador elija tipo de operación, fideicomiso y proveedor.');
  consolidar(d); aviso('exito', 'Avance guardado', 'Lo encuentra en Mis tareas.');
}
/** Datos que traería el XML de la factura. Lo usan el botón de ejemplo y la actividad en vivo. */
function completarFactura(d) {
  const p = PROVEEDORES[d.proveedor], l = d.lineas[0];
  Object.assign(d, { tipoDoc: d.proveedor === 'P3' ? 'DS' : 'FE', prefijo: 'FV', numero: String(5000 + Math.floor(Math.random() * 4999)), cufe: hexadecimal(96), fEmision: sumarDias(HOY, -3), fRecepcion: HOY, fVenc: sumarDias(HOY, p.plazo - 3), soporte: 'factura.xml, factura.pdf' });
  l.concepto ||= CONCEPTO_USUAL[d.proveedor]; l.base ||= 8400000; l.desc ||= 'Factura leída del XML'; l.ivaT = p.respIVA ? 19 : 0;
}
function leerXml() {
  const d = S.borrador, p = PROVEEDORES[d.proveedor];
  if (!p) { S.errores = { proveedor: 'Seleccione el proveedor antes de leer el XML.' }; pintarFormulario(); return $('#proveedor').focus(); }
  completarFactura(d);
  S.errores = {}; S.sucio = true; pintarFormulario(); aviso('exito', 'XML leído (simulado)', 'Revise el centro de costo y el contrato.');
}

/* ============================== 9. Diálogos ============================== */
const dlg = $('#dialogo'), dlgAlertas = $('#panel-alertas');
function cerrarDialogos() { [visor, dlg, dlgAlertas].forEach(d => d.open && d.close()); }
let origenFoco = "";
function mostrar(d, html) {
  const a = document.activeElement;
  if (!dlg.open && !dlgAlertas.open && a?.dataset.act) origenFoco = `[data-act="${a.dataset.act}"][data-id="${CSS.escape(a.dataset.id || "")}"]`;
  d.innerHTML = html;
  if (!d.open) d.showModal();
}
// Al cerrar, el foco vuelve al botón que abrió el diálogo aunque la vista se haya repintado
[dlg, dlgAlertas].forEach(d => d.addEventListener("close", () => {
  if (d === dlg && !dlg.open && S.usuario && S.vista !== "operacion") soltar();
  if (dlg.open || dlgAlertas.open || S.vista === "operacion" || (document.activeElement !== document.body && !d.contains(document.activeElement))) return;
  ((origenFoco && $$(origenFoco).find(e => e.checkVisibility() && e.tabIndex >= 0)) || $("#contenido")).focus({ preventScroll: true });
}));
const listaFirmas = o => `<ul class="firmas">${o.firmas.map(f => `<li class="${f.h ? 'firmada' : ''}">${ico(f.h ? 'check' : 'reloj')}<span><strong>${nombre(f.u)}</strong><small>${f.h ? `Autorizó a las ${hora(f.h)}` : 'Pendiente'}</small></span></li>`).join('')}</ul>`;
const cabezaDlg = (t, s, extra = '') => `<header class="dialogo__cabeza"><div><h2 id="dlg-titulo">${t}</h2><p>${s}</p></div>${extra}<button type="button" class="boton-icono" data-act="cerrar" aria-label="Cerrar">${ico('x')}</button></header>`;

const PESTANAS = { resumen: 'Resumen', valor: 'Liquidación', historial: 'Historial', correos: 'Avisos' };
function cuerpoPestana(o, pest) {
  const r = liquidar(o);
  return {
    resumen: () => `${bloquePresencia(o.id)}${o.motivo ? `<div class="mensaje mensaje--${o.etapa === 'rechazada' ? 'error' : 'devuelta'}">${ico(o.etapa === 'rechazada' ? 'x' : 'devolver')}<div><strong>${o.etapa === 'rechazada' ? 'Motivo del rechazo' : 'Corrección solicitada'}</strong><p>${esc(o.motivo)}</p></div></div>` : ''}${cinturon(o)}
      ${['autorizacion', 'pagar', 'pagada'].includes(o.etapa) && o.firmas.length ? `<h3>Firmas</h3>${listaFirmas(o)}` : ''}${bloqueComentarios(o)}${bloqueListas(o)}<h3>Factura</h3>${datosFactura(o)}${datosInstruccion(o) ? `<h3>Instrucción de pago</h3>${datosInstruccion(o)}` : ''}`,
    valor: () => `<dl class="datos datos--suma">${dato('Base', dinero(r.base))}${dato('IVA', dinero(r.iva))}${dato('Total factura', dinero(r.total))}${dato('Retención en la fuente', '− ' + dinero(r.rf))}${dato('Retención de IVA', '− ' + dinero(r.riva))}${dato('Retención de ICA', '− ' + dinero(r.rica))}${dato('Neto a pagar', `<strong>${dinero(r.neto)}</strong>`)}</dl>${r.notas.map(n => `<p class="texto-suave">${esc(n)}</p>`).join('')}${bloqueContable(o)}`,
    historial: () => `${o.dia ? `<p class="texto-suave linea-tiempo__dia">Movimientos del ${fecha(o.dia)}</p>` : ''}<ol class="linea-tiempo">${[...o.hist].reverse().map(h => `<li class="${h.u === 'sistema' ? 'auto' : ''}"><time>${hora(h.h)}</time><div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))}</small>${h.d ? `<p>${esc(h.d)}</p>` : ''}</div></li>`).join('')}</ol>`,
    correos: () => o.correos.length ? `<ul class="correos">${[...o.correos].reverse().map(c => `<li>${ico('correo')}<div><strong>${esc(c.asunto)}</strong><small>Para ${esc(c.para)} · ${hora(c.h)}</small></div></li>`).join('')}</ul>` : vacio('Sin avisos todavía', 'Aquí queda copia de cada aviso enviado.')
  }[pest]();
}
/** Botones del pie según lo que la persona puede hacer con la operación. */
function pieDetalle(o) {
  const mia = o.etapa === 'autorizacion' && firmaPendiente(o, S.usuario);
  const pie = mia ? boton('Rechazar', 'decidir', 'rechazar', 'peligro') + boton('Pedir corrección', 'decidir', 'devolver', 'suave', 'devolver') + boton('Autorizar', 'decidir', 'autorizar', 'primario', 'check')
    : o.asig === S.usuario && abierta(o) ? boton(ACCION[o.etapa], 'trabajar', o.id, 'primario', 'flecha')
    : esJefe() && o.etapa === 'autorizacion' ? boton('Enviar recordatorio', 'recordar', o.id, 'primario', 'campana')
    : esJefe() && o.asig && abierta(o) ? boton('Reasignar', 'reasignar', o.id, 'primario', 'repartir')
    : abierta(o) && o.asig && nivelPlazo(o) === 3 && USUARIOS[o.asig].grupo === USUARIOS[S.usuario].grupo && !impideTomar(o) ? boton('Tomar la tarea', 'tomar', o.id, 'primario', 'persona') : '';
  // El reporte y los comentarios van aparte de las decisiones: no cambian la etapa
  const comentar = abierta(o) && (esJefe() || o.asig === S.usuario || firmaPendiente(o, S.usuario) || o.quien.registro === S.usuario || o.quien.complemento === S.usuario);
  return boton('Generar reporte', 'reporte', o.id, 'suave dialogo__reporte', 'doc') + (comentar ? boton('Comentar o prorrogar', 'seguimiento', o.id, 'suave', 'comentario') : '') + (pie || boton('Cerrar', 'cerrar', '', 'suave'));
}
/** Cambia solo el contenido de la pestaña: ni la página de atrás ni el resto del diálogo se repintan. */
function cambiarPestana(k) {
  const panel = $('#tab-panel');
  dlg.dataset.pest = k;
  $$('[role="tab"]', dlg).forEach(t => { const activa = t.dataset.id === k; t.setAttribute('aria-selected', activa); t.tabIndex = activa ? 0 : -1; });
  panel.setAttribute('aria-labelledby', 'tab-' + k);
  panel.innerHTML = cuerpoPestana(op(dlg.dataset.op), k); panel.scrollTop = 0;
  $('#tab-' + k).focus();
}
function verOperacion(id) {
  const o = op(id), pest = 'resumen'; if (!o) return;
  limpiarRevision();
  if (dlgAlertas.open) dlgAlertas.close();
  ocupar(id);
  o.vista = true; S.alertas.forEach(a => { if (a.op === id && (esJefe() || a.para.includes(S.usuario))) a.leida = true; });
  const p = PROVEEDORES[o.proveedor], v = nivel(o);
  Object.assign(dlg.dataset, { op: id, pest, nivel: v.fin ? 'fin' : NIVELES[v.n].clave });
  mostrar(dlg, cabezaDlg(esc(p.nombre), `${o.id} · ${esc(o.lineas[0].desc)}`, `<p class="dialogo__valor">${dinero(valor(o))}</p>`) + `
    <div class="dialogo__estado">${chipEtapa(o)}${plazo(o, false)}${campoUrgencia(o, abierta(o) && (esJefe() || o.asig === S.usuario || firmaPendiente(o, S.usuario)))}${recorridoDe(id)}</div>
    <div class="pestanas" role="tablist" aria-label="Detalle de la operación">${Object.entries(PESTANAS).map(([k, t]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="tab-panel" aria-selected="${k === pest}" tabindex="${k === pest ? 0 : -1}" data-act="pestana" data-id="${k}">${t}${k === 'correos' ? ` (${o.correos.length})` : ''}</button>`).join('')}</div>
    <div class="dialogo__cuerpo" id="tab-panel" role="tabpanel" aria-labelledby="tab-${pest}" tabindex="0">${cuerpoPestana(o, pest)}</div>
    <footer class="dialogo__pie" id="dlg-pie">${pieDetalle(o)}</footer>`);
  if (S.vista === 'operacion') pintarMarco(); else pintarTodo();
}
function decidir(tipo) {
  const o = op(dlg.dataset.op), p = PROVEEDORES[o.proveedor];
  const t = { autorizar: [`Autorizar ${dinero(valor(o))} a ${esc(p.nombre)}`, 'Observación', 'Autorizar pago', 'primario'], devolver: ['Pedir corrección', 'Qué debe corregirse', 'Enviar solicitud', 'primario'], rechazar: ['Rechazar definitivamente', 'Motivo del rechazo', 'Rechazar operación', 'peligro-solido'] }[tipo];
  $('#dlg-pie').innerHTML = `<form class="decision" id="form-decision" data-tipo="${tipo}" novalidate><h3 tabindex="-1">${t[0]}</h3>
    ${tipo === 'rechazar' ? '<p>No podrá pagarse ni reabrirse. Para un error corregible, pida corrección.</p>' : ''}
    ${debeJustificar(o) ? `<div class="campo"><label for="dec-retraso">Por qué se venció</label><textarea id="dec-retraso" rows="2" maxlength="500" aria-required="true" aria-describedby="dec-retraso-e"></textarea><p class="campo__error" id="dec-retraso-e" hidden></p></div>` : ''}
    ${tipo === 'devolver' ? `<div class="opciones" role="radiogroup" aria-label="Devolver a">${[['complemento', 'Instrucción de pago'], ['registro', 'Registro de la factura']].map(([k, n], i) => `<label class="opcion"><input type="radio" name="paso" value="${k}" ${i ? '' : 'checked'}><span>${n} <small>${nombre(o.quien[k])}</small></span></label>`).join('')}</div>` : ''}
    <div class="campo"><label for="dec-texto">${t[1]}${tipo === 'autorizar' ? ' <span class="opcional">(opcional)</span>' : ''}</label><textarea id="dec-texto" rows="2" maxlength="500" ${tipo === 'autorizar' ? '' : 'aria-required="true"'}></textarea><p class="campo__error" id="dec-error" hidden></p></div>
    <div class="decision__botones">${boton('Volver', 'volver', tipo, 'suave')}<button type="submit" class="boton boton--${t[3]}">${t[2]}</button></div></form>`;
  (tipo === 'autorizar' ? $('#form-decision h3') : $('#dec-texto')).focus();
}
function confirmarDecision(f) {
  const o = op(dlg.dataset.op), tipo = f.dataset.tipo, txt = $('#dec-texto').value.trim();
  if (o.etapa !== 'autorizacion' || !firmaPendiente(o, S.usuario)) { cerrarDialogos(); return aviso('info', 'Esta operación ya fue decidida', 'La lista se actualizó.'); }
  if (tipo !== 'autorizar' && txt.length < 10) {
    const e = $('#dec-error'); e.hidden = false; e.textContent = 'Explique el motivo con al menos 10 caracteres.';
    $('#dec-texto').setAttribute('aria-invalid', 'true'); $('#dec-texto').setAttribute('aria-describedby', 'dec-error'); return $('#dec-texto').focus();
  }
  const retraso = $('#dec-retraso');
  if (retraso && retraso.value.trim().length < 10) {
    const e = $('#dec-retraso-e'); e.hidden = false; e.textContent = 'Explique por qué se venció, con al menos 10 caracteres.';
    retraso.setAttribute('aria-invalid', 'true'); return retraso.focus();
  }
  if (retraso) { anotar(o, S.usuario, 'Justificó el retraso', retraso.value.trim()); o.justificada = true; }
  const paso = new FormData(f).get('paso'); cerrarDialogos();
  if (tipo === 'autorizar') autorizar(o, txt); else if (tipo === 'devolver') devolver(o, paso, txt); else rechazar(o, txt);
  pintarTodo();
}
function dialogoReasignar(ops, de) {
  const grupo = USUARIOS[de].grupo, gente = Object.keys(USUARIOS).filter(u => USUARIOS[u].grupo === grupo && u !== de).sort((a, b) => tareas(a).length - tareas(b).length), varias = ops.length > 1;
  Object.assign(dlg.dataset, { op: '', nivel: '' });
  mostrar(dlg, cabezaDlg(varias ? `Repartir la carga de ${nombre(de)}` : 'Reasignar operación', varias ? `Tiene ${ops.length} operaciones abiertas` : `${ops[0].id}, hoy a cargo de ${nombre(de)}`) + `
  <form class="dialogo__form" id="form-reasignar" novalidate><div class="dialogo__cuerpo">
    <fieldset class="lista-elegir"><legend>${varias ? 'Qué operaciones pasan a otra persona' : 'Operación'}</legend>${ops.sort(porUrgencia).map((o, i) => `<label class="elegir"><input type="checkbox" name="op" value="${o.id}" ${!varias || i < Math.floor(ops.length / 2) ? 'checked' : ''}><span class="elegir__dato"><strong>${esc(PROVEEDORES[o.proveedor].nombre)}</strong><small>${o.id} · ${nombreEtapa(o.etapa)} · ${dinero(valor(o))}</small></span>${plazo(o, false)}</label>`).join('')}</fieldset>
    <fieldset class="lista-elegir"><legend>Quién las recibe</legend>${gente.map((u, i) => `<label class="elegir"><input type="radio" name="destino" value="${u}" ${i ? '' : 'checked'}><span class="elegir__dato"><strong>${nombre(u)}</strong><small>${plural(tareas(u).length, 'operación abierta', 'operaciones abiertas')}</small></span>${i ? '' : '<span class="etiqueta">Menor carga</span>'}</label>`).join('')}</fieldset>
    <p class="campo__error" id="rea-error" role="alert" hidden></p></div>
    <footer class="dialogo__pie">${boton('Cancelar', 'cerrar', '', 'suave')}<button type="submit" class="boton boton--primario">${ico('repartir')}Reasignar</button></footer></form>`);
}
function confirmarReasignar(f) {
  const d = new FormData(f), ids = d.getAll('op'), a = d.get('destino'), falla = t => { const e = $('#rea-error'); e.hidden = false; e.textContent = t; };
  if (!ids.length) return falla('Elija al menos una operación.');
  // Segregación: quien registró no completa la misma operación
  const choque = ids.map(op).find(o => cfgExige('registrar-complementar') && pasoDe(o) === 'complemento' && o.quien.registro === a);
  if (choque) return falla(`${nombre(a)} registró ${choque.id}, así que otra persona debe completarla. Quítela de la lista o elija a alguien más.`);
  cerrarDialogos(); reasignar(ids, a); pintarTodo();
}
function recordar(id) {
  const o = op(id), a = faltan(o).filter(u => u !== S.usuario).map(nombre).join(' y ');
  if (!a) return verOperacion(id);
  anotar(o, S.usuario, 'Envió recordatorio', `A ${a}`); escribir(o, a, `Recordatorio: ${id} espera su autorización`); o.vista = true;
  alertar(o, 2, 'Le recuerdan autorizar esta operación', faltan(o), `Recordatorio a ${a}`);
  cerrarDialogos(); aviso('exito', 'Recordatorio enviado', `${a} lo recibió en sus alertas.`); pintarTodo();
}
/**
 * Panel de alertas (22-dic-2026). Abre en «Nuevas»: lo que falta por atender. «Limpiar todas»
 * marca todas como leídas y deja el contador en cero, para cerrar lo urgente con la sensación
 * de terminado. Las leídas no se borran: siguen en «Leídas» para consultarlas.
 */
const ESTADOS_ALERTA = [['nuevas', 'Nuevas'], ['leidas', 'Leídas'], ['todas', 'Todas']];
function panelAlertas(estado = dlgAlertas.dataset.estado || 'nuevas', nivel = dlgAlertas.dataset.nivel || '') {
  const t = misAlertas(), nuevas = t.filter(a => !a.leida);
  const grupo = { nuevas, leidas: t.filter(a => a.leida), todas: t };
  const base = grupo[estado], l = base.filter(a => !nivel || a.n === +nivel), c = n => base.filter(a => a.n === n).length;
  Object.assign(dlgAlertas.dataset, { estado, nivel });
  const enCero = estado === 'nuevas' && !nuevas.length;
  const filas = l.map(a => { const o = a.op && (tareaModulo(a.op) || op(a.op)), k = NIVELES[a.n]; return `<li class="alerta alerta--${k.clave} ${a.leida ? 'leida' : ''}"><span class="alerta__icono pista" data-pista="${k.nombre}">${ico(k.icono)}<span class="solo-lector">${k.nombre}${a.leida ? '' : ', sin leer'}.</span></span>
      <div><p>${a.leida ? '' : '<span class="alerta__nueva">Nueva</span>'}${esc(a.msg)}</p>${o ? `<small>${esc(terceroDe(o))} · ${dinero(valor(o))}</small>` : ''}${a.correo ? `<small>${ico('campana')}${esc(a.correo)}</small>` : ''}</div>
      <div class="alerta__lado"><time>${fecha(HOY).slice(0, 5)} · ${hora(a.h)}</time><span class="alerta__botones">${a.leida ? '' : `<button type="button" class="boton-icono boton-icono--chico" title="Marcar como leída" data-act="leer-alerta" data-id="${a.id}" aria-label="Marcar como leída: ${esc(a.msg)}">${ico('check')}</button>`}${o ? boton('Ver', 'ver', o.id, 'suave boton--chico', '', `aria-label="Ver ${o.id}"`) : ''}</span></div></li>`; }).join('');
  const vacioAlertas = enCero
    ? `<div class="alertas-cero" role="status"><span class="alertas-cero__numero" aria-hidden="true">0</span><strong>Todo al día</strong><p>No tiene alertas nuevas. Las que ya leyó siguen en «Leídas».</p></div>`
    : vacio(estado === 'leidas' ? 'Aún no hay leídas' : 'Sin alertas', nivel ? 'No hay avisos de este nivel.' : 'Aquí aparecerán los avisos.');
  mostrar(dlgAlertas, `<header class="dialogo__cabeza"><div><h2 id="alertas-titulo">Alertas</h2><p>${nuevas.length ? plural(nuevas.length, 'nueva', 'nuevas') : 'Todo al día'}</p></div><button type="button" class="boton-icono" data-act="cerrar" aria-label="Cerrar alertas">${ico('x')}</button></header>
  <div class="selector selector--ancho" role="group" aria-label="Filtrar por estado">${ESTADOS_ALERTA.map(([k, n]) => `<button type="button" data-act="alertas-estado" data-id="${k}" aria-pressed="${estado === k}">${n} ${grupo[k].length}</button>`).join('')}</div>
  <div class="alertas-niveles" role="group" aria-label="Filtrar por nivel">${[['', 'Todos los niveles', base.length], ['3', 'Críticas', c(3)], ['2', 'Advertencias', c(2)], ['1', 'Informativas', c(1)]].map(([k, n, q]) => `<button type="button" class="chip" data-act="alertas-filtro" data-id="${k}" aria-pressed="${nivel === k}">${n} ${q}</button>`).join('')}</div>
  <div class="dialogo__cuerpo">${l.length ? `<ul class="alertas">${filas}</ul>` : vacioAlertas}
    <details class="reglas"><summary>Cuándo se genera cada alerta</summary><dl>${dato('Informativa', `${S.tiempos.informativa} min antes de vencer, y en cada asignación. Un tipo de operación puede tener su propio tiempo.`)}${dato('Advertencia', `${S.tiempos.advertencia} min antes de vencer. Lleva un recordatorio, que en autorización se repite cada ${S.tiempos.recordatorioCada} min.`)}${dato('Crítica', 'Al vencer el plazo de la etapa. Se avisa a jefatura para reasignar y queda en Vencidas del equipo.')}${dato('Cierre bancario', `Desde las ${hora(S.tiempos.cierreBanco - S.tiempos.avisoCierre)}, todo lo que se paga hoy sube a advertencia; a las ${hora(S.tiempos.cierreBanco)}, a crítica.`)}</dl></details></div>
  <footer class="dialogo__pie">${nuevas.length ? boton(`Limpiar todas (${nuevas.length})`, 'leer-todas', '', 'primario', 'check') : `<p class="alertas__listo">${ico('check')} Sin alertas pendientes</p>`}</footer>`);
}

/* ============================ 10. Tiempo real ============================
   En producción estos cambios llegarían del servidor. Aquí se simulan: cada
   20 s una persona del equipo avanza una operación que no es de quien mira. */
const LATIDO = 5000, EVENTO_CADA = 4, MAX_EVENTOS = 8;
function pintarVivo() {
  const v = S.vivo, el = $('#vivo'), seg = Math.floor((Date.now() - v.sinc) / 5000) * 5;
  el.classList.toggle('vivo--fuera', !v.conectado);
  const detalle = !v.conectado ? 'Reconectando. Puede haber cambios sin mostrar.' : v.hasta > Date.now() ? v.noticia : '';
  el.title = v.conectado ? `Actualizado ${seg ? `hace ${seg} s` : 'ahora'}` : '';
  const html = `<span class="vivo__punto" aria-hidden="true"></span><strong>${v.conectado ? 'En línea' : 'Sin conexión'}</strong>${detalle ? `<span class="vivo__detalle">${esc(detalle)}</span>` : ''}`;
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}
function conectar(si) {
  if (S.vivo.conectado === si) return;
  Object.assign(S.vivo, { conectado: si, sinc: Date.now(), hasta: 0 });
  $('[data-act="conexion"]').setAttribute('aria-pressed', !si);
  pintarVivo();
  if ($('#app').hidden) return;
  if (si) aviso('exito', 'Conexión restablecida', 'Las alertas vuelven a llegar en tiempo real.');
  else aviso('advertencia', 'Se perdió la conexión', 'Las alertas se actualizarán al reconectar.');
}
/** Otra persona termina su paso con datos válidos. Devuelve false si nadie tiene algo que avanzar. */
function actividadEnVivo() {
  const yo = S.usuario, verbo = { registro: 'registró', complemento: 'envió a autorización', pagar: 'confirmó el pago de' };
  // Solo toca lo que va en plazo, para que lo urgente siga disponible en la demostración
  const libres = S.ops.filter(o => verbo[o.etapa] && o.asig && o.asig !== yo && nivel(o).n < 2)
    .sort((a, b) => (a.etapa === S.vivo.ultima) - (b.etapa === S.vivo.ultima) || valor(a) - valor(b));
  for (const o of libres) {
    const d = clonar(o), n = NEGOCIOS[d.negocio], etapa = o.etapa, quien = o.asig;
    if (etapa === 'registro') {
      completarFactura(d); d.lineas.forEach(l => { l.cc ||= n.cc[0]; });
      if (n.exigeContrato) d.contrato ||= 'CTO-052';
    }
    if (etapa === 'complemento') {
      sugerirCuentas(d);
      d.cuentaOrigen ||= [...n.cuentas].sort((a, b) => disponible(b.id) - disponible(a.id))[0].id;
      if (cfgComplemento(d.tipo, 'soporteComp') === 'Obligatorio') d.soporteComp ||= 'soporte-pago.pdf';
      if (cfgComplemento(d.tipo, 'cuentaBen') !== 'No pide') d.cuentaBen ||= PROVEEDORES[d.proveedor].cuentas.find(c => c.estado === 'Validada')?.id || '';
      sugerirMedio(d);
    }
    if (etapa !== 'pagar' && Object.keys(validar(d)).length) continue;
    S.usuario = quien; S.vivo.callado = true;
    try {
      consolidar(d);
      if (etapa === 'registro') enviarRegistro(o); else if (etapa === 'complemento') enviarComplemento(o); else pagar(o, 'BCO' + (40220000 + S.egresos), HOY);
    } finally { S.usuario = yo; S.vivo.callado = false; }
    Object.assign(S.vivo, { ultima: etapa, recien: o.id, eventos: S.vivo.eventos + 1, sinc: Date.now(), noticia: `${nombre(quien)} ${verbo[etapa]} ${o.id}`, hasta: Date.now() + 9000 });
    if (S.vista === 'operacion') pintarMarco(); else pintarTodo();
    S.vivo.recien = '';
    if (tareas(yo).includes(o)) aviso('info', 'Le asignaron una operación', `${PROVEEDORES[o.proveedor].nombre}, ${dinero(valor(o))}.`, o.id);
    return true;
  }
  return false;
}
let latidos = 0;
setInterval(() => {
  if (!S.usuario || $('#app').hidden) return;
  const a = document.activeElement, escribe = S.vista !== 'operacion' && $('#contenido').contains(a) && a.matches('input, select');
  if (S.vivo.conectado) {
    latidos++;
    if (latidos % 3 === 0) S.vivo.sinc = Date.now();
    // Nunca se repinta mientras la persona escribe, filtra o lee un diálogo
    if (latidos % EVENTO_CADA === 0 && S.vivo.eventos < MAX_EVENTOS && S.ahora < S.tiempos.cierreBanco && !escribe && !dlg.open && !dlgAlertas.open && !visor.open) actividadEnVivo();
  }
  pintarVivo();
}, LATIDO);
addEventListener('online', () => conectar(true));
addEventListener('offline', () => conectar(false));

/* ============================== 11. Eventos ============================== */
function avanzar(m) {
  S.ahora += m; evaluar();
  if (S.vista === 'operacion') pintarMarco(); else pintarTodo();
}
/** Las tarjetas y listas del tablero cuentan lo de hoy, así que su filtro también se limita a hoy. */
function filtrar(k, v) { const quita = S.filtros[k] === v; S.filtros[k] = quita ? '' : v; S.filtros.dia = quita ? '' : 'hoy'; pintarTodo(); }
function irAPagina(n) {
  S.pag.n = +n; $('#resultados').innerHTML = tablaOps();
  $('#t-tabla').scrollIntoView({ block: 'start' }); $('#t-tabla').focus({ preventScroll: true });
  $('#voz-suave').textContent = `Página ${S.pag.n}`;
}
/** Menú lateral: angosto por defecto, se despliega desde el logo y puede quedar fijo. */
function desplegarMenu(si) {
  const abierto = si || S.menuFijo;
  $('.riel').classList.toggle('abierto', abierto); $('#app').classList.toggle('menu-fijo', S.menuFijo);
  $('#riel-marca').setAttribute('aria-expanded', abierto);
  $('#riel-marca').setAttribute('aria-label', S.menuFijo ? 'Contraer menú' : 'Dejar el menú desplegado');
}
function iniciar(u) {
  S.usuario = u; S.vista = vistaInicial(); S.avisoCierre = false; S.menuUsuario = false;
  try { S.sinAsistente = localStorage.getItem('orion-asistente') === 'no'; } catch { /* sin almacenamiento */ }
  $('#orion').hidden = !!S.sinAsistente;
  sembrar(); $('#acceso').hidden = true; $('#app').hidden = false; pintarTodo(); entrar();
}
const ACCIONES = {
  ...ACCIONES_GERENCIA, ...ACCIONES_CONFIGURACION, ...ACCIONES_ESPECIALES, ...ACCIONES_REPORTE, ...ACCIONES_LISTAS, ...ACCIONES_TIPOLOGIAS, ...ACCIONES_SEGUIMIENTO, ...ACCIONES_REGISTROS, ...ACCIONES_BANDEJA, ...ACCIONES_MODULOS,
  'menu-usuario': () => menuUsuario(!S.menuUsuario),
  ir, ver: id => tareaModulo(id) ? verTarea(id) : verOperacion(id), trabajar, nueva, recordar, decidir, xml: leerXml, pestana: cambiarPestana,
  volver: tipo => { $('#dlg-pie').innerHTML = pieDetalle(op(dlg.dataset.op)); $(`#dlg-pie [data-id="${tipo}"]`)?.focus(); },
  pagina: irAPagina, avanzar: m => avanzar(+m), conexion: () => conectar(!S.vivo.conectado), reiniciar: () => { const u = S.usuario; S.borrador = null; $('#avisos').innerHTML = ''; iniciar(u); aviso('info', 'Demo reiniciada', 'Volvieron los datos iniciales.'); },
  salir: () => { S.menuUsuario = false; S.borrador = null; $('#app').hidden = true; $('#acceso').hidden = false; $('#avisos').innerHTML = ''; document.title = 'ORION · Pago a proveedores'; $('#acc-usuario').focus(); },
  cerrar: cerrarDialogos, 'cerrar-aviso': (_, b) => b.closest('.aviso').remove(),
  alertas: () => panelAlertas('nuevas', ''),
  'alertas-estado': e => { panelAlertas(e, ''); $(`[data-act="alertas-estado"][data-id="${e}"]`).focus(); },
  'alertas-filtro': f => { panelAlertas(undefined, f); $(`[data-act="alertas-filtro"][data-id="${f}"]`).focus(); },
  'leer-alerta': id => {
    const a = misAlertas().find(x => x.id === +id); if (a) a.leida = true;
    panelAlertas(); pintarMarco();
    ($('[data-act="leer-alerta"]') || $('[data-act="alertas-estado"][aria-pressed="true"]')).focus();
  },
  // Limpiar todas: el contador queda en cero y el panel lo celebra con «Todo al día»
  'leer-todas': () => {
    const nuevas = misAlertas().filter(a => !a.leida); nuevas.forEach(a => a.leida = true);
    panelAlertas('nuevas', ''); pintarMarco();
    aviso('exito', 'Alertas en cero', `Marcó ${plural(nuevas.length, 'alerta', 'alertas')} como leídas. Siguen en «Leídas».`);
    $('[data-act="alertas-estado"][data-id="leidas"]').focus();
  },
  'filtrar-etapa': e => filtrar('etapa', e), 'filtrar-persona': u => filtrar('asig', u), 'filtrar-corte': k => filtrar(S.corte, k),
  corte: k => { S.filtros.negocio = S.filtros.tipo = S.filtros.dia = ''; S.corte = k; pintarTodo(); },
  limpiar: () => { Object.assign(S.filtros, FILTROS_VACIOS); pintarTodo(); $('#f-q').focus(); },
  'ver-alertadas': () => { Object.assign(S.filtros, FILTROS_VACIOS, { nivel: '2+' }); pintarTodo(); $('#t-tabla').scrollIntoView({ block: 'start' }); $('#f-q').focus({ preventScroll: true }); },
  reasignar: id => dialogoReasignar([op(id)], op(id).asig), repartir: u => dialogoReasignar(tareas(u), u),
  guardar: () => ir('bandeja'), 'agregar-linea': () => { S.borrador.lineas.push({ concepto: '', desc: '', cc: '', base: '', ivaT: 19 }); S.sucio = true; pintarFormulario(); $(`#l${S.borrador.lineas.length - 1}-concepto`).focus(); },
  'quitar-linea': i => { S.borrador.lineas.splice(+i, 1); S.errores = {}; S.sucio = true; pintarFormulario(); $('[data-act="agregar-linea"]').focus(); },
  tema: () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; marcarPreferencias(); },
  animacion: () => { document.body.dataset.mov = document.body.dataset.mov === 'no' ? 'si' : 'no'; marcarPreferencias(); },
  idioma: () => { cambiarIdioma(idioma() === 'en' ? 'es' : 'en'); marcarPreferencias(); },
  asistente: () => { S.sinAsistente = !S.sinAsistente; $('#orion').hidden = S.sinAsistente; try { localStorage.setItem('orion-asistente', S.sinAsistente ? 'no' : 'si'); } catch { /* sin almacenamiento */ } marcarPreferencias(); }
};
function marcarPreferencias() {
  $('[data-act="tema"]')?.setAttribute('aria-checked', document.documentElement.dataset.theme === 'dark');
  $('[data-act="animacion"]')?.setAttribute('aria-checked', document.body.dataset.mov === 'no');
  $('[data-act="idioma"]')?.setAttribute('aria-checked', idioma() === 'en');
  $('[data-act="asistente"]')?.setAttribute('aria-checked', !S.sinAsistente);
}
document.addEventListener('pointerdown', e => { if (S.menuUsuario && !e.target.closest('#barra-usuario')) menuUsuario(false); });
document.addEventListener('keydown', e => {
  if (!S.menuUsuario || !e.target.closest?.('#barra-usuario')) return;
  const l = $$('#menu-usuario button'), i = l.indexOf(e.target);
  if (e.key === 'Escape') menuUsuario(false, true);
  else if (e.key === 'Tab') menuUsuario(false);
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus(); }
});
document.addEventListener('click', e => {
  if (e.target === dlg || e.target === dlgAlertas) return cerrarDialogos(); // clic en el fondo
  const enlaceError = e.target.closest('#resumen-errores a');
  if (enlaceError) { e.preventDefault(); return $(enlaceError.getAttribute('href')).focus(); }
  const b = e.target.closest('[data-act]'); if (b) ACCIONES[b.dataset.act]?.(b.dataset.id, b);
});
document.addEventListener('submit', e => {
  if (e.target.id === 'form-acceso') return; // lo atiende acceso.js
  e.preventDefault();
  ({ 'form-op': enviarFormulario, 'form-decision': () => confirmarDecision(e.target), 'form-reasignar': () => confirmarReasignar(e.target), 'form-tiempos': () => guardarTiempos(e.target), 'form-listas': () => resolverListas(e.target), 'form-tipologias': () => guardarTipologias(e.target), 'form-seguimiento': () => confirmarSeguimiento(e.target), 'form-masivo': () => confirmarCierre(), 'form-tarea': () => resolverTarea(e.target.dataset.id, 'aprobar'), ...FORMULARIOS_REGISTROS, ...FORMULARIOS_ESPECIALES })[e.target.id]?.();
});
document.addEventListener('input', e => {
  const t = e.target, d = S.borrador;
  if (entradaConfiguracion(t) || entradaModulos(t) || entradaTipologias(t)) return;
  if (t.dataset.urgencia) return cambiarUrgencia(t.dataset.urgencia, t.value);
  if (t.dataset.listas) { revision[t.dataset.listas] = t.value; if (t.type === 'radio') { revision.error = ''; pintarListas(); } return; }
  if (t.dataset.elegir) { elegir([t.dataset.elegir], t.checked); return pintarTodo(); }
  if ('elegirTodas' in t.dataset) { elegir(cerrablesDe(visiblesBandeja()), t.checked); return pintarTodo(); }
  if ('elegirGrupo' in t.dataset) { elegir(cerrablesDe(visiblesBandeja().filter(o => CLAVE_GRUPO[S.band.agrupar](o)[0] === t.dataset.elegirGrupo)), t.checked); return pintarTodo(); }
  if ('bandOrden' in t.dataset) { if (ORDEN_ATAJOS[t.value]) { const [col, dir] = ORDEN_ATAJOS[t.value]; S.ordenCol.bandeja = { col, dir }; } return pintarTodo(); }
  if (t.dataset.band === 'q') { S.band.q = t.value; return pintar($('#cola'), colaTareas()); }
  if (t.dataset.band) { S.band[t.dataset.band] = t.value; return pintarTodo(); }
  if (t.dataset.seguimiento) return pintarSeguimiento(t.value);
  if (t.dataset.filtro === 'q') { S.filtros.q = t.value; pintar($('#resultados'), tablaOps()); }
  else if (t.dataset.filtro) { S.filtros[t.dataset.filtro] = t.value; pintarTodo(); }
  else if ('orden' in t.dataset) elegirAtajoOrden(t.value);
  else if ('porpagina' in t.dataset) { Object.assign(S.pag, { por: +t.value, n: 1 }); pintar($('#resultados'), tablaOps()); }
  else if ('mes' in t.dataset) { S.gerencia.mes = t.value; pintarTodo(); }
  else if (t.closest('#form-tiempos')) leerTiempos(t.form);
  else if (t.dataset.hist) { S.hist[t.dataset.hist] = t.value; pintar($('#movimientos'), filasHistorico()); }
  else if (t.id === 'demo-usuario') { if (S.vista === 'operacion') guardarAlSalir(); soltar(); S.usuario = t.value; S.borrador = null; S.band = { ...BANDEJA_VACIA }; S.mt = { modulo: '', filtros: false }; S.vista = vistaInicial(); Object.assign(S.filtros, FILTROS_VACIOS); pintarTodo(); window.scrollTo(0, 0); }
  if (!d || S.vista !== 'operacion') return;
  if ('resultado' in t.dataset) { d.resultado = t.value; S.errores = {}; return pintarFormulario(); }
  if ('soporte' in t.dataset) { d[t.dataset.soporte || 'soporte'] = [...t.files].map(f => f.name).join(', '); S.sucio = true; return pintarFormulario(); }
  const k = t.dataset.campo; if (!k) return;
  S.sucio = true;
  const m = k.match(/^(\d+)\.(\w+)$/);
  if (m) d.lineas[+m[1]][m[2]] = t.value; else d[k] = t.value;
  delete S.errores[t.id]; delete S.errores[k];
  if (k === 'negocio') d.lineas.forEach(l => { if (!NEGOCIOS[d.negocio]?.cc.includes(l.cc)) l.cc = ''; });
  if (k === 'negocio' || k === 'proveedor') d.cuentaOrigen = d.cuentaBen = '';
  if (k === 'tipo' && !tiene(d, 'liquidacion')) d.lineas = [d.lineas[0]];
  if ((k === 'proveedor' || k === 'fEmision') && PROVEEDORES[d.proveedor] && d.fEmision) { d.fVenc = sumarDias(d.fEmision, PROVEEDORES[d.proveedor].plazo); if ($('#fVenc')) $('#fVenc').value = d.fVenc; }
  if (k === 'cuentaOrigen' || k === 'cuentaBen') sugerirMedio(d);
  if ('repinta' in t.dataset) pintarFormulario(); else if ($('#liquidacion')) $('#liquidacion').innerHTML = resumenLiquidacion(d);
});
/* Ayuda breve: la muestran el cursor, el teclado y el toque sobre lo que tenga data-ayuda */
const ayuda = $('#ayuda');
function mostrarAyuda(e) {
  const de = e.target.closest?.('[data-ayuda]');
  if (!de || de.closest('.hoja-reporte')) { ayuda.hidden = true; return; }
  ayuda.textContent = de.dataset.ayuda; ayuda.hidden = false;
  const r = de.getBoundingClientRect(), a = ayuda.getBoundingClientRect(), arriba = r.top - a.height - 8;
  ayuda.style.left = `${Math.max(8, Math.min(innerWidth - a.width - 8, r.left + r.width / 2 - a.width / 2))}px`;
  ayuda.style.top = `${arriba < 70 ? r.bottom + 8 : arriba}px`;
}
['pointerover', 'focusin', 'click'].forEach(t => document.addEventListener(t, mostrarAyuda));
addEventListener('scroll', () => { ayuda.hidden = true; }, { passive: true });
$('#riel-marca').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') desplegarMenu(true); });
$('.riel').addEventListener('pointerleave', () => desplegarMenu(false));
$('#riel-marca').addEventListener('click', () => { S.menuFijo = !S.menuFijo; desplegarMenu(S.menuFijo); });
// Pestañas con flechas, como recomienda el patrón ARIA
document.addEventListener('keydown', e => {
  if (e.target.getAttribute?.('role') !== 'tab') return;
  const l = $$('[role="tab"]', e.target.closest('[role="tablist"]') || dlg), i = l.indexOf(e.target), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key];
  if (n !== undefined) { e.preventDefault(); l[(n + l.length) % l.length].click(); }
});
// Un minuto real es un minuto simulado
setInterval(() => { if (S.usuario && !$('#app').hidden) avanzar(1); }, 60000);
// Acceso directo para presentaciones: index.html?perfil=emoreno
const directo = new URLSearchParams(location.search).get('perfil');
if (USUARIOS[directo]) iniciar(directo);
