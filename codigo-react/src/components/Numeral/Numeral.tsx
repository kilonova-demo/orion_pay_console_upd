import { Badge } from 'antd';
import type { PropsWithChildren } from 'react';
import { NIVELES } from '@/domain/parametros';
import type { Nivel } from '@/types/pagos';
import './Numeral.css';

interface Props {
  cuenta: number;
  nivel: Nivel;
  late?: boolean;
  enLinea?: boolean;
}

/** Contador que toma el color de lo más urgente y late si hay algo crítico sin abrir. */
export function Numeral({ cuenta, nivel, late, enLinea, children }: PropsWithChildren<Props>) {
  const insignia = (
    <Badge
      count={cuenta}
      className={`numeral numeral--${NIVELES[nivel].clave} ${late ? 'numeral--late' : ''}`}
      title=""
    >
      {enLinea ? null : children}
    </Badge>
  );
  if (!enLinea) return insignia;
  return (
    <span className="numeral__linea">
      {children}
      {insignia}
    </span>
  );
}
