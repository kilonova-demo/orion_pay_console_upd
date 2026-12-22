import { ArrowRightOutlined, CloseOutlined } from '@ant-design/icons';
import { Button, Form, Input, Tooltip } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useConsultarAsistente } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { RespuestaAsistente } from '@/types/pagos';
import { MensajeOrion, Sugerencias } from './MensajeOrion';
import { useEsquina } from './useEsquina';
import './AsistenteOrion.css';

type Mensaje = { de: 'persona'; texto: string } | { de: 'orion'; respuesta: RespuestaAsistente };

/** Asistente flotante. Se arrastra a cualquier esquina; con el teclado se mueve con las flechas. */
export function AsistenteOrion() {
  const usuario = useUsuario();
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const consultar = useConsultarAsistente();
  const raiz = useRef<HTMLElement>(null);
  const charla = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const { esquina, arrastrando, destino, eventos, fueArrastre } = useEsquina(raiz, () =>
    setAbierto(false),
  );

  const cerrar = () => {
    setAbierto(false);
    boton.current?.focus();
  };

  useEffect(() => {
    charla.current?.scrollTo({ top: charla.current.scrollHeight });
  }, [mensajes, consultar.isPending, abierto]);

  useEffect(() => {
    if (!abierto) return undefined;
    const alPulsarFuera = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('pointerdown', alPulsarFuera);
    return () => document.removeEventListener('pointerdown', alPulsarFuera);
  }, [abierto]);

  const preguntar = (pregunta: string) => {
    const texto = pregunta.trim();
    if (!texto || consultar.isPending) return;
    setMensajes((m) => [...m, { de: 'persona', texto }]);
    consultar.mutate(
      { texto, usuario: usuario.id },
      {
        onSuccess: (respuesta) => setMensajes((m) => [...m, { de: 'orion', respuesta }]),
        onError: () =>
          setMensajes((m) => [
            ...m,
            { de: 'orion', respuesta: { texto: 'No pude consultar los datos. Intente de nuevo.' } },
          ]),
      },
    );
  };

  return (
    <>
      {/* Huellas de las esquinas, visibles solo al arrastrar */}
      {arrastrando &&
        (['si', 'sd', 'ii', 'id'] as const).map((e) => (
          <span
            key={e}
            aria-hidden="true"
            className={`orion-destino orion-destino--${e} ${destino === e ? 'orion-destino--cerca' : ''}`}
          />
        ))}
      <aside
        ref={raiz}
        className={`orion orion--${esquina} ${arrastrando ? 'orion--arrastrando' : ''}`}
        aria-label="Asistente"
        onKeyDown={(e) => e.key === 'Escape' && abierto && cerrar()}
      >
        <Tooltip
          title="Pregúntele a Orión"
          placement={esquina.endsWith('d') ? 'left' : 'right'}
          open={abierto || arrastrando ? false : undefined}
        >
          <button
            ref={boton}
            type="button"
            className="orion__boton"
            aria-expanded={abierto}
            aria-label="Asistente Orión. Use las flechas para moverlo de esquina."
            onClick={() => !fueArrastre() && setAbierto((a) => !a)}
            {...eventos}
          >
            <svg viewBox="0 0 70 70" aria-hidden="true" focusable="false">
              <circle className="orion__anillo" cx="35" cy="35" r="26" />
              <g className="orion__cinturon">
                <circle cx="25" cy="43" r="3.4" />
                <circle cx="35" cy="35" r="4.4" />
                <circle cx="45" cy="27" r="3.4" />
              </g>
            </svg>
          </button>
        </Tooltip>
        {abierto && (
          <section className="orion__panel" role="dialog" aria-label="Orión, asistente de pagos">
            <header className="orion__cabeza">
              <div>
                <h2>Orión</h2>
                <p>Asistente de pagos, demostración</p>
              </div>
              <Button
                type="text"
                shape="circle"
                icon={<CloseOutlined />}
                aria-label="Cerrar asistente"
                onClick={cerrar}
              />
            </header>
            <div
              className="orion__charla"
              ref={charla}
              role="log"
              aria-label="Conversación"
              tabIndex={0}
            >
              <div className="orion__dice">
                <p>Hola, {usuario.nombre.split(' ')[0]}. ¿Qué quiere consultar?</p>
                <Sugerencias alElegir={preguntar} />
              </div>
              {mensajes.map((m, i) =>
                m.de === 'persona' ? (
                  <p key={i} className="orion__pregunta">
                    {m.texto}
                  </p>
                ) : (
                  <MensajeOrion
                    key={i}
                    respuesta={m.respuesta}
                    alPreguntar={preguntar}
                    alSalir={() => setAbierto(false)}
                  />
                ),
              )}
              {consultar.isPending && (
                <div className="orion__dice orion__dice--espera">
                  <i />
                  <i />
                  <i />
                  <span className="solo-lector">Consultando</span>
                </div>
              )}
            </div>
            <Escribir alEnviar={preguntar} />
          </section>
        )}
      </aside>
    </>
  );
}

function Escribir({ alEnviar }: { alEnviar: (texto: string) => void }) {
  const [form] = Form.useForm<{ texto: string }>();
  return (
    <Form
      form={form}
      className="orion__escribir"
      onFinish={({ texto }) => {
        alEnviar(texto ?? '');
        form.resetFields();
      }}
    >
      <Form.Item name="texto" noStyle>
        <Input
          aria-label="Su consulta"
          placeholder="Escriba su consulta"
          maxLength={200}
          autoComplete="off"
          autoFocus
        />
      </Form.Item>
      <Button
        type="primary"
        shape="circle"
        htmlType="submit"
        icon={<ArrowRightOutlined />}
        aria-label="Enviar consulta"
      />
    </Form>
  );
}
