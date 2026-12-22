import { Tag } from 'antd';
import { ETAPAS } from '@/domain/parametros';
import type { Etapa } from '@/types/pagos';
import { ICONO_ETAPA } from '../iconos';
import './EtiquetaEtapa.css';

export function EtiquetaEtapa({ etapa }: { etapa: Etapa }) {
  const Icono = ICONO_ETAPA[etapa];
  return (
    <Tag bordered={false} icon={<Icono />} className={`etiqueta-etapa etiqueta-etapa--${etapa}`}>
      {ETAPAS[etapa].singular}
    </Tag>
  );
}
