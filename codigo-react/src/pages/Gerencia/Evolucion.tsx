import { Tooltip } from 'antd';
import { fechaCorta, mayuscula, nombreMes, porciento } from '@/domain/formato';
import { META_CUMPLIMIENTO } from '@/domain/parametros';
import type { ResumenMensual } from '@/types/gerencia';
import './Evolucion.css';

const ALTO_LINEA = 150;
const ALTO_COLUMNAS = 170;
const BASE = 22; // espacio para el nombre del mes
const ARRIBA = 24; // espacio para la cifra
const MINIMO = 80; // la escala de cumplimiento empieza aquí
const ANCHO = 24;

/** Columna con las esquinas redondeadas solo en el extremo del dato. */
const columna = (y: number, alto: number, redonda: boolean) => {
  const r = redonda ? Math.min(4, alto) : 0;
  const m = ANCHO / 2;
  return `M${-m} ${y + alto}V${y + r}Q${-m} ${y} ${-m + r} ${y}H${m - r}Q${m} ${y} ${m} ${y + r}V${y + alto}Z`;
};

/** Dos gráficas con el mismo eje de meses: porcentaje a tiempo y cantidad de transacciones. */
export function Evolucion({ resumen: r }: { resumen: ResumenMensual }) {
  const meses = r.evolucion;
  const x = (i: number) => `${((i + 0.5) / meses.length) * 100}%`;
  const y = (p: number) =>
    ARRIBA + (1 - (Math.max(MINIMO, p) - MINIMO) / (100 - MINIMO)) * (ALTO_LINEA - ARRIBA - BASE);
  const maximo = Math.max(...meses.map((m) => m.aTiempo + m.tarde));
  const alto = (n: number) => (n / maximo) * (ALTO_COLUMNAS - ARRIBA - BASE);
  const parcial = (i: number) => r.enCurso && i === meses.length - 1;
  const corto = (mes: string, i: number) =>
    `${mayuscula(nombreMes(mes).slice(0, 3))}${parcial(i) ? '*' : ''}`;

  return (
    <div className="evolucion">
      <figure>
        <figcaption>Completadas a tiempo</figcaption>
        <svg width="100%" height={ALTO_LINEA} aria-hidden="true">
          <line
            className="evolucion__meta"
            x1="0"
            x2="100%"
            y1={y(META_CUMPLIMIENTO)}
            y2={y(META_CUMPLIMIENTO)}
          />
          {meses.slice(1).map((m, i) => (
            <line
              key={m.mes}
              className="evolucion__linea"
              x1={x(i)}
              y1={y(meses[i].cumplimiento)}
              x2={x(i + 1)}
              y2={y(m.cumplimiento)}
            />
          ))}
          {meses.map((m, i) => (
            <Tooltip
              key={m.mes}
              title={`${mayuscula(nombreMes(m.mes))}: ${porciento(m.cumplimiento)}. Meta: ${porciento(META_CUMPLIMIENTO)}`}
            >
              <svg x={x(i)} overflow="visible">
                <rect className="evolucion__zona" x="-24" width="48" height={ALTO_LINEA} />
                <circle className="evolucion__punto" cy={y(m.cumplimiento)} r="5" />
                <text className="evolucion__cifra" y={y(m.cumplimiento) + 22}>
                  {porciento(Math.round(m.cumplimiento))}
                </text>
                <text className="evolucion__mes" y={ALTO_LINEA - 4}>
                  {corto(m.mes, i)}
                </text>
              </svg>
            </Tooltip>
          ))}
        </svg>
        <p className="evolucion__clave">
          <i className="evolucion__muestra evolucion__muestra--meta" /> Meta:{' '}
          {porciento(META_CUMPLIMIENTO)}
        </p>
      </figure>
      <figure>
        <figcaption>Transacciones completadas</figcaption>
        <svg width="100%" height={ALTO_COLUMNAS} aria-hidden="true">
          {meses.map((m, i) => {
            const piso = ALTO_COLUMNAS - BASE;
            const a = alto(m.aTiempo);
            const t = alto(m.tarde);
            return (
              <Tooltip
                key={m.mes}
                title={`${mayuscula(nombreMes(m.mes))}: ${m.aTiempo} a tiempo, ${m.tarde} fuera de plazo`}
              >
                <svg x={x(i)} overflow="visible">
                  <rect className="evolucion__zona" x="-24" width="48" height={ALTO_COLUMNAS} />
                  <path className="evolucion__a-tiempo" d={columna(piso - a, a, !m.tarde)} />
                  {m.tarde > 0 && (
                    <path className="evolucion__tarde" d={columna(piso - a - 2 - t, t, true)} />
                  )}
                  <text className="evolucion__cifra" y={piso - a - t - 9}>
                    {m.aTiempo + m.tarde}
                  </text>
                  <text className="evolucion__mes" y={ALTO_COLUMNAS - 4}>
                    {corto(m.mes, i)}
                  </text>
                </svg>
              </Tooltip>
            );
          })}
        </svg>
        <p className="evolucion__clave">
          <i className="evolucion__muestra evolucion__muestra--a-tiempo" /> A tiempo
          <i className="evolucion__muestra evolucion__muestra--tarde" /> Fuera de plazo
        </p>
      </figure>
      {r.enCurso && (
        <p className="evolucion__nota">* Mes en curso, hasta el {fechaCorta(r.corte)}.</p>
      )}
    </div>
  );
}

/** Los mismos datos, para quien prefiere leer cifras o usa lector de pantalla. */
export const TablaEvolucion = ({ resumen: r }: { resumen: ResumenMensual }) => (
  <table className="tabla-gerencia">
    <thead>
      <tr>
        <th scope="col">Mes</th>
        <th scope="col">A tiempo</th>
        <th scope="col">Fuera de plazo</th>
        <th scope="col">Cumplimiento</th>
      </tr>
    </thead>
    <tbody>
      {r.evolucion.map((m) => (
        <tr key={m.mes}>
          <th scope="row">{mayuscula(nombreMes(m.mes))}</th>
          <td>{m.aTiempo}</td>
          <td>{m.tarde}</td>
          <td>{porciento(m.cumplimiento)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
