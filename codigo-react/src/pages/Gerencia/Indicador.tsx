import { ArrowDownOutlined, ArrowUpOutlined, MinusOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { CifraAnimada } from '@/components/CifraAnimada/CifraAnimada';
import { decimal } from '@/domain/formato';
import './Indicador.css';

interface Props {
  titulo: string;
  valor: string;
  nota: string;
  icono: ReactNode;
  /** Diferencia con el mes anterior. `mejor` dice qué dirección es favorable. */
  cambio: { valor: number; unidad: string; mejor?: 'sube' | 'baja' } | null;
}

export function Indicador({ titulo, valor, nota, icono, cambio }: Props) {
  const igual = !cambio || Math.abs(cambio.valor) < 0.05;
  const sube = !!cambio && cambio.valor > 0;
  const favorable = !igual && cambio.mejor === (sube ? 'sube' : 'baja');
  return (
    <article className="indicador">
      <span className="indicador__icono">{icono}</span>
      <h2 className="indicador__titulo">{titulo}</h2>
      <p className="indicador__valor">
        <CifraAnimada texto={valor} duracion={1200} />
      </p>
      {cambio && (
        <p className={`indicador__cambio ${favorable ? 'indicador__cambio--favorable' : ''}`}>
          {igual ? <MinusOutlined /> : sube ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
          {igual
            ? 'Igual que el mes anterior'
            : `${decimal(Math.abs(cambio.valor))}${cambio.unidad} ${sube ? 'más' : 'menos'} que el mes anterior`}
        </p>
      )}
      <p className="indicador__nota">{nota}</p>
    </article>
  );
}
