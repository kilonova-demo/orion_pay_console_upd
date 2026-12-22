import { mayuscula, porciento } from '@/domain/formato';
import type { Causa, DiaSemana } from '@/types/gerencia';
import './Barras.css';

const Barra = ({ valor, maximo }: { valor: number; maximo: number }) => (
  <svg className="barras__barra" width="100%" height="12" aria-hidden="true">
    <rect width={`${maximo ? (valor / maximo) * 100 : 0}%`} height="12" rx="4" />
  </svg>
);

/** Promedio de llegadas y cumplimiento de cada día de la semana. */
export function Semana({ dias }: { dias: DiaSemana[] }) {
  const maximo = Math.max(...dias.map((d) => d.promedio));
  return (
    <table className="barras">
      <thead>
        <tr>
          <th scope="col">Día</th>
          <th scope="col" colSpan={2}>
            Llegadas por día
          </th>
          <th scope="col">A tiempo</th>
        </tr>
      </thead>
      <tbody>
        {dias.map((d) => (
          <tr key={d.dia}>
            <th scope="row">{mayuscula(d.dia)}</th>
            <td className="barras__celda">
              <Barra valor={d.promedio} maximo={maximo} />
            </td>
            <td>{Math.round(d.promedio)}</td>
            <td>{porciento(Math.round(d.cumplimiento))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Causas({ causas }: { causas: Causa[] }) {
  const maximo = Math.max(...causas.map((c) => c.cantidad));
  return (
    <table className="barras barras--causas">
      <thead className="solo-lector">
        <tr>
          <th scope="col">Causa</th>
          <th scope="col" colSpan={2}>
            Operaciones
          </th>
        </tr>
      </thead>
      <tbody>
        {causas.map((c) => (
          <tr key={c.nombre}>
            <th scope="row">{c.nombre}</th>
            <td className="barras__celda">
              <Barra valor={c.cantidad} maximo={maximo} />
            </td>
            <td>{c.cantidad}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
