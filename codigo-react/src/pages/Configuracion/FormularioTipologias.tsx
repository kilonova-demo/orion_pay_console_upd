import { SafetyCertificateOutlined } from '@ant-design/icons';
import { Button, Checkbox, Table } from 'antd';
import { useRef, useState } from 'react';
import { dinero, duracion } from '@/domain/formato';
import {
  ORDEN_SECCIONES,
  REGLAS_FIRMAS,
  SECCIONES,
  textoFirmas,
  tiempoObjetivo,
  tipologias,
  TIPOLOGIAS_INICIALES,
} from '@/domain/tipologias';
import { useGuardarTipologias, useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { Seccion, Tipologia } from '@/types/pagos';
import { DatosTipo } from './DatosTipo';

/** Matriz de tipos de operación: qué secciones pide cada uno en Nueva operación. */
export function FormularioTipologias() {
  const usuario = useUsuario();
  const { data } = useJornada();
  const guardar = useGuardarTipologias();
  const [tipos, setTipos] = useState<Record<string, Tipologia>>(() =>
    structuredClone(data?.tipologias ?? tipologias()),
  );
  const [conDatos, setConDatos] = useState('PSC');
  const datos = useRef<HTMLElement>(null);
  const verDatos = (id: string) => {
    setConDatos(id);
    datos.current?.scrollIntoView({ block: 'start' });
    datos.current?.querySelector('input')?.focus({ preventScroll: true });
  };
  const alternar = (id: string, s: Seccion, si: boolean) =>
    setTipos({
      ...tipos,
      [id]: {
        ...tipos[id],
        secciones: si
          ? ORDEN_SECCIONES.filter((x) => x === s || tipos[id].secciones.includes(x))
          : tipos[id].secciones.filter((x) => x !== s),
      },
    });

  return (
    <div className="tipologias">
      <p className="texto-suave">
        Marque qué pide cada tipo de operación. El formulario de <strong>Nueva operación</strong>{' '}
        muestra solo esas secciones. Fideicomiso, beneficiario, moneda y valor van siempre.
      </p>
      <Table
        rowKey="id"
        pagination={false}
        scroll={{ x: 'max-content' }}
        dataSource={Object.entries(tipos).map(([id, t]) => ({ id, ...t }))}
        columns={[
          {
            title: 'Tipo de operación',
            key: 'tipo',
            fixed: 'left',
            render: (_, t) => (
              <>
                <strong>{t.nombre}</strong>
                <small className="tipologias__detalle">{t.detalle}</small>
                <Button
                  type="link"
                  size="small"
                  className="tipologias__ver"
                  aria-label={`Ver datos de ${t.nombre}`}
                  onClick={() => verDatos(t.id)}
                >
                  Ver datos
                </Button>
              </>
            ),
          },
          ...ORDEN_SECCIONES.map((s) => ({
            title: SECCIONES[s].nombre,
            key: s,
            align: 'center' as const,
            render: (_: unknown, t: Tipologia & { id: string }) => (
              <Checkbox
                checked={t.secciones.includes(s)}
                aria-label={`${t.nombre}: ${SECCIONES[s].nombre}`}
                onChange={(e) => alternar(t.id, s, e.target.checked)}
              />
            ),
          })),
          {
            title: 'Tiempo objetivo',
            key: 'tiempo',
            align: 'right',
            render: (_, t) =>
              data && (
                <>
                  {duracion(tiempoObjetivo(t.id, t, data.tiempos))}
                  <small className="tipologias__detalle">
                    {t.secciones.includes('autorizacion')
                      ? 'Firmas según monto'
                      : 'Sin autorización'}
                  </small>
                </>
              ),
          },
        ]}
      />
      <DatosTipo ref={datos} tipos={tipos} elegido={conDatos} alElegir={setConDatos} />
      <h2 className="tipologias__titulo">Firmas según el monto</h2>
      <ul className="tipologias__reglas">
        {REGLAS_FIRMAS.map((r, i) => (
          <li key={r.hasta}>
            <SafetyCertificateOutlined />
            <span>
              {i ? `Más de ${dinero(REGLAS_FIRMAS[i - 1].hasta)}` : `Hasta ${dinero(r.hasta)}`}
            </span>
            <strong>{textoFirmas(r.firmas)}</strong>
          </li>
        ))}
        <li>
          <SafetyCertificateOutlined />
          <span>Pago con contrato y presupuesto</span>
          <strong>Siempre 2 firmas</strong>
        </li>
      </ul>
      <div className="tipologias__acciones">
        <Button onClick={() => setTipos(structuredClone(TIPOLOGIAS_INICIALES))}>
          Volver a los valores iniciales
        </Button>
        <Button
          type="primary"
          loading={guardar.isPending}
          onClick={() => guardar.mutate({ tipologias: tipos, usuario: usuario.id })}
        >
          Guardar tipos de operación
        </Button>
      </div>
    </div>
  );
}
