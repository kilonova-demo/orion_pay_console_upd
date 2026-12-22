import { ExclamationCircleOutlined, WarningOutlined } from '@ant-design/icons';
import type { ComponentType } from 'react';
import { CifraAnimada } from '@/components/CifraAnimada/CifraAnimada';
import { millones } from '@/domain/formato';
import './TarjetaKpi.css';

export type ColorKpi = 'pendiente' | 'critica' | 'advertencia' | 'hecho' | 'devuelta';

interface Props {
  titulo: string;
  cantidad: number;
  valor: number;
  color: ColorKpi;
  icono: ComponentType<{ className?: string }>;
  criticas?: number;
  advertencias?: number;
  /** Vertical en el tablero; horizontal en la bandeja. */
  vertical?: boolean;
  activa?: boolean;
  resaltada?: boolean;
  /** Con esta función la tarjeta es un botón que filtra. */
  alElegir?: () => void;
}

/** Total por estado. El color es un tinte: lo que resalta es la cifra. En cero queda neutra. */
export function TarjetaKpi({
  titulo,
  cantidad,
  valor,
  color,
  icono: Icono,
  criticas = 0,
  advertencias = 0,
  vertical,
  activa,
  resaltada,
  alElegir,
}: Props) {
  const clase = [
    'tarjeta-kpi',
    `tarjeta-kpi--${cantidad ? color : 'cero'}`,
    vertical && 'tarjeta-kpi--vertical',
    resaltada && 'tarjeta-kpi--resaltada',
  ]
    .filter(Boolean)
    .join(' ');
  const contenido = (
    <>
      <span className="tarjeta-kpi__icono">
        <Icono />
      </span>
      {(criticas > 0 || advertencias > 0) && (
        <span className="tarjeta-kpi__alertas">
          {criticas > 0 && (
            <b className="tarjeta-kpi__alerta tarjeta-kpi__alerta--critica">
              <ExclamationCircleOutlined />
              {criticas}
              <span className="solo-lector"> críticas</span>
            </b>
          )}
          {advertencias > 0 && (
            <b className="tarjeta-kpi__alerta tarjeta-kpi__alerta--advertencia">
              <WarningOutlined />
              {advertencias}
              <span className="solo-lector"> en advertencia</span>
            </b>
          )}
        </span>
      )}
      <span className="tarjeta-kpi__dato">
        <strong>
          <CifraAnimada texto={String(cantidad)} />
        </strong>{' '}
        {titulo}
      </span>
      <span className="tarjeta-kpi__valor">
        {cantidad ? <CifraAnimada texto={millones(valor)} /> : 'Ninguna'}
      </span>
      <Icono className="tarjeta-kpi__fondo" />
    </>
  );
  return alElegir ? (
    <button type="button" className={clase} aria-pressed={activa} onClick={alElegir}>
      {contenido}
    </button>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}
