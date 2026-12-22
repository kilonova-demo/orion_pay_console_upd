import { CheckOutlined, MailOutlined } from '@ant-design/icons';
import { Button, Collapse, Drawer, Segmented, Tooltip } from 'antd';
import { useState } from 'react';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { ICONO_NIVEL } from '@/components/iconos';
import { dinero, fecha, hora } from '@/domain/formato';
import { HOY, NIVELES } from '@/domain/parametros';
import { useJornada, useMarcarAlertasLeidas } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import type { Alerta, Tiempos } from '@/types/pagos';
import './PanelAlertas.css';

/** Los tiempos son los que jefatura definió en Configuración. */
const reglas = (t: Tiempos) => [
  [
    'Informativa',
    `${t.informativa} min antes de vencer, y en cada asignación. Solo en la plataforma.`,
  ],
  [
    'Advertencia',
    `${t.advertencia} min antes de vencer. Correo de recordatorio, que en autorización se repite cada ${t.recordatorioCada} min.`,
  ],
  ['Crítica', 'Al vencer el plazo de la etapa. Se escala por correo a jefatura.'],
  [
    'Cierre bancario',
    `Desde las ${hora(t.cierreBanco - t.avisoCierre)}, todo lo que se paga hoy sube a advertencia; a las ${hora(t.cierreBanco)}, a crítica.`,
  ],
];

export function PanelAlertas({ alertas }: { alertas: Alerta[] }) {
  const { panel, cerrar } = usePaneles();
  const { id: usuario } = useUsuario();
  const { data } = useJornada();
  const leerTodas = useMarcarAlertasLeidas();
  const [nivel, setNivel] = useState(0);

  const cuantas = (n: number) => alertas.filter((a) => a.nivel === n).length;
  const visibles = alertas.filter((a) => !nivel || a.nivel === nivel);
  const filtro = (label: string, n: number, total: number) => ({
    value: n,
    label: `${label} ${total}`,
  });

  return (
    <Drawer
      open={panel?.tipo === 'alertas'}
      onClose={cerrar}
      width="min(33rem, 100vw)"
      className="panel-alertas"
      title={
        <>
          Alertas
          <small className="panel-alertas__cuenta">
            {alertas.filter((a) => !a.leida).length} sin leer
          </small>
        </>
      }
      footer={
        <Button block icon={<CheckOutlined />} onClick={() => leerTodas.mutate(usuario)}>
          Marcar todas como leídas
        </Button>
      }
    >
      <Segmented
        block
        aria-label="Filtrar por nivel"
        value={nivel}
        onChange={setNivel}
        options={[
          filtro('Todas', 0, alertas.length),
          filtro('Críticas', 3, cuantas(3)),
          filtro('Advertencias', 2, cuantas(2)),
          filtro('Informativas', 1, cuantas(1)),
        ]}
      />
      {visibles.length ? (
        <ul className="panel-alertas__lista">
          {visibles.map((a) => (
            <FilaAlerta key={a.id} alerta={a} />
          ))}
        </ul>
      ) : (
        <EstadoVacio titulo="Sin alertas" detalle="No hay avisos de este nivel." />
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
        <p>{a.msg}</p>
        {op && (
          <small>
            {a.proveedorNombre} · {dinero(a.valor)}
          </small>
        )}
        {a.correo && (
          <small>
            <MailOutlined /> {a.correo}
          </small>
        )}
      </div>
      <div className="panel-alertas__lado">
        <time>
          {fecha(HOY).slice(0, 5)} · {hora(a.h)}
        </time>
        {op && (
          <Button size="small" aria-label={`Ver ${op}`} onClick={() => verOperacion(op)}>
            Ver
          </Button>
        )}
      </div>
    </li>
  );
}
