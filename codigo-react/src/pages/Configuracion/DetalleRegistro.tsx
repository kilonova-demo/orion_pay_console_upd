import { EditOutlined, EyeOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { Button, Tabs } from 'antd';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CFG_TABLAS, esPrueba, type ClavePrueba, type Registro } from '@/domain/configuracion';
import { useConfiguracion } from '@/hooks/usePagos';
import { DialogoEditar, DialogoMotivo, DialogoPrueba, useSubtitulo } from './DialogosRegistro';
import { EditorMensaje } from './EditorMensaje';
import { BotonesFlujo, FichaRegistro } from './FichaRegistro';
import { TablaRegistros } from './TablaRegistros';
import { useEstadoRegistro } from './useEstadoRegistro';
import './DetalleRegistro.css';

/** Un registro con sus tablas de detalle en pestañas: canales, listas, mensajes, terceros… */
export function DetalleRegistro({ tabla, registro: r }: { tabla: string; registro: Registro }) {
  const cfg = useConfiguracion();
  const subtitulo = useSubtitulo();
  const estado = useEstadoRegistro();
  const [params, setParams] = useSearchParams();
  const [editando, setEditando] = useState(false);
  const [prueba, setPrueba] = useState<ClavePrueba | null>(null);
  if (!cfg) return null;
  const t = CFG_TABLAS[tabla];
  const esMensaje = tabla === 'mensajes';

  return (
    <>
      <div className="detalle-registro">
        <div>
          <h2>{cfg.titulo(tabla, r)}</h2>
          <p className="texto-suave">{subtitulo(tabla, r)}</p>
        </div>
        <div className="detalle-registro__acciones">
          <BotonesFlujo tabla={tabla} registro={r} alMover={(x) => estado.transitar(tabla, r, x)} />
          {t.extra?.filter(esPrueba).map(([cual, dice]) => (
            <Button
              key={cual}
              icon={cual === 'vista-direccion' ? <EyeOutlined /> : <PlayCircleOutlined />}
              onClick={() => setPrueba(cual)}
            >
              {dice}
            </Button>
          ))}
          {!!t.estado && (
            <Button onClick={() => estado.cambiarActivo(tabla, r)}>
              {r.activo ? 'Inactivar' : 'Reactivar'}
            </Button>
          )}
          {!esMensaje && (
            <Button type="primary" icon={<EditOutlined />} onClick={() => setEditando(true)}>
              Editar
            </Button>
          )}
        </div>
      </div>
      <Tabs
        activeKey={params.get('pestana') ?? 'datos'}
        onChange={(k) => setParams(k === 'datos' ? {} : { pestana: k }, { replace: true })}
        destroyOnHidden
        items={[
          {
            key: 'datos',
            label: esMensaje ? 'Mensaje' : 'Datos generales',
            children: esMensaje ? (
              <EditorMensaje registro={r} />
            ) : (
              <FichaRegistro tabla={tabla} registro={r} />
            ),
          },
          ...(t.hijos ?? []).map((h) => ({
            key: h,
            label: CFG_TABLAS[h].nombre,
            children: (
              <TablaRegistros
                key={`${h}:${r.n}:${params.get('q') ?? ''}`}
                tabla={h}
                padre={r.n}
                buscado={params.get('q') ?? undefined}
              />
            ),
          })),
        ]}
      />
      {editando && (
        <DialogoEditar tabla={tabla} registro={r} padre={r.p} alCerrar={() => setEditando(false)} />
      )}
      {prueba && (
        <DialogoPrueba tabla={tabla} registro={r} cual={prueba} alCerrar={() => setPrueba(null)} />
      )}
      {estado.motivo && (
        <DialogoMotivo
          pedido={estado.motivo}
          ocupado={estado.ocupado}
          alCerrar={estado.cancelarMotivo}
        />
      )}
    </>
  );
}
