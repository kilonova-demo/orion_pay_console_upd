/**
 * Catálogos de configuración, agrupados por lo que la persona busca resolver.
 * Para agregar uno basta con sumarlo a su grupo: el menú, la búsqueda y la página lo toman de aquí.
 */
export interface Catalogo {
  id: string;
  nombre: string;
  detalle: string;
}
export interface GrupoCatalogos {
  nombre: string;
  catalogos: Catalogo[];
}
export interface TablaCatalogo {
  columnas: string[];
  filas: string[][];
}

export const GRUPOS_CONFIGURACION: GrupoCatalogos[] = [
  {
    nombre: 'Flujos y automatizaciones',
    catalogos: [
      {
        id: 'tipologias',
        nombre: 'Tipos de operación',
        detalle: 'Qué pide cada tipo y si se autoriza',
      },
      {
        id: 'reglas',
        nombre: 'Reglas de autorización',
        detalle: 'Firmas y roles según negocio y monto',
      },
      {
        id: 'roles-etapa',
        nombre: 'Roles por etapa',
        detalle: 'Quién atiende cada etapa y hasta qué monto',
      },
      {
        id: 'excepciones',
        nombre: 'Excepciones por persona',
        detalle: 'Montos o negocios especiales de un usuario',
      },
      {
        id: 'etapas',
        nombre: 'Etapas del flujo',
        detalle: 'Orden, pasos condicionales y reasignación',
      },
      {
        id: 'horario',
        nombre: 'Horario de operación',
        detalle: 'Días y horas en que corre el reloj',
      },
    ],
  },
  {
    nombre: 'Operación',
    catalogos: [
      {
        id: 'tiempos',
        nombre: 'Tiempos y alertas',
        detalle: 'Plazo de cada etapa y cuándo avisar',
      },
      {
        id: 'inicio',
        nombre: 'Configuración de inicio',
        detalle: 'Favoritos, recientes y horario de acceso',
      },
      { id: 'festivos', nombre: 'Días festivos', detalle: 'Fechas sin pagos bancarios' },
      {
        id: 'parametros',
        nombre: 'Parámetros generales',
        detalle: 'Valores de toda la plataforma',
      },
      { id: 'mensajes', nombre: 'Mensajes de error', detalle: 'Textos que ve cada persona' },
    ],
  },
  {
    nombre: 'Terceros',
    catalogos: [
      { id: 'terceros', nombre: 'Terceros', detalle: 'Proveedores y beneficiarios' },
      { id: 'vincular', nombre: 'Vincular tercero', detalle: 'Solicitudes en proceso' },
      { id: 'vinculacion', nombre: 'Vinculación', detalle: 'Pasos y documentos que se piden' },
      {
        id: 'cautelares',
        nombre: 'Listas cautelares',
        detalle: 'Qué listas se consultan y cuándo',
      },
      { id: 'canales', nombre: 'Canales', detalle: 'Por dónde llega una solicitud' },
    ],
  },
  {
    nombre: 'Datos de la persona',
    catalogos: [
      {
        id: 'identificacion',
        nombre: 'Tipos de identificación',
        detalle: 'Cédula, NIT, pasaporte y otros',
      },
      { id: 'actividad', nombre: 'Actividad económica', detalle: 'Códigos CIIU por país' },
      { id: 'profesiones', nombre: 'Profesiones', detalle: 'Ocupación de personas naturales' },
      { id: 'recursos', nombre: 'Origen de recursos', detalle: 'De dónde proviene el dinero' },
    ],
  },
  {
    nombre: 'Ubicación y listas',
    catalogos: [
      { id: 'ubicacion', nombre: 'Ubicación', detalle: 'Países, departamentos y municipios' },
      { id: 'direccion', nombre: 'Reglas de dirección', detalle: 'Formato de las direcciones' },
      { id: 'estados', nombre: 'Estados', detalle: 'Situaciones de un registro' },
      { id: 'listas', nombre: 'Listas de valores', detalle: 'Opciones de los campos' },
    ],
  },
  {
    nombre: 'Valores y monedas',
    catalogos: [
      { id: 'monedas', nombre: 'Monedas', detalle: 'Monedas habilitadas y decimales' },
      { id: 'salario', nombre: 'Salario mínimo', detalle: 'Valor mensual por año' },
    ],
  },
];
export const CATALOGOS = GRUPOS_CONFIGURACION.flatMap((g) => g.catalogos);
export const FAVORITOS_INICIALES = ['tipologias', 'tiempos', 'reglas', 'monedas'];
export const RECIENTES_INICIALES = ['inicio', 'festivos', 'parametros'];

/**
 * Configuración de inicio (Iniciativas parte 2): máximo de favoritos, máximo de recientes y
 * horario de acceso. Los límites se leen de esa tabla; si no se pueden leer, valen estos.
 */
export function limitesInicio(tabla?: RegistrosCatalogo) {
  const valor = (n: number, porDefecto: number) => {
    const v = parseInt(tabla?.registros[n]?.valores[1] ?? '', 10);
    return v > 0 ? v : porDefecto;
  };
  return { favoritos: valor(0, 8), recientes: valor(1, 5) };
}
/** Catálogos de flujo que siguen en definición con negocio (ver speech de configuración). */
export const EN_DEFINICION = ['reglas', 'roles-etapa', 'excepciones', 'etapas', 'horario'];

/**
 * Registro de una tabla de configuración. Acciones homologadas (Iniciativas parte 2):
 * ver, editar y eliminar; lo que ya se usó no se borra, se deshabilita.
 */
export interface RegistroCatalogo {
  n: number;
  valores: string[];
  activo: boolean;
  usado: boolean;
  hist: { h: number; u: string; a: string; d: string }[];
}
export interface RegistrosCatalogo {
  columnas: string[];
  registros: RegistroCatalogo[];
}
