/**
 * Servidor simulado, en memoria. Reemplace `services/pagosApi.ts` por llamadas HTTP
 * y esta carpeta deja de usarse; la interfaz no cambia.
 */
import { dinero, duracion, esHabil, fecha, hora, plural, sumarDias } from '@/domain/formato';
import {
  CFG_MOVIMIENTOS,
  cfgComplemento,
  cfgExige,
  cfgPermisosDe,
  cfgUmbrales,
} from '@/domain/configuracion/logica';
import {
  genteDe,
  impideTomar,
  modAbiertaPor,
  modEtapas,
  modFilas,
  scSaldos,
  type FiltrosSaldos,
  modNombreUrgencia,
  modPlazo,
  modPresencia,
  modReasignar,
  modRelevos,
  modResolver,
  modResultado,
  modSembrar,
  modVencidas,
  type ContextoTareas,
  type Resolucion,
  type TareaModulo,
} from '@/domain/modulos';
import { RESULTADO_LISTAS, SIN_CONSULTAR } from '@/domain/listas';
import { ETAPAS, HORA_INICIO, HOY, TIEMPOS_INICIALES } from '@/domain/parametros';
import {
  firmantes,
  firmasRequeridas,
  fijarTipologias,
  textoFirmas,
  tipoDe,
  tipologias,
  TIPOLOGIAS_INICIALES,
} from '@/domain/tipologias';
import {
  calcularPlazo,
  cierreDe,
  debeJustificar,
  esTareaDe,
  estaAbierta,
  firmaPendiente,
  firmasFaltantes,
  liquidar,
  nivelSla,
  ordenarPor,
  pasoDe,
  plazoDe,
  sugerirInstruccion,
  sugerirMedio,
  validar,
  type Errores,
} from '@/domain/reglas';
import type {
  Cierre,
  Alerta,
  Aviso,
  Borrador,
  Catalogos,
  ConsultaOperaciones,
  Decision,
  Etapa,
  Grupo,
  Historico,
  MovimientoHistorico,
  Jornada,
  Linea,
  Operacion,
  OperacionVista,
  PaginaOperaciones,
  PasoCorregible,
  Permiso,
  Presencia,
  Resultado,
  Sincronizacion,
  Tiempos,
  Tipologia,
  Urgencia,
  UsuarioId,
} from '@/types/pagos';
import {
  COINCIDENCIAS,
  CONCEPTO_USUAL,
  NEGOCIOS,
  PROVEEDORES,
  SEMILLAS,
  USUARIOS,
} from './semillas';

/** Datos internos del servidor que la interfaz no necesita. */
interface Registro extends Operacion {
  nivelPrevio: number;
  recordada: number;
}
type AlertaInterna = Omit<Alerta, 'proveedorNombre' | 'valor'>;

/** Error con mensajes por campo; el formulario los muestra donde corresponde. */
export class ErrorValidacion extends Error {
  constructor(readonly errores: Errores) {
    super('Hay datos por corregir.');
    this.name = 'ErrorValidacion';
  }
}

const MAX_EVENTOS = 8;
const PAUSA_ENTRE_EVENTOS = 15_000;

let catalogos: Catalogos;
let ops: Registro[];
let archivo: Registro[];
let tareas: TareaModulo[];
let presencia: Presencia;
let alertas: AlertaInterna[];
let avisos: Aviso[];
let ahora: number;
let secuencia: number;
let egresos: number;
let avisoCierre: boolean;
let tiempos: Tiempos;
let idAlerta = 0;
let eventos: number;
let ultimoEvento: number;
let ultimoTic: number;
let ultimaEtapa: Etapa | '';

/* ------------------------------ Utilidades ------------------------------ */
const nombre = (u: UsuarioId | null) =>
  u === 'sistema' ? 'ORION (automático)' : u ? catalogos.usuarios[u].nombre : 'Sin asignar';
const nombres = (l: UsuarioId[]) => l.map(nombre).join(' y ');
const proveedorDe = (o: Operacion) => catalogos.proveedores[o.proveedor];
const valorDe = (o: Operacion) => liquidar(o, proveedorDe(o)).neto;
const vencidaSinExplicar = (o: Registro) => debeJustificar(aVista(o));
/** Quien atiende la etapa deja el motivo del retraso; la operación sigue su curso. */
function justificar(o: Registro, yo: UsuarioId, texto?: string) {
  if (!texto?.trim() || !vencidaSinExplicar(o)) return;
  anotar(o, yo, 'Justificó el retraso', texto.trim());
  o.justificada = true;
}
const tareasDe = (u: UsuarioId) => ops.filter((o) => esTareaDe(o, u));
/** Los define Configuración › Permisos por rol. */
const puede = (u: UsuarioId, p: Permiso) => cfgPermisosDe(catalogos.usuarios[u].grupo).includes(p);
const esJefe = (u: UsuarioId) => puede(u, 'supervisar');
/** Lo que las reglas de los otros módulos necesitan saber del equipo. */
const contextoTareas = (): ContextoTareas => ({
  gente: genteDe(catalogos.usuarios),
  carga: (u) => tareasDe(u).length + tareas.filter((t) => t.asig === u && !t.cerrada).length,
  nombre,
});
const hexadecimal = (n: number) =>
  Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
const anotar = (o: Registro, u: UsuarioId, a: string, d = '', h = ahora) =>
  o.hist.push({ h, u, a, d });
const escribir = (o: Registro, para: string, asunto: string, h = ahora) =>
  o.correos.push({ h, para, asunto });
const alertar = (
  o: { id: string } | null,
  nivel: Alerta['nivel'],
  msg: string,
  para: (UsuarioId | null)[],
  correo: string,
  h = ahora,
) =>
  alertas.unshift({
    id: ++idAlerta,
    op: o?.id ?? null,
    nivel,
    msg,
    para: para.filter((u): u is string => !!u),
    correo,
    h,
    leida: false,
  });
const avisar = (tipo: Aviso['tipo'], titulo: string, msg: string, op?: string) =>
  avisos.push({ tipo, titulo, msg, op });

function responsableDe(o: Operacion) {
  if (o.etapa === 'autorizacion') {
    const faltan = firmasFaltantes(o);
    return `${faltan.length > 1 ? 'Faltan' : 'Falta'} ${nombres(faltan)}`;
  }
  if (o.etapa === 'rechazada') return 'Cerrada';
  return nombre(o.asig);
}
/** La persona del grupo con menos operaciones abiertas. */
function menosCarga(grupo: Grupo, excluir?: UsuarioId | null) {
  return Object.keys(catalogos.usuarios)
    .filter((u) => catalogos.usuarios[u].grupo === grupo && u !== excluir)
    .sort((a, b) => tareasDe(a).length - tareasDe(b).length)[0];
}
function buscar(id: string) {
  const o = ops.find((x) => x.id === id) ?? archivo.find((x) => x.id === id);
  if (!o) throw new Error(`No existe la operación ${id}.`);
  return o;
}
function aVista(o: Registro): OperacionVista {
  const { nivelPrevio: _n, recordada: _r, ...publica } = structuredClone(o);
  const proveedor = proveedorDe(o);
  const negocio = catalogos.negocios[o.negocio];
  return {
    ...publica,
    valor: valorDe(o),
    plazo: calcularPlazo(o, ahora, tiempos),
    responsable: responsableDe(o),
    proveedorNombre: proveedor.nombre,
    proveedorTipo: proveedor.tipo,
    negocioNombre: negocio.nombre,
    listaParaEnviar: listaParaEnviar(o),
  };
}
/** Sus datos ya pasan la validación del paso: puede enviarse en un cierre en bloque. */
function listaParaEnviar(o: Registro) {
  if (!['registro', 'complemento', 'devuelta'].includes(o.etapa)) return false;
  const errores = validar(o, catalogos, obtenerSaldos(o.id));
  return !Object.keys(errores).some((k) => k !== 'justificacion');
}
/** Ejecuta una acción y entrega los avisos que produjo. */
function conAvisos(accion: () => void): Resultado {
  avisos = [];
  accion();
  return { avisos };
}

/* ------------------------------ Datos iniciales ------------------------------ */
export function reiniciar(): Resultado {
  catalogos = structuredClone({ usuarios: USUARIOS, negocios: NEGOCIOS, proveedores: PROVEEDORES });
  ops = [];
  alertas = [];
  avisos = [];
  ahora = HORA_INICIO;
  tareas = modSembrar(HORA_INICIO);
  presencia = modPresencia(HORA_INICIO);
  secuencia = 130;
  egresos = 2210;
  avisoCierre = false;
  tiempos = structuredClone(TIEMPOS_INICIALES);
  fijarTipologias(TIPOLOGIAS_INICIALES);
  eventos = 0;
  ultimaEtapa = '';
  ultimoEvento = ultimoTic = Date.now();
  SEMILLAS.forEach(sembrar);
  sembrarArchivo();
  evaluar();
  return {
    avisos: [{ tipo: 'info', titulo: 'Demo reiniciada', msg: 'Volvieron los datos iniciales.' }],
  };
}

function sembrar(
  [negocio, proveedor, desc, base, etapa, asig, min, x]: (typeof SEMILLAS)[number],
  i: number,
) {
  const p = PROVEEDORES[proveedor];
  const n = NEGOCIOS[negocio];
  const listo = etapa !== 'registro';
  const conInstruccion =
    ['autorizacion', 'pagar', 'pagada', 'rechazada'].includes(etapa) || !!x.paso || !!x.precargada;
  const ini = ahora - min;
  const emision = sumarDias(HOY, -4);
  const o: Registro = {
    id: `PAG-${String(++secuencia).padStart(6, '0')}`,
    tipo: x.tipo ?? (n.exigeContrato ? 'PCO' : 'PSC'),
    negocio,
    proveedor,
    etapa,
    asig,
    ini,
    paso: x.paso ?? null,
    tipoDoc: proveedor === 'P3' ? 'DS' : 'FE',
    prefijo: listo ? 'FV' : '',
    numero: listo ? String(3300 + i * 17) : '',
    cufe: listo ? hexadecimal(96) : '',
    fEmision: listo ? emision : '',
    fRecepcion: HOY,
    fVenc: listo ? sumarDias(emision, p.plazo) : '',
    moneda: 'COP',
    contrato: x.contrato ?? (listo && n.exigeContrato ? `CTO-0${41 + i}` : ''),
    rubro: '',
    cdp: '',
    pctAnticipo: x.pctAnticipo ?? '',
    legalizarAntes: x.legalizarAntes ?? '',
    anticipo: '',
    amortiza: null,
    cuentaServicio: '',
    fechaLimite: '',
    lineas: [
      {
        concepto: CONCEPTO_USUAL[proveedor],
        desc,
        // Si la descripción nombra una obra, va a su centro de costo
        cc: listo
          ? (n.centrosCosto.find((c) => desc.endsWith(c.slice(9))) ?? n.centrosCosto.at(-1) ?? '')
          : '',
        base,
        ivaT: p.responsableIva ? 19 : 0,
      },
    ],
    soporte: listo ? 'factura.pdf, factura.xml' : '',
    obs: '',
    cuentaOrigen: conInstruccion ? n.cuentas[0].id : '',
    cuentaBen: conInstruccion ? p.cuentas[0].id : '',
    medio: 'ACH',
    fecha: conInstruccion ? HOY : '',
    ref: conInstruccion ? `Pago ${desc}` : '',
    soporteComp: '',
    notaTes: '',
    urgencia: x.urgencia ?? 'medio',
    firmas: [],
    motivo: x.motivo ?? '',
    pago: null,
    listas: structuredClone(SIN_CONSULTAR),
    quien: {
      registro: x.reg ?? null,
      complemento: x.com ?? (x.paso === 'complemento' ? asig : null),
    },
    prorroga: 0,
    justificada: false,
    vista: false,
    hist: [],
    correos: [],
    nivelPrevio: 0,
    recordada: 0,
  };
  o.firmas = firmantes(firmasRequeridas(o, valorDe(o))).map((u) => ({ u, h: null }));
  // Historial coherente con la etapa en la que está cada operación
  const t0 = ini - (listo ? (conInstruccion ? 64 : 26) : 0);
  anotar(o, 'sistema', 'Solicitud recibida', 'Factura enviada por el proveedor', t0);
  if (listo && x.reg) {
    anotar(o, x.reg, 'Registró la factura', '', t0 + 26);
    anotar(o, 'sistema', 'Validó la solicitud', 'Datos completos', t0 + 26);
    consultarProveedor(o, t0 + 26);
  }
  const complemento = x.com ?? asig;
  if (x.precargada)
    anotar(
      o,
      'sistema',
      'Precargó la instrucción de pago',
      'Desde el portal de proveedores. Falta revisarla y enviarla',
      t0 + 52,
    );
  else if (conInstruccion && complemento)
    anotar(o, complemento, 'Completó la instrucción de pago', 'Enviada a autorización', t0 + 52);
  if (x.motivo && x.por)
    anotar(o, x.por, etapa === 'rechazada' ? 'Rechazó' : 'Pidió corrección', x.motivo, ini);
  if (etapa === 'autorizacion') {
    o.firmas
      .filter((f) => x.firmas?.includes(f.u))
      .forEach((f) => {
        f.h = ini + 22;
        anotar(o, f.u, 'Autorizó', `Firma 1 de ${o.firmas.length}`, f.h);
      });
  }
  if (etapa === 'pagar' || etapa === 'pagada') {
    o.firmas.forEach((f, k) => {
      f.h = ini - 8 + k * 8;
      anotar(o, f.u, 'Autorizó', `Firma ${k + 1} de ${o.firmas.length}`, f.h);
    });
  }
  if (etapa === 'pagada' && asig) {
    o.pago = {
      ref: `BCO${40218800 + i * 137}`,
      fecha: HOY,
      egreso: `EGR-2026-00${++egresos}`,
      h: ini + 12,
    };
    anotar(o, asig, 'Confirmó el pago', `Referencia ${o.pago.ref}`, ini + 12);
    escribir(o, p.nombre, 'Su pago fue realizado', ini + 12);
  }
  ops.push(o);
}

/** Pagos de días anteriores: solo aparecen en "Todas las operaciones", no en los totales de hoy. */
function sembrarArchivo() {
  const base = ops.filter((o) => o.etapa === 'pagada');
  const texto: Record<string, string> = {
    P1: 'Avance de obra',
    P2: 'Honorarios jurídicos',
    P3: 'Mantenimiento',
    P5: 'Materiales eléctricos',
    P6: 'Arriendo',
  };
  let dia = HOY;
  archivo = Array.from({ length: 60 }, (_, i) => {
    if (i % 5 === 0) {
      do dia = sumarDias(dia, -1);
      while (!esHabil(dia));
    }
    const o = structuredClone(base[i % base.length]);
    const desc = `${texto[o.proveedor]}, pago ${60 - i}`;
    const ref = `BCO${40218700 - i * 91}`;
    Object.assign(o, {
      id: `PAG-${String(130 - i).padStart(6, '0')}`,
      dia,
      fecha: dia,
      fRecepcion: dia,
      numero: String(3290 - i * 7),
      fEmision: sumarDias(dia, -4),
      fVenc: sumarDias(dia, PROVEEDORES[o.proveedor].plazo - 4),
      ref: `Pago ${desc}`,
      pago: { ref, fecha: dia, egreso: `EGR-2026-00${2210 - i}`, h: o.pago?.h ?? 0 },
      correos: [],
      vista: true,
    });
    Object.assign(o.lineas[0], { desc, base: 2_400_000 + ((i * 7919) % 48) * 950_000 });
    o.hist.forEach((h) => {
      if (h.a === 'Confirmó el pago') h.d = `Referencia ${ref}`;
    });
    return o;
  });
}

/* ------------------------------ Alertas ------------------------------ */
/** Minutos que faltan para vencer al entrar en cada nivel. */
const umbralDe = (o: Registro) => {
  const { informativa, advertencia } = cfgUmbrales(o.tipo, tiempos);
  return (n: number) => [0, informativa, advertencia, 0][n];
};

/** Revisa los umbrales cada vez que avanza el reloj. Sin `yo` no genera avisos en pantalla. */
function evaluar(yo?: UsuarioId) {
  const criticas: Registro[] = [];
  ops.filter(estaAbierta).forEach((o) => {
    const vence = o.ini + plazoDe(o, tiempos);
    const nivel = nivelSla(vence - ahora, cfgUmbrales(o.tipo, tiempos));
    const umbral = umbralDe(o);
    const quienes = o.etapa === 'autorizacion' ? firmasFaltantes(o) : o.asig ? [o.asig] : [];
    const etapa = ETAPAS[o.etapa].singular;
    for (let n = o.nivelPrevio + 1; n <= nivel; n++) {
      const h = vence - umbral(n);
      if (n === 1) alertar(o, 1, `${etapa}: quedan ${umbral(n)} min del plazo`, quienes, '', h);
      if (n === 2) {
        alertar(
          o,
          2,
          `${etapa}: quedan ${umbral(n)} min del plazo`,
          quienes,
          `Recordatorio a ${nombres(quienes)}`,
          h,
        );
        escribir(o, nombres(quienes), `Recordatorio: ${o.id} vence en ${umbral(n)} min`, h);
        anotar(o, 'sistema', 'Envió recordatorio', `A ${nombres(quienes)}`, h);
        o.recordada = h;
      }
      if (n === 3) {
        alertar(
          o,
          3,
          `${etapa}: venció el plazo de ${duracion(plazoDe(o, tiempos))}`,
          quienes,
          'Aviso a jefatura para reasignar',
          h,
        );
        escribir(o, 'Jefatura', `${o.id} está vencida: puede reasignarla`, h);
        anotar(o, 'sistema', 'Avisó para reasignar', 'A jefatura. Queda en Vencidas del equipo', h);
        criticas.push(o);
      }
      o.vista = false;
    }
    o.nivelPrevio = Math.max(o.nivelPrevio, nivel);
    // Recordatorio periódico: queda en historial y correo, sin sumar otra alerta
    while (
      o.etapa === 'autorizacion' &&
      o.recordada &&
      ahora - o.recordada >= tiempos.recordatorioCada
    ) {
      o.recordada += tiempos.recordatorioCada;
      escribir(o, nombres(quienes), `Recordatorio: ${o.id} espera su autorización`, o.recordada);
      anotar(o, 'sistema', 'Envió recordatorio periódico', `A ${nombres(quienes)}`, o.recordada);
    }
  });
  avisarTareasVencidas(yo);
  ops.forEach((o) => o.hist.sort((a, b) => a.h - b.h));
  if (yo && !avisoCierre && ahora >= tiempos.cierreBanco - tiempos.avisoCierre) {
    avisoCierre = true;
    const n = ops.filter(estaAbierta).length;
    if (n) {
      alertar(
        null,
        2,
        `${plural(n, 'operación sigue abierta', 'operaciones siguen abiertas')} cerca del cierre bancario`,
        Object.keys(catalogos.usuarios),
        'Aviso a todo el equipo',
      );
      avisar(
        'advertencia',
        'El banco cierra pronto',
        `${plural(n, 'operación abierta', 'operaciones abiertas')}. Cierre: ${hora(tiempos.cierreBanco)}`,
      );
    }
  }
  alertas.sort((a, b) => b.h - a.h);
  if (!yo) return;
  const mias = criticas.filter((o) => esJefe(yo) || esTareaDe(o, yo));
  if (mias.length === 1)
    avisar(
      'critica',
      `${mias[0].id} pasó a crítica`,
      `${proveedorDe(mias[0]).nombre} · ${responsableDe(mias[0])}`,
      mias[0].id,
    );
  if (mias.length > 1)
    avisar(
      'critica',
      `${mias.length} operaciones pasaron a críticas`,
      'Están al inicio de su lista.',
    );
}

/** Los comprobantes vencidos pasan solos a otra persona, si así está configurado; los demás se avisan. */
function avisarTareasVencidas(yo?: UsuarioId) {
  modVencidas(tareas, ahora, contextoTareas()).forEach(({ t, de, a }) => {
    const etapa = modEtapas(t)[t.etapa];
    alertar(
      t,
      a ? 2 : 3,
      a
        ? `${etapa}: venció y pasó de ${nombre(de)} a ${nombre(a)}`
        : `${etapa}: venció el plazo de ${duracion(t.plazoMin)}`,
      a ? [a, de] : [de],
      a ? `Aviso a ${nombre(a)}` : 'Aviso a jefatura para reasignar',
      t.ini + t.plazoMin,
    );
    if (yo && (esJefe(yo) || yo === de || yo === a))
      avisar(
        a ? 'advertencia' : 'critica',
        a ? `${t.id} se reasignó por vencimiento` : `${t.id} se venció`,
        a ? `Pasó de ${nombre(de)} a ${nombre(a)}.` : `${t.tercero} · ${nombre(de)}`,
        t.id,
      );
  });
}

/* ------------------------------ Listas cautelares ------------------------------ */
/** Busca al proveedor en las listas y avisa a quien debe resolver una posible coincidencia. */
function consultarProveedor(o: Registro, h = ahora) {
  const coincidencia = COINCIDENCIAS[o.proveedor] ?? null;
  o.listas = {
    resultado: coincidencia ? 'posible' : 'limpia',
    h,
    coincidencia: structuredClone(coincidencia),
    resolucion: null,
  };
  anotar(
    o,
    'sistema',
    'Consultó listas cautelares',
    coincidencia
      ? `Posible coincidencia en ${coincidencia.lista}, ${coincidencia.porcentaje} % de parecido`
      : 'Sin coincidencias',
    h,
  );
  if (!coincidencia) return;
  alertar(
    o,
    2,
    'Posible coincidencia en listas cautelares',
    [o.asig],
    `Aviso a ${nombre(o.asig)}`,
    h,
  );
  escribir(o, nombre(o.asig), `${o.id} necesita su revisión en listas cautelares`, h);
}

/* ------------------------------ Transiciones ------------------------------ */
function mover(o: Registro, etapa: Etapa, asig: UsuarioId | null) {
  Object.assign(o, {
    etapa,
    asig,
    ini: ahora,
    nivelPrevio: 0,
    vista: false,
    recordada: 0,
    prorroga: 0,
    justificada: false,
  });
}
function enviarRegistro(o: Registro, yo: UsuarioId) {
  const corrige = o.etapa === 'devuelta';
  o.quien.registro = yo;
  anotar(o, yo, corrige ? 'Corrigió el registro' : 'Registró la factura', dinero(valorDe(o)));
  anotar(
    o,
    'sistema',
    corrige ? 'Revalidó la solicitud' : 'Validó la solicitud',
    'Datos completos',
  );
  // Sin confirmación de otra persona, quien registra también completa
  const sigue = !cfgExige('registrar-complementar')
    ? yo
    : o.quien.complemento && o.quien.complemento !== yo
      ? o.quien.complemento
      : menosCarga('analista', yo);
  o.motivo = '';
  o.paso = null;
  mover(o, 'complemento', sigue);
  anotar(o, 'sistema', 'Asignó el complemento', `A ${nombre(sigue)}`);
  consultarProveedor(o);
  alertar(
    o,
    1,
    'Nueva operación asignada para complementar',
    [sigue],
    `Asignación a ${nombre(sigue)}`,
  );
  escribir(o, nombre(sigue), `${o.id} espera su instrucción de pago`);
  avisar(
    'exito',
    'Registro enviado',
    `${sigue === yo ? 'Usted' : nombre(sigue)} continúa con la instrucción de pago.`,
    o.id,
  );
}
function enviarComplemento(o: Registro, yo: UsuarioId) {
  const corrige = o.etapa === 'devuelta';
  o.quien.complemento = yo;
  // El tipo de operación y el monto deciden cuántas firmas pide; sin autorización va a tesorería
  const n = firmasRequeridas(o, valorDe(o));
  const quienes = firmantes(n);
  anotar(
    o,
    yo,
    corrige ? 'Corrigió la instrucción de pago' : 'Completó la instrucción de pago',
    n ? 'Enviada a autorización' : 'Enviada a tesorería',
  );
  anotar(
    o,
    'sistema',
    corrige ? 'Revalidó la solicitud' : 'Validó la solicitud',
    `Datos completos y saldo suficiente. ${tipoDe(o).nombre}: ${textoFirmas(n).toLowerCase()}`,
  );
  o.firmas = quienes.map((u) => ({ u, h: null }));
  o.motivo = '';
  o.paso = null;
  if (!n) {
    const tesorero = menosCarga('tesoreria');
    mover(o, 'pagar', tesorero);
    alertar(
      o,
      1,
      'Lista para pagar, sin autorización por su tipo',
      [tesorero],
      `Aviso a ${nombre(tesorero)}`,
    );
    escribir(o, nombre(tesorero), `${o.id} está lista para pagar`);
    return avisar(
      'exito',
      'Enviada a tesorería',
      `${tipoDe(o).nombre} no requiere autorización. ${nombre(tesorero)} confirma el pago.`,
      o.id,
    );
  }
  mover(o, 'autorizacion', null);
  alertar(o, 1, 'Nueva operación por autorizar', quienes, `Aviso a ${nombres(quienes)}`);
  escribir(o, nombres(quienes), `${o.id} espera su autorización`);
  avisar(
    'exito',
    'Enviada a autorización',
    `${n === 1 ? 'Debe firmar' : 'Deben firmar'} ${nombres(quienes)}.`,
    o.id,
  );
}
function autorizar(o: Registro, yo: UsuarioId, obs: string) {
  const firma = o.firmas.find((f) => f.u === yo);
  if (firma) firma.h = ahora;
  const faltan = firmasFaltantes(o);
  anotar(
    o,
    yo,
    'Autorizó',
    `Firma ${o.firmas.filter((f) => f.h).length} de ${o.firmas.length}${obs ? `. ${obs}` : ''}`,
  );
  if (faltan.length)
    return avisar('exito', 'Autorización registrada', `Falta la firma de ${nombres(faltan)}.`);
  const tesorero = menosCarga('tesoreria');
  mover(o, 'pagar', tesorero);
  alertar(
    o,
    1,
    'Autorizada y lista para pagar',
    [tesorero, o.quien.registro, o.quien.complemento],
    `Aviso a ${nombre(tesorero)} y al proveedor`,
  );
  escribir(
    o,
    `${nombre(tesorero)}, ${proveedorDe(o).nombre}`,
    `${o.id} fue autorizada por ${nombres(o.firmas.map((f) => f.u))}`,
  );
  return avisar(
    'exito',
    'Operación autorizada',
    `${nombre(tesorero)} confirma el pago en tesorería.`,
    o.id,
  );
}
function devolver(o: Registro, yo: UsuarioId, paso: PasoCorregible, motivo: string) {
  const a = o.quien[paso] ?? menosCarga('analista');
  anotar(o, yo, 'Pidió corrección', motivo);
  o.paso = paso;
  o.motivo = motivo;
  mover(o, 'devuelta', a);
  alertar(
    o,
    2,
    'Le devolvieron una operación para corregir',
    [a],
    `Solicitud de corrección a ${nombre(a)}`,
  );
  escribir(o, nombre(a), `${o.id} requiere corrección: ${motivo}`);
  avisar('advertencia', 'Corrección solicitada', `${nombre(a)} recibió el motivo.`);
}
function rechazar(o: Registro, yo: UsuarioId, motivo: string) {
  anotar(o, yo, 'Rechazó', motivo);
  o.motivo = motivo;
  mover(o, 'rechazada', null);
  alertar(
    o,
    1,
    'La operación fue rechazada',
    [o.quien.registro, o.quien.complemento],
    'Aviso a quienes la tramitaron',
  );
  escribir(
    o,
    [o.quien.registro, o.quien.complemento].filter(Boolean).map(nombre).join(', '),
    `${o.id} fue rechazada: ${motivo}`,
  );
  avisar('advertencia', 'Operación rechazada', 'Quedó cerrada y no podrá pagarse.');
}
function pagar(o: Registro, yo: UsuarioId, ref: string, dia: string) {
  const cuenta = catalogos.negocios[o.negocio].cuentas.find((c) => c.id === o.cuentaOrigen);
  if (cuenta) cuenta.saldo -= valorDe(o);
  o.pago = { ref, fecha: dia, egreso: `EGR-2026-00${++egresos}`, h: ahora };
  anotar(o, yo, 'Confirmó el pago', `Referencia ${ref}. Egreso ${o.pago.egreso}`);
  o.etapa = 'pagada';
  alertar(
    o,
    1,
    'Pago confirmado',
    [o.quien.registro, o.quien.complemento],
    `Comprobante a ${proveedorDe(o).nombre}`,
  );
  escribir(o, proveedorDe(o).nombre, `Su pago por ${dinero(valorDe(o))} fue realizado`);
  avisar('exito', 'Pago confirmado', `${dinero(valorDe(o))} a ${proveedorDe(o).nombre}`, o.id);
}

/* ------------------------------ Consultas ------------------------------ */
export function obtenerCatalogos(): Catalogos {
  const c = structuredClone(catalogos);
  Object.values(c.usuarios).forEach((u) => {
    u.permisos = cfgPermisosDe(u.grupo) as Permiso[];
  });
  return c;
}
export const obtenerJornada = (): Jornada => ({
  ahora,
  tiempos: structuredClone(tiempos),
  tipologias: structuredClone(tipologias()),
  operaciones: ops.map(aVista),
  tareas: tareas.map((t) => ({
    ...structuredClone(t),
    plazo: modPlazo(t, ahora, tiempos, duracion),
  })),
  presencia: structuredClone(presencia),
});
export const obtenerOperacion = (id: string) => aVista(buscar(id));
/** Saldos contables de un negocio, propios o consolidados. */
export const obtenerSaldosContables = (f: FiltrosSaldos) => scSaldos(f);
/** Filas de una consulta, en el orden de sus columnas. */
export function obtenerConsulta(id: string) {
  const libres = obtenerSaldos('');
  return modFilas(id, {
    ops: [...ops, ...archivo].map((o) => {
      const r = liquidar(o, proveedorDe(o));
      return {
        id: o.id,
        proveedor: proveedorDe(o).nombre,
        negocio: catalogos.negocios[o.negocio].nombre,
        etapa: o.etapa,
        etapaNombre: ETAPAS[o.etapa].singular,
        responsable: responsableDe(o),
        valor: r.neto,
        egreso: o.pago?.egreso ?? '',
        ref: o.pago?.ref ?? '',
        base: r.base,
        rf: r.retefuente,
        riva: r.reteiva,
        rica: r.reteica,
      };
    }),
    cuentas: Object.values(catalogos.negocios).flatMap((n) =>
      n.cuentas.map((c) => ({
        negocio: n.nombre,
        banco: c.banco,
        cuenta: `${c.tipo} ${c.num}`,
        saldo: c.saldo,
        comprometido: c.saldo - libres[c.id],
      })),
    ),
    tareas: tareas.map((t) => ({ ...t, responsable: nombre(t.asig) })),
  });
}
export const todasLasOperaciones = () => [...ops, ...archivo].map(aVista);

export function listarOperaciones({
  filtros: f,
  orden,
  pagina,
  porPagina,
}: ConsultaOperaciones): PaginaOperaciones {
  const q = f.q.trim().toLowerCase();
  const todas = todasLasOperaciones();
  const filas = todas.filter((o) => {
    if (f.etapa && o.etapa !== f.etapa) return false;
    if (f.dia && (f.dia === 'antes') !== !!o.dia) return false;
    if (f.asig && !esTareaDe(o, f.asig)) return false;
    if (
      f.nivel &&
      (!estaAbierta(o) ||
        (f.nivel === '2+' ? o.plazo.nivel < 2 : o.plazo.nivel !== Number(f.nivel)))
    )
      return false;
    if (f.negocio && o.negocio !== f.negocio) return false;
    if (f.tipo && (o.proveedorTipo !== f.tipo || !estaAbierta(o))) return false;
    if (f.clase && o.tipo !== f.clase) return false;
    return (
      !q ||
      `${o.id} ${o.proveedorNombre} ${proveedorDe(o).documento} ${o.prefijo}-${o.numero} ${o.lineas[0].desc}`
        .toLowerCase()
        .includes(q)
    );
  });
  const ordenadas = ordenarPor(filas, orden);
  return {
    filas: ordenadas.slice((pagina - 1) * porPagina, pagina * porPagina),
    total: ordenadas.length,
    universo: todas.length,
    ids: ordenadas.map((o) => o.id),
  };
}

export function obtenerAlertas(yo: UsuarioId): Alerta[] {
  return alertas
    .filter((a) => esJefe(yo) || a.para.includes(yo))
    .map((a) => {
      const t = tareas.find((x) => x.id === a.op);
      const o = a.op && !t ? buscar(a.op) : null;
      return {
        ...a,
        para: [...a.para],
        proveedorNombre: t?.tercero ?? (o ? proveedorDe(o).nombre : ''),
        valor: t?.valor ?? (o ? valorDe(o) : 0),
      };
    });
}

export function obtenerHistorico(q: string, persona: UsuarioId): Historico {
  const b = q.trim().toLowerCase();
  const l: MovimientoHistorico[] = [
    ...ops.flatMap((o) =>
      o.hist.map((h) => ({ ...h, op: o.id, proveedorNombre: proveedorDe(o).nombre })),
    ),
    ...CFG_MOVIMIENTOS.map(({ registro, catalogo, ...h }) => ({
      ...h,
      op: registro,
      proveedorNombre: catalogo,
      catalogo: true,
    })),
  ]
    .filter(
      (h) =>
        (!persona || h.u === persona) &&
        (!b || `${h.op} ${h.proveedorNombre} ${h.a} ${h.d}`.toLowerCase().includes(b)),
    )
    .sort((x, y) => y.h - x.h);
  return { total: l.length, movimientos: l.slice(0, 60) };
}

/** Disponible por cuenta: saldo menos lo ya comprometido por otras operaciones. */
export function obtenerSaldos(excepto: string): Record<string, number> {
  const cuentas = Object.values(catalogos.negocios).flatMap((n) => n.cuentas);
  return Object.fromEntries(
    cuentas.map((c) => [
      c.id,
      c.saldo -
        ops
          .filter(
            (o) =>
              o.id !== excepto &&
              o.cuentaOrigen === c.id &&
              ['autorizacion', 'pagar'].includes(o.etapa),
          )
          .reduce((s, o) => s + valorDe(o), 0),
    ]),
  );
}

/** Datos que traería el XML de la factura. */
export function leerFactura(proveedor: string) {
  const p = catalogos.proveedores[proveedor];
  const linea: Linea = {
    concepto: CONCEPTO_USUAL[proveedor],
    desc: 'Factura leída del XML',
    cc: '',
    base: 8_400_000,
    ivaT: p.responsableIva ? 19 : 0,
  };
  return {
    factura: {
      tipoDoc: proveedor === 'P3' ? 'DS' : 'FE',
      prefijo: 'FV',
      numero: String(5000 + Math.floor(Math.random() * 4999)),
      cufe: hexadecimal(96),
      fEmision: sumarDias(HOY, -3),
      fRecepcion: HOY,
      fVenc: sumarDias(HOY, p.plazo - 3),
      soporte: 'factura.xml, factura.pdf',
    },
    linea,
  };
}

/* ------------------------------ Acciones ------------------------------ */
/** Cambia los plazos y recalcula las alertas de lo que está abierto. */
export const guardarTiempos = (nuevos: Tiempos, yo: UsuarioId) =>
  conAvisos(() => {
    tiempos = structuredClone(nuevos);
    ops.filter(estaAbierta).forEach((o) => {
      const nivel = nivelSla(o.ini + plazoDe(o, tiempos) - ahora, cfgUmbrales(o.tipo, tiempos));
      o.nivelPrevio = Math.min(o.nivelPrevio, nivel);
    });
    evaluar(yo);
    avisar('exito', 'Tiempos guardados', 'Los plazos y las alertas ya usan estos valores.');
  });

/** Lleva el borrador a la lista. Solo datos del formulario: el reloj pudo cambiar lo demás. */
function consolidar(d: Borrador, yo: UsuarioId): Registro {
  const {
    resultado: _a,
    motivoBanco: _b,
    refBanco: _c,
    fechaPago: _d,
    justificacion: _j,
    justificar: _k,
    prorroga: _p,
    justificada: _q,
    hist: _e,
    correos: _f,
    vista: _g,
    listas: _h, // se resuelve aparte, no con el formulario
    ...datos
  } = d;
  datos.prefijo = datos.prefijo.trim().toUpperCase();
  datos.numero = datos.numero.trim();
  if (!d.id) {
    const nueva: Registro = {
      ...datos,
      listas: structuredClone(SIN_CONSULTAR),
      id: `PAG-${String(++secuencia).padStart(6, '0')}`,
      ini: ahora,
      hist: [],
      correos: [],
      vista: false,
      prorroga: 0,
      justificada: false,
      nivelPrevio: 0,
      recordada: 0,
    };
    anotar(nueva, yo, 'Creó la operación');
    ops.push(nueva);
    return nueva;
  }
  return Object.assign(buscar(d.id), datos);
}

export const guardarOperacion = (d: Borrador, yo: UsuarioId) =>
  conAvisos(() => {
    const o = consolidar(d, yo);
    avisar('exito', 'Avance guardado', `${o.id} está en sus tareas.`);
  });

export const enviarOperacion = (d: Borrador, yo: UsuarioId) =>
  conAvisos(() => {
    const paso = pasoDe(d);
    const errores = validar(d, catalogos, obtenerSaldos(d.id));
    const doble =
      paso === 'registro' &&
      ops.find(
        (o) =>
          o.id !== d.id &&
          o.etapa !== 'rechazada' &&
          o.proveedor === d.proveedor &&
          !!o.numero &&
          o.tipoDoc === d.tipoDoc &&
          o.numero === d.numero.trim() &&
          o.prefijo === d.prefijo.trim().toUpperCase(),
      );
    if (doble) errores.numero = `Esta factura ya existe como ${doble.id}.`;
    if (Object.keys(errores).length) throw new ErrorValidacion(errores);
    if (d.id && buscar(d.id).asig !== yo) throw new Error('Esta tarea ya no está a su cargo.');
    if (paso === 'pagar' && !puede(yo, 'pagar')) throw new Error('Solo tesorería confirma pagos.');
    const o = consolidar(d, yo);
    justificar(o, yo, d.justificacion);
    if (paso === 'registro') enviarRegistro(o, yo);
    else if (paso === 'complemento') enviarComplemento(o, yo);
    else if (d.resultado === 'no')
      devolver(
        o,
        yo,
        'complemento',
        `El banco rechazó el pago: ${(d.motivoBanco ?? '').toLowerCase()}.`,
      );
    else pagar(o, yo, (d.refBanco ?? '').trim(), d.fechaPago ?? HOY);
  });

export const decidir = (
  id: string,
  yo: UsuarioId,
  tipo: Decision,
  texto: string,
  paso: PasoCorregible,
  retraso?: string,
) =>
  conAvisos(() => {
    const o = buscar(id);
    if (o.etapa !== 'autorizacion' || !firmaPendiente(o, yo))
      return void avisar('info', 'Esta operación ya fue decidida', 'La lista se actualizó.');
    if (vencidaSinExplicar(o) && (retraso ?? '').trim().length < 10)
      throw new ErrorValidacion({
        retraso: 'Explique por qué se venció, con al menos 10 caracteres.',
      });
    justificar(o, yo, retraso);
    if (tipo === 'autorizar') autorizar(o, yo, texto);
    else if (tipo === 'devolver') devolver(o, yo, paso, texto);
    else rechazar(o, yo, texto);
  });

export const consultarListas = (id: string, yo: UsuarioId) =>
  conAvisos(() => {
    const o = buscar(id);
    const estado = RESULTADO_LISTAS[o.listas.resultado];
    o.listas.h = ahora;
    anotar(o, yo, 'Volvió a consultar listas cautelares', estado);
    avisar('info', 'Listas consultadas', `${estado}. El resultado no cambió.`);
  });

/** Descarta la homonimia o, si es la misma persona o empresa, detiene el pago. */
export const resolverListas = (id: string, yo: UsuarioId, homonimo: boolean, texto: string) =>
  conAvisos(() => {
    const o = buscar(id);
    if (o.listas.resultado !== 'posible' || o.asig !== yo)
      return void avisar('info', 'Esta coincidencia ya fue resuelta', 'La operación se actualizó.');
    o.listas.resultado = homonimo ? 'descartada' : 'confirmada';
    o.listas.resolucion = { u: yo, h: ahora, texto };
    if (homonimo) {
      anotar(o, yo, 'Descartó la coincidencia en listas', texto);
      return void avisar('exito', 'Coincidencia descartada', 'Ya puede enviarla a autorización.');
    }
    anotar(o, yo, 'Confirmó la coincidencia en listas', texto);
    o.motivo = `Coincidencia confirmada en listas cautelares. ${texto}`;
    mover(o, 'rechazada', null);
    alertar(
      o,
      3,
      'Pago detenido por coincidencia en listas cautelares',
      [o.quien.registro],
      'Aviso a jefatura',
    );
    escribir(o, 'Edgar Moreno', `${o.id} se detuvo por coincidencia en listas cautelares`);
    avisar(
      'advertencia',
      'Pago detenido',
      'La operación quedó cerrada y jefatura recibió el aviso.',
    );
  });

export const reasignar = (ids: string[], destino: UsuarioId, yo: UsuarioId) =>
  conAvisos(() => {
    const l = ids.map(buscar);
    const choque = l.find(
      (o) =>
        cfgExige('registrar-complementar') &&
        pasoDe(o) === 'complemento' &&
        o.quien.registro === destino,
    );
    if (choque)
      throw new Error(
        `${nombre(destino)} registró ${choque.id}, así que otra persona debe completarla. Quítela de la lista o elija a alguien más.`,
      );
    l.forEach((o) => {
      anotar(o, yo, 'Reasignó', `De ${nombre(o.asig)} a ${nombre(destino)}`);
      o.asig = destino; // el plazo no se reinicia: la urgencia es la misma
      alertar(o, 1, 'Le reasignaron una operación', [destino], `Asignación a ${nombre(destino)}`);
      escribir(o, nombre(destino), `${o.id} ahora está a su cargo`);
    });
    avisar(
      'exito',
      plural(ids.length, 'operación reasignada', 'operaciones reasignadas'),
      `Ahora a cargo de ${nombre(destino)}. El plazo no se reinicia.`,
    );
  });

export const recordar = (id: string, yo: UsuarioId) =>
  conAvisos(() => {
    const o = buscar(id);
    const faltan = firmasFaltantes(o).filter((u) => u !== yo);
    if (!faltan.length) return;
    anotar(o, yo, 'Envió recordatorio', `A ${nombres(faltan)}`);
    escribir(o, nombres(faltan), `Recordatorio: ${id} espera su autorización`);
    o.vista = true;
    alertar(
      o,
      2,
      'Le recuerdan autorizar esta operación',
      faltan,
      `Recordatorio a ${nombres(faltan)}`,
    );
    avisar('exito', 'Recordatorio enviado', `${nombres(faltan)} lo recibió en sus alertas.`);
  });

/** Autorización en bloque: firma todas las elegidas que esperan a esta persona. */
export const autorizarVarias = (ids: string[], yo: UsuarioId, retraso?: string) =>
  conAvisos(() => {
    const l = ids.map(buscar).filter((o) => o.etapa === 'autorizacion' && firmaPendiente(o, yo));
    if (l.some(vencidaSinExplicar) && (retraso ?? '').trim().length < 10)
      throw new ErrorValidacion({
        retraso: 'Explique por qué se vencieron, con al menos 10 caracteres.',
      });
    l.forEach((o) => {
      justificar(o, yo, retraso);
      autorizar(o, yo, 'Autorización en bloque');
    });
    avisos = [];
    avisar(
      'exito',
      plural(l.length, 'operación autorizada', 'operaciones autorizadas'),
      'Las que ya tienen todas sus firmas pasaron a tesorería.',
    );
  });

const HECHOS: Record<Cierre, [string, string]> = {
  autorizar: ['autorizada', 'autorizadas'],
  enviar: ['enviada', 'enviadas'],
  pagar: ['pagada', 'pagadas'],
};
/**
 * Cierre en bloque desde Mis tareas (22-dic-2026): cada operación se cierra con la acción que
 * le toca a la persona. Las que todavía piden datos se quedan; las vencidas piden el motivo.
 */
export const cerrarVarias = (ids: string[], yo: UsuarioId, retraso?: string) =>
  conAvisos(() => {
    const puedePagar = puede(yo, 'pagar');
    const l = ids
      .map(buscar)
      .map((o) => ({ o, c: cierreDe(aVista(o), yo, puedePagar) }))
      .filter((x): x is { o: Registro; c: Cierre } => x.c !== null);
    if (l.some(({ o }) => vencidaSinExplicar(o)) && (retraso ?? '').trim().length < 10)
      throw new ErrorValidacion({
        retraso: 'Explique por qué se vencieron, con al menos 10 caracteres.',
      });
    const cuenta: Partial<Record<Cierre, number>> = {};
    const lote = `LOTE-${String(ahora).padStart(4, '0')}`;
    l.forEach(({ o, c }, i) => {
      justificar(o, yo, retraso);
      if (c === 'autorizar') autorizar(o, yo, 'Cierre en bloque');
      else if (c === 'pagar') pagar(o, yo, `${lote}-${i + 1}`, HOY);
      else if (pasoDe(o) === 'registro') enviarRegistro(o, yo);
      else enviarComplemento(o, yo);
      cuenta[c] = (cuenta[c] ?? 0) + 1;
    });
    avisos = []; // un solo aviso, no uno por operación
    avisar(
      'exito',
      plural(l.length, 'operación cerrada', 'operaciones cerradas'),
      `${Object.entries(cuenta)
        .map(([k, n]) => `${n} ${HECHOS[k as Cierre][n === 1 ? 0 : 1]}`)
        .join(', ')}.`,
    );
  });

/**
 * Comentario o prórroga: se agregan en cualquier momento y no detienen el reloj.
 * La prórroga suma minutos al plazo de la etapa actual y queda en el historial.
 */
export const comentar = (
  id: string,
  yo: UsuarioId,
  clase: 'comentario' | 'prorroga',
  texto: string,
  minutos = 0,
) =>
  conAvisos(() => {
    const o = buscar(id);
    if (texto.trim().length < 10)
      throw new ErrorValidacion({ texto: 'Escriba al menos 10 caracteres.' });
    if (clase === 'comentario') {
      anotar(o, yo, 'Comentó', texto.trim());
      return void avisar(
        'exito',
        'Comentario guardado',
        'Lo ven todas las personas que atienden la operación.',
        id,
      );
    }
    if (!o.asig || !(esJefe(yo) || o.asig === yo))
      throw new Error('Solo quien atiende la etapa o jefatura dan prórrogas.');
    o.prorroga += minutos;
    o.nivelPrevio = 0;
    o.recordada = 0;
    anotar(
      o,
      yo,
      'Dio prórroga',
      `${minutos} minutos más en la etapa ${ETAPAS[o.etapa].singular}. ${texto.trim()}`,
    );
    alertar(o, 1, `Prórroga de ${minutos} minutos`, [o.asig], `Aviso a ${nombre(o.asig)}`);
    evaluar(yo);
    avisar(
      'exito',
      'Prórroga registrada',
      `${id} tiene ${minutos} minutos más. Queda en el historial.`,
      id,
    );
  });

/** Configuración › Tipos de operación: qué secciones pide cada tipo. */
export const guardarTipologias = (nuevas: Record<string, Tipologia>, yo: UsuarioId) =>
  conAvisos(() => {
    fijarTipologias(nuevas);
    evaluar(yo);
    avisar(
      'exito',
      'Tipos de operación guardados',
      'Nueva operación ya pide las secciones marcadas.',
    );
  });

/** Aprueba, devuelve o rechaza una tarea de Créditos, Compras, Contratos o Comprobantes. */
export const resolverTarea = (id: string, yo: UsuarioId, como: Resolucion, nota: string) =>
  conAvisos(() => {
    const t = buscarTarea(id);
    const error = modResolver(t, como, nota, yo, ahora, contextoTareas());
    if (error) throw new ErrorValidacion({ nota: error });
    avisar('exito', ...modResultado(t, como, nombre));
  });
function buscarTarea(id: string) {
  const t = tareas.find((x) => x.id === id);
  if (!t) throw new Error(`No existe la tarea ${id}.`);
  return t;
}
export const reasignarTarea = (id: string, destino: UsuarioId, yo: UsuarioId) =>
  conAvisos(() => {
    const t = buscarTarea(id);
    if (!esJefe(yo)) throw new Error('Solo jefatura reasigna tareas.');
    if (t.cerrada || !modRelevos(t, contextoTareas().gente).includes(destino))
      throw new Error(`${nombre(destino)} ya no puede atender esta tarea.`);
    modReasignar(t, destino, yo, ahora, nombre);
    alertar(t, 1, 'Le reasignaron una tarea', [destino], `Asignación a ${nombre(destino)}`);
    avisar(
      'exito',
      'Tarea reasignada',
      `Ahora a cargo de ${nombre(destino)}. El plazo no se reinicia.`,
    );
  });
/** Una persona del mismo rol toma una tarea vencida de su equipo. */
export const tomar = (id: string, yo: UsuarioId) =>
  conAvisos(() => {
    const t = tareas.find((x) => x.id === id);
    const o = t ? undefined : buscar(id);
    const impide = impideTomar(
      {
        tarea: t && { ...t, plazo: modPlazo(t, ahora, tiempos, duracion) },
        operacion: o && aVista(o),
      },
      catalogos.usuarios,
      yo,
    );
    if (impide) return void avisar('info', 'No puede tomar esta tarea', impide);
    if (t) modReasignar(t, yo, yo, ahora, nombre);
    else if (o) {
      anotar(o, yo, 'Tomó la operación', `Estaba a cargo de ${nombre(o.asig)}`);
      alertar(o, 1, `${nombre(yo)} tomó la operación`, [o.asig], `Aviso a ${nombre(o.asig)}`);
      o.asig = yo;
    }
    avisar(
      'exito',
      'La tarea quedó a su cargo',
      `${id} ya está en Mis tareas. El plazo no se reinicia.`,
    );
  });
/** La urgencia es a criterio de la persona: ordena la lista, pero no cambia el plazo. */
export const cambiarUrgencia = (id: string, urgencia: Urgencia, yo: UsuarioId) =>
  conAvisos(() => {
    const x = tareas.find((t) => t.id === id) ?? buscar(id);
    x.hist.push({
      h: ahora,
      u: yo,
      a: 'Cambió la urgencia',
      d: `De ${modNombreUrgencia(x.urgencia)} a ${modNombreUrgencia(urgencia)}`,
    });
    x.urgencia = urgencia;
    avisar('exito', 'Urgencia actualizada', `${id}: ${modNombreUrgencia(urgencia)}.`);
  });
/** Quien abre un detalle queda como presente, salvo que otra persona ya lo tenga abierto. */
export const ocupar = (id: string, yo: UsuarioId) =>
  conAvisos(() => {
    if (!modAbiertaPor(presencia, id, yo, ahora)) presencia[id] = { u: yo, h: ahora };
  });
export const soltar = (id: string, yo: UsuarioId) =>
  conAvisos(() => {
    if (presencia[id]?.u === yo) delete presencia[id];
  });

export const marcarVista = (id: string, yo: UsuarioId) =>
  conAvisos(() => {
    const tarea = tareas.find((t) => t.id === id);
    if (tarea) tarea.vista ||= tarea.asig === yo;
    else buscar(id).vista = true;
    alertas.forEach((a) => {
      if (a.op === id && (esJefe(yo) || a.para.includes(yo))) a.leida = true;
    });
  });

/** Limpiar todas: el contador de la campana queda en cero. Las leídas siguen consultables. */
export const marcarAlertasLeidas = (yo: UsuarioId) =>
  conAvisos(() => {
    const nuevas = alertas.filter((a) => !a.leida && (esJefe(yo) || a.para.includes(yo)));
    nuevas.forEach((a) => {
      a.leida = true;
    });
    if (nuevas.length)
      avisar(
        'exito',
        'Alertas en cero',
        `Marcó ${plural(nuevas.length, 'alerta', 'alertas')} como leídas. Siguen en «Leídas».`,
      );
  });

export const marcarAlertaLeida = (id: number, yo: UsuarioId) =>
  conAvisos(() => {
    const a = alertas.find((x) => x.id === id && (esJefe(yo) || x.para.includes(yo)));
    if (a) a.leida = true;
  });

export const avanzarReloj = (minutos: number, yo: UsuarioId) =>
  conAvisos(() => {
    ahora += minutos;
    evaluar(yo);
  });

/* ------------------------------ Tiempo real ------------------------------ */
const VERBO: Partial<Record<Etapa, string>> = {
  registro: 'registró',
  complemento: 'envió a autorización',
  pagar: 'confirmó el pago de',
};

/** Otra persona termina su paso con datos válidos. Solo toca lo que va en plazo. */
function simularActividad(yo: UsuarioId): { noticia: string; reciente: string } | null {
  const libres = ops
    .filter(
      (o) =>
        VERBO[o.etapa] && o.asig && o.asig !== yo && calcularPlazo(o, ahora, tiempos).nivel < 2,
    )
    .sort(
      (a, b) =>
        Number(a.etapa === ultimaEtapa) - Number(b.etapa === ultimaEtapa) ||
        valorDe(a) - valorDe(b),
    );
  for (const o of libres) {
    const quien = o.asig as UsuarioId;
    const etapa = o.etapa;
    const negocio = catalogos.negocios[o.negocio];
    let d: Borrador = structuredClone(o);
    if (etapa === 'registro') {
      Object.assign(d, leerFactura(d.proveedor).factura);
      d.lineas.forEach((l) => (l.cc ||= negocio.centrosCosto[0]));
      if (negocio.exigeContrato) d.contrato ||= 'CTO-052';
    } else if (etapa === 'complemento') {
      const saldos = obtenerSaldos(d.id);
      d = sugerirInstruccion(d, catalogos);
      d.cuentaOrigen ||= [...negocio.cuentas].sort((a, b) => saldos[b.id] - saldos[a.id])[0].id;
      if (cfgComplemento(d.tipo, 'soporteComp') === 'Obligatorio')
        d.soporteComp ||= 'soporte-pago.pdf';
      if (cfgComplemento(d.tipo, 'cuentaBen') !== 'No pide')
        d.cuentaBen ||=
          catalogos.proveedores[d.proveedor].cuentas.find((c) => c.estado === 'Validada')?.id ?? '';
      d.medio = sugerirMedio(d, catalogos);
    }
    if (etapa !== 'pagar' && Object.keys(validar(d, catalogos, obtenerSaldos(d.id))).length)
      continue;
    consolidar(d, quien);
    if (etapa === 'registro') enviarRegistro(o, quien);
    else if (etapa === 'complemento') enviarComplemento(o, quien);
    else pagar(o, quien, `BCO${40220000 + egresos}`, HOY);
    avisos = []; // lo hizo otra persona: aquí no se confirma nada
    ultimaEtapa = etapa;
    if (esTareaDe(o, yo))
      avisar(
        'info',
        'Le asignaron una operación',
        `${proveedorDe(o).nombre}, ${dinero(valorDe(o))}.`,
        o.id,
      );
    return { noticia: `${nombre(quien)} ${VERBO[etapa]} ${o.id}`, reciente: o.id };
  }
  return null;
}

/** La interfaz pregunta cada 20 s. En producción puede ser un WebSocket o SSE. */
export function sincronizar(yo: UsuarioId, conActividad: boolean): Sincronizacion {
  let novedad: ReturnType<typeof simularActividad> = null;
  avisos = [];
  const tic = Date.now();
  if (
    conActividad &&
    eventos < MAX_EVENTOS &&
    ahora < tiempos.cierreBanco &&
    tic - ultimoEvento > PAUSA_ENTRE_EVENTOS
  ) {
    ultimoEvento = tic;
    novedad = simularActividad(yo);
    if (novedad) eventos++;
  }
  // Un minuto real es un minuto simulado
  if (tic - ultimoTic >= 60_000) {
    ultimoTic = tic;
    ahora += 1;
    evaluar(yo);
  }
  return { avisos, noticia: novedad?.noticia ?? '', reciente: novedad?.reciente ?? '' };
}

/** Para los textos del asistente. */
export const contexto = () => ({
  ahora,
  tiempos,
  catalogos: obtenerCatalogos(),
  hora: hora(ahora),
  fechaHoy: fecha(HOY),
  tareasDe,
  menosCarga,
  nombre,
});

reiniciar();

/** Hora simulada de la demostración, para el historial de la configuración. */
export const horaActual = () => ahora;
