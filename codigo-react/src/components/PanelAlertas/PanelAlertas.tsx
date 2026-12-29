import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { Button, Collapse, Drawer, Segmented, Tag, Tooltip } from 'antd';
import { useState } from 'react';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { ICONO_NIVEL } from '@/components/iconos';
import { dinero, fecha, hora, plural } from '@/domain/formato';
import { HOY, NIVELES } from '@/domain/parametros';
import { useJornada, useMarcarAlertaLeida, useMarcarAlertasLeidas } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import type { Alerta, Tiempos } from '@/types/pagos';
import './PanelAlertas.css';

/** Los tiempos son los que jefatura definió en Configuración. */
const reglas = (t: Tiempos) => [
  [
    'Informativa',
    `${t.informativa} min antes de vencer, y en cada asignación. Un tipo de operación puede tener su propio tiempo.`,
  ],
  [
    'Advertencia',
    `${t.advertencia} min antes de vencer. Lleva un recordatorio, que en autorización se repite cada ${t.recordatorioCada} min.`,
  ],
  [
    'Crítica',
    'Al vencer el plazo de la etapa. Se avisa a jefatura para reasignar y queda en Vencidas del equipo.',
  ],
  [
    'Cierre bancario',
    `Desde las ${hora(t.cierreBanco - t.avisoCierre)}, todo lo que se paga hoy sube a advertencia; a las ${hora(t.cierreBanco)}, a crítica.`,
  ],
];

/*
 * Panel de alertas (22-dic-2026). Abre en «Nuevas»: lo que falta por atender. «Limpiar todas»
 * las marca como leídas y deja el contador en cero, para cerrar lo urgente con la sensación de
 * terminado. Las leídas no se borran: siguen en «Leídas» para consultarlas.
 */
type Estado = 'nuevas' | 'leidas' | 'todas';
const ESTADOS: [Estado, string][] = [
  ['nuevas', 'Nuevas'],
  ['leidas', 'Leídas'],
  ['todas', 'Todas'],
];
const NIVELES_FILTRO: [number, string][] = [
  [0, 'Todos los niveles'],
  [3, 'Críticas'],
  [2, 'Advertencias'],
  [1, 'Informativas'],
];

export function PanelAlertas({ alertas }: { alertas: Alerta[] }) {
  const { panel, cerrar } = usePaneles();
  const { id: usuario } = useUsuario();
  const { data } = useJornada();
  const leerTodas = useMarcarAlertasLeidas();
  const [estado, setEstado] = useState<Estado>('nuevas');
  const [nivel, setNivel] = useState(0);
  const abierto = panel?.tipo === 'alertas';

  // Cada vez que se abre, empieza por lo nuevo
  const [antes, setAntes] = useState(abierto);
  if (abierto !== antes) {
    setAntes(abierto);
    if (abierto) {
      setEstado('nuevas');
      setNivel(0);
    }
  }

  const nuevas = alertas.filter((a) => !a.leida);
  const grupo: Record<Estado, Alerta[]> = {
    nuevas,
    leidas: alertas.filter((a) => a.leida),
    todas: alertas,
  };
  const base = grupo[estado];
  const visibles = base.filter((a) => !nivel || a.nivel === nivel);
  const enCero = estado === 'nuevas' && !nuevas.length;

  return (
    <Drawer
      open={abierto}
      onClose={cerrar}
      width="min(33rem, 100vw)"
      className="panel-alertas"
      title={
        <>
          Alertas
          <small className="panel-alertas__cuenta">
            {nuevas.length ? plural(nuevas.length, 'nueva', 'nuevas') : 'Todo al día'}
          </small>
        </>
      }
      footer={
        nuevas.length ? (
          <Button
            block
            type="primary"
            icon={<CheckOutlined />}
            loading={leerTodas.isPending}
            onClick={() =>
              leerTodas.mutate(usuario, {
                onSuccess: () => {
                  setEstado('nuevas');
                  setNivel(0);
                },
              })
            }
          >
            Limpiar todas ({nuevas.length})
          </Button>
        ) : (
          <p className="panel-alertas__listo">
            <CheckOutlined /> Sin alertas pendientes
          </p>
        )
      }
    >
      <Segmented
        block
        aria-label="Filtrar por estado"
        value={estado}
        onChange={(v) => {
          setEstado(v);
          setNivel(0);
        }}
        options={ESTADOS.map(([value, label]) => ({
          value,
          label: `${label} ${grupo[value].length}`,
        }))}
      />
      <div className="panel-alertas__niveles" role="group" aria-label="Filtrar por nivel">
        {NIVELES_FILTRO.map(([n, label]) => (
          <Tag.CheckableTag key={n} checked={nivel === n} onChange={() => setNivel(n)}>
            {label} {n ? base.filter((a) => a.nivel === n).length : base.length}
          </Tag.CheckableTag>
        ))}
      </div>
      {visibles.length ? (
        <ul className="panel-alertas__lista">
          {visibles.map((a) => (
            <FilaAlerta key={a.id} alerta={a} />
          ))}
        </ul>
      ) : enCero ? (
        <div className="panel-alertas__cero" role="status">
          <span className="panel-alertas__cero-numero" aria-hidden="true">
            0
          </span>
          <strong>Todo al día</strong>
          <p>No tiene alertas nuevas. Las que ya leyó siguen en «Leídas».</p>
        </div>
      ) : (
        <EstadoVacio
          titulo={estado === 'leidas' ? 'Aún no hay leídas' : 'Sin alertas'}
          detalle={nivel ? 'No hay avisos de este nivel.' : 'Aquí aparecerán los avisos.'}
        />
      )}
      <Collapse
        className="panel-alertas__reglas"
        bordered={false}
        items={[
          {
            key: 'reglas',
            label: 'Cuándo se genera cada alerta',
            children: (
              <dl>
                {(data ? reglas(data.tiempos) : []).map(([t, d]) => (
                  <div key={t}>
                    <dt>{t}</dt>
                    <dd>{d}</dd>
                  </div>
                ))}
              </dl>
            ),
          },
        ]}
      />
    </Drawer>
  );
}

function FilaAlerta({ alerta: a }: { alerta: Alerta }) {
  const { verOperacion } = usePaneles();
  const { id: usuario } = useUsuario();
  const leer = useMarcarAlertaLeida();
  const { clave, nombre } = NIVELES[a.nivel];
  const Icono = ICONO_NIVEL[a.nivel];
  const { op } = a;
  return (
    <li
      className={`panel-alertas__alerta panel-alertas__alerta--${clave} ${a.leida ? '' : 'panel-alertas__alerta--nueva'}`}
    >
      <Tooltip title={nombre}>
        <span className="panel-alertas__icono">
          <Icono />
          <span className="solo-lector">
            {nombre}
            {a.leida ? '' : ', sin leer'}.
          </span>
        </span>
      </Tooltip>
      <div className="panel-alertas__texto">
        <p>
          {!a.leida && <span className="panel-alertas__nueva">Nueva</span>}
          {a.msg}
        </p>
        {op && (
          <small>
            {a.proveedorNombre} · {dinero(a.valor)}
          </small>
        )}
        {a.correo && (
          <small>
            <BellOutlined /> {a.correo}
          </small>
        )}
      </div>
      <div className="panel-alertas__lado">
        <time>
          {fecha(HOY).slice(0, 5)} · {hora(a.h)}
        </time>
        <span className="panel-alertas__botones">
          {!a.leida && (
            <Tooltip title="Marcar como leída">
              <Button
                size="small"
                icon={<CheckOutlined />}
                aria-label={`Marcar como leída: ${a.msg}`}
                onClick={() => leer.mutate({ id: a.id, usuario })}
              />
            </Tooltip>
          )}
          {op && (
            <Button size="small" aria-label={`Ver ${op}`} onClick={() => verOperacion(op)}>
              Ver
            </Button>
          )}
        </span>
      </div>
    </li>
  );
}
