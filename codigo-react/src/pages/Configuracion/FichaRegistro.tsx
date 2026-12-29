import { Button, Descriptions, Timeline, Tooltip } from 'antd';
import type { Registro, Transicion } from '@/domain/configuracion';
import { hora } from '@/domain/formato';
import { useCatalogos, useConfiguracion } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { GrillaLectura } from './GrillaFormulario';
import './FichaRegistro.css';

export const EstadoFlujo = ({ estado }: { estado: string }) => (
  <span className={`estado-flujo estado-flujo--${estado.toLowerCase().split(' ')[0]}`}>
    {estado}
  </span>
);

/** Todos los datos de un registro y su historial de cambios. */
export function FichaRegistro({ tabla, registro: r }: { tabla: string; registro: Registro }) {
  const cfg = useConfiguracion();
  const { nombreDe } = useCatalogos();
  if (!cfg) return null;
  const vistos = new Set<string>();
  const todos = cfg.campos(tabla, r.p);
  const campos = todos
    .filter((c) => c.tipo !== 'grilla' && !c.oculto)
    .filter((c) => !['otros', 'capturado'].includes(c.k) && cfg.aplica(c, r.v))
    .filter((c) => !vistos.has(c.t) && vistos.add(c.t));
  return (
    <>
      <Descriptions
        className="ficha-registro"
        layout="vertical"
        colon={false}
        size="small"
        column={{ xs: 1, sm: 2, md: 3 }}
        items={campos.map((c) => ({
          key: c.k,
          label: c.t,
          children:
            c.tipo === 'estado' ? (
              <EstadoFlujo estado={String(r.v[c.k])} />
            ) : (
              cfg.texto(tabla, c, r)
            ),
        }))}
      />
      {todos
        .filter((c) => c.tipo === 'grilla')
        .map((c) => (
          <GrillaLectura key={c.k} tabla={tabla} campo={c} valores={r.v} n={r.n} />
        ))}
      {r.hist.length > 0 && (
        <>
          <h3 className="ficha-registro__titulo">Historial de cambios</h3>
          <Timeline
            items={[...r.hist].reverse().map((h, i) => ({
              key: i,
              color: h.u === 'sistema' ? 'gray' : 'blue',
              children: (
                <>
                  <strong>{h.a}</strong> · {hora(h.h)}
                  <small className="ficha-registro__quien">{nombreDe(h.u as never)}</small>
                  {h.d && <p>{h.d}</p>}
                </>
              ),
            }))}
          />
        </>
      )}
    </>
  );
}

/** Acciones que permite el estado actual (Estados › Transiciones permitidas). */
export function BotonesFlujo({
  tabla,
  registro,
  alMover,
}: {
  tabla: string;
  registro: Registro;
  alMover: (t: Transicion) => void;
}) {
  const cfg = useConfiguracion();
  const { id } = useUsuario();
  return cfg?.transiciones(tabla, registro, id).map((t) => (
    <Tooltip key={t.hacia} title={t.impide}>
      <Button
        aria-disabled={!!t.impide}
        className={t.impide ? 'apagado' : undefined}
        onClick={() => !t.impide && alMover(t)}
      >
        {t.texto}
      </Button>
    </Tooltip>
  ));
}
