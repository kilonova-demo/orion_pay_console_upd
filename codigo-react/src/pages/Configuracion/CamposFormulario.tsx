import { Checkbox, Form, Input, InputNumber, Select, type FormInstance } from 'antd';
import { Fragment } from 'react';
import type { Campo, Opcion, Valores } from '@/domain/configuracion';
import { llano } from '@/domain/formato';
import { useConfiguracion } from '@/hooks/usePagos';
import { CampoFecha } from '@/pages/Operacion/campos';
import { AsistenteDireccion } from './AsistenteDireccion';
import { EtiquetaPendiente } from './Pendiente';
import './CamposFormulario.css';

interface Props {
  form: FormInstance<Valores>;
  campos: Campo[];
  valores: Valores;
  /** Registro ya creado: los campos fijos no se editan. */
  editando?: boolean;
  /** Valores que se asignan solos. */
  calculado?: Valores;
  /** País de la dirección, si se puede armar con el asistente. */
  paisAsistente?: string;
  opciones?: (c: Campo) => Opcion[] | undefined;
}

/** Lo que depende de un campo deja de valer cuando ese campo cambia. */
export function limpiarDependientes(
  form: FormInstance<Valores>,
  campos: Campo[],
  cambios: Valores,
) {
  const claves = Object.keys(cambios);
  campos
    .filter(
      (c) =>
        (c.dep && claves.includes(c.dep[0])) ||
        (c.filtroPersona && claves.some((k) => ['pais', 'persona'].includes(k))),
    )
    .forEach((c) => form.setFieldValue(c.k, ''));
}
/** Pasa los errores del servidor a cada campo y lleva la vista al primero. */
export function mostrarErrores(form: FormInstance<Valores>, errores: Record<string, string>) {
  form.setFields(Object.entries(errores).map(([name, m]) => ({ name, errors: [m] })));
  const [primero] = Object.keys(errores);
  if (primero) form.scrollToField(primero, { focus: true, block: 'nearest' });
}

/** Campos de una tabla de configuración, según su tipo. Las listas largas se pueden buscar. */
export function CamposFormulario({
  form,
  campos,
  valores,
  editando,
  calculado,
  paisAsistente,
  opciones,
}: Props) {
  const cfg = useConfiguracion();
  if (!cfg) return null;

  const control = (c: Campo) => {
    if ((editando && c.fijo) || c.calculado) return <Input readOnly />;
    switch (c.tipo) {
      case 'area':
        return <Input.TextArea rows={2} maxLength={c.max ?? 500} />;
      case 'numero':
        return <InputNumber precision={0} min={undefined} />;
      case 'decimal':
        return (
          <InputNumber<number>
            decimalSeparator=","
            formatter={(v) => `${v ?? ''}`.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
            parser={(v) => Number((v ?? '').replace(/\./g, '').replace(',', '.'))}
            placeholder={c.ej && `Ej.: ${c.ej}`}
          />
        );
      case 'fecha':
        return <CampoFecha />;
      case 'hora':
        return <Input maxLength={5} placeholder="07:00" />;
      case 'varios':
        return <Checkbox.Group options={opciones?.(c) ?? cfg.opciones(c, valores)} />;
      case 'lista': {
        const espera = !!c.dep && !valores[c.dep[0]];
        const lista = opciones?.(c) ?? cfg.opciones(c, valores);
        return (
          <Select
            showSearch
            allowClear={!cfg.obligatorio(c, valores)}
            disabled={espera}
            placeholder={espera ? 'Primero complete el campo anterior' : (c.vacio ?? 'Seleccione')}
            options={lista}
            filterOption={(q, o) => llano(String(o?.label ?? '')).includes(llano(q))}
            notFoundContent="No hay opciones con ese texto"
          />
        );
      }
      default:
        return <Input maxLength={c.max} placeholder={c.ej && `Ej.: ${c.ej}`} />;
    }
  };
  const ayuda = (c: Campo) =>
    c.ayuda || c.pend ? (
      <>
        {c.ayuda}
        {c.pend && (
          <span className="campos__pendiente">
            <EtiquetaPendiente /> {c.pend}
          </span>
        )}
      </>
    ) : undefined;

  return (
    <div className="campos">
      {campos.map((c) => {
        const libre =
          c.tipo !== 'si' && !c.calculado && !(editando && c.fijo) && !cfg.obligatorio(c, valores);
        const asistente = c.asistente && paisAsistente;
        return (
          <Fragment key={c.k}>
            {c.seccion && <h3 className="campos__seccion">{c.seccion}</h3>}
            <div
              className={
                ['area', 'varios'].includes(c.tipo) || asistente ? 'campos__ancho' : undefined
              }
            >
              {c.tipo === 'si' ? (
                <Form.Item name={c.k} valuePropName="checked" extra={ayuda(c)}>
                  <Checkbox>{c.t}</Checkbox>
                </Form.Item>
              ) : c.calculado ? (
                <Form.Item label={c.t} extra={ayuda(c)}>
                  <Input readOnly value={String(calculado?.[c.k] || '—')} />
                </Form.Item>
              ) : (
                <Form.Item
                  name={c.k}
                  extra={ayuda(c)}
                  getValueProps={(v) => ({ value: v === '' || v === null ? undefined : v })}
                  normalize={(v) => v ?? ''}
                  label={
                    libre ? (
                      <span>
                        {c.t} <span className="campos__opcional">(opcional)</span>
                      </span>
                    ) : (
                      c.t
                    )
                  }
                >
                  {control(c)}
                </Form.Item>
              )}
              {asistente && (
                <AsistenteDireccion alUsar={(texto) => form.setFieldValue(c.k, texto)} />
              )}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}
