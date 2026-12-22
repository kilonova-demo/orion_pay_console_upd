import { decimal, duracion, porciento } from '@/domain/formato';
import { useCatalogos } from '@/hooks/usePagos';
import type { Desempeno } from '@/types/gerencia';
import './TablaEquipo.css';

/** Primero va la carga de cada persona: sin ella, el cumplimiento se lee mal. */
export function TablaEquipo({ equipo }: { equipo: Desempeno[] }) {
  const { nombreDe } = useCatalogos();
  return (
    <div className="tabla-equipo" tabIndex={0} role="region" aria-label="Desempeño por analista">
      <table className="tabla-gerencia">
        <thead>
          <tr>
            <th scope="col">Analista</th>
            <th scope="col">Completadas</th>
            <th scope="col">Por día</th>
            <th scope="col">A tiempo</th>
            <th scope="col">Tiempo promedio</th>
            <th scope="col">Devueltas</th>
          </tr>
        </thead>
        <tbody>
          {equipo.map((p) => (
            <tr key={p.usuario}>
              <th scope="row">{nombreDe(p.usuario)}</th>
              <td>{p.completadas}</td>
              <td>{decimal(p.porDia)}</td>
              <td>
                <strong>{porciento(Math.round(p.cumplimiento))}</strong>
              </td>
              <td>{duracion(p.tiempo)}</td>
              <td>{p.devueltas}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
