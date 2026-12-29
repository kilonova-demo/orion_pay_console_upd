import { CloseOutlined, FileTextOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Form, Input, InputNumber, Row, Select } from 'antd';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { OPCIONES_URGENCIA } from '@/components/Urgencia/Urgencia';
import { dinero } from '@/domain/formato';
import { CONCEPTOS, HOY, TIPOS_DOC } from '@/domain/parametros';
import { ANTICIPOS, RUBROS, SECCIONES, tiene, tipologias } from '@/domain/tipologias';
import { useCatalogos, useLeerFactura } from '@/hooks/usePagos';
import type { Borrador, Proveedor } from '@/types/pagos';
import { CampoFecha, CampoSoporte } from './campos';

const opciones = (o: Record<string, { nombre: string } | string>) =>
  Object.entries(o).map(([value, v]) => ({ value, label: typeof v === 'string' ? v : v.nombre }));
/** El Select de Ant Design muestra el texto de ayuda solo si el valor es undefined. */
const vacioComoNada = (value: string) => ({ value: value || undefined });

const regimen = (p: Proveedor) =>
  `${p.documento}. ${p.responsableIva ? 'Responsable de IVA' : 'No responsable de IVA'}${p.autorretenedor ? ', autorretenedor' : ''}${p.granContribuyente ? ', gran contribuyente' : ''}.`;

export function SeccionRegistro({
  borrador: d,
  alLeerXml,
}: {
  borrador: Borrador;
  alLeerXml: () => void;
}) {
  const { negocios, proveedores } = useCatalogos();
  const { notification } = App.useApp();
  const form = Form.useFormInstance<Borrador>();
  const leer = useLeerFactura();
  const negocio = negocios[d.negocio];
  const proveedor = proveedores[d.proveedor];

  const leerXml = () => {
    if (!proveedor) {
      form.setFields([
        { name: 'proveedor', errors: ['Seleccione el proveedor antes de leer el XML.'] },
      ]);
      form.scrollToField('proveedor', { block: 'center', focus: true });
      return;
    }
    leer.mutate(d.proveedor, {
      onSuccess: ({ factura, linea }) => {
        const [primera, ...resto] = form.getFieldValue('lineas') as Borrador['lineas'];
        form.setFieldsValue({
          ...factura,
          lineas: [
            {
              ...primera,
              concepto: primera.concepto || linea.concepto,
              base: primera.base || linea.base,
              desc: primera.desc || linea.desc,
              ivaT: linea.ivaT,
            },
            ...resto,
          ],
        });
        form.setFields(
          form.getFieldsError().map(({ name }) => ({ name, errors: undefined })) as never,
        );
        alLeerXml();
        notification.success({
          message: 'XML leído (simulado)',
          description: 'Revise el centro de costo y el contrato.',
        });
      },
    });
  };

  const si = (s: Parameters<typeof tiene>[1]) => !!d.tipo && tiene(d, s);
  const conLiquidacion = si('liquidacion');
  const anticipo = ANTICIPOS.find((a) => a.id === d.anticipo);
  const moneda = (
    <InputNumber<number>
      min={0}
      precision={0}
      controls={false}
      formatter={(v) => (v || v === 0 ? Number(v).toLocaleString('es-CO') : '')}
      parser={(t) => Number((t ?? '').replace(/\D/g, ''))}
    />
  );

  // El tipo decide qué secciones aparecen. Es una lista porque los tipos pueden crecer
  const tipo = tipologias()[d.tipo];
  const pide = tipo?.secciones
    .filter((s) => s !== 'autorizacion')
    .map((s) => SECCIONES[s].nombre.toLowerCase())
    .join(', ');
  const tipos = (
    <Card title={<h2>Qué va a registrar</h2>}>
      <Form.Item
        name="tipo"
        required
        label="Tipo de operación"
        getValueProps={vacioComoNada}
        extra={
          tipo &&
          `${tipo.detalle}. Pide: ${pide || 'solo datos básicos'}; ${tipo.secciones.includes('autorizacion') ? 'firmas según monto' : 'sin autorización'}.`
        }
      >
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Seleccione"
          options={opciones(tipologias())}
        />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="urgencia"
            label="Urgencia"
            required
            extra="A su criterio. El color del plazo se calcula aparte."
          >
            <Select options={OPCIONES_URGENCIA} />
          </Form.Item>
        </Col>
      </Row>
    </Card>
  );
  if (!d.tipo)
    return (
      <>
        {tipos}
        <Card>
          <EstadoVacio
            titulo="Elija el tipo de operación"
            detalle="El formulario pide solo lo que ese tipo necesita, según la configuración."
          />
        </Card>
      </>
    );

  return (
    <>
      {tipos}
      <Card title={<h2>Quién paga y a quién</h2>}>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="negocio"
              label="Fideicomiso"
              required
              getValueProps={vacioComoNada}
              extra={
                negocio?.exigeContrato &&
                !si('contrato') &&
                'Este fideicomiso exige contrato: elija un tipo con contrato.'
              }
            >
              <Select
                placeholder="Seleccione"
                options={Object.entries(negocios).map(([value, n]) => ({
                  value,
                  label: `${n.nombre} (${value})`,
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="proveedor"
              label={d.tipo === 'GIR' ? 'Beneficiario' : 'Proveedor'}
              required
              extra={proveedor && regimen(proveedor)}
              getValueProps={vacioComoNada}
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Seleccione"
                options={opciones(proveedores)}
              />
            </Form.Item>
          </Col>
          {si('contrato') && (
            <Col xs={24} md={12}>
              <Form.Item name="contrato" label="Contrato u orden de pago" required>
                <Input maxLength={30} />
              </Form.Item>
            </Col>
          )}
          <Col xs={24} md={12}>
            <Form.Item name="moneda" label="Moneda" required>
              <Select options={[{ value: 'COP', label: 'Peso colombiano (COP)' }]} />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      {si('presupuesto') && (
        <Card title={<h2>Presupuesto</h2>}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="rubro"
                label="Rubro presupuestal"
                required
                getValueProps={vacioComoNada}
              >
                <Select
                  placeholder="Seleccione"
                  options={RUBROS.map((r) => ({ value: r, label: r }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="cdp"
                label="Disponibilidad (CDP)"
                required
                extra="Certificado de disponibilidad presupuestal."
              >
                <Input maxLength={12} placeholder="CDP-000" />
              </Form.Item>
            </Col>
          </Row>
        </Card>
      )}
      {si('anticipo') && (
        <Card title={<h2>Anticipo</h2>}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="pctAnticipo"
                label="Porcentaje del contrato"
                required
                extra="Máximo 50 %."
              >
                <Input inputMode="numeric" maxLength={2} suffix="%" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="legalizarAntes"
                label="Legalizar antes del"
                required
                extra="Fecha en que debe llegar la factura que lo amortiza."
              >
                <CampoFecha />
              </Form.Item>
            </Col>
          </Row>
        </Card>
      )}
      {si('amortizacion') && (
        <Card title={<h2>Amortización de anticipo</h2>}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="anticipo"
                label="Anticipo que se legaliza"
                required
                getValueProps={vacioComoNada}
                extra={anticipo && `Saldo por legalizar: ${dinero(anticipo.saldo)}`}
              >
                <Select
                  placeholder="Seleccione"
                  options={ANTICIPOS.map((a) => ({ value: a.id, label: a.texto }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="amortiza"
                label="Valor a amortizar"
                required
                extra="Se descuenta del neto a pagar."
              >
                {moneda}
              </Form.Item>
            </Col>
          </Row>
        </Card>
      )}
      {si('servicio') && (
        <Card title={<h2>Servicio público</h2>}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="cuentaServicio"
                label="Número de cuenta o referencia del servicio"
                required
              >
                <Input maxLength={30} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="fechaLimite"
                label="Fecha límite de pago"
                required
                extra="Después de esta fecha hay recargo o suspensión."
              >
                <CampoFecha />
              </Form.Item>
            </Col>
          </Row>
        </Card>
      )}
      {si('factura') && (
        <Card title={<h2>Factura</h2>}>
          <div className="formulario-operacion__xml">
            <p>Cargue el XML y completamos número, CUFE, fechas y valor.</p>
            <Button icon={<FileTextOutlined />} loading={leer.isPending} onClick={leerXml}>
              Leer XML de ejemplo
            </Button>
          </div>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="tipoDoc" label="Tipo de documento" required>
                <Select options={opciones(TIPOS_DOC)} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="prefijo" label="Prefijo">
                <Input maxLength={10} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="numero" label="Número" required>
                <Input maxLength={20} />
              </Form.Item>
            </Col>
            {d.tipoDoc !== 'CC' && (
              <Col span={24}>
                <Form.Item
                  name="cufe"
                  label={d.tipoDoc === 'DS' ? 'CUDE' : 'CUFE'}
                  required
                  extra="Son 96 caracteres; normalmente viene en el XML."
                >
                  <Input maxLength={96} spellCheck={false} />
                </Form.Item>
              </Col>
            )}
            <Col xs={24} md={8}>
              <Form.Item name="fEmision" label="Emisión" required>
                <CampoFecha max={HOY} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="fRecepcion" label="Recepción" required>
                <CampoFecha max={HOY} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item name="fVenc" label="Vencimiento" required>
                <CampoFecha />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item
                name="soporte"
                label="Soporte (PDF y XML)"
                required
                extra={d.soporte ? `Adjunto: ${d.soporte}` : 'Sin archivos adjuntos.'}
              >
                <CampoSoporte />
              </Form.Item>
            </Col>
          </Row>
        </Card>
      )}

      <Card title={<h2>{conLiquidacion ? 'Conceptos' : 'Valor'}</h2>}>
        <Form.List name="lineas">
          {(lineas, { add, remove }) => (
            <>
              {lineas.map(({ key, name }, i) => (
                <div
                  key={key}
                  className="formulario-operacion__linea"
                  role="group"
                  aria-label={`Concepto ${i + 1}`}
                >
                  <Row gutter={16}>
                    {conLiquidacion && (
                      <Col xs={24} md={12}>
                        <Form.Item
                          name={[name, 'concepto']}
                          label="Concepto"
                          required
                          getValueProps={vacioComoNada}
                        >
                          <Select placeholder="Seleccione" options={opciones(CONCEPTOS)} />
                        </Form.Item>
                      </Col>
                    )}
                    <Col xs={24} md={12}>
                      <Form.Item
                        name={[name, 'cc']}
                        label="Centro de costo"
                        required
                        extra={!negocio && 'Elija antes el fideicomiso.'}
                        getValueProps={vacioComoNada}
                      >
                        <Select
                          placeholder="Seleccione"
                          options={(negocio?.centrosCosto ?? []).map((value) => ({
                            value,
                            label: value,
                          }))}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item name={[name, 'desc']} label="Descripción">
                        <Input maxLength={200} />
                      </Form.Item>
                    </Col>
                    <Col xs={12} md={6}>
                      <Form.Item
                        name={[name, 'base']}
                        label={conLiquidacion ? 'Valor base' : 'Valor a pagar'}
                        required
                      >
                        {moneda}
                      </Form.Item>
                    </Col>
                    {conLiquidacion && (
                      <Col xs={12} md={6}>
                        <Form.Item name={[name, 'ivaT']} label="IVA" required>
                          <Select
                            disabled={proveedor && !proveedor.responsableIva}
                            options={[0, 5, 19].map((value) => ({ value, label: `${value} %` }))}
                          />
                        </Form.Item>
                      </Col>
                    )}
                  </Row>
                  {lineas.length > 1 && (
                    <Button
                      type="text"
                      icon={<CloseOutlined />}
                      aria-label={`Quitar concepto ${i + 1}`}
                      onClick={() => remove(name)}
                    >
                      Quitar concepto
                    </Button>
                  )}
                </div>
              ))}
              {conLiquidacion && (
                <Button
                  icon={<PlusOutlined />}
                  onClick={() =>
                    add({
                      concepto: '',
                      desc: '',
                      cc: '',
                      base: null,
                      ivaT: proveedor && !proveedor.responsableIva ? 0 : 19,
                    })
                  }
                >
                  Agregar concepto
                </Button>
              )}
            </>
          )}
        </Form.List>
      </Card>

      <Card title={<h2>Observaciones</h2>}>
        <Form.Item name="obs" label="Nota para el equipo">
          <Input.TextArea rows={3} maxLength={500} />
        </Form.Item>
      </Card>
    </>
  );
}
