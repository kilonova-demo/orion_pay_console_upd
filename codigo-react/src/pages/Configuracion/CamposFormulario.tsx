import { InfoCircleOutlined, LockOutlined } from '@ant-design/icons';
import { Alert, Checkbox, Form, Input, InputNumber, Select, type FormInstance } from 'antd';
import { Fragment, type ReactNode } from 'react';
import type { Campo, Opcion, Valores } from '@/domain/configuracion';
import { fecha, llano } from '@/domain/formato';
import { useConfiguracion } from '@/hooks/usePagos';
import { CampoFecha } from '@/pages/Operacion/campos';
import { AsistenteDireccion } from './AsistenteDireccion';
import { GrillaFormulario } from './GrillaFormulario';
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
  /** Tabla y registro del formulario: los usan las grillas y los códigos con máscara. */
  tabla?: string;
  n?: number | null;
}
/** Campos sueltos, y las casillas seguidas juntas en un solo grupo. */
type Bloque = { seccion?: string; casillas: Campo[] } | { seccion?: string; campo: Campo };
function agrupar(campos: Campo[]) {
  const l: Bloque[] = [];
  campos.forEach((c) => {
    const ultimo = l[l.length - 1];
    if (c.tipo !== 'si') l.push({ seccion: c.seccion, campo: c });
    else if (ultimo && 'casillas' in ultimo && !c.seccion) ultimo.casillas.push(c);
    else l.push({ seccion: c.seccion, casillas: [c] });
  });
  return l;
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
  tabla = '',
  n = null,
}: Props) {
  const cfg = useConfiguracion();
  if (!cfg) return null;
  const general = cfg.avisoBloqueo(campos);
  const fijo = (c: Campo) => !!c.bloqueo || !!(editando && c.fijo);

  const control = (c: Campo) => {
    if ((editando && c.fijo) || c.calculado) return <Input readOnly />;
    const disabled = !!c.bloqueo;
    switch (c.tipo) {
      case 'area':
        return <Input.TextArea rows={2} maxLength={c.max ?? 500} disabled={disabled} />;
      case 'numero':
        return <InputNumber precision={0} min={undefined} disabled={disabled} />;
      case 'decimal':
        return (
          <InputNumber<number>
            disabled={disabled}
            decimalSeparator=","
            formatter={(v) => `${v ?? ''}`.replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
            parser={(v) => Number((v ?? '').replace(/\./g, '').replace(',', '.'))}
            placeholder={c.ej && `Ej.: ${c.ej}`}
          />
        );
      case 'fecha':
        return <CampoFecha disabled={disabled} />;
      case 'hora':
        return <Input maxLength={5} placeholder="07:00" disabled={disabled} />;
      case 'varios':
        return (
          <Checkbox.Group
            className="campos__casillas"
            options={opciones?.(c) ?? cfg.opciones(c, valores)}
          />
        );
      case 'lista': {
        const espera = !!c.dep && !valores[c.dep[0]];
        const lista = opciones?.(c) ?? cfg.opciones(c, valores);
        return (
          <Select
            showSearch
            allowClear={!cfg.obligatorio(c, valores)}
            disabled={espera || disabled}
            placeholder={espera ? 'Primero complete el campo anterior' : (c.vacio ?? 'Seleccione')}
            options={lista}
            filterOption={(q, o) => llano(String(o?.label ?? '')).includes(llano(q))}
            notFoundContent="No hay opciones con ese texto"
          />
        );
      }
      default:
        return <Input maxLength={c.max} disabled={disabled} placeholder={c.ej && `Ej.: ${c.ej}`} />;
    }
  };
  const ayuda = (c: Campo): ReactNode => {
    if (c.bloqueo)
      return c.bloqueo === general ? undefined : (
        <span className="campos__bloqueo">
          <LockOutlined /> <span>{c.bloqueo}</span>
        </span>
      );
    if (!c.ayuda && !c.pend) return undefined;
    return (
      <>
        {c.ayuda}
        {c.pend && (
          <span className="campos__pendiente">
            <EtiquetaPendiente /> {c.pend}
          </span>
        )}
      </>
    );
  };
  const casilla = (c: Campo) => (
    <Form.Item key={c.k} name={c.k} valuePropName="checked" extra={ayuda(c)}>
      <Checkbox disabled={fijo(c)}>{c.t}</Checkbox>
    </Form.Item>
  );
  const campo = (c: Campo) => {
    const libre = !c.calculado && c.tipo !== 'grilla' && !fijo(c) && !cfg.obligatorio(c, valores);
    const asistente = c.asistente && paisAsistente;
    if (c.tipo === 'grilla')
      return (
        <div className="campos__ancho">
          <Form.Item name={c.k}>
            <GrillaFormulario tabla={tabla} campo={c} valores={valores} n={n} />
          </Form.Item>
        </div>
      );
    const calculo = calculado?.[c.k];
    return (
      <div
        className={['area', 'varios'].includes(c.tipo) || asistente ? 'campos__ancho' : undefined}
      >
        {c.calculado ? (
          <Form.Item label={c.t} extra={ayuda(c)}>
            <Input
              readOnly
              value={String((c.tipo === 'fecha' ? fecha(String(calculo ?? '')) : calculo) || '—')}
            />
          </Form.Item>
        ) : (
          <Form.Item
            name={c.k}
            extra={ayuda(c)}
            getValueProps={(v) => ({
              value: editando && c.mascara && n ? codigo : v === '' || v === null ? undefined : v,
            })}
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
        {asistente && <AsistenteDireccion alUsar={(texto) => form.setFieldValue(c.k, texto)} />}
      </div>
    );
  };
  const registro = tabla && n ? cfg.registro(tabla, n) : undefined;
  const codigo = registro && campos.some((c) => c.mascara) ? cfg.codigoDe(registro) : '';

  return (
    <div className="campos">
      {general && (
        <Alert
          className="campos__ancho campos__aviso"
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={general}
        />
      )}
      {agrupar(campos).map((b) => (
        <Fragment key={'campo' in b ? b.campo.k : b.casillas[0].k}>
          {b.seccion && <h3 className="campos__seccion">{b.seccion}</h3>}
          {'campo' in b ? (
            campo(b.campo)
          ) : (
            <div className="campos__ancho campos__casillas">{b.casillas.map(casilla)}</div>
          )}
        </Fragment>
      ))}
    </div>
  );
}
