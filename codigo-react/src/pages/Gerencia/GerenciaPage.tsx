import { DownloadOutlined } from '@ant-design/icons';
import { Button, Card, Segmented, Select, Skeleton } from 'antd';
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Pagina } from '@/components/Pagina/Pagina';
import { VisorReporte } from '@/components/VisorReporte/VisorReporte';
import { mayuscula, nombreMes } from '@/domain/formato';
import { HOY } from '@/domain/parametros';
import { useMeses, useResumenMensual } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { CalendarioCumplimiento } from './CalendarioCumplimiento';
import { Evolucion, TablaEvolucion } from './Evolucion';
import { Causas, Semana } from './Barras';
import { alcance, Indicadores } from './Indicadores';
import { Lecturas } from './Lecturas';
import { ReporteGerencia } from './ReporteGerencia';
import { TablaEquipo } from './TablaEquipo';
import './GerenciaPage.css';

const MES_ACTUAL = HOY.slice(0, 7);

/** Vista de gerencia: cómo va el mes, qué lo explica y qué conviene hacer. */
export function GerenciaPage() {
  const { esGerencia, inicio } = useUsuario();
  const [mes, setMes] = useState(MES_ACTUAL);
  const [vista, setVista] = useState<'grafica' | 'tabla'>('grafica');
  const [reporte, setReporte] = useState(false);
  const { data: meses = [] } = useMeses();
  const { data: r } = useResumenMensual(mes);

  if (!esGerencia) return <Navigate to={inicio} replace />;
  return (
    <Pagina
      variante="bandeja"
      titulo={`Resultados de ${nombreMes(r?.mes ?? mes)}`}
      subtitulo={r ? <p>{alcance(r)}</p> : 'Cargando los indicadores'}
      extra={
        <div className="gerencia__controles">
          <Select
            aria-label="Mes"
            className="gerencia__mes"
            value={mes}
            onChange={setMes}
            options={[...meses]
              .reverse()
              .map((m) => ({ value: m, label: `${mayuscula(nombreMes(m))} ${m.slice(0, 4)}` }))}
          />
          <Button icon={<DownloadOutlined />} disabled={!r} onClick={() => setReporte(true)}>
            Generar reporte
          </Button>
        </div>
      }
    >
      {r ? (
        <>
          <Indicadores resumen={r} />
          <div className="gerencia__rejilla">
            <Card
              title={<h2>Evolución por mes</h2>}
              extra={
                <Segmented
                  size="small"
                  aria-label="Ver como"
                  value={vista}
                  onChange={setVista}
                  options={[
                    { value: 'grafica', label: 'Gráfica' },
                    { value: 'tabla', label: 'Tabla' },
                  ]}
                />
              }
            >
              {vista === 'grafica' ? <Evolucion resumen={r} /> : <TablaEvolucion resumen={r} />}
            </Card>
            <Card title={<h2>Qué explica el resultado</h2>}>
              <Lecturas lecturas={r.lecturas} />
            </Card>
            <Card title={<h2>Cumplimiento por día</h2>}>
              <CalendarioCumplimiento resumen={r} />
            </Card>
            <div className="gerencia__pareja">
              <Card title={<h2>Llegadas por día de la semana</h2>} extra="Últimos tres meses">
                <Semana dias={r.semana} />
              </Card>
              <Card title={<h2>Por qué se pasó el plazo</h2>} extra={`${r.actual.tarde} en total`}>
                <Causas causas={r.causas} />
              </Card>
            </div>
          </div>
          <Card title={<h2>Desempeño por analista</h2>}>
            <TablaEquipo equipo={r.equipo} />
          </Card>
          <VisorReporte
            abierto={reporte}
            alCerrar={() => setReporte(false)}
            titulo={`Reporte de ${nombreMes(r.mes)}`}
            archivo={`ORION_Resultados_${r.mes}`}
          >
            <ReporteGerencia resumen={r} />
          </VisorReporte>
        </>
      ) : (
        <Card>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      )}
    </Pagina>
  );
}
