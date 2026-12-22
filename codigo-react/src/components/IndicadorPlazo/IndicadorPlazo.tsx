import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { Progress } from 'antd';
import { NIVELES } from '@/domain/parametros';
import type { OperacionVista } from '@/types/pagos';
import { ICONO_NIVEL } from '../iconos';
import './IndicadorPlazo.css';

interface Props {
  operacion: Pick<OperacionVista, 'plazo' | 'vista' | 'etapa'>;
  barra?: boolean;
  icono?: boolean;
}

/** Semáforo de plazo: icono, texto y barra. Solo late si es crítica y nadie la ha abierto. */
export function IndicadorPlazo({ operacion, barra = false, icono = true }: Props) {
  const { plazo, vista, etapa } = operacion;
  if (plazo.cerrada) {
    return (
      <span className="indicador-plazo indicador-plazo--cerrado">
        {etapa === 'pagada' ? <CheckOutlined /> : <CloseOutlined />}
        {plazo.texto}
      </span>
    );
  }
  const { clave, nombre } = NIVELES[plazo.nivel];
  const Icono = ICONO_NIVEL[plazo.nivel];
  return (
    <span
      className={`indicador-plazo indicador-plazo--${clave} ${barra ? 'indicador-plazo--con-barra' : ''} ${icono ? '' : 'indicador-plazo--sin-icono'}`}
    >
      {icono && (
        <Icono className={plazo.nivel === 3 && !vista ? 'indicador-plazo__icono--late' : ''} />
      )}
      <span className="indicador-plazo__texto">
        <span className="solo-lector">{nombre}. </span>
        {plazo.texto}
      </span>
      {barra && (
        <Progress
          status="normal"
          className="indicador-plazo__barra"
          percent={plazo.porcentaje}
          showInfo={false}
          size={['100%', 4]}
          aria-hidden
        />
      )}
    </span>
  );
}
