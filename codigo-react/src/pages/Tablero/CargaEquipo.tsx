import { Button, Progress, Tooltip } from 'antd';
import { plural } from '@/domain/formato';
import { CARGA_ALTA } from '@/domain/parametros';
import { esTareaDe } from '@/domain/reglas';
import { useCatalogos } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { base } from '@/theme/tokens';
import type { OperacionVista } from '@/types/pagos';
import './CargaEquipo.css';

interface Props {
  operaciones: OperacionVista[];
  elegida: string;
  alElegir: (usuario: string) => void;
}

/** Operaciones abiertas por persona. Los bloques rojos y ámbar son las urgentes. */
export function CargaEquipo({ operaciones, elegida, alElegir }: Props) {
  const { usuarios, nombreDe } = useCatalogos();
  const { abrirReasignar } = usePaneles();
  const gente = Object.keys(usuarios)
    .filter((u) => ['analista', 'tesoreria'].includes(usuarios[u].grupo))
    .map((u) => ({ u, tareas: operaciones.filter((o) => esTareaDe(o, u)) }))
    .sort((a, b) => b.tareas.length - a.tareas.length);
  const maximo = Math.max(5, ...gente.map((g) => g.tareas.length));

  return (
    <ul className="carga-equipo">
      {gente.map(({ u, tareas }) => {
        const criticas = tareas.filter((o) => o.plazo.nivel === 3).length;
        const advertencias = tareas.filter((o) => o.plazo.nivel === 2).length;
        const urgente = [
          criticas && plural(criticas, 'crítica', 'críticas'),
          advertencias && `${advertencias} en advertencia`,
        ]
          .filter(Boolean)
          .join(', ');
        const colores = tareas.map((_, i) => {
          if (i < criticas) return base.rojoSolido;
          return i < criticas + advertencias ? base.ambarSolido : 'var(--orion-acento)';
        });
        return (
          <li key={u}>
            <Tooltip title={urgente}>
              <button
                type="button"
                className="carga-equipo__persona"
                aria-pressed={elegida === u}
                onClick={() => alElegir(u)}
              >
                <span>{nombreDe(u)}</span>
                <Progress
                  status="normal"
                  aria-hidden
                  className="carga-equipo__bloques"
                  steps={maximo}
                  size={[18, 12]}
                  percent={(tareas.length / maximo) * 100}
                  strokeColor={colores}
                  showInfo={false}
                />
                <span className="carga-equipo__numero">
                  {tareas.length}
                  <span className="solo-lector"> abiertas{urgente && `: ${urgente}`}</span>
                </span>
              </button>
            </Tooltip>
            {tareas.length >= CARGA_ALTA ? (
              <Button
                size="small"
                aria-label={`Repartir la carga de ${nombreDe(u)}`}
                onClick={() =>
                  abrirReasignar(
                    u,
                    tareas.map((o) => o.id),
                  )
                }
              >
                Repartir
              </Button>
            ) : (
              <small className="carga-equipo__nota">{tareas.length ? '' : 'Disponible'}</small>
            )}
          </li>
        );
      })}
    </ul>
  );
}
