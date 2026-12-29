/** Reglas del negocio sin estado: las usan la interfaz y el servicio simulado. */
import type {
  Borrador,
  Catalogos,
  Cierre,
  ColumnaOrden,
  OrdenColumna,
  Orden,
  Etapa,
  Liquidacion,
  Nivel,
  Operacion,
  OperacionVista,
  Paso,
  Plazo,
  Proveedor,
  Tiempos,
  UsuarioId,
} from '@/types/pagos';
import { cfgComplemento, cfgUmbrales } from './configuracion/logica';
import { modPesoUrgencia } from './modulos/datos';
import { dinero, duracion, esHabil, fecha, hora, siguienteHabil } from './formato';
import { CONCEPTOS, ETAPAS_ABIERTAS, HOY, RETEIVA_PCT } from './parametros';
import { ANTICIPOS, plazoTipo, tiene } from './tipologias';

export const estaAbierta = (o: Pick<Operacion, 'etapa'>) =>
  (ETAPAS_ABIERTAS as Etapa[]).includes(o.etapa);
export const firmaPendiente = (o: Operacion, u: UsuarioId) =>
  o.firmas.some((f) => f.u === u && !f.h);
export const firmasFaltantes = (o: Operacion) => o.firmas.filter((f) => !f.h).map((f) => f.u);
export const esTareaDe = (o: Operacion, u: UsuarioId) =>
  (o.asig === u && estaAbierta(o)) || (o.etapa === 'autorizacion' && firmaPendiente(o, u));
export const porUrgencia = <T extends Pick<OperacionVista, 'plazo' | 'valor' | 'urgencia'>>(
  a: T,
  b: T,
) => b.plazo.nivel - a.plazo.nivel || modPesoUrgencia(a) - modPesoUrgencia(b) || b.valor - a.valor;
/* ---- Orden por columnas (flechas de los encabezados) ---- */
const ORDEN_ETAPAS: Etapa[] = [
  'registro',
  'devuelta',
  'complemento',
  'autorizacion',
  'pagar',
  'pagada',
  'rechazada',
];
const COMPARAR: Record<ColumnaOrden, (a: OperacionVista, b: OperacionVista) => number> = {
  // Plazo ascendente = lo más urgente primero; las cerradas al final
  plazo: (a, b) =>
    Number(estaAbierta(b)) - Number(estaAbierta(a)) ||
    (estaAbierta(a) ? porUrgencia(a, b) : b.id.localeCompare(a.id)),
  operacion: (a, b) => a.id.localeCompare(b.id),
  proveedor: (a, b) => a.proveedorNombre.localeCompare(b.proveedorNombre, 'es'),
  etapa: (a, b) => ORDEN_ETAPAS.indexOf(a.etapa) - ORDEN_ETAPAS.indexOf(b.etapa),
  responsable: (a, b) => a.responsable.localeCompare(b.responsable, 'es'),
  valor: (a, b) => a.valor - b.valor,
};
export const ORDEN_INICIAL: OrdenColumna = { col: 'plazo', dir: 'asc' };
/** Los atajos de «Ordenar por» equivalen a una columna y un sentido. */
export const ORDEN_ATAJOS: Record<Orden, OrdenColumna> = {
  urgencia: ORDEN_INICIAL,
  valor: { col: 'valor', dir: 'desc' },
  recientes: { col: 'operacion', dir: 'desc' },
};
export function ordenarPor<T extends OperacionVista>(l: T[], { col, dir }: OrdenColumna): T[] {
  const s = dir === 'desc' ? -1 : 1;
  return [...l].sort((a, b) => s * COMPARAR[col](a, b) || COMPARAR.plazo(a, b));
}

/**
 * Qué puede cerrar la persona de una vez desde Mis tareas: autorizar si espera su firma,
 * confirmar el pago si es de tesorería, o enviar a la siguiente etapa si los datos están
 * completos. Lo demás se abre una a una. El motivo del retraso se pide en el bloque.
 */
export function cierreDe(o: OperacionVista, u: UsuarioId, puedePagar: boolean): Cierre | null {
  if (o.etapa === 'autorizacion' && firmaPendiente(o, u)) return 'autorizar';
  if (o.asig !== u || !estaAbierta(o)) return null;
  if (o.etapa === 'pagar') return puedePagar ? 'pagar' : null;
  return ['registro', 'complemento', 'devuelta'].includes(o.etapa) && o.listaParaEnviar
    ? 'enviar'
    : null;
}

/** Paso de formulario en el que está la operación, incluso si fue devuelta. */
export const pasoDe = (o: Operacion): Paso =>
  o.etapa === 'devuelta' ? (o.paso ?? 'registro') : (o.etapa as Paso);

/** Minutos que tiene la etapa: los del tipo de operación (o los generales) más la prórroga. */
export const plazoDe = (
  o: Pick<Operacion, 'etapa' | 'tipo' | 'paso'> & { prorroga?: number },
  t: Tiempos,
) => plazoTipo(o, t) + (o.prorroga ?? 0);
/** Vencida por su plazo y sin explicar todavía por qué: se pide un comentario obligatorio. */
export const debeJustificar = (o: OperacionVista) =>
  estaAbierta(o) && o.plazo.nivel === 3 && o.plazo.texto.startsWith('Vencida') && !o.justificada;

/** Venció el plazo de su etapa, sin contar el cierre bancario. */
export const vencioPlazo = (o: OperacionVista) =>
  estaAbierta(o) && o.plazo.nivel === 3 && /^Venc/.test(o.plazo.texto);

/** Nivel de alerta según los minutos que faltan para vencer. */
export function nivelSla(resta: number, t: Pick<Tiempos, 'informativa' | 'advertencia'>): Nivel {
  if (resta <= 0) return 3;
  if (resta <= t.advertencia) return 2;
  return resta <= t.informativa ? 1 : 0;
}

/** El peor entre el plazo de la etapa y el cierre bancario. */
export function calcularPlazo(o: Operacion, ahora: number, t: Tiempos): Plazo {
  if (!estaAbierta(o)) {
    const texto =
      o.etapa === 'pagada' && o.pago
        ? `Pagada ${o.dia ? fecha(o.dia).slice(0, 5) : hora(o.pago.h)}`
        : 'Cerrada';
    return { nivel: 0, porcentaje: 100, texto, cerrada: true };
  }
  const usado = ahora - o.ini;
  const total = plazoDe(o, t);
  const resta = total - usado;
  const cierre = t.cierreBanco - ahora;
  const deHoy = !o.fecha || o.fecha <= HOY;
  let nivel = nivelSla(resta, cfgUmbrales(o.tipo, t));
  let texto = `Quedan ${duracion(resta)}`;
  if (resta === 0) texto = 'Venció ahora';
  if (resta < 0) texto = `Vencida hace ${duracion(resta)}`;

  if (deHoy && cierre <= 0) {
    nivel = 3;
    if (resta > 0) texto = 'Pasó el cierre bancario';
  } else if (deHoy && cierre <= t.avisoCierre && nivel < 2) {
    nivel = 2;
    texto = `Cierre en ${duracion(cierre)}`;
  }
  return { nivel, texto, porcentaje: Math.min(100, (usado / total) * 100), cerrada: false };
}

type Liquidable = Pick<Operacion, 'lineas'> &
  Partial<Pick<Operacion, 'tipo' | 'amortiza' | 'anticipo'>>;

export function liquidar(o: Liquidable, proveedor?: Proveedor): Liquidacion {
  // Los tipos sin liquidación tributaria (anticipos, giros, servicios públicos) pagan el valor tal cual
  if (o.tipo && !tiene({ tipo: o.tipo }, 'liquidacion')) {
    const base = o.lineas.reduce((s, l) => s + Math.max(0, l?.base ?? 0), 0);
    return {
      base,
      iva: 0,
      total: base,
      retefuente: 0,
      reteiva: 0,
      reteica: 0,
      amortizacion: 0,
      neto: base,
      notas: ['Este tipo de operación no lleva liquidación tributaria.'],
      sinImpuestos: true,
    };
  }
  const r: Liquidacion = {
    amortizacion: 0,
    sinImpuestos: false,
    base: 0,
    iva: 0,
    total: 0,
    retefuente: 0,
    reteiva: 0,
    reteica: 0,
    neto: 0,
    notas: [],
  };
  o.lineas.forEach((linea, i) => {
    if (!linea) return;
    const base = Math.max(0, linea.base ?? 0);
    const concepto = CONCEPTOS[linea.concepto];
    const tarifaIva = proveedor && !proveedor.responsableIva ? 0 : linea.ivaT;
    const iva = Math.round((base * tarifaIva) / 100);
    if (concepto && proveedor && base > 0) {
      if (proveedor.autorretenedor)
        r.notas.push(`Línea ${i + 1}: sin retención en la fuente, el proveedor es autorretenedor.`);
      else if (base < concepto.baseMinima)
        r.notas.push(
          `Línea ${i + 1}: la base no llega al mínimo de ${dinero(concepto.baseMinima)} para retención en la fuente.`,
        );
      else r.retefuente += Math.round((base * concepto.retefuente) / 100);
    }
    if (proveedor && iva > 0) {
      if (proveedor.granContribuyente)
        r.notas.push(`Línea ${i + 1}: sin retención de IVA, el proveedor es gran contribuyente.`);
      else r.reteiva += Math.round((iva * RETEIVA_PCT) / 100);
    }
    if (concepto) r.reteica += Math.round((base * concepto.ica) / 1000);
    r.base += base;
    r.iva += iva;
  });
  if (proveedor && !proveedor.responsableIva)
    r.notas.push('El proveedor no es responsable de IVA.');
  r.total = r.base + r.iva;
  const retenido = r.retefuente + r.reteiva + r.reteica;
  if (o.tipo && tiene({ tipo: o.tipo }, 'amortizacion'))
    r.amortizacion = Math.min(Math.max(0, o.amortiza ?? 0), r.total - retenido);
  if (r.amortizacion)
    r.notas.push(`Se descuentan ${dinero(r.amortizacion)} del anticipo ${o.anticipo ?? ''}.`);
  r.neto = r.total - retenido - r.amortizacion;
  return r;
}

/** Medio de pago sugerido: mismo banco o ACH. */
export function sugerirMedio(
  d: Pick<Operacion, 'negocio' | 'proveedor' | 'cuentaOrigen' | 'cuentaBen' | 'medio'>,
  c: Catalogos,
) {
  const origen = c.negocios[d.negocio]?.cuentas.find((x) => x.id === d.cuentaOrigen);
  const destino = c.proveedores[d.proveedor]?.cuentas.find((x) => x.id === d.cuentaBen);
  if (!origen || !destino) return d.medio;
  return origen.banco === destino.banco ? 'MB' : 'ACH';
}

/** Completa lo que ya se sabe de la instrucción de pago. */
export function sugerirInstruccion<T extends Operacion>(d: T, c: Catalogos): T {
  const cuentas = c.negocios[d.negocio].cuentas;
  const validadas = c.proveedores[d.proveedor].cuentas.filter((x) => x.estado === 'Validada');
  // Qué pide cada tipo: Configuración › Complemento por tipo
  const pide = (campo: string) => cfgComplemento(d.tipo, campo) !== 'No pide';
  const r = {
    ...d,
    cuentaOrigen: d.cuentaOrigen || (cuentas.length === 1 ? cuentas[0].id : ''),
    cuentaBen: d.cuentaBen || (pide('cuentaBen') && validadas.length === 1 ? validadas[0].id : ''),
    fecha: d.fecha || HOY,
    ref:
      d.ref ||
      (!pide('ref')
        ? ''
        : d.numero
          ? `Pago ${d.prefijo}-${d.numero}`
          : `Pago ${d.lineas[0]?.desc || d.id}`),
  };
  return { ...r, medio: sugerirMedio(r, c) };
}

/** Errores por campo. En los conceptos la clave es "lineas.0.base". */
export type Errores = Record<string, string>;

/** Valida el paso actual. `saldos` es lo disponible en cada cuenta de origen. */
export function validar(d: Borrador, c: Catalogos, saldos: Record<string, number>): Errores {
  const e: Errores = {};
  const paso = pasoDe(d);
  if (d.justificar && (d.justificacion ?? '').trim().length < 10)
    e.justificacion = 'Explique por qué se venció, con al menos 10 caracteres.';
  if (paso === 'registro') {
    if (!d.tipo) return { ...e, tipo: 'Elija el tipo de operación.' };
    const negocio = c.negocios[d.negocio];
    if (!d.negocio) e.negocio = 'Seleccione el fideicomiso.';
    else if (negocio.exigeContrato && !tiene(d, 'contrato'))
      e.negocio = `${negocio.nombre} exige contrato: elija un tipo de operación con contrato.`;
    if (!d.proveedor)
      e.proveedor = d.tipo === 'GIR' ? 'Seleccione el beneficiario.' : 'Seleccione el proveedor.';
    if (tiene(d, 'contrato') && !d.contrato.trim())
      e.contrato = 'Escriba el contrato u orden de pago.';
    if (tiene(d, 'presupuesto')) {
      if (!d.rubro) e.rubro = 'Seleccione el rubro presupuestal.';
      if (!/^CDP-\d{3,}$/i.test(d.cdp.trim()))
        e.cdp = 'Escriba la disponibilidad con el formato CDP-000.';
    }
    if (tiene(d, 'anticipo')) {
      const pct = Number(d.pctAnticipo);
      if (!(pct > 0 && pct <= 50))
        e.pctAnticipo = 'El anticipo debe estar entre 1 % y 50 % del contrato.';
      if (!d.legalizarAntes) e.legalizarAntes = 'Indique hasta cuándo se legaliza.';
      else if (d.legalizarAntes <= HOY)
        e.legalizarAntes = 'La legalización debe ser posterior a hoy.';
    }
    if (tiene(d, 'amortizacion')) {
      const a = ANTICIPOS.find((x) => x.id === d.anticipo);
      if (!a) e.anticipo = 'Seleccione el anticipo que se legaliza.';
      if (!((d.amortiza ?? 0) > 0)) e.amortiza = 'Indique cuánto se amortiza.';
      else if (a && (d.amortiza ?? 0) > a.saldo)
        e.amortiza = `El anticipo solo tiene ${dinero(a.saldo)} por legalizar.`;
    }
    if (tiene(d, 'servicio')) {
      if (!d.cuentaServicio.trim()) e.cuentaServicio = 'Escriba el número de cuenta del servicio.';
      if (!d.fechaLimite) e.fechaLimite = 'Indique la fecha límite de pago.';
    }
    if (!tiene(d, 'liquidacion'))
      d.lineas.forEach((l, i) => {
        if (!l.cc) e[`lineas.${i}.cc`] = `Seleccione el centro de costo del concepto ${i + 1}.`;
        if (!((l.base ?? 0) > 0)) e[`lineas.${i}.base`] = 'El valor debe ser mayor que cero.';
      });
    if (!tiene(d, 'factura')) return e;
    if (!d.tipoDoc) e.tipoDoc = 'Seleccione el tipo de documento.';
    if (!d.numero.trim()) e.numero = 'Escriba el número de la factura.';
    if (d.tipoDoc !== 'CC' && !/^[0-9a-f]{96}$/i.test(d.cufe))
      e.cufe = 'El código debe tener 96 caracteres. Puede leerlo del XML.';
    if (!d.fEmision) e.fEmision = 'Indique la fecha de emisión.';
    else if (d.fEmision > HOY) e.fEmision = 'La emisión no puede ser posterior a hoy.';
    if (!d.fRecepcion) e.fRecepcion = 'Indique la fecha de recepción.';
    else if (d.fRecepcion < d.fEmision || d.fRecepcion > HOY)
      e.fRecepcion = 'La recepción debe estar entre la emisión y hoy.';
    if (!d.fVenc) e.fVenc = 'Indique el vencimiento.';
    else if (d.fVenc < d.fEmision) e.fVenc = 'El vencimiento no puede ser anterior a la emisión.';
    if (!d.soporte) e.soporte = 'Adjunte el soporte de la factura.';
    if (tiene(d, 'liquidacion'))
      d.lineas.forEach((l, i) => {
        if (!l.concepto) e[`lineas.${i}.concepto`] = `Seleccione el concepto ${i + 1}.`;
        if (!l.cc) e[`lineas.${i}.cc`] = `Seleccione el centro de costo del concepto ${i + 1}.`;
        if (!((l.base ?? 0) > 0))
          e[`lineas.${i}.base`] = `El valor base del concepto ${i + 1} debe ser mayor que cero.`;
      });
  } else if (paso === 'complemento') {
    const saldo = saldos[d.cuentaOrigen] ?? 0;
    const exige = (campo: string) => cfgComplemento(d.tipo, campo) === 'Obligatorio';
    if (d.listas.resultado === 'posible')
      e.listas = 'Resuelva la posible coincidencia en listas cautelares.';
    if (!d.cuentaOrigen) e.cuentaOrigen = 'Seleccione la cuenta de origen.';
    else if (saldo < liquidar(d, c.proveedores[d.proveedor]).neto)
      e.cuentaOrigen = `Saldo insuficiente: hay ${dinero(saldo)} disponibles.`;
    if (exige('cuentaBen') && !d.cuentaBen) e.cuentaBen = 'Seleccione la cuenta del proveedor.';
    if (exige('medio') && !d.medio) e.medio = 'Seleccione el medio de pago.';
    if (!d.fecha) e.fecha = 'Indique la fecha de pago.';
    else if (d.fecha < HOY) e.fecha = 'La fecha no puede ser anterior a hoy.';
    else if (!esHabil(d.fecha))
      e.fecha = `No es día hábil. El siguiente es ${fecha(siguienteHabil(d.fecha))}.`;
    if (exige('ref') && !d.ref.trim()) e.ref = 'Escriba la referencia para el proveedor.';
    if (exige('soporteComp') && !d.soporteComp) e.soporteComp = 'Adjunte el soporte del pago.';
    if (exige('notaTes') && !d.notaTes.trim()) e.notaTes = 'Escriba la nota para tesorería.';
  } else if (d.resultado === 'no') {
    if (!d.motivoBanco) e.motivoBanco = 'Seleccione el motivo del banco.';
  } else {
    if (!d.refBanco?.trim()) e.refBanco = 'Escriba la referencia bancaria.';
    if (!d.fechaPago) e.fechaPago = 'Indique la fecha efectiva.';
    else if (d.fechaPago > HOY) e.fechaPago = 'La fecha efectiva no puede ser posterior a hoy.';
  }
  return e;
}
