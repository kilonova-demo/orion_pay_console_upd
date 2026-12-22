import type { SortOrder, SorterResult } from 'antd/es/table/interface';
import { ORDEN_INICIAL } from '@/domain/reglas';
import type { ColumnaOrden, OrdenColumna } from '@/types/pagos';

/**
 * Flechas de orden en los encabezados de Ant Design, controladas desde fuera: la tabla solo
 * muestra la flecha y avisa; quien ordena es la página (o el servidor, si pagina).
 */
export function columnaOrdenable(col: ColumnaOrden, orden: OrdenColumna, nombre: string) {
  const primero: SortOrder = col === 'valor' ? 'descend' : 'ascend';
  const segundo: SortOrder = primero === 'ascend' ? 'descend' : 'ascend';
  return {
    key: col,
    sorter: true,
    sortDirections: [primero, segundo, primero],
    sortOrder: (orden.col === col
      ? orden.dir === 'asc'
        ? 'ascend'
        : 'descend'
      : null) as SortOrder,
    showSorterTooltip: { title: `Ordenar por ${nombre.toLowerCase()}` },
  };
}

/** Traduce el aviso de Ant Design a columna y sentido. Sin columna, vuelve al orden inicial. */
export function ordenDesde<T>(s: SorterResult<T> | SorterResult<T>[]): OrdenColumna {
  const r = Array.isArray(s) ? s[0] : s;
  if (!r?.order || !r.columnKey) return ORDEN_INICIAL;
  return { col: r.columnKey as ColumnaOrden, dir: r.order === 'ascend' ? 'asc' : 'desc' };
}
