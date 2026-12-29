import { DeleteOutlined, InfoCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Checkbox, Descriptions, Input, Popconfirm, Select, Tooltip } from 'antd';
import type { Campo, ColumnaGrilla, FilaGrilla, Grilla, Valores } from '@/domain/configuracion';
import { useConfiguracion } from '@/hooks/usePagos';
import './GrillaFormulario.css';

/** Máscara, longitud y ejemplo del código que resultan de los niveles. */
function ResumenNiveles({ niveles }: { niveles: unknown }) {
  const cfg = useConfiguracion();
  const x = cfg?.resumenNiveles(niveles);
  if (!x) return null;
  return (
    <Descriptions
      className="grilla__resumen"
      layout="vertical"
      colon={false}
      size="small"
      column={{ xs: 1, sm: 3 }}
      items={[
        { key: 'm', label: 'Máscara', children: x.mascara || '—' },
        { key: 'l', label: 'Longitud total', children: `${x.longitud} de 20` },
        { key: 'e', label: 'Ejemplo', children: x.ejemplo || '—' },
      ]}
    />
  );
}

const lee = (c: ColumnaGrilla, v: FilaGrilla) =>
  c.tipo === 'si' ? (v[c.k] ? 'Sí' : 'No') : String(v[c.k] || '—');

/** Niveles o clasificaciones de una estructura en su ficha: solo lectura. */
export function GrillaLectura({
  tabla,
  campo,
  valores,
  n,
}: {
  tabla: string;
  campo: Campo;
  valores: Valores;
  n: number;
}) {
  const cfg = useConfiguracion();
  const g = cfg?.grilla(tabla, campo.k, valores, n);
  if (!g) return null;
  return (
    <section>
      <h3 className="grilla__titulo">{campo.t}</h3>
      {g.filas.length ? (
        <Marco g={g} dice={campo.t}>
          {g.filas.map((f, i) => (
            <tr key={i}>
              {g.columnas.map((c) => (
                <td key={c.k}>{lee(c, f.v)}</td>
              ))}
            </tr>
          ))}
        </Marco>
      ) : (
        <p className="texto-suave">Sin registros.</p>
      )}
      {campo.k === 'niveles' && <ResumenNiveles niveles={valores.niveles} />}
    </section>
  );
}

function Marco({
  g,
  dice,
  acciones,
  children,
}: {
  g: Grilla;
  dice: string;
  acciones?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grilla__marco">
      <table className="grilla__tabla" aria-label={dice}>
        <thead>
          <tr>
            {g.columnas.map((c) => (
              <th key={c.k} scope="col">
                {c.t}
              </th>
            ))}
            {acciones && <th scope="col" aria-label="Acciones" />}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Filas dentro de un formulario. Las reglas dicen qué celda se puede cambiar y por qué no. */
export function GrillaFormulario({
  tabla,
  campo,
  valores,
  n,
  value,
  onChange,
}: {
  tabla: string;
  campo: Campo;
  valores: Valores;
  n: number | null;
  value?: FilaGrilla[];
  onChange?: (v: FilaGrilla[]) => void;
}) {
  const cfg = useConfiguracion();
  if (!cfg) return null;
  const filas = value ?? [];
  const g = cfg.grilla(tabla, campo.k, { ...valores, [campo.k]: filas }, n);
  const celda = (c: ColumnaGrilla, i: number) => {
    const { v, bloqueo } = g.filas[i];
    const comun = {
      disabled: !!bloqueo[c.k],
      'aria-label': `${c.t}, fila ${i + 1}`,
    };
    const cambiar = (x: string | boolean) =>
      onChange?.(cfg.grillaCambiar(campo.k, filas, i, c.k, x));
    switch (c.tipo) {
      case 'lee':
        return lee(c, v);
      case 'si':
        return (
          <Checkbox {...comun} checked={!!v[c.k]} onChange={(e) => cambiar(e.target.checked)} />
        );
      case 'lista':
        return (
          <Select
            {...comun}
            className="grilla__lista"
            value={v[c.k] ? String(v[c.k]) : undefined}
            placeholder="Seleccione"
            options={c.ops?.map((x) => ({ value: x, label: x }))}
            onChange={cambiar}
          />
        );
      default:
        return (
          <Input
            {...comun}
            className={c.tipo === 'numero' ? 'grilla__numero' : undefined}
            inputMode={c.tipo === 'numero' ? 'numeric' : undefined}
            maxLength={c.tipo === 'numero' ? 2 : c.max}
            value={String(v[c.k] ?? '')}
            onChange={(e) => cambiar(e.target.value)}
          />
        );
    }
  };
  return (
    <div className="grilla">
      {filas.length > 0 && (
        <Marco g={g} dice={campo.t} acciones>
          {g.filas.map((f, i) => (
            <tr key={i}>
              {g.columnas.map((c) => (
                <td key={c.k}>
                  <Tooltip title={f.bloqueo[c.k]}>
                    <span className="grilla__celda">{celda(c, i)}</span>
                  </Tooltip>
                </td>
              ))}
              <td className="grilla__quitar">
                <Tooltip title={f.quitar || 'Eliminar'}>
                  <Popconfirm
                    title={f.pregunta}
                    okText="Eliminar"
                    cancelText="Conservar"
                    okButtonProps={{ danger: true }}
                    disabled={!!f.quitar}
                    onConfirm={() => onChange?.(cfg.grillaQuitar(campo.k, filas, i))}
                  >
                    <Button
                      type="text"
                      shape="circle"
                      danger={!f.quitar}
                      icon={<DeleteOutlined />}
                      className={f.quitar ? 'apagado' : undefined}
                      aria-disabled={!!f.quitar}
                      aria-label={`Eliminar fila ${i + 1}${f.quitar ? `. ${f.quitar}` : ''}`}
                    />
                  </Popconfirm>
                </Tooltip>
              </td>
            </tr>
          ))}
        </Marco>
      )}
      {g.agregar ? (
        <p className="texto-suave grilla__nota">
          <InfoCircleOutlined /> {g.agregar}
        </p>
      ) : (
        <Button
          icon={<PlusOutlined />}
          onClick={() => onChange?.(cfg.grillaAgregar(campo.k, filas))}
        >
          {campo.agregar}
        </Button>
      )}
      {campo.k === 'niveles' && filas.length > 0 && <ResumenNiveles niveles={filas} />}
    </div>
  );
}
