import type { PropsWithChildren, ReactNode } from 'react';
import { FechaJornada } from '@/components/FechaJornada/FechaJornada';
import { MARCA_CONTENIDO } from '@/hooks/useSobreContenido';
import './Pagina.css';

interface Props {
  titulo: string;
  subtitulo: ReactNode;
  extra?: ReactNode;
  /** tablero y bandeja: el encabezado termina a media tarjeta. corta: solo título. */
  variante: 'tablero' | 'bandeja' | 'corta';
}

/** Encabezado azul y contenido que lo corta por la mitad. */
export const Pagina = ({
  titulo,
  subtitulo,
  extra,
  variante,
  children,
}: PropsWithChildren<Props>) => (
  <div className={`pagina pagina--${variante}`}>
    <header className="pagina__portada">
      <FechaJornada />
      <div className="pagina__cabeza">
        <div>
          <h1>{titulo}</h1>
          <div className="pagina__subtitulo">{subtitulo}</div>
        </div>
        {extra}
      </div>
    </header>
    <div className="pagina__contenido" {...{ [MARCA_CONTENIDO]: '' }}>
      {children}
    </div>
  </div>
);
