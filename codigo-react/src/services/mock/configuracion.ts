/** Contenido de ejemplo de cada catálogo. */
import type { RegistroCatalogo, RegistrosCatalogo, TablaCatalogo } from '@/domain/configuracion';
import { fechaLarga, llano } from '@/domain/formato';
import type { UsuarioId } from '@/types/pagos';
import { ErrorValidacion } from './servidor';
import { FESTIVOS } from '@/domain/parametros';
import { PROVEEDORES } from './semillas';

const TABLAS: Record<string, TablaCatalogo> = {
  // Flujos y automatizaciones: propuestas para validar con negocio
  reglas: {
    columnas: ['Tipo de negocio', 'Monto', 'Firmas', 'Roles que firman'],
    filas: [
      ['Todos', 'Hasta $ 10.000.000', '1', 'Autorizador del negocio'],
      ['Todos', 'Más de $ 10.000.000', '2', 'Autorizador del negocio y jefatura de operaciones'],
      [
        'Fiducia de inversión',
        'Más de $ 500.000.000',
        '3',
        'Autorizador, jefatura y gerencia (obligatorio)',
      ],
      ['Servicios públicos', 'Cualquier monto', '0', 'No requiere'],
    ],
  },
  'roles-etapa': {
    columnas: ['Etapa', 'Rol', 'Monto máximo', 'Reparto'],
    filas: [
      ['Registro', 'Analista de operaciones', 'Sin tope', 'Menor carga'],
      [
        'Complemento',
        'Analista de operaciones',
        'Sin tope',
        'Menor carga, distinto de quien registró',
      ],
      ['Autorización', 'Autorizador del negocio', '$ 10.000.000', 'Todos a la vez'],
      ['Autorización', 'Jefatura de operaciones', '$ 500.000.000', 'Todos a la vez'],
      ['Pago', 'Tesorería', 'Sin tope', 'Según liquidez y prioridad'],
    ],
  },
  excepciones: {
    columnas: ['Persona', 'Excepción', 'Vigencia'],
    filas: [
      ['Laura Gómez', 'Autoriza hasta $ 50.000.000 en Fideicomiso Aurora', 'Hasta el 31/01/2027'],
      ['Diana Peña', 'Solo registra negocios de fiducia inmobiliaria', 'Permanente'],
      ['Javier Ríos', 'Paga sin tope durante el cierre de año', '26/12/2026 al 02/01/2027'],
    ],
  },
  etapas: {
    columnas: ['Orden', 'Etapa', 'Cuándo aplica', 'Permite reasignar'],
    filas: [
      ['1', 'Registro', 'Siempre', 'Sí'],
      ['2', 'Complemento', 'Siempre', 'Sí'],
      ['2a', 'Revisión de cumplimiento', 'Solo si hay coincidencia en listas cautelares', 'No'],
      ['3', 'Autorización', 'Si el tipo de operación la pide', 'No'],
      ['4', 'Pago', 'Siempre, en tesorería', 'Sí'],
    ],
  },
  horario: {
    columnas: ['Día', 'Desde', 'Hasta', 'Corre el reloj'],
    filas: [
      ['Lunes a jueves', '7:00 a. m.', '6:00 p. m.', 'Sí'],
      ['Viernes', '7:00 a. m.', '4:00 p. m.', 'Sí'],
      ['Sábado y domingo', '—', '—', 'No'],
      ['Festivos', '—', '—', 'No (ver Días festivos)'],
    ],
  },
  inicio: {
    columnas: ['Parámetro', 'Valor', 'Para qué sirve'],
    filas: [
      ['Máximo de favoritos por usuario', '8', 'Accesos marcados con la estrella'],
      ['Máximo de recientes por usuario', '5', 'Últimas configuraciones abiertas'],
      [
        'Horario de acceso al aplicativo',
        '6:00 a. m. a 8:00 p. m.',
        'Fuera de este horario no se puede entrar',
      ],
    ],
  },
  festivos: {
    columnas: ['Fecha', 'Festivo'],
    filas: Object.entries(FESTIVOS).map(([d, n]) => [fechaLarga(d), n]),
  },
  parametros: {
    columnas: ['Parámetro', 'Valor'],
    filas: [
      ['Firmas para autorizar un pago', 'Según el monto (Reglas de autorización)'],
      ['Moneda principal', 'COP'],
      ['Zona horaria', 'Bogotá, GMT-5'],
      ['Cierre de sesión por inactividad', '15 min'],
    ],
  },
  mensajes: {
    columnas: ['Código', 'Mensaje', 'Dónde aparece'],
    filas: [
      ['E-014', 'Saldo insuficiente en la cuenta de origen', 'Instrucción de pago'],
      ['E-021', 'El código debe tener 96 caracteres', 'Registro de la factura'],
      ['E-030', 'La fecha no es un día hábil', 'Instrucción de pago'],
      ['E-042', 'La cuenta del proveedor no está validada', 'Instrucción de pago'],
    ],
  },
  terceros: {
    columnas: ['Nombre', 'Identificación', 'Tipo'],
    filas: Object.values(PROVEEDORES).map((p) => [p.nombre, p.documento, p.tipo]),
  },
  vincular: {
    columnas: ['Solicitud', 'Tercero', 'Paso actual'],
    filas: [
      ['VIN-0208', 'Aceros del Pacífico S.A.S.', 'Documentos'],
      ['VIN-0207', 'Lucía Herrera Gómez', 'Validación de identidad'],
      ['VIN-0205', 'Transportes La Sabana Ltda.', 'Aprobación'],
    ],
  },
  vinculacion: {
    columnas: ['Paso', 'Persona natural', 'Persona jurídica'],
    filas: [
      ['Identificación', 'Documento de identidad', 'Cámara de comercio y RUT'],
      ['Información financiera', 'Declaración de renta', 'Estados financieros'],
      ['Cuenta bancaria', 'Certificación bancaria', 'Certificación bancaria'],
    ],
  },
  cautelares: {
    columnas: ['Lista', 'Cuándo se consulta', 'Avisa desde', 'Estado'],
    filas: [
      ['OFAC (Estados Unidos)', 'Al registrar la factura', '60 % de parecido', 'Activa'],
      ['ONU, Consejo de Seguridad', 'Al registrar la factura', '60 % de parecido', 'Activa'],
      ['Lista interna de la entidad', 'Al vincular al tercero', '80 % de parecido', 'Inactiva'],
    ],
  },
  canales: {
    columnas: ['Canal', 'Uso', 'Estado'],
    filas: [
      ['Portal de proveedores', 'Recepción de facturas', 'Activo'],
      ['Correo electrónico', 'Recepción y avisos', 'Activo'],
      ['Integración (API)', 'Recepción de facturas', 'Activo'],
      ['Ventanilla', 'Recepción de facturas', 'Inactivo'],
    ],
  },
  identificacion: {
    columnas: ['Código', 'Tipo', 'Aplica a'],
    filas: [
      ['CC', 'Cédula de ciudadanía', 'Persona natural'],
      ['CE', 'Cédula de extranjería', 'Persona natural'],
      ['NIT', 'Número de identificación tributaria', 'Persona jurídica'],
      ['PA', 'Pasaporte', 'Persona natural'],
    ],
  },
  actividad: {
    columnas: ['Código', 'Actividad', 'País'],
    filas: [
      ['4111', 'Construcción de edificios residenciales', 'Colombia'],
      ['4290', 'Construcción de otras obras de ingeniería civil', 'Colombia'],
      ['6910', 'Actividades jurídicas', 'Colombia'],
      ['8010', 'Actividades de seguridad privada', 'Colombia'],
    ],
  },
  profesiones: {
    columnas: ['Profesión', 'Estado'],
    filas: [
      ['Arquitectura', 'Activo'],
      ['Contaduría', 'Activo'],
      ['Derecho', 'Activo'],
      ['Ingeniería civil', 'Activo'],
    ],
  },
  recursos: {
    columnas: ['Origen', 'Pide soporte'],
    filas: [
      ['Actividad comercial', 'Sí'],
      ['Salario', 'No'],
      ['Venta de un inmueble', 'Sí'],
      ['Herencia', 'Sí'],
    ],
  },
  monedas: {
    columnas: ['Código', 'Moneda', 'Decimales'],
    filas: [
      ['COP', 'Peso colombiano', '2'],
      ['USD', 'Dólar estadounidense', '2'],
      ['EUR', 'Euro', '2'],
      ['MXN', 'Peso mexicano', '2'],
    ],
  },
  salario: { columnas: ['Año', 'Valor mensual'], filas: [['2026', '$ 1.750.905']] },
  ubicacion: {
    columnas: ['Municipio', 'Departamento', 'País'],
    filas: [
      ['Bogotá', 'Bogotá D. C.', 'Colombia'],
      ['Medellín', 'Antioquia', 'Colombia'],
      ['Cali', 'Valle del Cauca', 'Colombia'],
      ['Barranquilla', 'Atlántico', 'Colombia'],
    ],
  },
  direccion: {
    columnas: ['Abreviatura', 'Significado'],
    filas: [
      ['CL', 'Calle'],
      ['KR', 'Carrera'],
      ['AV', 'Avenida'],
      ['TV', 'Transversal'],
    ],
  },
  estados: {
    columnas: ['Estado', 'Se puede usar'],
    filas: [
      ['Activo', 'Sí'],
      ['Inactivo', 'No'],
      ['Pendiente de validación', 'No'],
      ['Bloqueado', 'No'],
    ],
  },
  listas: {
    columnas: ['Lista', 'Opciones'],
    filas: [
      ['Tipo de documento', 'Factura electrónica, documento soporte, cuenta de cobro'],
      ['Medio de pago', 'Transferencia ACH, transferencia al mismo banco'],
      ['Tipo de cuenta', 'Ahorros, corriente'],
    ],
  },
};

export function obtenerTabla(id: string): TablaCatalogo {
  const tabla = TABLAS[id];
  if (!tabla) throw new Error(`No existe el catálogo ${id}.`);
  return structuredClone(tabla);
}

/* ---- Registros vivos: ver, editar, eliminar y deshabilitar (Iniciativas parte 2) ---- */
const REGISTROS: Record<string, RegistroCatalogo[]> = {};
function registrosDe(id: string) {
  if (!REGISTROS[id]) {
    REGISTROS[id] = obtenerTabla(id).filas.map((valores, i) => ({
      n: i + 1,
      valores,
      activo: true,
      // Los primeros registros de cada tabla ya se usaron en operaciones de la demo
      usado: i < 2,
      hist: [{ h: 7 * 60 + i * 3, u: 'sistema', a: 'Creó el registro', d: 'Carga inicial' }],
    }));
  }
  return REGISTROS[id];
}
const buscar = (id: string, n: number) => {
  const r = registrosDe(id).find((x) => x.n === n);
  if (!r) throw new Error('Este registro ya no existe.');
  return r;
};

export const listarRegistros = (id: string): RegistrosCatalogo => ({
  columnas: obtenerTabla(id).columnas,
  registros: structuredClone(registrosDe(id)),
});

/** Crea (n = null) o edita un registro. Devuelve las columnas que cambiaron. */
export function guardarRegistro(
  id: string,
  n: number | null,
  valores: string[],
  yo: UsuarioId,
  ahora: number,
): string[] {
  const { columnas } = obtenerTabla(id);
  const limpios = valores.map((v) => (v ?? '').trim());
  const errores: Record<string, string> = {};
  limpios.forEach((v, i) => {
    if (!v) errores[`c${i}`] = `Escriba ${columnas[i].toLowerCase()}.`;
  });
  const repetido = registrosDe(id).find(
    (r) => r.n !== n && llano(r.valores[0]) === llano(limpios[0]),
  );
  if (limpios[0] && repetido)
    errores.c0 = `Ya existe un registro con ${columnas[0].toLowerCase()} «${limpios[0]}».`;
  if (Object.keys(errores).length) throw new ErrorValidacion(errores);

  if (n === null) {
    const lista = registrosDe(id);
    lista.push({
      n: Math.max(0, ...lista.map((r) => r.n)) + 1,
      valores: limpios,
      activo: true,
      usado: false,
      hist: [{ h: ahora, u: yo, a: 'Creó el registro', d: '' }],
    });
    return columnas;
  }
  const r = buscar(id, n);
  const cambios = columnas.filter((_, i) => r.valores[i] !== limpios[i]);
  if (cambios.length) {
    r.hist.push({
      h: ahora,
      u: yo,
      a: 'Editó el registro',
      d: cambios
        .map((c) => {
          const i = columnas.indexOf(c);
          return `${c}: «${r.valores[i]}» → «${limpios[i]}»`;
        })
        .join(' · '),
    });
    r.valores = limpios;
  }
  return cambios;
}

/** Solo se borra lo que no se ha usado; lo demás se deshabilita. */
export function eliminarRegistro(id: string, n: number) {
  if (buscar(id, n).usado)
    throw new Error('Este registro ya se usó: deshabilítelo en lugar de eliminarlo.');
  REGISTROS[id] = registrosDe(id).filter((r) => r.n !== n);
}

/** El interruptor se guarda al instante y queda en el historial. */
export function cambiarEstadoRegistro(
  id: string,
  n: number,
  activo: boolean,
  yo: UsuarioId,
  ahora: number,
) {
  const r = buscar(id, n);
  r.activo = activo;
  r.hist.push({
    h: ahora,
    u: yo,
    a: activo ? 'Activó el registro' : 'Deshabilitó el registro',
    d: activo ? 'Vuelve a aparecer en las listas' : 'Deja de aparecer en las listas',
  });
}
