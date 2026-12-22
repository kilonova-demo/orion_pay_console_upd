import { Card, Progress, Segmented } from 'antd';
import { useState } from 'react';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { millones, plural } from '@/domain/formato';
import { estaAbierta } from '@/domain/reglas';
import { useCatalogos } from '@/hooks/usePagos';
import type { Filtros, OperacionVista } from '@/types/pagos';
import './AbiertasPor.css';

type Corte = 'negocio' | 'tipo';
const CLAVE: Record<Corte, (o: OperacionVista) => string> = {
  negocio: (o) => o.negocio,
  tipo: (o) => o.proveedorTipo,
};

interface Props {
  operaciones: OperacionVista[];
  filtros: Filtros;
  alElegir: (f: Partial<Filtros>) => void;
  alCambiarCorte: () => void;
}

/** Valor abierto por negocio o tipo de proveedor. Cada fila filtra la tabla. */
export function AbiertasPor({ operaciones, filtros, alElegir, alCambiarCorte }: Props) {
  const { negocios } = useCatalogos();
  const [corte, setCorte] = useState<Corte>('negocio');

  const grupos = new Map<string, { cantidad: number; valor: number }>();
  operaciones.filter(estaAbierta).forEach((o) => {
    const k = CLAVE[corte](o);
    const g = grupos.get(k) ?? { cantidad: 0, valor: 0 };
    grupos.set(k, { cantidad: g.cantidad + 1, valor: g.valor + o.valor });
  });
  const filas = [...grupos].sort(([, a], [, b]) => b.valor - a.valor);
  const maximo = filas[0]?.[1].valor ?? 1;

  return (
    <Card
      className="abiertas-por"
      title={<h2>Abiertas por</h2>}
      extra={
        <Segmented<Corte>
          size="small"
          aria-label="Agrupar por"
          value={corte}
          onChange={(c) => {
            setCorte(c);
            alCambiarCorte();
          }}
          options={[
            { value: 'negocio', label: 'Negocio' },
            { value: 'tipo', label: 'Proveedor' },
          ]}
        />
      }
    >
      {filas.length ? (
        <ul>
          {filas.map(([k, g]) => (
            <li key={k}>
              <button
                type="button"
                className="abiertas-por__fila"
                aria-pressed={filtros[corte] === k}
                onClick={() => alElegir({ [corte]: k })}
              >
                <span>{corte === 'negocio' ? negocios[k].nombre : k}</span>
                <strong>{millones(g.valor)}</strong>
                <Progress
                  status="normal"
                  aria-hidden
                  className="abiertas-por__barra"
                  percent={(g.valor / maximo) * 100}
                  showInfo={false}
                  size={['100%', 6]}
                />
                <small>{plural(g.cantidad, 'operación', 'operaciones')}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EstadoVacio titulo="Sin operaciones abiertas" detalle="Todo lo de hoy quedó cerrado." />
      )}
    </Card>
  );
}
