import { CommentOutlined, FieldTimeOutlined } from '@ant-design/icons';
import { Button, Form, Input, Radio } from 'antd';
import { hora } from '@/domain/formato';
import { PRORROGAS } from '@/domain/tipologias';
import { useCatalogos, useComentar } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import type { OperacionVista } from '@/types/pagos';

interface Valores {
  clase: 'comentario' | 'prorroga';
  minutos: number;
  texto: string;
}

/**
 * Comentar o dar prórroga (sesión del 21 de diciembre): se puede en cualquier momento,
 * no detiene el reloj y nada se desactiva al vencer. Prorrogar es de quien atiende o de jefatura.
 */
export function FormularioSeguimiento({
  operacion: o,
  alVolver,
}: {
  operacion: OperacionVista;
  alVolver: () => void;
}) {
  const usuario = useUsuario();
  const { cerrar } = usePaneles();
  const comentar = useComentar();
  const [form] = Form.useForm<Valores>();
  const clase = Form.useWatch('clase', form) ?? 'comentario';
  const puedeProrrogar = !!o.asig && (usuario.esJefe || o.asig === usuario.id);

  return (
    <Form<Valores>
      form={form}
      className="pie-detalle__decision"
      layout="vertical"
      requiredMark={false}
      initialValues={{ clase: 'comentario', minutos: PRORROGAS[0], texto: '' }}
      onFinish={(v) =>
        comentar.mutate(
          {
            id: o.id,
            usuario: usuario.id,
            clase: v.clase,
            texto: v.texto.trim(),
            minutos: v.minutos,
          },
          {
            onSuccess: cerrar,
            onError: (e) => {
              if (e instanceof ErrorValidacion)
                form.setFields(
                  Object.entries(e.errores).map(([name, m]) => ({
                    name: name as 'texto',
                    errors: [m],
                  })),
                );
            },
          },
        )
      }
    >
      <h3>Comentar o prorrogar {o.id}</h3>
      <Form.Item name="clase" label="Qué desea registrar">
        <Radio.Group
          optionType="button"
          options={[
            {
              value: 'comentario',
              label: (
                <>
                  <CommentOutlined /> Comentario
                </>
              ),
            },
            {
              value: 'prorroga',
              label: (
                <>
                  <FieldTimeOutlined /> Prórroga
                </>
              ),
              disabled: !puedeProrrogar,
            },
          ]}
        />
      </Form.Item>
      {clase === 'prorroga' && (
        <Form.Item name="minutos" label="Tiempo adicional en esta etapa">
          <Radio.Group options={PRORROGAS.map((m) => ({ value: m, label: `${m} minutos` }))} />
        </Form.Item>
      )}
      <Form.Item
        name="texto"
        label={clase === 'prorroga' ? 'Por qué necesita más tiempo' : 'Comentario'}
        extra="El reloj sigue corriendo. Queda en el historial para todo el equipo."
        validateTrigger="onSubmit"
        rules={[
          { required: true, whitespace: true, min: 10, message: 'Escriba al menos 10 caracteres.' },
        ]}
      >
        <Input.TextArea rows={2} maxLength={500} autoFocus />
      </Form.Item>
      <div className="pie-detalle">
        <Button onClick={alVolver}>Volver</Button>
        <Button type="primary" htmlType="submit" loading={comentar.isPending}>
          {clase === 'prorroga' ? 'Dar prórroga' : 'Guardar comentario'}
        </Button>
      </div>
    </Form>
  );
}

/** Comentarios, prórrogas y motivos de retraso, en el resumen del detalle. */
export function BloqueComentarios({ operacion: o }: { operacion: OperacionVista }) {
  const { nombreDe } = useCatalogos();
  const notas = o.hist.filter((h) =>
    ['Comentó', 'Dio prórroga', 'Justificó el retraso'].includes(h.a),
  );
  return (
    <section className="detalle-operacion__comentarios">
      <h3>Comentarios y prórrogas</h3>
      {notas.length ? (
        <ul>
          {[...notas].reverse().map((h, i) => (
            <li key={i}>
              <strong>{h.a}</strong>
              <small>
                {nombreDe(h.u)} · {hora(h.h)}
              </small>
              <p>{h.d}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="texto-suave">
          Sin comentarios. Use «Comentar o prorrogar» para dejar una nota en cualquier momento.
        </p>
      )}
    </section>
  );
}
