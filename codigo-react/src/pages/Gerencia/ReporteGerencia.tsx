import { HojaReporte } from '@/components/VisorReporte/HojaReporte';
import { nombreMes, porciento } from '@/domain/formato';
import type { ResumenMensual } from '@/types/gerencia';
import { Causas, Semana } from './Barras';
import { CalendarioCumplimiento } from './CalendarioCumplimiento';
import { Evolucion } from './Evolucion';
import { alcance, Indicadores } from './Indicadores';
import { Lecturas } from './Lecturas';
import { TablaEquipo } from './TablaEquipo';
import './ReporteGerencia.css';

/** Los mismos indicadores de la pantalla, en dos hojas para compartir o archivar. */
export function ReporteGerencia({ resumen: r }: { resumen: ResumenMensual }) {
  const cabeza = {
    tipo: 'Resultados del mes · Pago a proveedores',
    titulo: `${nombreMes(r.mes)} ${r.mes.slice(0, 4)}`,
    de: 2,
    dato: (
      <>
        Completadas a tiempo
        <strong>{porciento(r.actual.cumplimiento)}</strong>
      </>
    ),
  };
  return (
    <>
      <HojaReporte {...cabeza} pagina={1}>
        <p>{alcance(r)}</p>
        <Indicadores resumen={r} />
        <div className="reporte-gerencia__columnas">
          <section>
            <h3>Evolución por mes</h3>
            <Evolucion resumen={r} />
          </section>
          <section>
            <h3>Qué explica el resultado</h3>
            <Lecturas lecturas={r.lecturas} />
          </section>
        </div>
      </HojaReporte>
      <HojaReporte {...cabeza} pagina={2}>
        <section>
          <h3>Cumplimiento por día</h3>
          <CalendarioCumplimiento resumen={r} />
        </section>
        <div className="reporte-gerencia__columnas">
          <section>
            <h3>Llegadas por día de la semana</h3>
            <Semana dias={r.semana} />
          </section>
          <section>
            <h3>Por qué se pasó el plazo</h3>
            <Causas causas={r.causas} />
          </section>
        </div>
        <section>
          <h3>Desempeño por analista</h3>
          <TablaEquipo equipo={r.equipo} />
        </section>
      </HojaReporte>
    </>
  );
}
