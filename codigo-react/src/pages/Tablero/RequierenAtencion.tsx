import { Button } from 'antd';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { dinero } from '@/domain/formato';
import { ETAPAS, NIVELES } from '@/domain/parametros';
import { usePaneles } from '@/providers/PanelesProvider';
import type { OperacionVista } from '@/types/pagos';
import { AccionJefatura } from './AccionJefatura';
import './RequierenAtencion.css';

const VISIBLES = 5;

export function RequierenAtencion({
  operaciones,
  aviso,
  alVerTodas,
}: {
  operaciones: OperacionVista[];
  /** Minutos antes de vencer en que aparece una operación. */
  aviso: number;
  alVerTodas: () => void;
}) {
  const { verOperacion } = usePaneles();
  if (!operaciones.length)
    return (
      <EstadoVacio
        titulo="Nada urgente"
        detalle={`Las operaciones aparecen aquí ${aviso} minutos antes de vencer.`}
      />
    );
  return (
    <>
      <ul className="requieren-atencion">
        {operaciones.slice(0, VISIBLES).map((o) => (
          <li
            key={o.id}
            className={`requieren-atencion__fila requieren-atencion__fila--${NIVELES[o.plazo.nivel].clave}`}
          >
            <button
              type="button"
              className="requieren-atencion__dato"
              onClick={() => verOperacion(o.id)}
            >
              <strong>{o.proveedorNombre}</strong>
              <small>
                {o.id} · {ETAPAS[o.etapa].singular} · {o.responsable}
              </small>
            </button>
            <span className="requieren-atencion__valor">{dinero(o.valor)}</span>
            <IndicadorPlazo operacion={o} />
            <span className="requieren-atencion__accion">
              <AccionJefatura operacion={o} />
            </span>
          </li>
        ))}
      </ul>
      {operaciones.length > VISIBLES && (
        <Button type="link" className="requieren-atencion__todas" onClick={alVerTodas}>
          Ver las {operaciones.length} en la tabla
        </Button>
      )}
    </>
  );
}
