import type { PropsWithChildren, ReactNode } from 'react';
import { LogoCliente } from '@/components/LogoCliente/LogoCliente';
import { CLIENTE } from '@/domain/cliente';
import { fecha } from '@/domain/formato';
import { HOY } from '@/domain/parametros';
import './HojaReporte.css';

interface Props {
  tipo: string;
  titulo: string;
  /** Dato principal, a la derecha del título. */
  dato?: ReactNode;
  pagina: number;
  de: number;
}

/** Hoja tamaño carta con las marcas del cliente y de ORION. */
export const HojaReporte = ({
  tipo,
  titulo,
  dato,
  pagina,
  de,
  children,
}: PropsWithChildren<Props>) => (
  <article className="hoja-reporte" aria-label={`Página ${pagina} de ${de}`}>
    <header className="hoja-reporte__cabeza">
      <div className="hoja-reporte__marcas">
        <LogoCliente />
        <img
          className="hoja-reporte__orion"
          src="./img/ORION_logo_negativo.svg"
          alt="ORION, by Kilonova Soft"
        />
      </div>
      <div className="hoja-reporte__titulo">
        <div>
          <p>{tipo}</p>
          <h2>{titulo}</h2>
        </div>
        {dato && <div className="hoja-reporte__dato">{dato}</div>}
      </div>
    </header>
    <div className="hoja-reporte__cuerpo">{children}</div>
    <footer className="hoja-reporte__pie">
      <p>
        {CLIENTE.razonSocial}, {CLIENTE.nit}. Generado por ORION el {fecha(HOY)}.
        <br />
        Documento de prototipo con datos ficticios, sin validez contable ni tributaria.
      </p>
      <p>
        Página {pagina} de {de}
      </p>
    </footer>
  </article>
);
