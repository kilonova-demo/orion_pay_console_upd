import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Segmented, Select, Tooltip } from 'antd';
import { useState } from 'react';
import { fechaLarga, mayuscula, nombreMes, plural } from '@/domain/formato';
import { HOY } from '@/domain/parametros';
import { useConfiguracion } from '@/hooks/usePagos';
import { DialogoEditar, DialogoVer } from './DialogosRegistro';
import { TablaRegistros } from './TablaRegistros';
import './Festivos.css';

const dos = (n: number) => String(n).padStart(2, '0');
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Los festivos como tabla o en el calendario del año. */
export function Festivos({ abierto }: { abierto?: number }) {
  const [modo, setModo] = useState<'lista' | 'calendario'>('lista');
  return (
    <>
      <Segmented
        className="festivos__modo"
        aria-label="Cómo ver los festivos"
        value={modo}
        onChange={setModo}
        options={[
          { value: 'lista', label: 'Lista' },
          { value: 'calendario', label: 'Calendario' },
        ]}
      />
      {modo === 'lista' ? (
        <TablaRegistros tabla="festivos" abierto={abierto} />
      ) : (
        <CalendarioFestivos />
      )}
    </>
  );
}

function CalendarioFestivos() {
  const cfg = useConfiguracion();
  const [anio, setAnio] = useState(Number(HOY.slice(0, 4)));
  const [pais, setPais] = useState('Colombia');
  const [dialogo, setDialogo] = useState<{ tipo: 'ver' | 'editar'; n?: number }>();
  if (!cfg) return null;
  const festivos = new Map(
    cfg
      .registros('festivos')
      .filter((r) => r.v.pais === pais && String(r.v.fecha).startsWith(String(anio)))
      .map((r) => [String(r.v.fecha), r]),
  );
  const elegido = dialogo?.n ? cfg.registro('festivos', dialogo.n) : undefined;
  const cerrar = () => setDialogo(undefined);

  return (
    <>
      <div className="registros__barra">
        <label className="registros__filtro">
          País
          <Select
            value={pais}
            onChange={setPais}
            options={cfg.opcionesFiltro('festivos', 'pais').map((x) => ({ value: x, label: x }))}
          />
        </label>
        <div className="festivos__anio">
          <Button
            type="text"
            shape="circle"
            icon={<LeftOutlined />}
            aria-label="Año anterior"
            onClick={() => setAnio(anio - 1)}
          />
          <strong aria-live="polite">{anio}</strong>
          <Button
            type="text"
            shape="circle"
            icon={<RightOutlined />}
            aria-label="Año siguiente"
            onClick={() => setAnio(anio + 1)}
          />
        </div>
        <p className="festivos__anio texto-suave">{plural(festivos.size, 'festivo', 'festivos')}</p>
        <span className="registros__botones">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setDialogo({ tipo: 'editar' })}
          >
            Nuevo festivo
          </Button>
        </span>
      </div>
      <div className="festivos__calendario">
        {Array.from({ length: 12 }, (_, i) => {
          const mes = `${anio}-${dos(i + 1)}`;
          const dias = new Date(Date.UTC(anio, i + 1, 0)).getUTCDate();
          const hueco = (new Date(`${mes}-01T12:00:00Z`).getUTCDay() + 6) % 7;
          return (
            <section key={mes}>
              <h3>{mayuscula(nombreMes(mes))}</h3>
              <ol>
                {DIAS.map((d, j) => (
                  <li key={j} className="festivos__suave" aria-hidden="true">
                    {d}
                  </li>
                ))}
                {Array.from({ length: hueco }, (_, j) => (
                  <li key={`h${j}`} aria-hidden="true" />
                ))}
                {Array.from({ length: dias }, (_, j) => {
                  const fecha = `${mes}-${dos(j + 1)}`;
                  const r = festivos.get(fecha);
                  return (
                    <li key={fecha} className={(hueco + j) % 7 > 4 ? 'festivos__suave' : undefined}>
                      {r ? (
                        <Tooltip title={String(r.v.descripcion)}>
                          <button
                            type="button"
                            aria-label={`${r.v.descripcion}, ${fechaLarga(fecha)}`}
                            onClick={() => setDialogo({ tipo: 'ver', n: r.n })}
                          >
                            {j + 1}
                          </button>
                        </Tooltip>
                      ) : (
                        j + 1
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
      {dialogo?.tipo === 'ver' && elegido && (
        <DialogoVer
          tabla="festivos"
          registro={elegido}
          alCerrar={cerrar}
          alEditar={() => setDialogo({ tipo: 'editar', n: elegido.n })}
          alMover={cerrar}
        />
      )}
      {dialogo?.tipo === 'editar' && (
        <DialogoEditar tabla="festivos" registro={elegido ?? null} padre={null} alCerrar={cerrar} />
      )}
    </>
  );
}
