import { App, Button, Form } from 'antd';
import { useState } from 'react';
import type { Campo, Valores } from '@/domain/configuracion';
import { useConfiguracion } from '@/hooks/usePagos';
import { CamposFormulario } from './CamposFormulario';

const CUADRANTES = ['Norte', 'Sur', 'Este', 'Oeste'];

/** Arma una dirección de Colombia por partes. Va dentro de otro formulario, así que no es un form. */
export function AsistenteDireccion({ alUsar }: { alUsar: (direccion: string) => void }) {
  const cfg = useConfiguracion();
  const { notification } = App.useApp();
  const [form] = Form.useForm<Valores>();
  const [v, setV] = useState<Valores>({});
  const [abierto, setAbierto] = useState(false);
  if (!cfg) return null;
  const campos: Campo[] = [
    { k: 'via', t: 'Tipo de vía', tipo: 'lista', req: 1, ops: cfg.opcionesAsistente('Vía') },
    { k: 'numero', t: 'Número', tipo: 'numero', req: 1 },
    { k: 'letra', t: 'Letra', tipo: 'texto', max: 2 },
    { k: 'bis', t: 'Bis', tipo: 'si' },
    { k: 'cuadrante', t: 'Cuadrante', tipo: 'lista', ops: CUADRANTES, vacio: 'Ninguno' },
    { k: 'generadora', t: 'Vía generadora', tipo: 'numero', req: 1 },
    { k: 'letra2', t: 'Letra de la generadora', tipo: 'texto', max: 2 },
    { k: 'placa', t: 'Placa', tipo: 'numero', req: 1 },
    {
      k: 'cuadrante2',
      t: 'Cuadrante de la placa',
      tipo: 'lista',
      ops: CUADRANTES,
      vacio: 'Ninguno',
    },
    {
      k: 'complemento',
      t: 'Complemento',
      tipo: 'lista',
      ops: cfg.opcionesAsistente('Unidad'),
      vacio: 'Ninguno',
    },
    { k: 'valor', t: 'Número del complemento', tipo: 'texto', max: 20 },
  ];
  const direccion = cfg.armarDireccion(v);
  const usar = () => {
    if (!direccion) {
      notification.warning({
        message: 'Faltan datos de la dirección',
        description: 'Complete tipo de vía, número, vía generadora y placa.',
      });
      return;
    }
    alUsar(direccion);
    form.resetFields();
    setV({});
    setAbierto(false);
  };
  return (
    <details
      className="asistente-direccion"
      open={abierto}
      onToggle={(e) => setAbierto(e.currentTarget.open)}
    >
      <summary>Armar con el asistente</summary>
      <Form
        component={false}
        name="armar"
        form={form}
        layout="vertical"
        requiredMark={false}
        onValuesChange={(_, todos) => setV(todos)}
      >
        <CamposFormulario form={form} campos={campos} valores={v} />
      </Form>
      <p className="asistente-direccion__vista">
        Dirección: <strong>{direccion || '—'}</strong>
      </p>
      <Button onClick={usar}>Usar esta dirección</Button>
    </details>
  );
}
