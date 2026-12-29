import {
  CheckOutlined,
  FileTextOutlined,
  RollbackOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Descriptions,
  Input,
  Modal,
  Select,
  Steps,
  Tag,
  Timeline,
  type DescriptionsProps,
} from 'antd';
import { useEffect, useState } from 'react';
import { Recorrido } from '@/components/DetalleOperacion/DetalleOperacion';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { BloquePresencia } from '@/components/Presencia/Presencia';
import { CampoUrgencia } from '@/components/Urgencia/Urgencia';
import { dinero, hora, plural } from '@/domain/formato';
import {
  cbNombreTipo,
  controlDe,
  genteDe,
  MOD_PENDIENTE,
  modAcciones,
  modEtapas,
  modRelevos,
  modVerbo,
  nombreModulo,
  tareasDe,
  type Resolucion,
  type TareaModuloVista,
} from '@/domain/modulos';
import { NIVELES } from '@/domain/parametros';
import {
  useCatalogos,
  useJornada,
  useMarcarVista,
  useOcupar,
  useReasignarTarea,
  useResolverTarea,
  useTomar,
} from '@/hooks/usePagos';
import { AvisoPendiente } from '@/pages/Configuracion/Pendiente';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import './DetalleTarea.css';

/** Detalle de una tarea de Créditos, Compras, Contratos o Comprobantes, con sus acciones. */
export function DetalleTarea() {
  const { panel, cerrar, verOperacion } = usePaneles();
  const { id: usuario, esJefe } = useUsuario();
  const { data } = useJornada();
  const { mutate: marcarVista } = useMarcarVista();
  const id = panel?.tipo === 'tarea' && 'id' in panel ? panel.id : undefined;
  const recorrido = id && panel && 'recorrido' in panel ? panel.recorrido : undefined;
  const t = data?.tareas.find((x) => x.id === id);

  useEffect(() => {
    if (id) marcarVista({ id, usuario });
  }, [id, usuario, marcarVista]);
  useOcupar(id, usuario);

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
          {modEtapas(t)[t.etapa]}
        </Tag>
        <IndicadorPlazo
          operacion={{
            plazo: t.plazo,
            vista: true,
            etapa: ['devolver', 'rechazar'].includes(t.cerrada?.como ?? '')
              ? 'rechazada'
              : 'pagada',
          }}
        />
        <CampoUrgencia
          id={t.id}
          urgencia={t.urgencia}
          puede={!t.cerrada && (t.asig === usuario || esJefe)}
        />
        {recorrido && <Recorrido id={t.id} lista={recorrido} alIr={verOperacion} />}
      </div>
      <Contenido key={t.id} tarea={t} alCerrar={cerrar} />
    </Modal>
  );
}

function Contenido({ tarea: t, alCerrar }: { tarea: TareaModuloVista; alCerrar: () => void }) {
  const { usuarios, nombreDe } = useCatalogos();
  const { id: usuario, esJefe } = useUsuario();
  const { data } = useJornada();
  const resolver = useResolverTarea();
  const reasignar = useReasignarTarea();
  const tomar = useTomar();
  const [elegido, setElegido] = useState<string>();
  const [nota, setNota] = useState('');
  const [error, setError] = useState('');
  const mia = t.asig === usuario && !t.cerrada;
  const cb = t.modulo === 'comprobantes';
  const etapas = modEtapas(t);
  const acciones = mia ? modAcciones(t) : [];
  const relevos = mia || t.cerrada ? [] : modRelevos(t, genteDe(usuarios));
  const destino = elegido ?? relevos[0];
  // Por corregir: la devolvieron o la rechazaron
  const devuelta = !!t.motivo || ['devolver', 'rechazar'].includes(t.cerrada?.como ?? '');
  const ayudaNota = !acciones.length
    ? '(opcional)'
    : acciones.includes('rechazar')
      ? '(obligatorio para devolver o rechazar)'
      : '(obligatorio para devolver)';
  const terminar = (como: Resolucion) =>
    resolver.mutate(
      { id: t.id, usuario, como, nota },
      {
        onSuccess: alCerrar,
        onError: (e) =>
          setError(e instanceof ErrorValidacion ? Object.values(e.errores)[0] : e.message),
      },
    );
  const datos: DescriptionsProps['items'] = [
    ['Tercero', t.tercero],
    ['Negocio', t.negocio],
    ['Iniciada por', nombreDe(t.inicia)],
    ['Responsable', nombreDe(t.asig)],
    ...t.datos,
  ].map(([label, children]) => ({ key: label, label, children }));
  if (cb)
    datos.unshift({
      key: 'tipo',
      label: 'Tipo de comprobante',
      children: (
        <span className="detalle-tarea__tipo">
          {cbNombreTipo(t)}
          <small>{controlDe(t)}</small>
        </span>
      ),
    });
  const marca = (i: number) => {
    if (i < t.etapa || (i === t.etapa && t.cerrada && !devuelta)) return <CheckOutlined />;
    return i === t.etapa && devuelta ? <RollbackOutlined /> : <span>{i + 1}</span>;
  };

  return (
    <>
      <div className="detalle-tarea" tabIndex={0} role="group" aria-label="Detalle de la tarea">
        <BloquePresencia id={t.id} />
        {!cb && <AvisoPendiente texto={MOD_PENDIENTE} />}
        {t.motivo && (
          <Alert
            className="detalle-operacion__correccion"
            type="info"
            showIcon
            message="Corrección solicitada"
            description={t.motivo}
          />
        )}
        <Steps
          className={`recorrido ${devuelta ? 'recorrido--devuelta' : ''}`}
          size="small"
          labelPlacement="vertical"
          responsive={false}
          current={t.etapa}
          items={etapas.map((title, i) => ({
            title,
            description: i === t.etapa && !(cb && t.cerrada) ? nombreDe(t.asig) : '',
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
            items={datos}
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
              Comentario <small>{ayudaNota}</small>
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
        {esJefe && data && relevos.length > 0 && (
          <label className="detalle-tarea__nota">
            <span>Pasar a otra persona</span>
            <Select
              value={destino}
              onChange={setElegido}
              options={relevos.map((u) => ({
                value: u,
                label: `${nombreDe(u)} (${plural(tareasDe(data, usuarios, u).length, 'tarea', 'tareas')})`,
              }))}
            />
          </label>
        )}
      </div>
      <footer className="detalle-tarea__pie">
        {mia ? (
          <>
            {acciones.includes('rechazar') && (
              <Button danger disabled={resolver.isPending} onClick={() => terminar('rechazar')}>
                Rechazar
              </Button>
            )}
            {acciones.includes('devolver') && (
              <Button
                icon={<RollbackOutlined />}
                disabled={resolver.isPending}
                onClick={() => terminar('devolver')}
              >
                Devolver
              </Button>
            )}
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
          <>
            <Button onClick={alCerrar}>Cerrar</Button>
            {esJefe && destino && (
              <Button
                type="primary"
                icon={<TeamOutlined />}
                loading={reasignar.isPending}
                onClick={() =>
                  reasignar.mutate({ id: t.id, destino, usuario }, { onSuccess: alCerrar })
                }
              >
                Reasignar
              </Button>
            )}
            {!esJefe && t.plazo.nivel === 3 && relevos.includes(usuario) && (
              <Button
                type="primary"
                icon={<UserOutlined />}
                loading={tomar.isPending}
                onClick={() => tomar.mutate({ id: t.id, usuario }, { onSuccess: alCerrar })}
              >
                Tomar la tarea
              </Button>
            )}
          </>
        )}
      </footer>
    </>
  );
}
