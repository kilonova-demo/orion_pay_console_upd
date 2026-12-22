import {
  CheckOutlined,
  CommentOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Button, Checkbox, Input, Modal, Table, type TableColumnsType } from 'antd';
import { useState } from 'react';
import { AccionOperacion } from '@/components/AccionOperacion/AccionOperacion';
import { EtiquetaEtapa } from '@/components/EtiquetaEtapa/EtiquetaEtapa';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { dinero, plural } from '@/domain/formato';
import { NIVELES } from '@/domain/parametros';
import { debeJustificar, firmaPendiente } from '@/domain/reglas';
import { tipoDe } from '@/domain/tipologias';
import { useAutorizarVarias } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import type { OperacionVista } from '@/types/pagos';

/** La cola de la persona como tabla, con la acción homologada y la autorización en bloque. */
export function TablaBandeja({ cola }: { cola: OperacionVista[] }) {
  const usuario = useUsuario();
  const { verOperacion } = usePaneles();
  const { reciente } = useTiempoReal();
  const firmables = cola.filter((o) => o.etapa === 'autorizacion' && firmaPendiente(o, usuario.id));
  const [elegidas, setElegidas] = useState<string[]>([]);
  const vigentes = elegidas.filter((id) => firmables.some((o) => o.id === id));
  const [abierto, setAbierto] = useState(false);
  const masiva = firmables.length > 1;

  const columnas: TableColumnsType<OperacionVista> = [
    {
      title: 'Plazo',
      key: 'plazo',
      width: 180,
      render: (_, o) => <IndicadorPlazo operacion={o} barra />,
    },
    {
      title: 'Operación',
      key: 'id',
      render: (_, o) => (
        <>
          <Button type="link" onClick={() => verOperacion(o.id)}>
            {o.id}
          </Button>
          <small>{o.lineas[0].desc}</small>
          <small className="tipo-operacion">{tipoDe(o).nombre}</small>
          {debeJustificar(o) && (
            <p className="bandeja__motivo bandeja__motivo--vencida">
              <CommentOutlined /> Vencida: explique el motivo al continuar
            </p>
          )}
          {o.listas.resultado === 'posible' && (
            <p className="bandeja__motivo bandeja__motivo--listas">
              <SafetyCertificateOutlined /> Posible coincidencia en listas cautelares
            </p>
          )}
          {o.etapa === 'devuelta' && (
            <p className="bandeja__motivo">
              <RollbackOutlined /> {o.motivo}
            </p>
          )}
        </>
      ),
    },
    {
      title: 'Proveedor',
      key: 'proveedor',
      render: (_, o) => (
        <>
          {o.proveedorNombre}
          <small>{o.negocioNombre}</small>
        </>
      ),
    },
    { title: 'Etapa', key: 'etapa', render: (_, o) => <EtiquetaEtapa etapa={o.etapa} /> },
    {
      title: 'Valor neto',
      key: 'valor',
      align: 'right',
      render: (_, o) => <span className="bandeja__valor">{dinero(o.valor)}</span>,
    },
    {
      title: 'Acciones',
      key: 'acciones',
      align: 'right',
      render: (_, o) => <AccionOperacion operacion={o} />,
    },
  ];

  return (
    <>
      {masiva && (
        <div className="bandeja__masiva">
          <Checkbox
            checked={vigentes.length === firmables.length}
            indeterminate={vigentes.length > 0 && vigentes.length < firmables.length}
            onChange={(e) => setElegidas(e.target.checked ? firmables.map((o) => o.id) : [])}
          >
            Elegir todas las que esperan su firma
          </Checkbox>
          <Button
            type="primary"
            size="small"
            icon={<CheckOutlined />}
            disabled={!vigentes.length}
            onClick={() => setAbierto(true)}
          >
            Autorizar seleccionadas ({vigentes.length})
          </Button>
        </div>
      )}
      <Table<OperacionVista>
        rowKey="id"
        columns={columnas}
        dataSource={cola}
        pagination={false}
        scroll={{ x: 820 }}
        rowClassName={(o) =>
          `bandeja__fila--${NIVELES[o.plazo.nivel].clave} ${o.id === reciente ? 'bandeja__fila--reciente' : ''}`
        }
        rowSelection={
          masiva
            ? {
                selectedRowKeys: vigentes,
                onChange: (k) => setElegidas(k as string[]),
                getCheckboxProps: (o) => ({
                  disabled: !firmables.includes(o),
                  'aria-label': `Elegir ${o.id}`,
                }),
                hideSelectAll: true,
              }
            : undefined
        }
      />
      {abierto && (
        <DialogoMasivo
          ops={firmables.filter((o) => vigentes.includes(o.id))}
          alCerrar={(hecho) => {
            setAbierto(false);
            if (hecho) setElegidas([]);
          }}
        />
      )}
    </>
  );
}

function DialogoMasivo({
  ops,
  alCerrar,
}: {
  ops: OperacionVista[];
  alCerrar: (hecho: boolean) => void;
}) {
  const usuario = useUsuario();
  const autorizar = useAutorizarVarias();
  const [retraso, setRetraso] = useState('');
  const [error, setError] = useState('');
  const vencidas = ops.filter(debeJustificar);
  const total = ops.reduce((s, o) => s + o.valor, 0);

  const confirmar = () => {
    if (vencidas.length && retraso.trim().length < 10)
      return setError('Explique por qué se vencieron, con al menos 10 caracteres.');
    autorizar.mutate(
      { ids: ops.map((o) => o.id), usuario: usuario.id, retraso },
      {
        onSuccess: () => alCerrar(true),
        onError: (e) =>
          setError(e instanceof ErrorValidacion ? Object.values(e.errores)[0] : e.message),
      },
    );
  };
  return (
    <Modal
      open
      title={`Autorizar ${plural(ops.length, 'operación', 'operaciones')}`}
      okText={`Autorizar ${ops.length}`}
      cancelText="Cancelar"
      okButtonProps={{ icon: <CheckOutlined />, loading: autorizar.isPending }}
      onOk={confirmar}
      onCancel={() => alCerrar(false)}
    >
      <p>Suman {dinero(total)}</p>
      <ul className="bandeja__lista-masiva">
        {ops.map((o) => (
          <li key={o.id}>
            <span>
              <strong>{o.id}</strong>
              <small>
                {o.proveedorNombre} · {tipoDe(o).nombre}
              </small>
            </span>
            <span className="bandeja__valor">{dinero(o.valor)}</span>
          </li>
        ))}
      </ul>
      {vencidas.length > 0 && (
        <label className="bandeja__retraso">
          Por qué se vencieron {vencidas.map((o) => o.id).join(', ')}
          <Input.TextArea
            rows={2}
            maxLength={500}
            value={retraso}
            status={error ? 'error' : undefined}
            onChange={(e) => {
              setRetraso(e.target.value);
              setError('');
            }}
          />
        </label>
      )}
      {error && (
        <p className="campo-error" role="alert">
          {error}
        </p>
      )}
      <p className="texto-suave">
        Su firma queda en cada operación. Las que necesitan otra firma siguen esperándola.
      </p>
    </Modal>
  );
}
