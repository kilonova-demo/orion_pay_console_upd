import { ArrowRightOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Form, Input } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router-dom';
import { ListasCautelares } from '@/components/ListasCautelares/ListasCautelares';
import { Pagina } from '@/components/Pagina/Pagina';
import { BloquePresencia } from '@/components/Presencia/Presencia';
import { RecorridoOperacion } from '@/components/RecorridoOperacion/RecorridoOperacion';
import { sumarDias } from '@/domain/formato';
import { pasoDe, sugerirMedio, validar, type Errores } from '@/domain/reglas';
import {
  useCatalogos,
  useEnviarOperacion,
  useGuardarOperacion,
  useOcupar,
  useOperacion,
  useSaldos,
} from '@/hooks/usePagos';
import { ErrorValidacion } from '@/services/pagosApi';
import type { Borrador, Paso, UsuarioId } from '@/types/pagos';
import { PanelLiquidacion } from './PanelLiquidacion';
import { SeccionComplemento } from './SeccionComplemento';
import { SeccionPago } from './SeccionPago';
import { SeccionRegistro } from './SeccionRegistro';
import './FormularioOperacion.css';

const TEXTOS: Record<Paso, { titulo: string; ayuda: string; enviar: string }> = {
  registro: {
    titulo: 'Registrar factura',
    ayuda: 'Al terminar, otra persona del equipo completa la instrucción de pago.',
    enviar: 'Enviar a complemento',
  },
  complemento: {
    titulo: 'Completar instrucción de pago',
    ayuda: 'Al terminar, pasa a autorización con las firmas que pidan su tipo y su monto.',
    enviar: 'Enviar a autorización',
  },
  pagar: {
    titulo: 'Confirmar pago',
    ayuda: 'Registre la respuesta del banco para cerrar la operación.',
    enviar: 'Registrar resultado',
  },
};

type Ruta = (string | number)[];
/** "lineas.0.base" → ['lineas', 0, 'base'] */
const rutaDe = (clave: string): Ruta =>
  clave.split('.').map((p) => (/^\d+$/.test(p) ? Number(p) : p));

interface Props {
  inicial: Borrador;
  responsable: UsuarioId;
}

export function FormularioOperacion({ inicial, responsable }: Props) {
  const catalogos = useCatalogos();
  const { data: saldos = {} } = useSaldos(inicial.id);
  // La revisión en listas se guarda aparte: siempre se lee la vigente
  const { data: vigente } = useOperacion(inicial.id || undefined);
  useOcupar(inicial.id || undefined, responsable);
  const { notification } = App.useApp();
  const navegar = useNavigate();
  const enviar = useEnviarOperacion();
  const guardar = useGuardarOperacion();
  const [form] = Form.useForm<Borrador>();
  const [errores, setErrores] = useState<Errores>({});
  const resumen = useRef<HTMLDivElement>(null);
  const sucio = useRef(false);

  const paso = pasoDe(inicial);
  const textos = TEXTOS[paso];
  // Sigue lo que se escribe, para la liquidación y las ayudas
  const valores = Form.useWatch([], { form, preserve: true });
  const borrador: Borrador = {
    ...inicial,
    ...valores,
    listas: vigente?.listas ?? inicial.listas,
  };

  const mostrarErrores = (e: Errores) => {
    setErrores(e);
    form.setFields(
      Object.entries(e).map(([k, mensaje]) => ({ name: rutaDe(k) as never, errors: [mensaje] })),
    );
  };
  useEffect(() => {
    if (Object.keys(errores).length) resumen.current?.focus();
  }, [errores]);

  /** Campos que dependen de otros. */
  const alCambiar = (cambio: Partial<Borrador>) => {
    sucio.current = true;
    const d: Borrador = { ...inicial, ...form.getFieldsValue(true) };
    const ajuste: Partial<Borrador> = {};
    if ('negocio' in cambio) {
      const centros = catalogos.negocios[d.negocio]?.centrosCosto ?? [];
      ajuste.lineas = d.lineas.map((l) => (centros.includes(l.cc) ? l : { ...l, cc: '' }));
    }
    if ('proveedor' in cambio && !catalogos.proveedores[d.proveedor].responsableIva) {
      ajuste.lineas = (ajuste.lineas ?? d.lineas).map((l) => ({ ...l, ivaT: 0 }));
    }
    if ('negocio' in cambio || 'proveedor' in cambio)
      Object.assign(ajuste, { cuentaOrigen: '', cuentaBen: '' });
    if (('proveedor' in cambio || 'fEmision' in cambio) && d.proveedor && d.fEmision)
      ajuste.fVenc = sumarDias(d.fEmision, catalogos.proveedores[d.proveedor].plazo);
    if ('cuentaOrigen' in cambio || 'cuentaBen' in cambio)
      ajuste.medio = sugerirMedio(d, catalogos);
    form.setFieldsValue(ajuste as never);

    // El error de un campo se quita al corregirlo; los demás esperan al siguiente envío
    const tocados = Object.keys(errores).filter((k) => {
      const [raiz, i, campo] = rutaDe(k);
      if (raiz !== 'lineas') return raiz in cambio;
      const linea = cambio.lineas?.[i as number];
      return !!linea && campo in linea;
    });
    if (tocados.length)
      form.setFields(tocados.map((k) => ({ name: rutaDe(k) as never, errors: undefined })));
  };

  const alEnviar = () => {
    form.setFields(
      Object.keys(errores).map((k) => ({ name: rutaDe(k) as never, errors: undefined })),
    );
    const e = validar(borrador, catalogos, saldos);
    if (Object.keys(e).length) return mostrarErrores(e);
    return enviar.mutate(
      { borrador, usuario: responsable },
      {
        onSuccess: () => {
          sucio.current = false;
          navegar('/bandeja');
        },
        onError: (error) => {
          if (error instanceof ErrorValidacion) return mostrarErrores(error.errores);
          sucio.current = false;
          notification.error({ message: 'No se pudo enviar', description: error.message });
          return navegar('/bandeja');
        },
      },
    );
  };

  // Al salir con cambios se guarda el avance. En el pago no hay nada que guardar
  const bloqueo = useBlocker(() => sucio.current && paso !== 'pagar');
  useEffect(() => {
    if (bloqueo.state !== 'blocked') return;
    sucio.current = false;
    if (borrador.negocio && borrador.proveedor) {
      guardar.mutate({ borrador, usuario: responsable }, { onSettled: () => bloqueo.proceed() });
    } else {
      notification.info({
        message: 'No se guardó la operación',
        description: 'Para guardar un borrador elija fideicomiso y proveedor.',
      });
      bloqueo.proceed();
    }
    // Solo reacciona al intento de salir, con los datos de ese momento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloqueo.state]);

  const lista = Object.entries(errores).filter(
    ([k]) => k !== 'listas' || borrador.listas.resultado === 'posible',
  );
  return (
    <Pagina
      variante="corta"
      titulo={textos.titulo}
      subtitulo={`${inicial.id ? `${inicial.id}. ` : ''}${textos.ayuda}`}
    >
      <div className="formulario-operacion">
        <Card className="formulario-operacion__pasos">
          <RecorridoOperacion operacion={inicial} />
        </Card>
        <Form<Borrador>
          form={form}
          name="operacion"
          layout="vertical"
          className="formulario-operacion__campos"
          initialValues={inicial}
          requiredMark={(etiqueta, { required }) => (
            <>
              {etiqueta}
              {!required && <span className="formulario-operacion__opcional">(opcional)</span>}
            </>
          )}
          onValuesChange={alCambiar}
          onFinish={alEnviar}
        >
          {inicial.id && <BloquePresencia id={inicial.id} />}
          {lista.length > 0 && (
            <div ref={resumen} tabIndex={-1} className="formulario-operacion__errores">
              <Alert
                type="error"
                showIcon
                message={
                  lista.length === 1
                    ? 'Falta corregir un dato'
                    : `Falta corregir ${lista.length} datos`
                }
                description={
                  <ul>
                    {lista.map(([k, mensaje]) => (
                      <li key={k}>
                        <Button
                          type="link"
                          onClick={() => {
                            if (k === 'listas')
                              return document.getElementById('listas-cautelares')?.focus();
                            return form.scrollToField(rutaDe(k) as never, {
                              block: 'center',
                              focus: true,
                            });
                          }}
                        >
                          {mensaje}
                        </Button>
                      </li>
                    ))}
                  </ul>
                }
              />
            </div>
          )}
          {inicial.etapa === 'devuelta' && (
            <Alert
              className="formulario-operacion__correccion"
              showIcon
              type="info"
              message="Corrección solicitada"
              description={inicial.motivo}
            />
          )}

          {paso === 'registro' && (
            <SeccionRegistro
              borrador={borrador}
              alLeerXml={() => {
                sucio.current = true;
                setErrores({});
              }}
            />
          )}
          {paso === 'complemento' && <SeccionComplemento borrador={borrador} saldos={saldos} />}
          {paso === 'pagar' && <SeccionPago borrador={borrador} />}
          {inicial.justificar && (
            <Card className="formulario-operacion__justificar" title={<h2>Motivo del retraso</h2>}>
              <p>
                Esta operación se venció en su etapa. Explique qué pasó: el comentario queda en el
                historial y la operación sigue su curso.
              </p>
              <Form.Item name="justificacion" label="Por qué se venció" required>
                <Input.TextArea rows={3} maxLength={500} showCount />
              </Form.Item>
            </Card>
          )}

          <div className="formulario-operacion__acciones">
            <Button onClick={() => navegar('/bandeja')}>
              {paso === 'pagar' ? 'Volver' : 'Guardar y salir'}
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              icon={<ArrowRightOutlined />}
              iconPosition="end"
              loading={enviar.isPending}
            >
              {textos.enviar}
            </Button>
          </div>
        </Form>
        <div className="formulario-operacion__lado">
          {paso === 'complemento' && (
            <Card>
              <ListasCautelares
                operacion={borrador}
                titulo="h2"
                alDetener={() => {
                  sucio.current = false;
                  navegar('/bandeja');
                }}
              />
            </Card>
          )}
          <PanelLiquidacion borrador={borrador} />
        </div>
      </div>
    </Pagina>
  );
}
