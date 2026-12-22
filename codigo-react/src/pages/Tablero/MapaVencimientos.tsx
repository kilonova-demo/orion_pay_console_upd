import { Tooltip } from 'antd';
import { dinero, hora } from '@/domain/formato';
import { ETAPAS, ETAPAS_ABIERTAS, NIVELES } from '@/domain/parametros';
import { plazoDe } from '@/domain/reglas';
import { usePaneles } from '@/providers/PanelesProvider';
import type { EtapaAbierta, OperacionVista, Tiempos } from '@/types/pagos';
import './MapaVencimientos.css';

const DESDE = 690; // 11:30 a. m.
const HASTA = 960; // 4:00 p. m.
const ALTO_CARRIL = 26;
const ARRIBA = 18;
const ALTO = ARRIBA + ETAPAS_ABIERTAS.length * ALTO_CARRIL;
const HORAS = [12, 13, 14, 15, 16];
const posicion = (m: number) =>
  `${Math.max(1, Math.min(99, ((m - DESDE) / (HASTA - DESDE)) * 100))}%`;

interface Props {
  operaciones: OperacionVista[];
  ahora: number;
  tiempos: Tiempos;
}

/**
 * Cada marca es una operación abierta, ubicada en la hora en que vence.
 * La tabla del tablero contiene los mismos datos, así que el dibujo se oculta a lectores de pantalla.
 */
export function MapaVencimientos({ operaciones, ahora, tiempos }: Props) {
  const { verOperacion } = usePaneles();
  const maximo = Math.max(...operaciones.map((o) => o.valor));
  return (
    <figure
      className="mapa-vencimientos"
      aria-label="Vencimiento de cada operación abierta. La tabla de abajo contiene los mismos datos."
    >
      <figcaption>Cuándo vence cada operación</figcaption>
      <div className="mapa-vencimientos__cuerpo" aria-hidden="true">
        <ul className="mapa-vencimientos__etapas">
          {ETAPAS_ABIERTAS.map((e) => (
            <li key={e}>{ETAPAS[e].nombre}</li>
          ))}
        </ul>
        <svg className="mapa-vencimientos__dibujo" width="100%" height={ALTO + 20}>
          <rect
            className="mapa-vencimientos__vencido"
            x="0"
            y={ARRIBA}
            width={posicion(ahora)}
            height={ALTO - ARRIBA}
          />
          {ETAPAS_ABIERTAS.map((e, i) => (
            <line
              key={e}
              className="mapa-vencimientos__carril"
              x1="0"
              x2="100%"
              y1={ARRIBA + (i + 1) * ALTO_CARRIL}
              y2={ARRIBA + (i + 1) * ALTO_CARRIL}
            />
          ))}
          <line
            className="mapa-vencimientos__cierre"
            x1={posicion(tiempos.cierreBanco)}
            x2={posicion(tiempos.cierreBanco)}
            y1={ARRIBA}
            y2={ALTO}
          />
          <text className="mapa-vencimientos__titulo" x={posicion(tiempos.cierreBanco)} y="11">
            Cierre
          </text>
          <line
            className="mapa-vencimientos__ahora"
            x1={posicion(ahora)}
            x2={posicion(ahora)}
            y1={ARRIBA}
            y2={ALTO}
          />
          <text className="mapa-vencimientos__titulo" x={posicion(ahora)} y="11">
            Ahora
          </text>
          {HORAS.map((h) => (
            <text key={h} className="mapa-vencimientos__hora" x={posicion(h * 60)} y={ALTO + 15}>
              {hora(h * 60).replace(':00', '')}
            </text>
          ))}
          {operaciones
            .filter((o) => !o.plazo.cerrada)
            .map((o) => {
              const lado = 10 + 12 * Math.sqrt(o.valor / maximo);
              return (
                <Tooltip
                  key={o.id}
                  title={`${o.id} · ${o.proveedorNombre} · ${dinero(o.valor)} · ${o.plazo.texto}`}
                >
                  {/* Un svg anidado permite ubicar la marca en porcentaje y dibujarla en píxeles */}
                  <svg
                    className={`mapa-vencimientos__marca mapa-vencimientos__marca--${NIVELES[o.plazo.nivel].clave}`}
                    x={posicion(o.ini + plazoDe(o, tiempos))}
                    y={
                      ARRIBA +
                      (ETAPAS_ABIERTAS.indexOf(o.etapa as EtapaAbierta) + 0.5) * ALTO_CARRIL
                    }
                    overflow="visible"
                    onClick={() => verOperacion(o.id)}
                  >
                    <circle className="mapa-vencimientos__zona" r={lado / 2 + 5} />
                    <Marca nivel={o.plazo.nivel} lado={lado} />
                  </svg>
                </Tooltip>
              );
            })}
        </svg>
      </div>
      <ul className="mapa-vencimientos__leyenda" aria-hidden="true">
        {(
          [
            [3, 'Crítica', 14],
            [2, 'Advertencia', 10],
            [0, 'En plazo', 10],
          ] as const
        ).map(([n, texto, lado]) => (
          <li key={n} className={`mapa-vencimientos__marca--${NIVELES[n].clave}`}>
            <svg width="16" height="16" viewBox="-8 -8 16 16">
              <Marca nivel={n} lado={lado} />
            </svg>
            {texto}
          </li>
        ))}
        <li>Más grande, más valor</li>
      </ul>
    </figure>
  );
}

/** La forma también distingue el nivel: cuadro con signo, rombo o círculo. */
function Marca({ nivel, lado }: { nivel: number; lado: number }) {
  if (nivel === 3) {
    const l = Math.max(lado, 14);
    return (
      <>
        <rect x={-l / 2} y={-l / 2} width={l} height={l} rx="4" />
        <text y="4">!</text>
      </>
    );
  }
  if (nivel === 2)
    return (
      <rect x={-lado / 2} y={-lado / 2} width={lado} height={lado} rx="2" transform="rotate(45)" />
    );
  return <circle r={lado / 2} />;
}
