import { CheckOutlined, FileTextOutlined, RollbackOutlined } from '@ant-design/icons';
import { Button, Descriptions, Input, Modal, Steps, Tag, Timeline } from 'antd';
import { useEffect, useState } from 'react';
import { Recorrido } from '@/components/DetalleOperacion/DetalleOperacion';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { dinero, hora } from '@/domain/formato';
import {
  MOD_ETAPAS,
  MOD_PENDIENTE,
  modVerbo,
  nombreModulo,
  type Resolucion,
  type TareaModuloVista,
} from '@/domain/modulos';
import { NIVELES } from '@/domain/parametros';
import { useCatalogos, useJornada, useMarcarVista, useResolverTarea } from '@/hooks/usePagos';
import { AvisoPendiente } from '@/pages/Configuracion/Pendiente';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import './DetalleTarea.css';

/** Detalle de una tarea de Créditos, Compras o Contratos, con sus acciones. */
export function DetalleTarea() {
  const { panel, cerrar, verOperacion } = usePaneles();
  const { id: usuario } = useUsuario();
  const { data } = useJornada();
  const { mutate: marcarVista } = useMarcarVista();
  const id = panel?.tipo === 'tarea' && 'id' in panel ? panel.id : undefined;
  const recorrido = id && panel && 'recorrido' in panel ? panel.recorrido : undefined;
  const t = data?.tareas.find((x) => x.id === id);

  useEffect(() => {
    if (id) marcarVista({ id, usuario });
  }, [id, usuario, marcarVista]);

  if (!t) return null;
  return (
    <Modal
      open
      onCancel={cerrar}
      width="min(48rem, calc(100vw - 2rem))"
      centered
      className={`detalle-operacion detalle-operacion--${t.plazo.cerrada ? 'atiempo' : NIVELES[t.plazo.nivel].clave}`}
      footer={null}
      title={
        <div className="detalle-operacion__cabeza">
          <div>
            {t.titulo}
            <p className="detalle-operacion__subtitulo">
              {t.id} · {nombreModulo(t.modulo)}
            </p>
          </div>
          <p className="detalle-operacion__valor">{dinero(t.valor)}</p>
        </div>
      }
    >
      <div className="detalle-operacion__estado">
        <Tag bordered={false} icon={<FileTextOutlined />} className="etiqueta-etapa">
          {MOD_ETAPAS[t.modulo][t.etapa]}
        </Tag>
        <IndicadorPlazo
          operacion={{
            plazo: t.plazo,
            vista: true,
            etapa: t.cerrada?.como === 'devolver' ? 'rechazada' : 'pagada',
          }}
        />
        {recorrido && <Recorrido id={t.id} lista={recorrido} alIr={verOperacion} />}
      </div>
      <Contenido key={t.id} tarea={t} alCerrar={cerrar} />
    </Modal>
  );
}

function Contenido({ tarea: t, alCerrar }: { tarea: TareaModuloVista; alCerrar: () => void }) {
  const { nombreDe } = useCatalogos();
  const { id: usuario } = useUsuario();
  const resolver = useResolverTarea();
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const mia = t.asig === usuario && !t.cerrada;
  const devuelta = t.cerrada?.como === 'devolver';
  const terminar = (como: Resolucion) =>
    resolver.mutate(
      { id: t.id, usuario, como, nota },
      {
        onSuccess: alCerrar,
        onError: (e) =>
          setError(e instanceof ErrorValidacion ? Object.values(e.errores)[0] : e.message),
      },
    );
  const datos: [string, string][] = [
    ['Tercero', t.tercero],
    ['Negocio', t.negocio],
    ['Iniciada por', nombreDe(t.inicia)],
    ['Responsable', nombreDe(t.asig)],
    ...t.datos,
  ];
  const marca = (i: number) => {
    if (i < t.etapa || (i === t.etapa && t.cerrada && !devuelta)) return <CheckOutlined />;
    return i === t.etapa && devuelta ? <RollbackOutlined /> : <span>{i + 1}</span>;
  };

  return (
    <>
      <div className="detalle-tarea" tabIndex={0} role="group" aria-label="Detalle de la tarea">
        <AvisoPendiente texto={MOD_PENDIENTE} />
        <Steps
          className={`recorrido ${devuelta ? 'recorrido--devuelta' : ''}`}
          size="small"
          labelPlacement="vertical"
          responsive={false}
          current={t.etapa}
          items={MOD_ETAPAS[t.modulo].map((title, i) => ({
            title,
            description: i === t.etapa ? nombreDe(t.asig) : '',
            icon: <span className="recorrido__marca">{marca(i)}</span>,
          }))}
        />
        <section>
          <h3>Datos</h3>
          <Descriptions
            className="datos-operacion"
            layout="vertical"
            size="small"
            colon={false}
            column={{ xs: 1, sm: 3 }}
            items={datos.map(([label, children]) => ({ key: label, label, children }))}
          />
        </section>
        <section>
          <h3>Documentos</h3>
          <ul className="detalle-tarea__documentos">
            {t.documentos.map((d) => (
              <li key={d}>
                <FileTextOutlined /> <span>{d}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>Historial</h3>
          <Timeline
            className="detalle-operacion__historial"
            items={[...t.hist].reverse().map((h, i) => ({
              key: i,
              color: h.u === 'sistema' ? 'gray' : 'blue',
              children: (
                <div className="detalle-operacion__movimiento">
                  <time>{hora(h.h)}</time>
                  <div>
                    <strong>{h.a}</strong>
                    <small>{nombreDe(h.u)}</small>
                    {h.d && <p>{h.d}</p>}
                  </div>
                </div>
              ),
            }))}
          />
        </section>
        {mia && (
          <label className="detalle-tarea__nota">
            <span>
              Comentario <small>(obligatorio para devolver)</small>
            </span>
            <Input.TextArea
              rows={2}
              maxLength={500}
              value={nota}
              status={error ? 'error' : undefined}
              onChange={(e) => {
                setNota(e.target.value);
                setError('');
              }}
            />
            {error && (
              <span className="campo-error" role="alert">
                {error}
              </span>
            )}
          </label>
        )}
      </div>
      <footer className="detalle-tarea__pie">
        {mia ? (
          <>
            <Button
              icon={<RollbackOutlined />}
              disabled={resolver.isPending}
              onClick={() => terminar('devolver')}
            >
              Devolver
            </Button>
            <Button
              type="primary"
              icon={<CheckOutlined />}
              loading={resolver.isPending}
              onClick={() => terminar('aprobar')}
            >
              {modVerbo(t)}
            </Button>
          </>
        ) : (
          <Button onClick={alCerrar}>Cerrar</Button>
        )}
      </footer>
    </>
  );
}
