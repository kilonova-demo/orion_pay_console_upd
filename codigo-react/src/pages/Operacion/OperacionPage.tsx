import { Skeleton } from 'antd';
import { useState } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Pagina } from '@/components/Pagina/Pagina';
import { SIN_CONSULTAR } from '@/domain/listas';
import { HOY } from '@/domain/parametros';
import { debeJustificar, estaAbierta, pasoDe, sugerirInstruccion } from '@/domain/reglas';
import { tipologias } from '@/domain/tipologias';
import { useCatalogos, useOperacion } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { Borrador, OperacionVista, UsuarioId } from '@/types/pagos';
import { FormularioOperacion } from './FormularioOperacion';

/** Desde Transacciones llega con el tipo ya elegido. */
function operacionNueva(asig: UsuarioId, tipo: string | null): Borrador {
  return {
    id: '',
    tipo: tipo && tipo in tipologias() ? tipo : '',
    negocio: '',
    proveedor: '',
    etapa: 'registro',
    asig,
    ini: 0,
    paso: null,
    tipoDoc: 'FE',
    prefijo: '',
    numero: '',
    cufe: '',
    fEmision: '',
    fRecepcion: HOY,
    fVenc: '',
    moneda: 'COP',
    contrato: '',
    rubro: '',
    cdp: '',
    pctAnticipo: '',
    legalizarAntes: '',
    anticipo: '',
    amortiza: null,
    cuentaServicio: '',
    fechaLimite: '',
    lineas: [{ concepto: '', desc: '', cc: '', base: null, ivaT: 19 }],
    soporte: '',
    obs: '',
    cuentaOrigen: '',
    cuentaBen: '',
    medio: 'ACH',
    fecha: '',
    ref: '',
    soporteComp: '',
    notaTes: '',
    urgencia: 'medio',
    firmas: [],
    motivo: '',
    pago: null,
    listas: SIN_CONSULTAR,
    quien: { registro: null, complemento: null },
    prorroga: 0,
    justificada: false,
    vista: false,
    hist: [],
    correos: [],
  };
}

/** Formulario del paso en el que está la operación: registro, complemento o pago. */
export function OperacionPage() {
  const { id } = useParams();
  const [parametros] = useSearchParams();
  const usuario = useUsuario();
  const catalogos = useCatalogos();
  // Quien abrió el formulario: cambiar de perfil no lo cierra antes de guardar
  const [responsable] = useState(usuario.id);
  const { data, isError } = useOperacion(id);

  if (!id) {
    return usuario.puede('registrar') || responsable !== usuario.id ? (
      <FormularioOperacion
        inicial={operacionNueva(responsable, parametros.get('tipo'))}
        responsable={responsable}
      />
    ) : (
      <Navigate to="/bandeja" replace />
    );
  }
  if (isError) return <Navigate to="/bandeja" replace />;
  if (!data)
    return (
      <Pagina titulo="Operación" subtitulo="Cargando datos" variante="corta">
        <Skeleton active />
      </Pagina>
    );
  return <Existente key={data.id} datos={data} responsable={responsable} catalogos={catalogos} />;
}

function Existente({
  datos,
  responsable,
  catalogos,
}: {
  datos: OperacionVista;
  responsable: UsuarioId;
  catalogos: ReturnType<typeof useCatalogos>;
}) {
  // El formulario parte de los datos del momento en que se abrió, aunque la consulta se refresque
  const [inicial] = useState<Borrador | null>(() => {
    if (datos.asig !== responsable || !estaAbierta(datos)) return null;
    const paso = pasoDe(datos);
    // Vencida: quien la atiende explica el retraso antes de seguir (sesión del 21 de diciembre)
    const base: Borrador = { ...datos, justificar: debeJustificar(datos), justificacion: '' };
    if (paso === 'complemento') return sugerirInstruccion(base, catalogos);
    return paso === 'pagar'
      ? { ...base, resultado: 'si', refBanco: '', fechaPago: HOY, motivoBanco: '' }
      : base;
  });
  return inicial ? (
    <FormularioOperacion inicial={inicial} responsable={responsable} />
  ) : (
    <Navigate to="/bandeja" replace />
  );
}
