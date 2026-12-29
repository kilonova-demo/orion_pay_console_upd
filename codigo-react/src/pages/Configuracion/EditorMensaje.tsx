import { CloseCircleOutlined } from '@ant-design/icons';
import { Alert, App, Button, Descriptions, Form, Input, Segmented } from 'antd';
import { useRef, useState } from 'react';
import type { Registro } from '@/domain/configuracion';
import { useConfiguracion, useGuardarMensaje } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import './EditorMensaje.css';

/** Personaliza el texto de un mensaje de error, en español o en inglés, y muestra cómo se verá. */
export function EditorMensaje({ registro: r }: { registro: Registro }) {
  const [ingles, setIngles] = useState(false);
  return (
    <>
      <Segmented
        aria-label="Idioma del mensaje"
        value={ingles ? 'en' : 'es'}
        options={[
          { value: 'es', label: 'Español' },
          { value: 'en', label: 'Inglés' },
        ]}
        onChange={(v) => setIngles(v === 'en')}
      />
      <Editor key={`${r.n}:${ingles}`} registro={r} ingles={ingles} />
    </>
  );
}

function Editor({ registro: r, ingles }: { registro: Registro; ingles: boolean }) {
  const cfg = useConfiguracion();
  const { id: usuario } = useUsuario();
  const { notification } = App.useApp();
  const guardar = useGuardarMensaje();
  const original = String(r.v[ingles ? 'originalEn' : 'original']);
  const propio = String(r.v[ingles ? 'propioEn' : 'propio'] ?? '');
  const [texto, setTexto] = useState(propio || original);
  const [error, setError] = useState('');
  const campo = useRef<HTMLDivElement>(null);
  if (!cfg) return null;
  const variables = cfg.variables(r);

  const enviar = (nuevo: string) => {
    const restaura = nuevo === '' || nuevo === original;
    guardar.mutate(
      { n: r.n, ingles, texto: restaura ? '' : nuevo, usuario },
      {
        onSuccess: () => {
          setError('');
          if (restaura) setTexto(original);
          notification.success({
            message: 'Proceso Exitoso.',
            description: `${restaura ? 'Se restauró el mensaje original.' : 'Se guardó el mensaje.'} El cambio quedó en la historia.`,
          });
        },
        onError: (e) => setError(e instanceof ErrorValidacion ? e.errores.texto : e.message),
      },
    );
  };
  const insertar = (k: string) => {
    const t = campo.current?.querySelector('textarea');
    const [a, b] = t ? [t.selectionStart, t.selectionEnd] : [texto.length, texto.length];
    setTexto(`${texto.slice(0, a)}{${k}}${texto.slice(b)}`);
    t?.focus();
  };

  return (
    <div className="editor-mensaje" ref={campo}>
      <Descriptions
        layout="vertical"
        colon={false}
        size="small"
        column={{ xs: 1, sm: 2, lg: 4 }}
        items={[
          { key: 'o', label: 'Mensaje original', children: original },
          { key: 'c', label: 'Código', children: String(r.v.codigo) },
          { key: 'm', label: 'Módulo', children: String(r.v.modulo) },
          { key: 'h', label: 'Estado HTTP', children: String(r.v.http) },
        ]}
      />
      <Form
        layout="vertical"
        onFinish={() =>
          texto.trim() ? enviar(texto) : setError('Escriba el mensaje o restaure el original.')
        }
      >
        <Form.Item
          label="Mensaje que ve el usuario"
          htmlFor="texto-mensaje"
          validateStatus={error ? 'error' : undefined}
          help={error || undefined}
        >
          <Input.TextArea
            id="texto-mensaje"
            rows={3}
            maxLength={500}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </Form.Item>
        {variables.length > 0 && (
          <>
            <h3>Datos que puede incluir</h3>
            <ul className="editor-mensaje__variables">
              {variables.map((x) => (
                <li key={x.k}>
                  <code>{`{${x.k}}`}</code>
                  <span>
                    {x.que}
                    <small>
                      Ejemplo: {x.ejemplo}
                      {x.obligatoria ? ' · Obligatorio' : ''}
                    </small>
                  </span>
                  <Button onClick={() => insertar(x.k)}>Insertar</Button>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3>Vista previa</h3>
        <Alert
          type="error"
          showIcon
          icon={<CloseCircleOutlined />}
          message={cfg.ejemploMensaje(r, texto)}
        />
        <div className="editor-mensaje__acciones">
          {propio && <Button onClick={() => enviar('')}>Restaurar original</Button>}
          <Button type="primary" htmlType="submit" loading={guardar.isPending}>
            Guardar mensaje
          </Button>
        </div>
      </Form>
    </div>
  );
}
