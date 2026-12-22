/** Asientos contables de una operación. Las cuentas son un ejemplo del plan de cuentas colombiano. */
import type { Catalogos, Operacion } from '@/types/pagos';
import { decimal, dinero } from './formato';
import { GMF_POR_MIL } from './parametros';
import { liquidar } from './reglas';

export interface Asiento {
  cuenta: string;
  nombre: string;
  tercero: string;
  nit: string;
  centro: string;
  /** Cómo se obtuvo el valor: tarifa y base. */
  detalle: string;
  debito: number;
  credito: number;
}
export interface Comprobante {
  tipo: 'causacion' | 'egreso';
  titulo: string;
  numero: string;
  /** Falso mientras la operación no llega al paso que lo genera. */
  contabilizado: boolean;
  asientos: Asiento[];
  total: number;
}

/** Por concepto: cuenta del gasto o activo, y de la retención en la fuente. */
const CUENTAS: Record<string, [cuenta: string, nombre: string, retencion: string]> = {
  SERV: ['51451001', 'Mantenimiento y reparaciones', '23652501'],
  HON: ['51102501', 'Honorarios, asesoría jurídica', '23651501'],
  OBRA: ['15160501', 'Construcciones en curso', '23654001'],
  VIG: ['51350501', 'Servicio de vigilancia', '23652501'],
  COMP: ['14550101', 'Materiales y repuestos', '23654001'],
  ARR: ['51201001', 'Arrendamientos', '23653001'],
};

type Tercero = [nombre: string, nit: string];
const DIAN: Tercero = ['DIAN', 'NIT 800.197.268-4'];
const HACIENDA: Tercero = ['Secretaría de Hacienda', ''];

const asiento = (
  [cuenta, nombre]: string[],
  [tercero, nit]: Tercero,
  [debito, credito]: [number, number],
  detalle = '',
  centro = '',
): Asiento => ({ cuenta, nombre, tercero, nit, centro, detalle, debito, credito });

/** "19 % de $ 1.000": la tarifa se deduce del valor, así sirve para varias líneas. */
const tarifa = (valor: number, base: number, por: 100 | 1000 = 100) =>
  base
    ? `${decimal((valor / base) * por)} ${por === 100 ? '%' : 'por mil'} de ${dinero(base)}`
    : '';
const sinCeros = (l: Asiento[]) => l.filter((a) => a.debito || a.credito);
const sumaDebitos = (l: Asiento[]) => l.reduce((s, a) => s + a.debito, 0);

/** La factura (causación) reconoce la deuda; el pago (egreso) la cancela. */
export function comprobantesDe(o: Operacion, c: Catalogos): Comprobante[] {
  const proveedor = c.proveedores[o.proveedor];
  const tercero: Tercero = [proveedor.nombre, proveedor.documento];
  const r = liquidar(o, proveedor);
  const banco = c.negocios[o.negocio].cuentas.find((x) => x.id === o.cuentaOrigen);
  const gmf = Math.round((r.neto * GMF_POR_MIL) / 1000);
  const enRegistro = o.etapa === 'registro' || (o.etapa === 'devuelta' && o.paso === 'registro');

  // Cada concepto va a su cuenta; las retenciones de un mismo tipo se suman
  const gastos = o.lineas.map((l) => {
    const [cuenta, nombre] = CUENTAS[l.concepto] ?? CUENTAS.SERV;
    return asiento([cuenta, nombre], tercero, [l.base ?? 0, 0], l.desc, l.cc || 'Por definir');
  });
  const [, , retencion] = CUENTAS[o.lineas[0].concepto] ?? CUENTAS.SERV;

  const causacion = sinCeros([
    ...gastos,
    asiento(['24081001', 'IVA descontable'], tercero, [r.iva, 0], tarifa(r.iva, r.base)),
    asiento(
      [retencion, 'Retención en la fuente'],
      DIAN,
      [0, r.retefuente],
      tarifa(r.retefuente, r.base),
    ),
    asiento(['23670101', 'Retención de IVA'], DIAN, [0, r.reteiva], tarifa(r.reteiva, r.iva)),
    asiento(
      ['23680101', 'Retención de ICA'],
      HACIENDA,
      [0, r.reteica],
      tarifa(r.reteica, r.base, 1000),
    ),
    asiento(['23350501', 'Cuentas por pagar a proveedores'], tercero, [0, r.neto], 'Neto a pagar'),
  ]);
  const egreso = sinCeros([
    asiento(
      ['23350501', 'Cuentas por pagar a proveedores'],
      tercero,
      [r.neto, 0],
      o.numero ? `Cancela la factura ${o.prefijo}-${o.numero}` : '',
    ),
    asiento(
      ['51159501', 'Gravamen a los movimientos financieros'],
      DIAN,
      [gmf, 0],
      tarifa(gmf, r.neto, 1000),
      '100 Administración',
    ),
    asiento(
      ['11100501', 'Bancos nacionales'],
      [banco ? `${banco.banco} ${banco.num}` : 'Cuenta por definir', ''],
      [0, r.neto + gmf],
      'Giro más gravamen',
    ),
  ]);
  return [
    {
      tipo: 'causacion',
      titulo: 'Causación de la factura',
      numero: `CXP-2026-${o.id.slice(4)}`,
      contabilizado: !enRegistro && o.etapa !== 'rechazada',
      asientos: causacion,
      total: sumaDebitos(causacion),
    },
    {
      tipo: 'egreso',
      titulo: 'Egreso por pago a proveedor',
      numero: o.pago?.egreso ?? 'Número al pagar',
      contabilizado: !!o.pago,
      asientos: egreso,
      total: sumaDebitos(egreso),
    },
  ];
}
