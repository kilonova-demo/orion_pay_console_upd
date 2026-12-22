/** Consulta del proveedor en listas cautelares: textos y estado inicial. */
import type { ConsultaListas, ResultadoListas } from '@/types/pagos';

export const LISTAS_CONSULTADAS = 'OFAC y ONU';

/** Antes de registrar la factura todavía no se ha consultado nada. */
export const SIN_CONSULTAR: ConsultaListas = {
  resultado: 'pendiente',
  h: null,
  coincidencia: null,
  resolucion: null,
};

export const RESULTADO_LISTAS: Record<ResultadoListas, string> = {
  pendiente: 'Se consulta al enviar el registro',
  limpia: 'Sin coincidencias',
  posible: 'Posible coincidencia',
  descartada: 'Homonimia descartada',
  confirmada: 'Coincidencia confirmada',
};
