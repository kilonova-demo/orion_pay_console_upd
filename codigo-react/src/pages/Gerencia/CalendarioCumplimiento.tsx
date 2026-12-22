import { ArrowDownOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import { fechaLarga, plural, porciento, sumarDias } from '@/domain/formato';
import { FESTIVOS, META_CUMPLIMIENTO } from '@/domain/parametros';
import type { ResumenMensual } from '@/types/gerencia';
import './CalendarioCumplimiento.css';

const SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
const MUY_BAJO = 85;
const diaDe = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const nivelDe = (c: number) => {
  if (c >= META_CUMPLIMIENTO) return 'meta';
  return c >= MUY_BAJO ? 'bajo' : 'muy-bajo';
};

/** Cumplimiento de cada día hábil del mes, de lunes a viernes. */
export function CalendarioCumplimiento({ resumen: r }: { resumen: ResumenMensual }) {
  const dias: string[] = [];
  for (let d = `${r.mes}-01`; d.startsWith(r.mes); d = sumarDias(d, 1))
    if (diaDe(d) % 6) dias.push(d);
  const huecos = diaDe(dias[0]) - 1;

  return (
    <>
      <ol className="calendario">
        {SEMANA.map((d) => (
          <li key={d} className="calendario__nombre" aria-hidden="true">
            {d.slice(0, 3)}
          </li>
        ))}
        {Array.from({ length: huecos }, (_, i) => (
          <li key={`hueco-${i}`} aria-hidden="true" />
        ))}
        {dias.map((d) => {
          const dato = r.dias.find((x) => x.fecha === d);
          const numero = Number(d.slice(8));
          if (!dato)
            return (
              <li key={d} className="calendario__dia calendario__dia--sin-dato">
                <span>{numero}</span>
                {d in FESTIVOS && <small>Festivo</small>}
              </li>
            );
          const nivel = nivelDe(dato.cumplimiento);
          return (
            <Tooltip
              key={d}
              title={`${fechaLarga(d)}: ${plural(dato.recibidas, 'transacción', 'transacciones')}, ${porciento(dato.cumplimiento)} a tiempo`}
            >
              <li className={`calendario__dia calendario__dia--${nivel}`}>
                <span>{numero}</span>
                <strong>
                  {nivel === 'muy-bajo' && <ArrowDownOutlined />}
                  {porciento(Math.round(dato.cumplimiento))}
                </strong>
                <small>{dato.recibidas} recibidas</small>
              </li>
            </Tooltip>
          );
        })}
      </ol>
      <ul className="calendario__clave">
        <li className="calendario__muestra calendario__dia--meta">Cumple la meta</li>
        <li className="calendario__muestra calendario__dia--bajo">Bajo la meta</li>
        <li className="calendario__muestra calendario__dia--muy-bajo">Menos de {MUY_BAJO} %</li>
      </ul>
    </>
  );
}
