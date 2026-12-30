/* ==========================================================================
   ORION · Configuración: pantallas, columnas, campos y datos de ejemplo
   Sale del inventario de la configuración actual (23-dic-2026).
   Este archivo lo comparten las dos versiones. Se edita aquí y se copia a React
   con: node herramientas/sincronizar.cjs

   Tres tipos de configuración: general, flujos y automatizaciones, y terceros.

   Campo: cfgCampo(clave, título, tipo, opciones)
     tipo   texto · area · numero · decimal · fecha · hora · lista · si · varios
     req    obligatorio            unico    no se repite (unico: 'pais' = único por país)
     fijo   no se edita después    col      false = no es columna de la tabla
     form   false = no se captura  si       [clave, [valores]]: solo aplica en esos casos
     ref    [tabla, valor, [partes del texto]]: las opciones salen de otra tabla
     dep    [clave propia, clave de la otra tabla]: opciones según otro campo
     enLinea  interruptor dentro de la tabla       pend  lo que falta por definir
     repetido  mensaje si el valor ya existe       falta   mensaje si no se eligió
     pie      va al final del formulario, junto a las demás casillas
     bloqueo  por qué no se puede cambiar (lo pone la lógica según el registro)
     tipo grilla: filas dentro del formulario (niveles y clasificaciones)
   Tabla: nuevo (texto del botón), sinNuevo / sinEditar / sinEliminar (motivo), estado
     (interruptor: lo nuevo queda activo e inactivar pide motivo), flujo (acciones por estado),
     hijos (tablas del detalle), filtros, extra (otras acciones), pend, frase (cómo se nombra
     un registro en los mensajes), rango (campo de fecha que se filtra desde y hasta),
     arbol (filas con sangría según su código).
   ========================================================================== */
/* eslint-disable */

const cfgCampo = (k, t, tipo = 'texto', x = {}) => ({ k, t, tipo, ...x });

const CFG_TIPOS = [
  { id: 'general', nombre: 'General', detalle: 'Valores y catálogos que usa toda la plataforma' },
  { id: 'proceso', nombre: 'Flujos y automatizaciones', detalle: 'Cómo avanza cada trámite, quién lo aprueba y qué hace la plataforma por su cuenta' },
  { id: 'terceros', nombre: 'Terceros', detalle: 'Qué se le pide a cada tercero según su línea de negocio y su rol' }
];

const CFG_PROPUESTA = 'Es una propuesta de la maqueta. Falta validarla con negocio: depende del modelo de flujo que se está definiendo.';

/* Decisiones de la sesión del 28-dic-2026: roles, urgencia y flujos que usan varias tablas */
const CFG_ROLES = [['analista', 'Analista'], ['autoriza', 'Autorización'], ['jefe', 'Jefatura'], ['tesoreria', 'Tesorería'], ['gerencia', 'Gerencia'], ['auditoria', 'Auditoría']];
const CFG_NOMBRES_ROL = CFG_ROLES.map(r => r[1]);
/** Urgencia a criterio de la persona. No es el semáforo: ese lo calcula el plazo. */
const CFG_URGENCIAS = [['urgente', 'Urgente'], ['medio', 'Medio'], ['baja', 'Puede esperar']];
const CFG_FLUJO_PAGO = 'Pago a proveedores';
const CFG_FLUJO_COMPROBANTE = 'Comprobantes contables';
const CFG_FLUJOS_ETAPA = [CFG_FLUJO_PAGO, CFG_FLUJO_COMPROBANTE];
/** Campos del complemento que cada tipo de operación pide, deja opcionales o no muestra. */
const CFG_COMPLEMENTO = [['cuentaBen', 'Cuenta del proveedor'], ['medio', 'Medio de pago'], ['ref', 'Referencia para el proveedor'], ['soporteComp', 'Soporte del pago'], ['notaTes', 'Nota para tesorería']];

/* Datos que pide el registro según las secciones del tipo: dato, tipo, regla y si es opcional.
   Deben coincidir con el formulario de Nueva operación y sus validaciones. */
const CFG_DATOS_SECCION = {
  factura: [['Tipo de documento', 'Lista', ''], ['Prefijo', 'Texto', 'Hasta 10 caracteres', 1], ['Número', 'Texto', 'Hasta 20 caracteres'], ['CUFE o CUDE', 'Texto', '96 caracteres. No se pide en cuenta de cobro'], ['Emisión', 'Fecha', 'Hasta hoy'], ['Recepción', 'Fecha', 'Entre la emisión y hoy'], ['Vencimiento', 'Fecha', 'Desde la emisión'], ['Soporte (PDF y XML)', 'Archivo', '']],
  liquidacion: [['Concepto', 'Lista', 'Uno o varios'], ['Valor base', 'Número', 'Mayor que cero'], ['IVA', 'Lista', '0 %, 5 % o 19 %']],
  contrato: [['Contrato u orden de pago', 'Texto', 'Hasta 30 caracteres']],
  presupuesto: [['Rubro presupuestal', 'Lista', ''], ['Disponibilidad (CDP)', 'Texto', 'Formato CDP-000']],
  anticipo: [['Porcentaje del contrato', 'Número', 'De 1 % a 50 %'], ['Legalizar antes del', 'Fecha', 'Posterior a hoy']],
  amortizacion: [['Anticipo que se legaliza', 'Lista', 'Anticipos con saldo'], ['Valor a amortizar', 'Número', 'Hasta el saldo del anticipo']],
  servicio: [['Número de cuenta o referencia del servicio', 'Texto', 'Hasta 30 caracteres'], ['Fecha límite de pago', 'Fecha', '']]
};
/** Grupos de datos que pide un tipo: los que van siempre y los de sus secciones. */
function cfgDatosDeTipo(id, secciones) {
  const siempre = [['Urgencia', 'Lista', ''], ['Fideicomiso', 'Lista', ''], [id === 'GIR' ? 'Beneficiario' : 'Proveedor', 'Lista', ''], ['Moneda', 'Lista', 'Peso colombiano (COP)'], ['Centro de costo', 'Lista', 'Según el fideicomiso'], ['Descripción', 'Texto', 'Hasta 200 caracteres', 1],
    ...(secciones.includes('liquidacion') ? [] : [['Valor a pagar', 'Número', 'Mayor que cero']]), ['Nota para el equipo', 'Texto', 'Hasta 500 caracteres', 1]];
  return [['siempre', siempre], ...Object.entries(CFG_DATOS_SECCION).filter(([s]) => secciones.includes(s))]
    .map(([seccion, datos]) => ({ seccion, datos: datos.map(([dato, tipo, regla, opcional]) => ({ dato, tipo, regla, opcional: !!opcional })) }));
}

/* id, título, detalle, y opciones: tablas (pestañas), pend, aviso, vista */
const CFG_GRUPOS = [
  ['general', 'Parámetros y mensajes', [
    ['parametros', 'Parámetros generales', 'Valores globales que cambian el comportamiento de la aplicación y el registro de sus cambios', { vista: 'parametros', tablas: ['parametros', 'acceso-franjas', 'acceso-excepciones', 'bitacora'] }],
    ['mensajes', 'Mensajes de error', 'Texto que ve cada persona cuando una operación falla, en español e inglés']]],
  ['general', 'Módulos, permisos y control', [
    ['modulos', 'Módulos de ORION', 'Qué módulos usa la entidad y de cuáles depende cada uno', { pend: 'Falta definir la activación según la licencia. Aquí se propone qué es base y qué se integra después.' }],
    ['permisos', 'Permisos por rol', 'Qué puede hacer cada rol en cada módulo', { aviso: 'Marque o desmarque para cambiar un permiso: se guarda al instante. «Modificado» señala lo que ya no tiene el valor base.' }],
    ['doble-control', 'Confirmación de otra persona', 'En qué funciones una persona pide el cambio y otra lo confirma', { tablas: ['doble-control', 'confirmaciones'], aviso: 'En la maqueta ya responden «Cambiar permisos de un rol», «Cambiar la configuración de los flujos» y «Completar una operación que registró la misma persona». Las demás usarán la misma regla.' }],
    ['tipos-negocio', 'Tipos de negocio', 'Qué datos y qué revisiones usa cada modelo de negocio']]],
  ['general', 'Ubicación', [
    ['paises', 'Países', 'Catálogo de países conforme al estándar ISO 3166-1'],
    ['departamentos', 'Departamentos', 'Divisiones administrativas de primer nivel de cada país'],
    ['ciudades', 'Ciudades', 'Ciudades de cada departamento'],
    ['postales', 'Códigos postales', 'Códigos postales de cada ciudad'],
    ['direccion', 'Reglas de dirección', 'Cómo es una dirección en cada país: código postal, visualización y términos equivalentes', { pend: 'Falta definir el asistente de direcciones de México y de Estados Unidos.' }]]],
  ['general', 'Valores y calendario', [
    ['monedas', 'Monedas', 'Catálogo de monedas conforme al estándar ISO 4217'],
    ['valores-moneda', 'Valores de monedas', 'Valor de cada moneda en moneda local, por fecha, con sus correcciones'],
    ['salario', 'Salario mínimo', 'Salario mínimo de cada país por año, fuente única para comisiones, impuestos y topes'],
    ['festivos', 'Días festivos', 'Días festivos de cada país, base para el cálculo de días hábiles', { vista: 'festivos' }]]],
  ['general', 'Contabilidad', [
    ['estructuras', 'Estructuras contables', 'Niveles, máscara y clasificaciones del código contable, y el catálogo de cuentas de cada estructura'],
    ['planes-cc', 'Planes de centro de costo', 'Niveles y máscara del código, y el catálogo de centros de costo de cada plan']]],
  ['general', 'Datos de la persona', [
    ['identificacion', 'Tipos de identificación por país', 'Documentos aceptados en cada país y sus reglas de validación', { aviso: 'Los cambios que hace con los interruptores de la tabla se guardan al instante.' }],
    ['actividad', 'Actividad económica', 'Actividades económicas de cada país y el tipo de persona al que aplican'],
    ['recursos', 'Origen de recursos', 'De dónde proviene el dinero, a quién aplica y si exige soporte documental'],
    ['profesiones', 'Profesiones', 'Profesiones de cada país, con su código y su descripción']]],
  ['general', 'Estados, listas y canales', [
    ['estados', 'Estados', 'Catálogo de estados, estados por flujo y transiciones permitidas entre ellos', { tablas: ['estados', 'estados-flujo', 'transiciones'] }],
    ['listas', 'Listas de valores', 'Catálogos parametrizables con sus valores y atributos adicionales'],
    ['canales', 'Canales', 'Medios por los que se recibe una operación: oficina, portal, aplicación, integración', { pend: 'Un canal se crea con su código y su descripción. El horario, las excepciones y los límites, dentro de cada canal, son una propuesta: todavía no tienen historia.' }]]],
  ['proceso', 'Diseño del flujo', [
    ['flujos', 'Flujos por módulo', 'Qué flujo usa cada módulo y su versión vigente', { pend: CFG_PROPUESTA }],
    ['tipologias', 'Tipos de operación', 'Qué pide cada tipo y si se autoriza'],
    ['complemento', 'Complemento por tipo', 'Qué datos pide el complemento en cada tipo de operación y cuáles son obligatorios'],
    ['tipos-comprobante', 'Tipos de comprobante', 'Cuántos niveles de control tiene cada comprobante contable: ninguno, uno o dos'],
    ['etapas', 'Etapas del flujo', 'Orden, pasos condicionales y etapas propias', { aviso: 'Una etapa que agregue al flujo de comprobantes se aplica a los que se envíen desde ese momento. Asígnele su rol en Roles por etapa.' }],
    ['roles-etapa', 'Roles por etapa', 'Quién atiende cada etapa, y desde y hasta qué monto']]],
  ['proceso', 'Tiempos', [
    ['tiempos', 'Tiempos y alertas', 'Plazo general de cada etapa y cuándo avisar'],
    ['semaforo', 'Tiempos y semáforo por tipo', 'Plazo propio de cada tipo de operación y en qué momento cambia de color'],
    ['horario', 'Horario de operación', 'Días y horas en que corre el reloj', { pend: CFG_PROPUESTA }]]],
  ['proceso', 'Autorización y control', [
    ['reglas', 'Reglas de autorización', 'Firmas y roles según negocio y monto', { pend: CFG_PROPUESTA }],
    ['excepciones', 'Excepciones por persona', 'Montos o negocios especiales de una persona', { pend: CFG_PROPUESTA }],
    ['cautelares', 'Listas cautelares', 'Qué listas se consultan y cuándo', { pend: 'No aparece en la configuración actual. Falta definir dónde se administra y con qué porcentaje de parecido avisa.' }]]],
  ['proceso', 'Automatizaciones', [
    ['asignacion', 'Asignación automática', 'A quién le llega cada tarea y qué pasa si se vence', { aviso: 'Hoy se aplica a los comprobantes contables: reparte entre quienes pueden atender la etapa y, si se vence, la pasa a otra persona. En los demás módulos es una propuesta.' }],
    ['notificaciones', 'Notificaciones automáticas', 'Qué evento avisa y a quién', { aviso: 'Los avisos llegan solo dentro de la plataforma.' }],
    ['programadas', 'Operaciones programadas', 'Lo que se crea solo en una fecha, como arriendos y servicios', { pend: CFG_PROPUESTA }]]],
  ['terceros', 'Reglas de vinculación', [
    ['lineas', 'Líneas de negocio', 'Parte del negocio en la que participa un tercero', { aviso: 'Las líneas de negocio se cargan con un proceso técnico. Aquí solo se consultan.' }],
    ['niveles', 'Niveles de exigencia', 'Cada cuánto se actualiza un tercero y qué información se le pide'],
    ['atributos', 'Atributos de vinculados', 'Datos o requisitos que pueden exigirse a un vinculado según su rol', { pend: 'Falta definir qué campos adicionales piden los atributos de tipo número, fecha y sí/no.' }],
    ['roles-vinculados', 'Roles de vinculados', 'Roles que cumple un vinculado en cada línea de negocio, con su nivel y sus atributos']]],
  ['terceros', 'Personas y empresas', [
    ['vincular', 'Vincular tercero', 'Busque a la persona o empresa, elija su rol y complete lo que falte', { vista: 'vincular', tablas: [], pend: 'Falta definir la captura de los soportes adjuntos y la consulta en listas restrictivas dentro del asistente.' }],
    ['terceros', 'Terceros', 'Personas naturales y jurídicas con su documento validado y su nivel de exigencia', { pend: 'Falta definir el detalle del cargo y los vínculos de una persona expuesta políticamente.' }]]]
];
const CFG_PANTALLAS = CFG_GRUPOS.flatMap(([tipo, grupo, l]) => l.map(([id, titulo, detalle, x = {}]) => ({ id, titulo, nombre: titulo, detalle, tipo, grupo, tablas: [id], ...x })));

/* ---- Opciones y ayudas que se repiten ---- */
const CFG_PERSONA = ['Natural', 'Jurídica', 'Fideicomiso'];
const cfgPais = (x = {}) => cfgCampo('pais', 'País', 'lista', { req: 1, ref: ['paises', 'nombre', ['iso3', 'nombre']], ...x });
const cfgCodigoPais = (ej, que) => cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 20, mayus: 1, unico: 'pais', repetido: v => `Ya existe ${que} con el código ${v.codigo} en ${v.pais}.`, ej, patron: '^[A-Z0-9-]+$', ayuda: 'Mayúsculas, dígitos y guion. Único por país.' });
const cfgCodigoGuion = (max, unico = true, ayuda = 'Mayúsculas, dígitos, guion y guion bajo.') => cfgCampo('codigo', 'Código', 'texto', { req: 1, max, mayus: 1, unico, patron: '^[A-Z0-9_-]+$', ayuda });
const cfgPersona = () => cfgCampo('persona', 'Tipos de persona', 'varios', { req: 1, ops: CFG_PERSONA, ayuda: 'Elija al menos uno.' });
/** Desde qué día aplica el valor de una moneda. */
const CFG_APLICACION = ['Mismo día (D)', 'Día hábil siguiente (D+1)'];
const CFG_ZONAS = ['America/Bogota', 'America/Mexico_City', 'America/New_York', 'America/Lima', 'America/Santiago', 'America/Panama', 'America/Guayaquil', 'America/Sao_Paulo', 'America/Argentina/Buenos_Aires', 'America/Costa_Rica', 'America/Montevideo', 'Europe/Madrid', 'UTC'];
/** Clasificación contable: naturaleza que se propone y tipo que le corresponde. */
const CFG_CLASIFICACIONES = { Activo: ['Débito', 'Balance'], Pasivo: ['Crédito', 'Balance'], Patrimonio: ['Crédito', 'Balance'], Ingresos: ['Crédito', 'Resultado'], Gastos: ['Débito', 'Resultado'], Costos: ['Débito', 'Resultado'], 'Cuentas de orden deudoras': ['Débito', 'Orden'], 'Cuentas de orden acreedoras': ['Crédito', 'Orden'] };
const CFG_NATURALEZAS = ['Débito', 'Crédito'];
const CFG_CATEGORIAS = ['Sin categoría', 'Cuentas bancarias', 'Activos fijos', 'Inversiones', 'Obligaciones financieras', 'Cuentas por cobrar', 'Cuentas por pagar'];
const cfgCodigoTres = () => cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 3, ej: '001', patron: '^\\d{3}$', malo: 'El código debe ser numérico de 3 dígitos.', ayuda: 'Tres dígitos.' });
const cfgNivelesDe = l => l.map(([nombre, digitos, movimiento = false]) => ({ nombre, digitos, movimiento }));
const cfgDescripcion = (max, req) => cfgCampo('descripcion', 'Descripción', 'area', { max, req });
const cfgMonto = (k, t, x = {}) => cfgCampo(k, t, 'decimal', { min: 0, ...x });
const CFG_DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo', 'Festivos'];
const CFG_NO_BORRA = 'Los registros no se borran porque el historial los usa. Deshabilítelo para que deje de aparecer.';
const CFG_EXIGENCIAS = [['financiera', 'Información financiera'], ['listas', 'Consulta en listas restrictivas'], ['contacto', 'Información de contacto'], ['aprobacion', 'Aprobación de la vinculación'], ['direcciones', 'Direcciones'], ['soportes', 'Soportes adjuntos']];

/* ---- Los 14 flujos: estados (i inicial, f final) y transiciones (* exige motivo) ---- */
const CFG_ESTADOS = { ACT: 'Activo', ANN: 'Anulado', APR: 'Aprobado', BLO: 'Bloqueado', CAN: 'Cancelado', CLO: 'Cerrado', DRF: 'Borrador', INA: 'Inactivo', INC: 'Incompleto', PEN: 'Pendiente de aprobación', REJ: 'Rechazado' };
const cfgSimple = n => [n, 'ACT:i INA', `ACT>INA*=${n}: actualizar|INA>ACT=${n}: actualizar`];
const CFG_FLUJOS = [
  cfgSimple('Atributo de vinculado'),
  ['Cambio con doble aprobación', 'PEN:i APR:f REJ:f CAN:f', 'PEN>APR=Doble aprobación: aprobar|PEN>REJ*=Doble aprobación: aprobar|PEN>CAN=Doble aprobación: solicitar'],
  ['Canal', 'DRF:i PEN ACT INA CAN:f CLO:f', 'DRF>PEN=Canal: enviar|DRF>CAN=Canal: enviar|PEN>ACT=Canal: aprobar|PEN>DRF*=Canal: aprobar|INA>ACT*=Canal: aprobar|ACT>INA*=Canal: suspender|ACT>CLO*=Canal: retirar|INA>CLO*=Canal: retirar'],
  cfgSimple('Contacto del tercero'), cfgSimple('Dirección del tercero'),
  ['Límite de canal', 'PEN:i ACT REJ:f CAN:f', 'PEN>ACT=Límite de canal: aprobar|PEN>REJ*=Límite de canal: aprobar|PEN>CAN=Límite de canal: solicitar'],
  cfgSimple('Nivel de exigencia'),
  ['Permiso de un rol', 'PEN ACT:i INA', 'ACT>INA*=Permiso de un rol: revocar|INA>ACT=Permiso de un rol: solicitar'],
  ['Rol', 'DRF:i PEN ACT INA CAN:f CLO:f', 'DRF>PEN=Rol: enviar|DRF>CAN=Rol: enviar|PEN>ACT=Rol: aprobar|PEN>DRF*=Rol: aprobar|INA>ACT*=Rol: aprobar|ACT>INA*=Rol: suspender|INA>CLO*=Rol: retirar'],
  ['Rol de un usuario', 'PEN ACT:i INA', 'ACT>INA*=Rol de un usuario: revocar|INA>ACT=Rol de un usuario: solicitar'],
  cfgSimple('Rol de vinculado'),
  ['Rol por tercero', 'INC:i PEN ACT BLO INA', ['INC>ACT', 'INC>PEN', 'INC>INA*', 'PEN>ACT', 'PEN>INC*', 'PEN>INA*', 'ACT>INC', 'ACT>BLO*', 'ACT>INA*', 'BLO>ACT', 'BLO>INA*', 'INA>INC'].map(x => `${x}=Rol por tercero: actualizar`).join('|')],
  cfgSimple('Tercero'),
  ['Usuario', 'DRF:i PEN ACT INA CAN:f CLO:f', 'DRF>ACT=Usuario: aprobar|INA>ACT*=Usuario: aprobar|DRF>CAN=Usuario: eliminar|ACT>INA*=Usuario: suspender|ACT>CLO*=Usuario: retirar|INA>CLO*=Usuario: retirar']
];
const CFG_NOMBRES_FLUJO = CFG_FLUJOS.map(f => f[0]);

/* ---- Las listas: nombre, código, extensible, atributos, valores y, si tiene, lista padre con el valor padre de cada valor.
   «Uso del contacto» es un ejemplo de la maqueta para mostrar una lista con padre. ---- */
const CFG_LISTAS = [
  ['Algoritmo de dígito de verificación', 'CHECK_DIGIT_ALGORITHM', false, [['ESTADOS', 'Estados', 'Texto', 'Máximo 10 caracteres']], 'Módulo 11 DIAN'],
  ['Clase de operación', 'OPERATION_CLASS', false, [], 'Aporte|Retiro|Traslado|Pago a terceros'],
  ['Estado civil', 'MARITAL_STATUS', true, [], 'Soltero(a)|Casado(a)|Unión libre|Divorciado(a)|Separado(a)|Viudo(a)|Otro'],
  ['Fuente de autenticación', 'AUTH_SOURCE', false, [], 'Proveedor de identidad'],
  ['Género', 'GENDER', false, [['ESTADOS', 'Estados', 'Texto', 'Máximo 10 caracteres'], ['ESTADOS2', 'Estados', 'Texto', '']], 'Masculino|Femenino|Otro|Prefiere no informar'],
  ['Nivel de acceso', 'ACCESS_LEVEL', false, [], 'Global|Patrimonio autónomo|Fondo'],
  ['Ocupación', 'OCCUPATION', true, [], 'Empleado|Independiente|Pensionado|Rentista de capital|Estudiante|Hogar|Empresario|Desempleado|Otro'],
  ['Parentesco', 'KINSHIP', true, [['CONSANGUINITY_DEGREE', 'Grado de consanguinidad', 'Número', 'Sin decimales']], 'Padre=1|Madre=1|Hijo=1|Hija=1|Abuelo=2|Abuela=2|Nieto=2|Nieta=2|Hermano=2|Hermana=2|Bisabuelo=3|Bisabuela=3|Bisnieto=3|Bisnieta=3|Tío=3|Tía=3|Sobrino=3|Sobrina=3|Tatarabuelo=4|Tatarabuela=4|Tataranieto=4|Tataranieta=4|Primo=4|Prima=4|Tío abuelo=4|Tía abuela=4|Sobrino nieto=4|Sobrina nieta=4|Esposo|Esposa'],
  ['Tipo de canal', 'CHANNEL_TYPE', false, [['SFC_CHANNEL_CODE', 'Código del canal ante el supervisor', 'Texto', 'Máximo 10 caracteres']], 'Presencial (oficina)|Portal web|Aplicación móvil|API / integración|Centro de contacto|Aliado'],
  ['Tipo de caracteres de identificación', 'IDENTIFICATION_CHARACTER_TYPE', false, [], 'Numérico|Alfanumérico|Alfabético'],
  ['Tipo de contacto', 'CONTACT_TYPE', true, [], 'Correo electrónico|Celular|Teléfono fijo|WhatsApp'],
  ['Tipo de dato del atributo de vinculado', 'PARTY_ATTRIBUTE_DATA_TYPE', false, [], 'Texto|Número|Fecha|Sí/No'],
  ['Tipo de identificación', 'IDENTIFICATION_TYPE', true, [], 'Cédula de ciudadanía|Cédula de extranjería|Número de identificación tributaria|Tarjeta de identidad|Pasaporte|Permiso por protección temporal'],
  ['Tipo de persona', 'PERSON_TYPE', false, [], 'Natural|Jurídica|Fideicomiso'],
  ['Uso del contacto', 'CONTACT_USE', true, [], 'Facturación|Notificaciones|Cobranza|Recepción', 'Tipo de contacto', ['Correo electrónico', 'Correo electrónico', 'Celular', 'Teléfono fijo']],
  ['Tipo de sociedad', 'COMPANY_TYPE', true, [], 'S.A.S.|S.A.|Ltda.|Comandita por Acciones|Comandita Simple|Colectiva|Sucursal de sociedad extranjera|Empresa unipersonal|Cooperativa|Fundación / ESAL|Entidad pública|Otra']
];
const cfgSiEnLinea = (k, t, x = {}) => cfgCampo(k, t, 'si', { enLinea: 1, ...x });
const cfgValoresLista = n => CFG_LISTAS.find(l => l[0] === n)[4].split('|').map(v => v.split('=')[0]);
const cfgClave = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');

/* ==========================================================================
   Tablas. filas: valores en el orden de los campos; en las tablas de detalle
   (padre) el primer valor es la clave del registro al que pertenecen.
   ========================================================================== */
const CFG_TABLAS = {
  bitacora: {
    nombre: 'Bitácora de cambios', sinNuevo: 'La bitácora se escribe sola.', sinEditar: 'La bitácora es de solo lectura.', sinEliminar: 'La bitácora es de solo lectura.',
    filtros: ['parametro', 'usuario'], orden: ['fecha', 'desc'],
    campos: [cfgCampo('fecha', 'Fecha y hora', 'momento'), cfgCampo('usuario', 'Usuario'), cfgCampo('parametro', 'Parámetro o catálogo'), cfgCampo('registro', 'Registro'), cfgCampo('antes', 'Valor anterior'), cfgCampo('despues', 'Valor nuevo'), cfgCampo('motivo', 'Motivo')],
    filas: [['2026-12-10 09:12', 'Sistema', 'Máximo de favoritos por usuario', '', '8', '10', 'Solicitud del comité de operación'], ['2026-12-14 16:40', 'Sistema', 'Asistente de direcciones', '', 'Desactivado', 'Activado', 'Reglas de Colombia ya revisadas']]
  },
  'acceso-franjas': {
    nombre: 'Horario de acceso', estado: 1, nuevo: 'Agregar franja', aviso: 'Puede registrar varias franjas por día. Un día sin franjas no permite el acceso. Aplica con el control de horario activo.', frase: v => `la franja ${v.dia}, ${v.inicio} – ${v.fin}`,
    campos: [cfgCampo('dia', 'Día', 'lista', { req: 1, ops: CFG_DIAS.slice(0, 7), orden: 1 }), cfgCampo('inicio', 'Inicio', 'hora', { req: 1, inicial: '07:00' }), cfgCampo('fin', 'Fin', 'hora', { req: 1, inicial: '19:00', ayuda: '24:00 es el final del día. No cruza la medianoche.' })],
    filas: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map(d => [d, '07:00', '19:00']), titulo: v => `${v.dia}, ${v.inicio} a ${v.fin}`
  },
  'acceso-excepciones': {
    nombre: 'Excepciones de acceso', estado: 1, nuevo: 'Nueva excepción', orden: ['fecha', 'asc'], aviso: 'Una excepción reemplaza el horario de ese día. Sin franjas, ese día no hay acceso.', frase: v => `la excepción del ${v.fecha.split('-').reverse().join('/')}`,
    campos: [cfgCampo('fecha', 'Fecha', 'fecha', { req: 1, unico: 1, repetido: v => `Ya existe una excepción para el ${v.fecha.split('-').reverse().join('/')}.` }), cfgCampo('franjas', 'Franjas', 'texto', { vacio: 'Sin acceso', ej: '08:00-12:00, 14:00-16:00', patron: '^\\d{2}:\\d{2}-\\d{2}:\\d{2}(, \\d{2}:\\d{2}-\\d{2}:\\d{2})*$', malo: 'Use el formato 08:00-12:00, 14:00-16:00.', ayuda: 'Separe las franjas con coma. Vacío significa sin acceso.' })],
    filas: [['2026-12-24', '08:00-12:00'], ['2026-12-31', '']], titulo: v => v.fecha.split('-').reverse().join('/')
  },
  estructuras: {
    nombre: 'Estructuras contables', nuevo: 'Nueva estructura', estado: 1, amplio: 1, frase: v => `la estructura ${v.codigo}`, hijos: ['cuentas'], extra: [['abrir-cuentas', 'Cuentas', 'capas'], ['descargar-cuentas', 'Descargar', 'descargar']],
    campos: [cfgCodigoTres(), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 100, ej: 'Plan fiduciario', principal: 1 }), cfgCampo('descripcion', 'Descripción', 'area', { max: 250, col: false }),
      cfgCampo('cantNiveles', 'Niveles', 'numero', { form: false, calc: 'cantNiveles', oculto: 1 }), cfgCampo('mascara', 'Máscara', 'texto', { form: false, calc: 'mascara' }), cfgCampo('cantClases', 'Clasificaciones', 'numero', { form: false, calc: 'cantClases', oculto: 1 }), cfgCampo('cantCuentas', 'Cuentas', 'numero', { form: false, calc: 'cantCuentas' }), cfgCampo('negocios', 'Negocios asignados', 'numero', { form: false, inicial: 0 }),
      cfgCampo('niveles', 'Niveles', 'grilla', { col: false, seccion: 'Niveles', agregar: 'Agregar nivel' }), cfgCampo('clasificaciones', 'Clasificaciones', 'grilla', { col: false, seccion: 'Clasificaciones', agregar: 'Agregar clasificación' })],
    filas: [
      { codigo: '001', nombre: 'Plan fiduciario', descripcion: 'Plan de cuentas de los negocios fiduciarios', negocios: 12, niveles: cfgNivelesDe([['Clase', 1], ['Grupo', 1], ['Cuenta', 2], ['Subcuenta', 2], ['Auxiliar', 4, true]]), clasificaciones: Object.keys(CFG_CLASIFICACIONES).map((c, i) => ({ codigo: String(i + 1), clasificacion: c, naturaleza: CFG_CLASIFICACIONES[c][0] })) },
      { codigo: '002', nombre: 'Plan de fondos', descripcion: 'Fondos de inversión', negocios: 0, niveles: cfgNivelesDe([['Clase', 1], ['Grupo', 2], ['Cuenta', 3, true]]), clasificaciones: [{ codigo: '1', clasificacion: 'Activo', naturaleza: 'Débito' }, { codigo: '2', clasificacion: 'Pasivo', naturaleza: 'Crédito' }] },
      { codigo: '003', nombre: 'Plan administrativo 2020', descripcion: '', negocios: 0, inactivo: true, niveles: cfgNivelesDe([['Clase', 1], ['Cuenta', 3, true]]), clasificaciones: [{ codigo: '5', clasificacion: 'Gastos', naturaleza: 'Débito' }] }]
  },
  cuentas: {
    nombre: 'Catálogo de cuentas', nuevo: 'Nueva cuenta', padre: ['estructuras', 'codigo'], estado: 1, arbol: 1, frase: v => `la cuenta ${v.codigo}`, filtros: ['clasificacion', 'movimiento', 'categoria'], extra: [['crear-hija', 'Crear cuenta hija', 'mas']],
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 40, mascara: 1, fijo: 1, seccion: 'Identificación', ayuda: 'Se escribe con o sin guiones. No se cambia después.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 150, principal: 1 }), cfgCampo('nivel', 'Nivel', 'texto', { calculado: 1, col: false }), cfgCampo('padreCodigo', 'Cuenta padre', 'texto', { calculado: 1, col: false }), cfgCampo('clasificacion', 'Clasificación', 'texto', { calculado: 1, col: false }),
      cfgCampo('naturaleza', 'Naturaleza', 'lista', { req: 1, ops: CFG_NATURALEZAS, seccion: 'Comportamiento' }), cfgCampo('categoria', 'Categoría', 'lista', { req: 1, ops: CFG_CATEGORIAS, inicial: 'Sin categoría' }), cfgCampo('movimiento', 'Admite movimiento', 'si', { seccion: 'Detalle y control' }),
      cfgCampo('centro', 'Maneja centro de costos', 'si', { col: false, si: ['movimiento', [true]] }), cfgCampo('extranjera', 'Maneja moneda extranjera', 'si', { col: false, si: ['movimiento', [true]] }), cfgCampo('moneda', 'Moneda', 'lista', { req: 1, col: false, ref: ['monedas', 'codigo', ['codigo', 'nombre']], si: ['extranjera', [true]], falta: 'La moneda es obligatoria si la cuenta maneja moneda extranjera.' })],
    filas: ['1;Activo', '11;Efectivo y equivalentes;D;Cuentas bancarias', '1101;Bancos;D;Cuentas bancarias', '110101;Bancos nacionales;D;Cuentas bancarias', '1101010001;Bancolombia cuenta corriente;D;Cuentas bancarias;mu', '1101010002;Davivienda ahorros;D;Cuentas bancarias;m', '110102;Bancos del exterior;D;Cuentas bancarias', '1101020001;Citibank Nueva York;D;Cuentas bancarias;me', '13;Cuentas por cobrar;D;Cuentas por cobrar', '1301;Comisiones fiduciarias;D;Cuentas por cobrar', '130101;Comisión de administración;D;Cuentas por cobrar', '1301010001;Comisión de administración mensual;D;Cuentas por cobrar;mc', '2;Pasivo;C', '25;Cuentas por pagar;C;Cuentas por pagar', '2501;Proveedores;C;Cuentas por pagar', '250101;Proveedores nacionales;C;Cuentas por pagar', '2501010001;Facturas por pagar;C;Cuentas por pagar;mu', '5;Gastos', '51;Gastos de operación', '5101;Honorarios', '510101;Asesorías', '5101010001;Asesoría jurídica;D;;mc', '5101010002;Asesoría tributaria;D;;mci'].map(x => { const [codigo, nombre, nat = 'D', cat = '', m = ''] = x.split(';'); return ['001', codigo, nombre, '', '', '', nat === 'C' ? 'Crédito' : 'Débito', cat || 'Sin categoría', m.includes('m'), m.includes('c'), m.includes('e'), m.includes('e') ? 'USD' : '', { usada: m.includes('u'), inactivo: m.includes('i') }]; })
  },
  'planes-cc': {
    nombre: 'Planes de centro de costo', nuevo: 'Nuevo plan', estado: 1, amplio: 1, frase: v => `el plan ${v.codigo}`, hijos: ['centros'], extra: [['abrir-centros', 'Centros de costo', 'capas'], ['descargar-centros', 'Descargar', 'descargar']],
    campos: [cfgCodigoTres(), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 100, ej: 'Plan regional', principal: 1 }), cfgCampo('descripcion', 'Descripción', 'area', { max: 250, col: false }),
      cfgCampo('cantNiveles', 'Niveles', 'numero', { form: false, calc: 'cantNiveles', oculto: 1 }), cfgCampo('mascara', 'Máscara', 'texto', { form: false, calc: 'mascara' }), cfgCampo('cantCuentas', 'Centros', 'numero', { form: false, calc: 'cantCentros' }), cfgCampo('negocios', 'Negocios asignados', 'numero', { form: false, inicial: 0 }), cfgCampo('niveles', 'Niveles', 'grilla', { col: false, seccion: 'Niveles', agregar: 'Agregar nivel' })],
    filas: [{ codigo: '001', nombre: 'Plan regional', descripcion: 'Por región, área y proyecto', negocios: 8, niveles: cfgNivelesDe([['Regional', 2], ['Área', 2], ['Proyecto', 3, true]]) }, { codigo: '002', nombre: 'Plan corporativo', descripcion: '', negocios: 0, niveles: cfgNivelesDe([['Gerencia', 2], ['Equipo', 3, true]]) }]
  },
  centros: {
    nombre: 'Centros de costo', nuevo: 'Nuevo centro de costo', padre: ['planes-cc', 'codigo'], estado: 1, arbol: 1, frase: v => `el centro de costo ${v.codigo}`, filtros: ['movimiento'], extra: [['crear-hija', 'Crear centro hijo', 'mas']],
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 40, mascara: 1, fijo: 1, seccion: 'Identificación', ayuda: 'Se escribe con o sin guiones. No se cambia después.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 100, principal: 1 }), cfgCampo('nivel', 'Nivel', 'texto', { calculado: 1, col: false }), cfgCampo('padreCodigo', 'Centro padre', 'texto', { calculado: 1, col: false }), cfgCampo('movimiento', 'Admite movimiento', 'si', { seccion: 'Comportamiento' })],
    filas: ['01;Regional Bogotá', '0101;Área financiera', '0101001;Tesorería;mu', '0102;Área comercial', '0102001;Proyecto Norte;m', '0102002;Proyecto Occidente;mi', '02;Regional Caribe', '0201;Área comercial', '0201001;Proyecto Playa;m'].map(x => { const [codigo, nombre, m = ''] = x.split(';'); return ['001', codigo, nombre, '', '', m.includes('m'), { usada: m.includes('u'), inactivo: m.includes('i') }]; })
  },
  mensajes: {
    nombre: 'Mensajes de error', detalle: 'mensaje', hijos: ['mensaje-historia', 'mensaje-ocurrencias'],
    sinNuevo: 'Los mensajes los define desarrollo; aquí se personalizan.', sinEliminar: 'Los mensajes no se eliminan. Puede restaurar el texto original.',
    filtros: ['codigo', 'modulo', 'http'], casillas: [['personalizado', 'Solo personalizados'], ['ocurrencias', 'Con ocurrencias recientes']],
    campos: [cfgCampo('texto', 'Mensaje que ve el usuario'), cfgCampo('codigo', 'Código'), cfgCampo('modulo', 'Módulo', 'lista', { ops: ['Configuración general', 'Seguridad'] }), cfgCampo('http', 'Estado HTTP', 'numero'), cfgCampo('ocurrencias', 'Ocurrencias', 'numero'), cfgCampo('personalizado', 'Personalizado', 'si'),
      cfgCampo('descripcion', 'Descripción', 'texto', { col: false }), cfgCampo('original', 'Mensaje original', 'texto', { col: false }), cfgCampo('originalEn', 'Mensaje original en inglés', 'texto', { col: false }), cfgCampo('propio', 'Mensaje personalizado', 'texto', { col: false }), cfgCampo('propioEn', 'Mensaje personalizado en inglés', 'texto', { col: false }), cfgCampo('variables', 'Variables', 'texto', { col: false })],
    filas: [
      ['La ciudad seleccionada ya no existe.', 'CITY_NOT_FOUND', 'Configuración general', 404, 0, false, 'Ciudad no encontrada', 'La ciudad seleccionada ya no existe.', 'The selected city no longer exists.', '', '', ''],
      ['El monto en moneda local debe ser igual al monto cuando la moneda es {moneda}.', 'LOCAL_AMOUNT_MISMATCH', 'Configuración general', 422, 3, false, 'Monto local distinto', 'El monto en moneda local debe ser igual al monto cuando la moneda es {moneda}.', 'The local amount must equal the amount when the currency is {moneda}.', '', '', 'moneda;Código de la moneda;COP;Sí'],
      ['Ya existe un registro con el código {codigo}. Use otro.', 'DUPLICATE_CODE', 'Configuración general', 409, 5, true, 'Código repetido', 'El código {codigo} ya existe.', 'Code {codigo} already exists.', 'Ya existe un registro con el código {codigo}. Use otro.', '', 'codigo;Código que se repite;COP;Sí'],
      ['El número debe tener entre {minimo} y {maximo} caracteres.', 'DOCUMENT_LENGTH', 'Configuración general', 422, 2, false, 'Longitud del documento', 'El número debe tener entre {minimo} y {maximo} caracteres.', 'The number must have between {minimo} and {maximo} characters.', '', '', 'minimo;Longitud mínima;3;Sí|maximo;Longitud máxima;10;Sí'],
      ['La operación supera el máximo del canal {canal}.', 'CHANNEL_LIMIT_EXCEEDED', 'Configuración general', 422, 0, false, 'Límite del canal superado', 'La operación supera el máximo del canal {canal}.', 'The transaction exceeds the limit of channel {canal}.', '', '', 'canal;Nombre del canal;Portal web;Sí'],
      ['No tiene permiso para hacer esta acción.', 'ACCESS_DENIED', 'Seguridad', 403, 1, false, 'Acceso denegado', 'No tiene permiso para hacer esta acción.', 'You are not allowed to perform this action.', '', '', ''],
      ['El rol {rol} debe ser privilegiado para recibir este permiso.', 'ROLE_NOT_PRIVILEGED', 'Seguridad', 422, 0, false, 'Rol sin privilegio', 'El rol {rol} debe ser privilegiado para recibir este permiso.', 'Role {rol} must be privileged to receive this permission.', '', '', 'rol;Nombre del rol;Auditor;Sí'],
      ['Está fuera del horario de acceso.', 'OUT_OF_SCHEDULE', 'Seguridad', 403, 0, false, 'Fuera de horario', 'Está fuera del horario de acceso.', 'You are outside the access hours.', '', '', '']
    ]
  },
  'mensaje-historia': {
    nombre: 'Historia de cambios', padre: ['mensajes', 'codigo'], soloVer: 1, orden: ['cuando', 'desc'],
    campos: [cfgCampo('cuando', 'Cuándo', 'momento'), cfgCampo('usuario', 'Usuario'), cfgCampo('accion', 'Acción'), cfgCampo('antes', 'Antes'), cfgCampo('despues', 'Después')],
    filas: [['DUPLICATE_CODE', '2026-12-11 10:05', 'Sistema', 'Personalizó', 'El código {codigo} ya existe.', 'Ya existe un registro con el código {codigo}. Use otro.']]
  },
  'mensaje-ocurrencias': {
    nombre: 'Ocurrencias recientes', padre: ['mensajes', 'codigo'], soloVer: 1, orden: ['cuando', 'desc'],
    campos: [cfgCampo('cuando', 'Cuándo', 'momento'), cfgCampo('usuario', 'Usuario'), cfgCampo('mostrado', 'Texto mostrado'), cfgCampo('texto', 'Texto', 'lista', { ops: ['Original', 'Personalizado'] }), cfgCampo('datos', 'Datos')],
    filas: [['DUPLICATE_CODE', '2026-12-15 08:21', 'Laura Gómez', 'Ya existe un registro con el código COP. Use otro.', 'Personalizado', 'codigo: COP'], ['DUPLICATE_CODE', '2026-12-14 15:02', 'Laura Gómez', 'Ya existe un registro con el código CC. Use otro.', 'Personalizado', 'codigo: CC'], ['LOCAL_AMOUNT_MISMATCH', '2026-12-14 11:47', 'Marcela Castro', 'El monto en moneda local debe ser igual al monto cuando la moneda es COP.', 'Original', 'moneda: COP'], ['DOCUMENT_LENGTH', '2026-12-12 09:30', 'Marcela Castro', 'El número debe tener entre 3 y 10 caracteres.', 'Original', 'minimo: 3, maximo: 10'], ['ACCESS_DENIED', '2026-12-11 14:18', 'Marcela Castro', 'No tiene permiso para hacer esta acción.', 'Original', '—']]
  },
  paises: {
    nombre: 'Países', nuevo: 'Nuevo país', estado: 1, frase: v => `el país ${v.nombre}`, filtros: ['moneda'],
    campos: [cfgCampo('iso2', 'Código ISO-2', 'texto', { req: 1, max: 2, mayus: 1, unico: 1, repetido: v => `Ya existe un país con el código ${v.iso2}.`, ej: 'CO', patron: '^[A-Z]{2}$', ayuda: 'Dos letras.' }), cfgCampo('iso3', 'Código ISO-3', 'texto', { req: 1, max: 3, mayus: 1, unico: 1, repetido: v => `Ya existe un país con el código ${v.iso3}.`, ej: 'COL', patron: '^[A-Z]{3}$', ayuda: 'Tres letras.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, unico: 1, principal: 1 }), cfgCampo('indicativo', 'Indicativo', 'texto', { req: 1, max: 4, ej: '57', antes: '+', patron: '^\\d{1,4}$', ayuda: 'De 1 a 4 dígitos, sin el signo +.' }), cfgCampo('moneda', 'Moneda', 'lista', { req: 1, ref: ['monedas', 'codigo', ['codigo', 'nombre']] })],
    filas: [['CO', 'COL', 'Colombia', '57', 'COP'], ['MX', 'MEX', 'México', '52', 'MXN'], ['US', 'USA', 'Estados Unidos', '1', 'USD'], ['ES', 'ESP', 'España', '34', 'EUR'], ['PE', 'PER', 'Perú', '51', 'PEN'], ['CL', 'CHL', 'Chile', '56', 'CLP'], ['PA', 'PAN', 'Panamá', '507', 'USD'], ['EC', 'ECU', 'Ecuador', '593', 'USD'], ['BR', 'BRA', 'Brasil', '55', 'BRL'], ['AR', 'ARG', 'Argentina', '54', 'ARS'], ['CR', 'CRI', 'Costa Rica', '506', 'CRC'], ['UY', 'URY', 'Uruguay', '598', 'UYU', { inactivo: true }]]
  },
  departamentos: {
    nombre: 'Departamentos', nuevo: 'Nuevo departamento', estado: 1, frase: v => `el departamento ${v.nombre}`, filtros: ['pais'],
    campos: [cfgPais(), cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 10, ej: '05', unico: 'pais', ayuda: 'Único por país.', repetido: v => `Ya existe un departamento con el código ${v.codigo} en ${v.pais}.` }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, ej: 'Antioquia', principal: 1 })],
    filas: [['05', 'Antioquia'], ['08', 'Atlántico'], ['11', 'Bogotá D. C.'], ['13', 'Bolívar'], ['17', 'Caldas'], ['25', 'Cundinamarca'], ['66', 'Risaralda'], ['68', 'Santander'], ['76', 'Valle del Cauca']].map(f => ['Colombia', ...f]).concat([['México', '09', 'Ciudad de México'], ['México', '14', 'Jalisco']])
  },
  ciudades: {
    nombre: 'Ciudades', nuevo: 'Nueva ciudad', estado: 1, frase: v => `la ciudad ${v.nombre}`, filtros: ['departamento'],
    campos: [cfgCampo('departamento', 'Departamento', 'lista', { req: 1, ref: ['departamentos', 'nombre', ['codigo', 'nombre']] }), cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 10, ej: '05001', unico: 'departamento', ayuda: 'Único por departamento.', repetido: v => `Ya existe una ciudad con el código ${v.codigo} en ${v.departamento}.` }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, ej: 'Medellín', principal: 1 })],
    filas: [['Antioquia', '05001', 'Medellín'], ['Antioquia', '05266', 'Envigado'], ['Atlántico', '08001', 'Barranquilla'], ['Bogotá D. C.', '11001', 'Bogotá'], ['Bolívar', '13001', 'Cartagena'], ['Caldas', '17001', 'Manizales'], ['Cundinamarca', '25175', 'Chía'], ['Risaralda', '66001', 'Pereira'], ['Santander', '68001', 'Bucaramanga'], ['Valle del Cauca', '76001', 'Cali'], ['Valle del Cauca', '76520', 'Palmira']]
  },
  postales: {
    nombre: 'Códigos postales', nuevo: 'Nuevo código postal', estado: 1, frase: v => `el código postal ${v.codigo}`, filtros: ['ciudad'],
    campos: [cfgCampo('ciudad', 'Ciudad', 'lista', { req: 1, ref: ['ciudades', 'nombre', ['codigo', 'nombre']] }), cfgCampo('codigo', 'Código postal', 'texto', { req: 1, max: 10, ej: '050001', fijo: 1, principal: 1, ayuda: 'Único por país. No se cambia después.' })],
    filas: [['Medellín', '050001'], ['Medellín', '050010'], ['Bogotá', '110111'], ['Bogotá', '110221'], ['Cali', '760001'], ['Barranquilla', '080001'], ['Cartagena', '130001'], ['Bucaramanga', '680001']]
  },
  direccion: {
    nombre: 'Reglas de dirección', estado: 1, nuevo: 'Nuevas reglas', filtros: ['pais'], hijos: ['terminos'], extra: [['vista-direccion', 'Vista previa', 'ojo']],
    campos: [cfgPais({ unico: 1, fijo: 1, principal: 1, ayuda: 'Para cambiar el país, elimine las reglas y créelas de nuevo.' }), cfgCampo('postal', 'Exige código postal', 'si', { pie: 1, ayuda: 'Activo: toda dirección lleva el código postal de su ciudad.' }), cfgCampo('plantilla', 'Plantilla de visualización', 'texto', { req: 1, max: 200, ej: '{LINE1}|{CITY}', ayuda: 'Obligatorios {LINE1} y {CITY}. Opcionales {LINE2}, {DEPARTMENT}, {POSTAL_CODE} y {COUNTRY}. El signo | es un salto de línea.' }), cfgCampo('estrategia', 'Estrategia', 'texto', { req: 1, ej: 'GENERIC', mayus: 1, ayuda: 'Calcula la clave que detecta direcciones repetidas. Cambiarla sube la versión.' }), cfgCampo('version', 'Versión de reglas', 'numero', { form: false, inicial: 1 }), cfgCampo('asistente', 'Diseño del asistente', 'lista', { col: false, ops: ['Colombia (DIAN)', 'Calle y número (México)', 'Estados Unidos (USPS)'], vacio: 'Sin asistente (líneas libres)' })],
    filas: [['Colombia', false, '{LINE1}|{LINE2}|{CITY}, {DEPARTMENT}|{COUNTRY}', 'GENERIC', 4, 'Colombia (DIAN)'], ['México', true, '{LINE1}|{LINE2}|{POSTAL_CODE} {CITY}|{COUNTRY}', 'GENERIC', 1, 'Calle y número (México)'], ['Estados Unidos', true, '{LINE1}|{LINE2}|{CITY}, {DEPARTMENT} {POSTAL_CODE}|{COUNTRY}', 'GENERIC', 1, 'Estados Unidos (USPS)']]
  },
  terminos: {
    nombre: 'Términos equivalentes', estado: 1, nuevo: 'Nuevo término', padre: ['direccion', 'pais'], aviso: 'Cualquier cambio en los términos sube la versión de las reglas.', filtros: ['categoria'],
    campos: [cfgCampo('termino', 'Término', 'texto', { req: 1, max: 50, mayus: 1, llano: 1, unico: 1, ayuda: 'Se guarda en mayúsculas, sin tildes ni puntuación.' }), cfgCampo('forma', 'Forma estándar', 'texto', { req: 1, max: 20, mayus: 1, patron: '^[A-Z0-9]+$', ayuda: 'Letras y dígitos, sin espacios. Distinta del término.' }), cfgCampo('categoria', 'Categoría', 'lista', { req: 1, ops: ['Vía', 'Unidad', 'Orientación', 'Otro'] }), cfgCampo('opcion', 'Opción del asistente', 'si', { ayuda: 'Una opción por forma estándar. No aplica a la categoría Otro.' })],
    filas: ['Vía:AUTOPISTA>AU*,AVENIDA>AV*,AVENIDA CALLE>AC*,AVENIDA CARRERA>AK*,CALLE>CL*,CARRERA>KR*,CIRCULAR>CQ*,DIAGONAL>DG*,TRANSVERSAL>TV*,CLL>CL,CR>KR,CRA>KR,KRA>KR', 'Unidad:APARTAMENTO>AP*,BLOQUE>BL*,CASA>CS*,EDIFICIO>ED*,INTERIOR>IN*,LOCAL>LC*,OFICINA>OF*,PISO>PI*,TORRE>TO*,APTO>AP', 'Otro:KILOMETRO>KM,NUMERO>NO'].flatMap(g => { const [cat, l] = g.split(':'); return l.split(',').map(x => { const [a, b] = x.split('>'); return ['Colombia', a, b.replace('*', ''), cat, b.endsWith('*')]; }); })
  },
  monedas: {
    nombre: 'Monedas', nuevo: 'Nueva moneda', estado: 1, frase: v => `la moneda ${v.codigo}`, filtros: ['aplicacion'],
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 3, mayus: 1, unico: 1, fijo: 1, repetido: v => `Ya existe una moneda con el código ${v.codigo}.`, ej: 'COP', patron: '^[A-Z]{3}$', ayuda: 'Tres letras. No se cambia después: otros módulos lo usan.' }), cfgCampo('numerico', 'Código numérico', 'texto', { req: 1, max: 3, unico: 1, fijo: 1, repetido: v => `Ya existe una moneda con el código ${v.numerico}.`, ej: '170', patron: '^\\d{3}$', ayuda: 'Tres dígitos; conserva los ceros. No se cambia después.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, ej: 'Peso colombiano' }), cfgCampo('decimales', 'Decimales', 'numero', { req: 1, min: 0, max: 4, inicial: 2, malo: 'Los decimales deben estar entre 0 y 4.', ayuda: 'De 0 a 4.' }), cfgCampo('aplicacion', 'Aplicación del valor', 'lista', { req: 1, ops: CFG_APLICACION, ayuda: 'Desde qué día aplica el valor que se registra en Valores de monedas.' })],
    filas: [['COP', '170', 'Peso colombiano', 2], ['USD', '840', 'Dólar estadounidense', 2, 1], ['EUR', '978', 'Euro', 2, 1], ['MXN', '484', 'Peso mexicano', 2], ['ALL', '008', 'Lek', 2], ['ARS', '032', 'Peso argentino', 2], ['BRL', '986', 'Real brasileño', 2], ['CLP', '152', 'Peso chileno', 0], ['CRC', '188', 'Colón costarricense', 2], ['GBP', '826', 'Libra esterlina', 2, 1], ['JPY', '392', 'Yen', 0], ['KWD', '414', 'Dinar kuwaití', 3], ['PEN', '604', 'Sol', 2], ['UYU', '858', 'Peso uruguayo', 2], ['XAU', '959', 'Oro', 4]].map(([a, b, c, d, sig]) => [a, b, c, d, CFG_APLICACION[sig ? 1 : 0], a === 'ALL' ? { inactivo: true } : {}])
  },
  'valores-moneda': {
    nombre: 'Valores de monedas', nuevo: 'Nuevo valor', orden: ['fecha', 'desc'], filtros: ['moneda', 'estado'], rango: 'fecha', extra: [['corregir-valor', 'Corregir', 'devolver']], frase: v => `el valor de ${v.moneda} del ${v.fecha.split('-').reverse().join('/')}`,
    sinEditar: 'Un valor registrado no se edita. Use Corregir.', sinEliminar: 'Los valores de moneda no se pueden eliminar.', aviso: 'Hay un solo valor vigente por moneda y fecha. Al corregirlo, el anterior queda como Corregido y se conserva.',
    campos: [cfgCampo('moneda', 'Moneda', 'lista', { req: 1, sinLocal: 1, ref: ['monedas', 'codigo', ['codigo', 'nombre']] }), cfgCampo('aplicacion', 'Aplicación del valor', 'texto', { calculado: 1, ayuda: 'Se toma de la moneda y se conserva en el valor.' }), cfgCampo('fecha', 'Fecha', 'fecha', { req: 1, inicial: '2026-12-15', ayuda: 'Hasta el siguiente día hábil.' }), cfgCampo('desde', 'Aplica desde', 'fecha', { calculado: 1, ayuda: 'Se calcula con la aplicación del valor.' }), cfgCampo('valor', 'Valor en moneda local', 'decimal', { req: 1, min: 0.000001, dec: 6, malo: 'El valor debe ser mayor que cero.', ej: '3912,45', ayuda: 'Máximo 6 decimales.' }),
      cfgCampo('estado', 'Estado', 'estado', { form: false, inicial: 'Vigente', ops: ['Vigente', 'Corregido'] }), cfgCampo('justificacion', 'Justificación', 'area', { max: 300, soloCorrige: 1, exigeCon: 'corrige', falta: 'La justificación es obligatoria para corregir un valor.' }), cfgCampo('usuario', 'Usuario', 'texto', { form: false }), cfgCampo('registrado', 'Registro', 'momento', { form: false })],
    filas: [['USD', 1, '2026-12-14', '2026-12-15', 3912.45, 'Vigente', '', 'Laura Gómez', '2026-12-14 17:20'], ['USD', 1, '2026-12-11', '2026-12-14', 3905.1, 'Vigente', 'Error de digitación en los decimales.', 'Laura Gómez', '2026-12-11 18:05'], ['USD', 1, '2026-12-11', '2026-12-14', 39051, 'Corregido', '', 'Laura Gómez', '2026-12-11 17:12'], ['EUR', 1, '2026-12-14', '2026-12-15', 4310.875, 'Vigente', '', 'Laura Gómez', '2026-12-14 17:22'], ['MXN', 0, '2026-12-14', '2026-12-14', 214.302155, 'Vigente', '', 'Laura Gómez', '2026-12-14 17:24']].map(f => [f[0], CFG_APLICACION[f[1]], ...f.slice(2)])
  },
  salario: {
    nombre: 'Salario mínimo', nuevo: 'Nuevo salario mínimo', estado: 1, frase: v => `el salario mínimo de la vigencia ${v.vigencia}`, filtros: ['pais'], orden: ['vigencia', 'desc'],
    campos: [cfgPais(), cfgCampo('vigencia', 'Vigencia', 'numero', { req: 1, min: 1900, max: 2100, unico: 'pais', repetido: v => `La vigencia ${v.vigencia} ya tiene salario mínimo en ${v.pais}.`, malo: 'La vigencia debe ser un año (yyyy).', anio: 1, principal: 1, ayuda: 'Año, de 1900 a 2100.' }), cfgCampo('moneda', 'Moneda', 'texto', { calculado: 1, ref: ['monedas', 'codigo', ['codigo']], ayuda: 'Se asigna sola: es la moneda oficial del país.' }), cfgMonto('valor', 'Valor', { req: 1, min: 0.01, malo: 'El valor debe ser mayor que cero.', ej: '1423500' })],
    filas: [['Colombia', 2026, 'COP', 1750905], ['Colombia', 2025, 'COP', 1423500], ['Colombia', 2024, 'COP', 1300000]]
  },
  festivos: {
    nombre: 'Días festivos', nuevo: 'Nuevo festivo', estado: 1, frase: v => `el festivo ${v.descripcion}`, filtros: ['pais'], orden: ['fecha', 'asc'],
    campos: [cfgPais(), cfgCampo('fecha', 'Fecha', 'fecha', { req: 1, unico: 'pais', repetido: v => `La fecha ${v.fecha.split('-').reverse().join('/')} ya es festivo en ${v.pais}.` }), cfgCampo('descripcion', 'Descripción', 'texto', { req: 1, ej: 'Navidad', principal: 1 })],
    filas: [['2026-01-01', 'Año Nuevo'], ['2026-01-12', 'Reyes Magos'], ['2026-03-23', 'San José'], ['2026-04-02', 'Jueves Santo'], ['2026-04-03', 'Viernes Santo'], ['2026-05-01', 'Día del Trabajo'], ['2026-05-18', 'Ascensión del Señor'], ['2026-06-08', 'Corpus Christi'], ['2026-06-15', 'Sagrado Corazón'], ['2026-06-29', 'San Pedro y San Pablo'], ['2026-07-20', 'Día de la Independencia'], ['2026-08-07', 'Batalla de Boyacá'], ['2026-08-17', 'Asunción de la Virgen'], ['2026-10-12', 'Día de la Raza'], ['2026-11-02', 'Todos los Santos'], ['2026-11-16', 'Independencia de Cartagena'], ['2026-12-08', 'Inmaculada Concepción'], ['2026-12-25', 'Navidad'], ['2027-01-01', 'Año Nuevo'], ['2027-01-11', 'Reyes Magos']].map(f => ['Colombia', ...f])
  },
  identificacion: {
    nombre: 'Tipos de identificación', nuevo: 'Nuevo tipo', estado: 1, sinEliminar: CFG_NO_BORRA, filtros: ['pais'], casillas: [['activo', 'Solo habilitados']], extra: [['probar-identificacion', 'Probar regla', 'reproducir']],
    campos: [cfgPais({ col: false, fijo: 1, inicial: 'Colombia' }), cfgCampo('codigo', 'Cód.', 'texto', { req: 1, max: 10, mayus: 1, unico: 'pais', fijo: 1, ej: 'CC', ayuda: 'No se cambia después.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, principal: 1 }), cfgCampo('natural', 'Natural', 'si', { enLinea: 1, seccion: 'Tipo y alcance' }), cfgCampo('juridica', 'Jurídica', 'si', { enLinea: 1 }),
      cfgCampo('minimo', 'Longitud mínima', 'numero', { req: 1, min: 1, max: 30, col: false }), cfgCampo('maximo', 'Longitud máxima', 'numero', { req: 1, min: 1, max: 30, col: false }), cfgCampo('longitud', 'Longitud', 'texto', { form: false, calc: 'longitud' }), cfgCampo('caracteres', 'Caracteres', 'lista', { req: 1, ops: ['Numérico', 'Alfanumérico', 'Alfabético'] }), cfgCampo('expresion', 'Expresión de validación', 'texto', { col: false, ayuda: 'Opcional. Empieza con ^ y termina con $.', patron: '^\\^.*\\$$' }),
      cfgCampo('dv', 'Dígito de verificación', 'si'), cfgCampo('algoritmo', 'Algoritmo del dígito', 'lista', { col: false, req: 1, ops: ['Módulo 11 DIAN'], si: ['dv', [true]] }), cfgCampo('posicion', 'Posición del dígito', 'lista', { col: false, req: 1, ops: ['Aparte del número', 'Al final del número'], si: ['dv', [true]] }),
      cfgCampo('expedicion', 'Expedición', 'si', { pie: 1, enLinea: 1, ayuda: 'Exige la fecha de expedición.' }), cfgCampo('vencimiento', 'Vencimiento', 'si', { pie: 1, enLinea: 1, ayuda: 'Exige la fecha de vencimiento.' }), cfgCampo('orden', 'Orden', 'numero', { col: false, req: 1, min: 1, max: 99, inicial: 7, ayuda: 'El menor va primero.' })],
    filas: [['CC', 'Cédula de ciudadanía', true, false, 3, 10, '', 'Numérico', '', false, '', '', true, false, 1], ['CE', 'Cédula de extranjería', true, false, 3, 7, '', 'Numérico', '', false, '', '', true, true, 2], ['NIT', 'Número de identificación tributaria', false, true, 6, 10, '', 'Numérico', '', true, 'Módulo 11 DIAN', 'Aparte del número', false, false, 3], ['TI', 'Tarjeta de identidad', true, false, 10, 11, '', 'Numérico', '', false, '', '', true, false, 4], ['PA', 'Pasaporte', true, false, 3, 20, '', 'Alfanumérico', '', false, '', '', true, true, 5], ['PPT', 'Permiso por protección temporal', true, false, 4, 15, '', 'Numérico', '', false, '', '', true, true, 6]].map(f => ['Colombia', ...f])
  },
  actividad: {
    nombre: 'Actividad económica', nuevo: 'Nueva actividad', estado: 1, frase: v => `la actividad ${v.codigo}`, filtros: ['pais', 'persona'],
    campos: [cfgPais(), cfgCodigoPais('4111', 'una actividad'), cfgDescripcion(300, 1), cfgPersona()],
    filas: [['Colombia', '4111', 'Construcción de edificios residenciales', ['Jurídica', 'Fideicomiso']], ['Colombia', '4290', 'Construcción de otras obras de ingeniería civil', ['Jurídica']], ['Colombia', '6910', 'Actividades jurídicas', ['Natural', 'Jurídica']], ['Colombia', '8010', 'Actividades de seguridad privada', ['Jurídica']], ['Colombia', '6431', 'Fideicomisos, fondos y entidades financieras similares', ['Fideicomiso']], ['Colombia', '6810', 'Actividades inmobiliarias con bienes propios o arrendados', ['Natural', 'Jurídica']]]
  },
  recursos: {
    nombre: 'Origen de recursos', nuevo: 'Nuevo origen', estado: 1, frase: v => `el origen de recursos ${v.codigo}`, filtros: ['pais', 'persona', 'soporte'],
    campos: [cfgPais(), cfgCodigoPais('SALARIO', 'un origen de recursos'), cfgDescripcion(300, 1), cfgPersona(), cfgCampo('soporte', 'Exige soporte', 'si', { ayuda: 'Activo: se pide el documento que respalda el origen.' })],
    filas: [['Colombia', 'SALARIO', 'Salario', ['Natural'], false], ['Colombia', 'ACTIVIDAD', 'Actividad comercial', ['Natural', 'Jurídica'], true], ['Colombia', 'INMUEBLE', 'Venta de un inmueble', ['Natural', 'Jurídica'], true], ['Colombia', 'HERENCIA', 'Herencia', ['Natural'], true]]
  },
  profesiones: {
    nombre: 'Profesiones', nuevo: 'Nueva profesión', estado: 1, frase: v => `la profesión ${v.codigo}`, filtros: ['pais'],
    campos: [cfgPais(), cfgCodigoPais('INGENIERO', 'una profesión'), cfgDescripcion(200, 1)],
    filas: [['Colombia', 'ARQUITECTO', 'Arquitectura'], ['Colombia', 'CONTADOR', 'Contaduría'], ['Colombia', 'ABOGADO', 'Derecho'], ['Colombia', 'INGENIERO', 'Ingeniería civil']]
  },
  estados: {
    nombre: 'Estados', nuevo: 'Nuevo estado', estado: 1,
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 10, mayus: 1, unico: 1, fijo: 1, ej: 'ACT', ayuda: 'No se cambia después.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, unico: 1, principal: 1 }), cfgDescripcion(300)],
    filas: [['ACT', 'Activo', 'Registro vigente y operativo'], ['ANN', 'Anulado', 'Anulado después de haber surtido efecto; no continúa su ciclo'], ['APR', 'Aprobado', 'Aprobado por quien tiene la facultad'], ['BLO', 'Bloqueado', 'Bloqueado por una condición; puede desbloquearse'], ['CAN', 'Cancelado', 'Cancelado antes de completarse; no continúa'], ['CLO', 'Cerrado', 'Ciclo de vida terminado'], ['DRF', 'Borrador', 'En elaboración, aún no enviado'], ['INA', 'Inactivo', 'Suspendido temporalmente; puede reactivarse'], ['INC', 'Incompleto', 'Vigente con datos o documentos por completar'], ['PEN', 'Pendiente de aprobación', 'Enviado, a la espera de decisión'], ['REJ', 'Rechazado', 'Rechazado; no continúa']],
    usados: 'todos'
  },
  'estados-flujo': {
    nombre: 'Estados por flujo', nuevo: 'Agregar estado', estado: 1, selector: 'flujo', orden: ['orden', 'asc'],
    campos: [cfgCampo('flujo', 'Flujo', 'lista', { req: 1, col: false, form: false, ops: CFG_NOMBRES_FLUJO }), cfgCampo('orden', 'Orden', 'numero', { req: 1, min: 1, max: 99, inicial: 1 }), cfgCampo('nombre', 'Nombre del estado', 'lista', { req: 1, unico: 'flujo', principal: 1, ref: ['estados', 'nombre', ['codigo', 'nombre']] }), cfgCampo('inicial', 'Inicial', 'si', { ayuda: 'Solo uno por flujo.' }), cfgCampo('final', 'Final', 'si', { ayuda: 'Un estado final no admite salidas.' })],
    filas: CFG_FLUJOS.flatMap(([f, e]) => e.split(' ').map((x, i) => { const [c, m] = x.split(':'); return [f, i + 1, CFG_ESTADOS[c], m === 'i', m === 'f']; })), usados: 'todos'
  },
  transiciones: {
    nombre: 'Transiciones permitidas', nuevo: 'Nueva transición', estado: 1, selector: 'flujo',
    campos: [cfgCampo('flujo', 'Flujo', 'lista', { req: 1, col: false, form: false, ops: CFG_NOMBRES_FLUJO }), cfgCampo('desde', 'Desde', 'lista', { req: 1, ref: ['estados-flujo', 'nombre', ['nombre']], dep: ['flujo', 'flujo'] }), cfgCampo('hacia', 'Hacia', 'lista', { req: 1, ref: ['estados-flujo', 'nombre', ['nombre']], dep: ['flujo', 'flujo'] }), cfgCampo('motivo', 'Exige motivo', 'si', { pie: 1 }), cfgCampo('permiso', 'Permiso requerido', 'texto', { ayuda: 'Se guarda, pero todavía no se valida: lo aplicará el módulo de seguridad.', pend: 'Falta que el módulo de seguridad valide este permiso.' })],
    filas: CFG_FLUJOS.flatMap(([f, , t]) => t.split('|').map(x => { const [a, p] = x.split('='), [d, h] = a.replace('*', '').split('>'); return [f, CFG_ESTADOS[d], CFG_ESTADOS[h], a.endsWith('*'), p]; })), titulo: v => `${v.desde} → ${v.hacia}`
  },
  listas: {
    nombre: 'Listas de valores', estado: 1, frase: v => `la lista ${v.nombre}`, hijos: ['lista-valores', 'lista-atributos'], sinNuevo: 'Las listas las crea desarrollo. Aquí se administran sus valores y atributos.', sinEliminar: 'Las listas no se eliminan. Puede deshabilitarlas.', filtros: ['extensible'],
    campos: [cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 100, principal: 1 }), cfgCampo('codigo', 'Código', 'texto', { fijo: 1, ayuda: 'No se cambia.' }), cfgCampo('descripcion', 'Descripción', 'area', { max: 300, col: false }), cfgCampo('padre', 'Lista padre', 'lista', { ref: ['listas', 'nombre', ['nombre']], vacio: 'Sin lista padre', ayuda: 'No se cambia.', fijo: 1 }), cfgCampo('extensible', 'Extensible', 'si', { fijo: 1, ayuda: 'Si no es extensible, sus valores son fijos.' }), cfgCampo('valores', 'Valores', 'numero', { form: false, calc: 'valores' })],
    filas: CFG_LISTAS.map(([n, c, x, , , padre = '']) => [n, c, '', padre, x, 0]), usados: 'todos'
  },
  'lista-valores': {
    nombre: 'Valores', nuevo: 'Nuevo valor', estado: 1, frase: v => `el valor ${v.nombre}`, padre: ['listas', 'nombre'], dinamicas: 'lista-atributos', orden: ['orden', 'asc'],
    campos: [cfgCampo('nombre', 'Nombre', 'texto', { req: 1, unico: 1, principal: 1, repetido: v => `Ya existe un valor llamado ${v.nombre} en la lista.` }), cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 40, mayus: 1, unico: 1, fijo: 1, patron: '^[A-Z0-9_]+$', ayuda: 'Mayúsculas, dígitos y guion bajo.' }), cfgCampo('descripcion', 'Descripción', 'area', { max: 300, col: false }), cfgCampo('desde', 'Vigente desde', 'fecha', { col: false }), cfgCampo('hasta', 'Vigente hasta', 'fecha', { col: false }), cfgCampo('vigencia', 'Vigencia', 'texto', { form: false, calc: 'vigencia' }), cfgCampo('orden', 'Orden', 'numero', { req: 1, min: 1, max: 999, inicial: 99 }), cfgCampo('defecto', 'Valor por defecto', 'si', { col: false }), cfgCampo('sistema', 'Del sistema', 'si', { form: false })],
    filas: CFG_LISTAS.flatMap(([n, , ext, at, v, , suyos]) => v.split('|').map((x, i) => { const [t, a] = x.split('='); return [n, t, cfgClave(t), '', '', '', '', i + 1, false, !ext, { ...(a && { [`x_${at[0][0]}`]: +a }), ...(suyos && { valorPadre: suyos[i] }) }]; }))
  },
  'lista-atributos': {
    nombre: 'Atributos', estado: 1, nuevo: 'Nuevo atributo', padre: ['listas', 'nombre'], orden: ['orden', 'asc'],
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 40, mayus: 1, unico: 1, fijo: 1, patron: '^[A-Z0-9_]+$', ayuda: 'Mayúsculas, dígitos y guion bajo.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1 }), cfgCampo('tipo', 'Tipo de dato', 'lista', { req: 1, ops: ['Texto', 'Número', 'Fecha', 'Sí/No', 'Lista'] }), cfgCampo('obligatorio', 'Obligatorio', 'si', { pie: 1 }), cfgCampo('detalle', 'Detalle', 'texto', { form: false, calc: 'atributo' }), cfgCampo('longitud', 'Longitud máxima', 'numero', { col: false, min: 1, max: 1000, si: ['tipo', ['Texto']] }), cfgCampo('patronValor', 'Patrón de validación', 'texto', { col: false, si: ['tipo', ['Texto']], ayuda: 'Expresión regular.' }), cfgCampo('decimales', 'Decimales', 'numero', { col: false, min: 0, max: 6, si: ['tipo', ['Número']] }), cfgCampo('referida', 'Lista referenciada', 'lista', { col: false, req: 1, ref: ['listas', 'nombre', ['nombre']], si: ['tipo', ['Lista']] }), cfgCampo('orden', 'Orden', 'numero', { req: 1, min: 1, max: 99, inicial: 1 })],
    pend: 'Falta definir si un atributo de tipo sí/no pide algún campo adicional.',
    filas: CFG_LISTAS.flatMap(([n, , , at]) => at.map(([c, t, tipo, d], i) => [n, c, t, tipo, false, '', tipo === 'Texto' && d ? 10 : '', '', tipo === 'Número' ? 0 : '', '', i + 1]))
  },
  canales: {
    nombre: 'Canales', nuevo: 'Nuevo canal', estado: 1, frase: v => `el canal ${v.codigo}`, hijos: ['canal-horario', 'canal-excepciones', 'canal-limites'], extra: [['probar-canal', 'Probar operación', 'reproducir']],
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 30, mayus: 1, unico: 1, ej: 'PORTAL_WEB', patron: '^[A-Z0-9_]{2,30}$', malo: 'Use de 2 a 30 mayúsculas, dígitos o guion bajo.', ayuda: 'De 2 a 30 mayúsculas, dígitos o guion bajo.', repetido: v => `Ya existe un canal con el código ${v.codigo}.` }), cfgCampo('descripcion', 'Descripción', 'texto', { req: 1, max: 100, ej: 'Portal de proveedores', principal: 1 }),
      ...[['tipo', 'Tipo', 'texto', ''], ['pais', 'País de operación', 'texto', 'Colombia'], ['zona', 'Zona horaria', 'texto', 'America/Bogota'], ['transaccional', 'Transaccional', 'si', true], ['siempre', '24x7', 'si', false], ['festivos', 'Opera en festivos', 'si', false]].map(([k, n, tipo, inicial]) => cfgCampo(k, n, tipo, { form: false, col: false, inicial }))],
    filas: [['PORTAL_WEB', 'Portal de proveedores', 'Portal web', 'Colombia', 'America/Bogota', true, true, true, { usada: true }], ['OFICINA_BOG', 'Oficina Bogotá', 'Presencial (oficina)', 'Colombia', 'America/Bogota', true, false, false, { usada: true }], ['API_PAGOS', 'Integración de pagos', 'API / integración', 'Colombia', 'America/Bogota', true, true, true], ['APP_MOVIL', 'Aplicación móvil', 'Aplicación móvil', 'Colombia', 'America/Bogota', true, false, false], ['CONTACTO', 'Centro de contacto', 'Centro de contacto', 'Colombia', 'America/Bogota', false, false, false, { inactivo: true }]]
  },
  'canal-horario': {
    nombre: 'Horario', estado: 1, nuevo: 'Agregar franja', padre: ['canales', 'codigo'], copiar: 'Copiar lunes a días hábiles', aviso: 'Un canal transaccional que no opera 24x7 necesita al menos una franja.',
    campos: [cfgCampo('dia', 'Día', 'lista', { req: 1, ops: CFG_DIAS.slice(0, 7), orden: 1 }), cfgCampo('inicio', 'Inicio', 'hora', { req: 1, inicial: '07:00' }), cfgCampo('fin', 'Fin', 'hora', { req: 1, inicial: '19:00', ayuda: 'El inicio está incluido y el fin no. 24:00 es el final del día.' })],
    filas: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map(d => ['OFICINA_BOG', d, '08:00', '16:00']), titulo: v => `${v.dia}, ${v.inicio} a ${v.fin}`
  },
  'canal-excepciones': {
    nombre: 'Excepciones', estado: 1, nuevo: 'Nueva excepción', padre: ['canales', 'codigo'], casillas: [['anteriores', 'Ver anteriores']], orden: ['fecha', 'asc'],
    campos: [cfgCampo('fecha', 'Fecha', 'fecha', { req: 1, unico: 1, ayuda: 'Hora local del canal.' }), cfgCampo('cerrado', 'Cerrado todo el día', 'si', { inicial: true, col: false }), cfgCampo('tipo', 'Tipo', 'texto', { form: false, calc: 'excepcion' }), cfgCampo('franjas', 'Franjas', 'texto', { req: 1, ej: '08:00-12:00', si: ['cerrado', [false]], patron: '^\\d{2}:\\d{2}-\\d{2}:\\d{2}(, \\d{2}:\\d{2}-\\d{2}:\\d{2})*$', ayuda: 'Por ejemplo 08:00-12:00, 14:00-16:00.' }), cfgCampo('motivo', 'Motivo', 'area', { req: 1, max: 200 }), cfgCampo('otros', 'Aplicar también a otros canales', 'varios', { col: false, ref: ['canales', 'codigo', ['descripcion']], ayuda: 'Solo canales activos. Se guarda en todos o en ninguno.' })],
    filas: [['OFICINA_BOG', '2026-12-24', false, '', '08:00-12:00', 'Víspera de Navidad', []], ['OFICINA_BOG', '2026-12-31', true, '', '', 'Cierre de año', []], ['OFICINA_BOG', '2026-11-20', false, '', '10:00-16:00', 'Mantenimiento del edificio', []]], titulo: v => v.fecha.split('-').reverse().join('/')
  },
  'canal-limites': {
    nombre: 'Límites', nuevo: 'Nuevo límite', flujo: 'Límite de canal', padre: ['canales', 'codigo'], sinEditar: 'Los límites no se editan: se reemplazan con uno nuevo.', sinEliminar: 'Los límites no se eliminan: quedan en el historial.', casillas: [['historial', 'Ver historial']], aviso: 'Un límite nuevo queda pendiente hasta que otra persona lo apruebe. Montos en moneda local; vacío significa que no se controla.', orden: ['desde', 'desc'],
    pend: 'Falta definir qué acciones tiene un límite pendiente y quién puede retirarlo.',
    campos: [cfgCampo('clase', 'Clase de operación', 'lista', { req: 1, ops: cfgValoresLista('Clase de operación'), principal: 1 }), cfgMonto('minOp', 'Mínimo por operación'), cfgMonto('maxOp', 'Máximo por operación', { req: 1 }), cfgMonto('maxDia', 'Máximo por día', { req: 1 }), cfgCampo('opsDia', 'Operaciones por día', 'numero', { min: 1 }), cfgMonto('maxMes', 'Máximo por mes'), cfgCampo('opsMes', 'Operaciones por mes', 'numero', { min: 1 }), cfgCampo('moneda', 'Moneda', 'texto', { form: false, inicial: 'COP' }), cfgCampo('desde', 'Vigente desde', 'fecha', { req: 1, inicial: '2026-12-16' }), cfgCampo('hasta', 'Vigente hasta', 'fecha'), cfgCampo('estado', 'Estado', 'estado', { form: false, inicial: 'Pendiente de aprobación', ops: ['Pendiente de aprobación', 'Activo', 'Rechazado', 'Cancelado'] })],
    filas: [['PORTAL_WEB', 'Pago a terceros', 10000, 50000000, 200000000, 20, 2000000000, 300, 'COP', '2026-01-01', '', 'Activo'], ['PORTAL_WEB', 'Traslado', '', 100000000, 300000000, '', '', '', 'COP', '2026-12-20', '', 'Pendiente de aprobación'], ['OFICINA_BOG', 'Retiro', 50000, 20000000, 60000000, 5, '', '', 'COP', '2026-01-01', '', 'Activo']]
  },

  /* ---- Flujos y automatizaciones: propuestas de la maqueta, pendientes de definición ---- */
  flujos: {
    nombre: 'Flujos por módulo', nuevo: 'Nuevo flujo', estado: 1, filtros: ['modulo'],
    campos: [cfgCampo('modulo', 'Módulo', 'lista', { req: 1, ops: ['Pagos', 'Comprobantes', 'Créditos', 'Compras', 'Contratos'] }), cfgCampo('nombre', 'Flujo', 'texto', { req: 1, max: 80, principal: 1, unico: 1 }), cfgCampo('version', 'Versión', 'numero', { req: 1, min: 1, max: 99, inicial: 1 }), cfgCampo('inicia', 'Cómo inicia', 'lista', { req: 1, ops: ['Registro manual', 'Portal de proveedores', 'Programación', 'Otra aplicación'] })],
    filas: [['Pagos', 'Pago a proveedores', 1, 'Portal de proveedores'], ['Comprobantes', 'Comprobantes contables', 1, 'Registro manual'], ['Créditos', 'Otorgamiento de crédito', 1, 'Registro manual'], ['Compras', 'Compra con cotizaciones', 1, 'Registro manual'], ['Contratos', 'Elaboración y firma', 1, 'Registro manual']]
  },
  asignacion: {
    nombre: 'Asignación automática', nuevo: 'Nueva regla de asignación', estado: 1, filtros: ['modulo'],
    campos: [cfgCampo('modulo', 'Módulo', 'lista', { req: 1, ops: ['Pagos', 'Comprobantes', 'Créditos', 'Compras', 'Contratos'] }), cfgCampo('cuando', 'Cuándo', 'texto', { req: 1, max: 120, principal: 1 }), cfgCampo('grupo', 'Grupo que recibe', 'texto', { req: 1, max: 60 }), cfgCampo('reparto', 'Cómo reparte', 'lista', { req: 1, ops: ['Menor carga', 'Por turnos', 'Persona fija'] }), cfgCampo('vence', 'Si se vence', 'lista', { req: 1, inicial: 'Avisar para reasignar', ops: ['Avisar para reasignar', 'Reasignar automáticamente'] })],
    filas: [['Comprobantes', 'Un comprobante llega a una etapa', 'Quienes pueden atender la etapa', 'Menor carga', 'Reasignar automáticamente', { clave: 'comprobantes' }], ['Pagos', 'Llega una factura', 'Cuentas por pagar', 'Menor carga', 'Avisar para reasignar'], ['Pagos', 'La operación queda autorizada', 'Tesorería', 'Menor carga', 'Avisar para reasignar'], ['Créditos', 'Llega una solicitud', 'Análisis de crédito', 'Por turnos', 'Avisar para reasignar'], ['Contratos', 'El borrador está listo', 'Jurídica', 'Persona fija', 'Avisar para reasignar']]
  },
  notificaciones: {
    nombre: 'Notificaciones automáticas', nuevo: 'Nueva notificación', estado: 1, filtros: ['nivel'],
    campos: [cfgCampo('evento', 'Evento', 'texto', { req: 1, max: 120, principal: 1 }), cfgCampo('para', 'Para', 'texto', { req: 1, max: 80 }), cfgCampo('nivel', 'Nivel', 'lista', { req: 1, ops: ['Informativa', 'Advertencia', 'Crítica'] }), cfgCampo('repite', 'Se repite', 'si')],
    filas: [['Le asignan una tarea', 'Responsable', 'Informativa', false], ['Una tarea entra en advertencia', 'Responsable', 'Advertencia', true], ['Una tarea se vence', 'Responsable y jefatura', 'Crítica', false], ['Se reasigna una tarea', 'Quien la recibe y quien la tenía', 'Informativa', false], ['Le devuelven una tarea', 'Quien debe corregir', 'Advertencia', false], ['Se cierra una tarea', 'Quien la inició', 'Informativa', false], ['Falta una firma', 'Quien autoriza', 'Advertencia', true]]
  },
  programadas: {
    nombre: 'Operaciones programadas', nuevo: 'Nueva programación', estado: 1, filtros: ['cada'],
    campos: [cfgCampo('nombre', 'Operación', 'texto', { req: 1, max: 120, principal: 1 }), cfgCampo('tipo', 'Tipo de operación', 'texto', { req: 1, max: 80 }), cfgCampo('cada', 'Frecuencia', 'lista', { req: 1, ops: ['Semanal', 'Quincenal', 'Mensual', 'Anual'] }), cfgCampo('dia', 'Día', 'numero', { req: 1, min: 1, max: 31, ayuda: 'Si no es hábil, se crea el día hábil anterior.' }), cfgCampo('proxima', 'Próxima fecha', 'fecha', { req: 1 })],
    filas: [['Arriendo sala de ventas', 'Pago con contrato', 'Mensual', 1, '2027-01-04'], ['Vigilancia Torre A', 'Pago sin contrato ni presupuesto', 'Quincenal', 15, '2026-12-30'], ['Energía oficina principal', 'Servicios públicos', 'Mensual', 20, '2026-12-18']]
  },
  etapas: {
    nombre: 'Etapas del flujo', nuevo: 'Nueva etapa', estado: 1, orden: ['flujo', 'asc'], luego: 'orden', filtros: ['flujo'],
    campos: [cfgCampo('flujo', 'Flujo', 'lista', { req: 1, ops: CFG_FLUJOS_ETAPA, inicial: CFG_FLUJO_COMPROBANTE }), cfgCampo('orden', 'Orden', 'texto', { req: 1, max: 4, unico: 'flujo', ayuda: 'Para ponerla entre la 2 y la 3 use 2a.' }), cfgCampo('etapa', 'Etapa', 'texto', { req: 1, max: 60, principal: 1, unico: 'flujo' }), cfgCampo('cuando', 'Cuándo aplica', 'texto', { req: 1, max: 120 }), cfgCampo('reasignar', 'Permite reasignar', 'si')],
    filas: [...[['1', 'Registro', 'Siempre', true], ['2', 'Complemento', 'Siempre', true], ['2a', 'Revisión de cumplimiento', 'Solo si hay coincidencia en listas cautelares', false], ['3', 'Autorización', 'Si el tipo de operación la pide', false], ['4', 'Pago', 'Siempre, en tesorería', true]].map(f => [CFG_FLUJO_PAGO, ...f]),
      ...[['1', 'Elaboración', 'Siempre', true], ['2', 'Revisión', 'Si el tipo de comprobante la pide', true], ['3', 'Autorización', 'Si el tipo de comprobante la pide', true], ['4', 'Contabilización', 'Siempre, la hace el sistema', false]].map((f, i) => [CFG_FLUJO_COMPROBANTE, ...f, { clave: ['elaboracion', 'revision', 'autorizacion', 'contabilizacion'][i] }])]
  },
  horario: {
    nombre: 'Horario de operación', nuevo: 'Nueva franja', estado: 1,
    campos: [cfgCampo('dia', 'Día', 'lista', { req: 1, ops: CFG_DIAS, unico: 1, orden: 1 }), cfgCampo('corre', 'Corre el reloj', 'si', { inicial: true }), cfgCampo('desde', 'Desde', 'hora', { req: 1, si: ['corre', [true]] }), cfgCampo('hasta', 'Hasta', 'hora', { req: 1, si: ['corre', [true]] })],
    filas: [...['Lunes', 'Martes', 'Miércoles', 'Jueves'].map(d => [d, true, '07:00', '18:00']), ['Viernes', true, '07:00', '16:00'], ['Sábado', false, '', ''], ['Domingo', false, '', ''], ['Festivos', false, '', '']]
  },
  reglas: {
    nombre: 'Reglas de autorización', nuevo: 'Nueva regla', estado: 1, filtros: ['negocio'],
    campos: [cfgCampo('negocio', 'Tipo de negocio', 'texto', { req: 1 }), cfgMonto('desde', 'Monto desde', { req: 1, inicial: 0 }), cfgMonto('hasta', 'Monto hasta', { ayuda: 'Vacío significa sin tope.' }), cfgCampo('firmas', 'Firmas', 'numero', { req: 1, min: 0, max: 5 }), cfgCampo('roles', 'Roles que firman', 'texto', { req: 1, max: 160 })],
    filas: [['Todos', 0, 10000000, 1, 'Autorizador del negocio'], ['Todos', 10000001, '', 2, 'Autorizador del negocio y jefatura de operaciones'], ['Fiducia de inversión', 500000001, '', 3, 'Autorizador, jefatura y gerencia (obligatorio)'], ['Servicios públicos', 0, '', 0, 'No requiere']]
  },
  'roles-etapa': {
    nombre: 'Roles por etapa', nuevo: 'Nuevo rol por etapa', estado: 1, orden: ['flujo', 'asc'], filtros: ['flujo', 'etapa'],
    campos: [cfgCampo('flujo', 'Flujo', 'lista', { req: 1, ops: CFG_FLUJOS_ETAPA, inicial: CFG_FLUJO_COMPROBANTE }), cfgCampo('etapa', 'Etapa', 'lista', { req: 1, principal: 1, ref: ['etapas', 'etapa', ['etapa']], dep: ['flujo', 'flujo'] }), cfgCampo('rol', 'Rol', 'lista', { req: 1, ops: CFG_NOMBRES_ROL }), cfgMonto('minimo', 'Monto mínimo', { vacio: 'Sin mínimo', ayuda: 'Vacío significa sin mínimo.' }), cfgMonto('monto', 'Monto máximo', { vacio: 'Sin tope', ayuda: 'Vacío significa sin tope.' }), cfgCampo('reparto', 'Reparto', 'lista', { req: 1, inicial: 'Menor carga', ops: ['Menor carga', 'Por turnos', 'Todos a la vez'] })],
    filas: [...[['Registro', 'Analista', '', '', 'Menor carga'], ['Complemento', 'Analista', '', '', 'Menor carga'], ['Autorización', 'Autorización', '', '', 'Todos a la vez'], ['Autorización', 'Jefatura', 10000001, 500000000, 'Todos a la vez'], ['Pago', 'Tesorería', '', '', 'Menor carga']].map(f => [CFG_FLUJO_PAGO, ...f]),
      ...[['Elaboración', 'Analista', '', '', 'Menor carga'], ['Revisión', 'Analista', '', '', 'Menor carga'], ['Autorización', 'Autorización', '', '', 'Menor carga'], ['Autorización', 'Jefatura', 5000000, '', 'Menor carga']].map(f => [CFG_FLUJO_COMPROBANTE, ...f])]
  },
  /* ---- Sesión del 28-dic-2026 ---- */
  'tipos-comprobante': {
    nombre: 'Tipos de comprobante', nuevo: 'Nuevo tipo de comprobante', estado: 1, filtros: ['tipo', 'nivel'],
    aviso: 'Un nivel: deje marcada solo Revisión o solo Autorización. El cambio rige para los comprobantes que se envíen desde ese momento.',
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, unico: 1, fijo: 1, patron: '^\\d{4}$', ayuda: 'Cuatro dígitos.' }), cfgCampo('descripcion', 'Descripción', 'texto', { req: 1, max: 100, principal: 1 }), cfgCampo('tipo', 'Tipo', 'lista', { req: 1, col: false, inicial: 'Manual', ops: ['Manual', 'Automático'] }), cfgCampo('modulo', 'Módulo', 'lista', { req: 1, col: false, ref: ['modulos', 'modulo', ['modulo']] }), cfgCampo('uso', 'Uso', 'lista', { req: 1, col: false, inicial: 'General', ops: ['General', 'Apertura', 'Ajuste', 'Anulación', 'Cierre'] }),
      cfgCampo('nivel', 'Control', 'texto', { form: false, calc: 'nivelesControl' }), cfgSiEnLinea('revision', 'Revisión', { pie: 1, seccion: 'Control', si: ['tipo', ['Manual']] }), cfgSiEnLinea('autorizacion', 'Autorización', { pie: 1, si: ['tipo', ['Manual']] }), cfgSiEnLinea('misma', 'Misma persona', { pie: 1, si: ['tipo', ['Manual']], ayuda: 'Activo: si su rol atiende la etapa, la tarea le queda a quien elaboró el comprobante. Inactivo: siempre va a otra persona.' }), cfgCampo('plazo', 'Plazo (min)', 'numero', { req: 1, min: 5, max: 1440, inicial: 120, ayuda: 'Minutos para atender cada etapa.' }), cfgCampo('anulacion', 'Comprobante de anulación', 'lista', { col: false, ref: ['tipos-comprobante', 'codigo', ['codigo', 'descripcion']], soloSi: ['uso', 'Anulación'], activos: 1, ayuda: 'Opcional. Sin él, sus comprobantes no se pueden anular.' })],
    filas: [['0001', 'Comprobante general', 'Manual', 'Contabilidad', 'General', '', true, true, false, 120, '0009'], ['0002', 'Causación de gastos', 'Manual', 'Contabilidad', 'General', '', false, true, false, 120, '0009'], ['0003', 'Reclasificación de cuentas', 'Manual', 'Contabilidad', 'Ajuste', '', false, false, false, 60, '0009'], ['0004', 'Ajuste menor', 'Manual', 'Contabilidad', 'Ajuste', '', true, false, true, 60, ''], ['0005', 'Provisión mensual', 'Automático', 'Contabilidad', 'Cierre', '', false, false, false, 120, ''], ['0009', 'Anulación de comprobante', 'Manual', 'Contabilidad', 'Anulación', '', true, true, false, 60, '']]
  },
  complemento: {
    nombre: 'Complemento por tipo', sinNuevo: 'Hay una fila por cada tipo de operación.', sinEliminar: 'Hay una fila por cada tipo de operación.',
    aviso: 'La cuenta de origen y la fecha de pago van siempre. Lo demás puede ser obligatorio, opcional o no pedirse.',
    campos: [cfgCampo('tipo', 'Tipo de operación', 'texto', { fijo: 1, calculado: 1, principal: 1 }), ...CFG_COMPLEMENTO.map(([k, t]) => cfgCampo(k, t, 'lista', { req: 1, ops: ['Obligatorio', 'Opcional', 'No pide'] }))],
    filas: [['Pago sin contrato ni presupuesto', 'OOONP', 'PSC'], ['Pago con contrato', 'OOOPP', 'PCO'], ['Pago con contrato y presupuesto', 'OOOOP', 'PCP'], ['Anticipo', 'OOOPP', 'ANT'], ['Legalización de anticipo', 'OOPPP', 'LEG'], ['Servicios públicos', 'NNONP', 'SPU'], ['Giro sin factura', 'OOOOP', 'GIR']].map(([t, r, clave]) => [t, ...[...r].map(x => ({ O: 'Obligatorio', P: 'Opcional', N: 'No pide' })[x]), { clave }])
  },
  semaforo: {
    nombre: 'Tiempos y semáforo por tipo', sinNuevo: 'Hay una fila por cada tipo de operación.', sinEliminar: 'Hay una fila por cada tipo de operación.',
    aviso: 'Todo en minutos. «General» usa el valor de Tiempos y alertas. Una devolución usa el plazo del paso al que vuelve. Informativa y Advertencia dicen cuánto antes de vencer cambia el semáforo; al vencer, pasa a crítica.',
    campos: [cfgCampo('tipo', 'Tipo de operación', 'texto', { fijo: 1, calculado: 1, principal: 1 }), ...[['registro', 'Registro'], ['complemento', 'Complemento'], ['autorizacion', 'Autorización'], ['pagar', 'Pago']].map(([k, t]) => cfgCampo(k, t, 'numero', { min: 5, max: 1440, vacio: 'General' })), cfgCampo('informativa', 'Informativa', 'numero', { min: 2, max: 1440, vacio: 'General', ayuda: 'Minutos antes de vencer.' }), cfgCampo('advertencia', 'Advertencia', 'numero', { min: 1, max: 1440, vacio: 'General', ayuda: 'Minutos antes de vencer. Menor que la informativa.' })],
    filas: [['Pago sin contrato ni presupuesto', '', '', '', '', '', '', 'PSC'], ['Pago con contrato', '', '', '', '', '', '', 'PCO'], ['Pago con contrato y presupuesto', '', '', '', '', '', '', 'PCP'], ['Anticipo', 20, 20, 20, 20, 10, 5, 'ANT'], ['Legalización de anticipo', '', '', '', '', '', '', 'LEG'], ['Servicios públicos', 10, 10, 10, 10, 5, 2, 'SPU'], ['Giro sin factura', 20, 20, 20, 20, 10, 5, 'GIR']].map(f => [...f.slice(0, 7), { clave: f[7] }])
  },
  modulos: {
    nombre: 'Módulos de ORION', estado: 1, nuevo: 'Nuevo módulo', orden: ['clase', 'desc'], luego: 'modulo', filtros: ['clase'], sinEliminar: 'Los módulos no se eliminan: se inactivan.',
    campos: [cfgCampo('modulo', 'Módulo', 'texto', { req: 1, max: 60, unico: 1, principal: 1 }), cfgCampo('clase', 'Clase', 'lista', { req: 1, inicial: 'Se integra después', ops: ['Base', 'Se integra después'] }), cfgCampo('detalle', 'Qué incluye', 'texto', { req: 1, max: 160 }), cfgCampo('depende', 'Depende de', 'varios', { ref: ['modulos', 'modulo', ['modulo']] })],
    filas: [['General', 'Base', 'Parámetros, países, monedas y listas', []], ['Seguridad', 'Base', 'Personas, roles y permisos', []], ['Terceros', 'Base', 'Personas, empresas y sus cuentas', ['General']], ['Flujos y tareas', 'Base', 'Etapas, tiempos, bandeja y avisos', ['General', 'Seguridad']], ['Negocios', 'Se integra después', 'Tipos de negocio y fideicomisos', ['Terceros']], ['Contabilidad', 'Se integra después', 'Cuentas, comprobantes y saldos', ['Negocios', 'Flujos y tareas']], ['Pagos', 'Se integra después', 'Pago a proveedores de punta a punta', ['Contabilidad', 'Terceros']], ['Tesorería', 'Se integra después', 'Cuentas bancarias y conciliación', ['Contabilidad']], ['Compras', 'Se integra después', 'Cotizaciones y órdenes de compra', ['Terceros', 'Flujos y tareas']], ['Contratos', 'Se integra después', 'Elaboración, revisión y firma', ['Terceros', 'Flujos y tareas']], ['Créditos', 'Se integra después', 'Solicitud, análisis y desembolso', ['Contabilidad']], ['Facturación', 'Se integra después', 'Comisiones y facturas de venta', ['Contabilidad'], { inactivo: true }], ['Fondos de inversión', 'Se integra después', 'Aportes, retiros y unidades', ['Contabilidad'], { inactivo: true }]]
  },
  permisos: {
    nombre: 'Permisos por rol', orden: ['modulo', 'asc'], filtros: ['modulo', 'cambio'], sinNuevo: 'Las funciones las define cada módulo.', sinEliminar: 'Las funciones las define cada módulo.',
    campos: [cfgCampo('modulo', 'Módulo', 'texto', { fijo: 1, calculado: 1 }), cfgCampo('funcion', 'Función', 'texto', { fijo: 1, calculado: 1, principal: 1 }), ...CFG_ROLES.map(([k, t]) => cfgSiEnLinea(k, t)), cfgCampo('cambio', 'Valor', 'texto', { form: false, calc: 'permisoCambio' })],
    // Módulo, función, roles con el permiso base (a analista, z autorización, j jefatura, t tesorería, g gerencia, u auditoría) y permiso que controla en la maqueta
    filas: [['General', 'Consultar catálogos y parámetros', 'azjtgu'], ['General', 'Cambiar la configuración', 'jg', 'configurar'], ['General', 'Cambiar permisos de un rol', 'jg'], ['General', 'Confirmar cambios de otra persona', 'jg'],
      ['Terceros', 'Consultar terceros', 'azjtgu'], ['Terceros', 'Vincular y actualizar terceros', 'aj'], ['Terceros', 'Cambiar cuentas bancarias', 'aj'],
      ['Negocios', 'Consultar negocios', 'azjtgu'], ['Negocios', 'Crear y modificar negocios', 'j'], ['Negocios', 'Asignar negocios a personas', 'j'],
      ['Pagos', 'Registrar operaciones', 'a', 'registrar'], ['Pagos', 'Completar la instrucción de pago', 'a', 'complementar'], ['Pagos', 'Autorizar operaciones', 'zj', 'autorizar'], ['Pagos', 'Confirmar pagos', 't', 'pagar'], ['Pagos', 'Reasignar y ver a todo el equipo', 'j', 'supervisar'], ['Pagos', 'Ver resultados y cumplimiento', 'g', 'analizar'],
      ['Comprobantes', 'Elaborar y enviar comprobantes', 'a', 'cb-elaborar'], ['Comprobantes', 'Revisar comprobantes', 'aj', 'cb-revisar'], ['Comprobantes', 'Autorizar comprobantes', 'zj', 'cb-autorizar'], ['Comprobantes', 'Rechazar comprobantes', 'azj', 'cb-rechazar'], ['Comprobantes', 'Anular comprobantes', 'j'],
      ['Consultas', 'Consultar movimientos y saldos', 'azjtgu'], ['Consultas', 'Consultar el historial', 'jgu'], ['Consultas', 'Generar reportes', 'azjtgu']
    ].map(([m, f, r, clave = '']) => { const si = CFG_ROLES.map((_, i) => r.includes('azjtgu'[i])); return [m, f, ...si, '', { clave, base: si.map((x, i) => x ? CFG_ROLES[i][0] : '').filter(Boolean) }]; })
  },
  'doble-control': {
    nombre: 'Funciones', estado: 1, nuevo: 'Nueva función', orden: ['modulo', 'asc'], filtros: ['modulo', 'cuando'],
    campos: [cfgCampo('modulo', 'Módulo', 'texto', { req: 1, max: 60 }), cfgCampo('funcion', 'Función', 'texto', { req: 1, max: 120, principal: 1 }), cfgCampo('cuando', 'Cuándo', 'lista', { req: 1, inicial: 'Siempre', ops: ['Siempre', 'Solo casos sensibles'] }), cfgCampo('caso', 'Caso sensible', 'texto', { max: 120, exigeSensible: 1, ayuda: 'Qué lo hace sensible: un monto, un dato o un estado.' }), cfgSiEnLinea('exige', 'Pide confirmación')],
    filas: [['General', 'Cambiar permisos de un rol', 'Solo casos sensibles', 'Autorizar, pagar o cambiar la configuración', false, { clave: 'permisos' }], ['Flujos', 'Cambiar la configuración de los flujos', 'Solo casos sensibles', 'Controles, roles y reglas de autorización', false, { clave: 'flujos' }], ['Pagos', 'Completar una operación que registró la misma persona', 'Siempre', '', true, { clave: 'registrar-complementar' }], ['Pagos', 'Reasignar varias operaciones a la vez', 'Siempre', '', false], ['Terceros', 'Cambiar la cuenta bancaria de un tercero', 'Siempre', '', false], ['Negocios', 'Crear o cerrar un negocio', 'Siempre', '', false], ['Comprobantes', 'Anular un comprobante', 'Solo casos sensibles', 'Valor desde $ 50.000.000', false]]
  },
  confirmaciones: {
    nombre: 'Por confirmar', flujo: 'Cambio con doble aprobación', orden: ['cuando', 'desc'], filtros: ['estado'], sinNuevo: 'Aparecen solas cuando alguien pide un cambio que necesita confirmación.', sinEditar: 'Se confirma o se rechaza tal como se pidió.', sinEliminar: 'Quedan en el historial.',
    campos: [cfgCampo('registro', 'Registro', 'texto', { principal: 1 }), cfgCampo('cambio', 'Qué cambia'), cfgCampo('pidio', 'Pedido por'), cfgCampo('cuando', 'Cuándo', 'momento'), cfgCampo('estado', 'Estado', 'estado', { ops: ['Pendiente de aprobación', 'Aprobado', 'Rechazado', 'Cancelado'] })],
    filas: []
  },
  'tipos-negocio': {
    nombre: 'Tipos de negocio', nuevo: 'Nuevo tipo de negocio', estado: 1, hijos: ['negocio-subtipos', 'negocio-variables', 'negocio-revisiones'],
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, fijo: 1, unico: 1, mayus: 1, patron: '^[A-Z]{3}$', ayuda: 'Tres letras.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 100, unico: 1, principal: 1 }), cfgCampo('variables', 'Variables activas', 'texto', { form: false, calc: 'variablesNegocio' }), cfgCampo('revisiones', 'Revisiones', 'texto', { form: false, calc: 'revisionesNegocio' }), cfgDescripcion(300)],
    filas: [['INM', 'Inmobiliario', '', '', 'Proyectos de construcción y venta'], ['ADM', 'Administración y pagos', '', '', 'Recursos con destino definido'], ['INV', 'Inversión', '', '', 'Recursos para invertir'], ['GAR', 'Garantía', '', '', 'Bienes que respaldan una obligación']]
  },
  'negocio-subtipos': {
    nombre: 'Subtipos', nuevo: 'Nuevo subtipo', padre: ['tipos-negocio', 'codigo'], estado: 1,
    campos: [cfgCampo('codigo', 'Código', 'texto', { req: 1, max: 5, mayus: 1, unico: 1, fijo: 1, ej: '01', patron: '^[A-Z0-9]{1,5}$', ayuda: 'Hasta cinco letras o números. Único dentro del tipo.' }), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, max: 100, unico: 1, principal: 1 })],
    filas: [['INM', '01', 'Preventas'], ['INM', '02', 'Tierras y desarrollo'], ['ADM', '01', 'Administración de recursos'], ['ADM', '02', 'Fuente de pago'], ['INV', '01', 'Portafolio individual'], ['GAR', '01', 'Garantía hipotecaria']]
  },
  'negocio-variables': {
    nombre: 'Variables', estado: 1, nuevo: 'Nueva variable', padre: ['tipos-negocio', 'codigo'],
    campos: [cfgCampo('variable', 'Variable', 'texto', { req: 1, max: 80, unico: 1, principal: 1 }), cfgCampo('dato', 'Tipo de dato', 'lista', { req: 1, ops: ['Texto', 'Número', 'Valor', 'Fecha', 'Sí/No', 'Lista'] }), cfgSiEnLinea('obligatoria', 'Obligatoria')],
    filas: [['Contrato', 'Texto', '1111'], ['Presupuesto', 'Valor', '1110'], ['Centro de costo', 'Lista', '1111'], ['Unidades inmobiliarias', 'Número', '1000'], ['Punto de equilibrio', 'Fecha', '1000'], ['Fideicomitentes', 'Lista', '1111'], ['Política de inversión', 'Lista', '0010'], ['Bien en garantía', 'Texto', '0001'], ['Permite anticipos', 'Sí/No', '1100']].flatMap(([v, d, en]) => ['INM', 'ADM', 'INV', 'GAR'].map((c, i) => [c, v, d, en[i] === '1' && ['Contrato', 'Fideicomitentes'].includes(v), { inactivo: en[i] !== '1' }]))
  },
  'negocio-revisiones': {
    nombre: 'Etapas y revisiones', estado: 1, nuevo: 'Nueva revisión', padre: ['tipos-negocio', 'codigo'], orden: ['orden', 'asc'],
    campos: [cfgCampo('orden', 'Orden', 'numero', { req: 1, min: 1, max: 99, inicial: 1 }), cfgCampo('revision', 'Etapa o revisión', 'texto', { req: 1, max: 80, principal: 1 }), cfgCampo('rol', 'Rol que la atiende', 'lista', { req: 1, ops: CFG_NOMBRES_ROL })],
    filas: [['INM', 1, 'Revisión jurídica del lote', 'Jefatura'], ['INM', 2, 'Punto de equilibrio', 'Gerencia'], ['ADM', 1, 'Revisión del presupuesto', 'Jefatura'], ['INV', 1, 'Revisión de la política de inversión', 'Gerencia'], ['GAR', 1, 'Avalúo del bien', 'Jefatura']]
  },
  excepciones: {
    nombre: 'Excepciones por persona', nuevo: 'Nueva excepción', estado: 1,
    campos: [cfgCampo('persona', 'Persona', 'texto', { req: 1 }), cfgCampo('excepcion', 'Excepción', 'area', { req: 1, max: 200 }), cfgCampo('desde', 'Desde', 'fecha', { req: 1 }), cfgCampo('hasta', 'Hasta', 'fecha', { ayuda: 'Vacío significa permanente.' })],
    filas: [['Laura Gómez', 'Autoriza hasta $ 50.000.000 en Fideicomiso Aurora', '2026-12-01', '2027-01-31'], ['Diana Peña', 'Solo registra negocios de fiducia inmobiliaria', '2026-06-01', ''], ['Javier Ríos', 'Paga sin tope durante el cierre de año', '2026-12-26', '2027-01-02']]
  },
  cautelares: {
    nombre: 'Listas cautelares', nuevo: 'Nueva lista', estado: 1,
    campos: [cfgCampo('lista', 'Lista', 'texto', { req: 1, unico: 1 }), cfgCampo('cuando', 'Cuándo se consulta', 'lista', { req: 1, ops: ['Al registrar la factura', 'Al vincular al tercero'] }), cfgCampo('parecido', 'Avisa desde (% de parecido)', 'numero', { req: 1, min: 1, max: 100 })],
    filas: [['OFAC (Estados Unidos)', 'Al registrar la factura', 60], ['ONU, Consejo de Seguridad', 'Al registrar la factura', 60], ['Lista interna de la entidad', 'Al vincular al tercero', 80]]
  },

  /* ---- Terceros ---- */
  lineas: {
    nombre: 'Líneas de negocio', soloVer: 1,
    campos: [cfgCampo('codigo', 'Código'), cfgCampo('nombre', 'Nombre', 'texto', { principal: 1 })],
    filas: [['FAC', 'Facturación'], ['FIC', 'Fondos de inversión colectiva'], ['INM', 'Proyectos inmobiliarios'], ['NEG', 'Negocios fiduciarios'], ['PAG', 'Pagos'], ['TES', 'Tesorería']]
  },
  niveles: {
    nombre: 'Niveles de exigencia', nuevo: 'Nuevo nivel', estado: 1, orden: ['rango', 'asc'],
    campos: [cfgCodigoGuion(20), cfgDescripcion(500, 1), cfgCampo('rango', 'Rango', 'numero', { req: 1, min: 1, max: 99, unico: 1, ayuda: 'De 1 a 99. Mayor significa más exigente; decide cuando un tercero tiene varios roles.' }), cfgCampo('meses', 'Actualización (meses)', 'numero', { req: 1, min: 1, max: 120, ayuda: 'De 1 a 120 meses.' }), cfgCampo('exigencias', 'Exigencias', 'texto', { form: false, calc: 'exigencias' }), ...CFG_EXIGENCIAS.map(([k, t]) => cfgCampo(k, t, 'si', { col: false }))],
    filas: [['BASICO', 'Terceros de bajo riesgo: contacto y direcciones', 10, 24, '', false, false, true, false, true, false], ['ESTANDAR', 'Proveedores y beneficiarios habituales', 20, 12, '', false, true, true, true, true, false], ['EXIGENTE', 'Negocios fiduciarios y montos altos', 30, 6, '', true, true, true, true, true, true]]
  },
  atributos: {
    nombre: 'Atributos de vinculados', nuevo: 'Nuevo atributo', estado: 1, filtros: ['tipo'],
    campos: [cfgCodigoGuion(30), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, ej: 'Origen de fondos', principal: 1 }), cfgCampo('tipo', 'Tipo de dato', 'lista', { req: 1, ops: ['Texto', 'Número', 'Fecha', 'Sí/No'] }), cfgCampo('longitud', 'Longitud máxima', 'numero', { min: 1, max: 1000, si: ['tipo', ['Texto']], ayuda: 'Opcional, de 1 a 1.000.' }), cfgDescripcion(500)],
    filas: [['PAGINA_WEB', 'Página web', 'Texto', 500, 'Dirección del sitio de la empresa'], ['EMPLEADOS', 'Cantidad de empleados', 'Número', '', 'Personas contratadas por la empresa'], ['INICIO_RELACION', 'Inicio de la relación', 'Fecha', '', 'Desde cuándo es cliente o proveedor'], ['FACTURA_ELECTRONICA', 'Recibe factura electrónica', 'Sí/No', '', '']]
  },
  'roles-vinculados': {
    nombre: 'Roles de vinculados', nuevo: 'Nuevo rol', estado: 1, hijos: ['rol-atributos'], filtros: ['linea', 'nivel'],
    campos: [cfgCampo('linea', 'Línea de negocio', 'lista', { req: 1, ref: ['lineas', 'nombre', ['codigo', 'nombre']] }), cfgCodigoGuion(20, 'linea', 'Mayúsculas, dígitos, guion y guion bajo. Único por línea.'), cfgCampo('nombre', 'Nombre', 'texto', { req: 1, principal: 1 }), cfgCampo('nivel', 'Nivel de exigencia', 'lista', { req: 1, ref: ['niveles', 'codigo', ['codigo', 'descripcion']], activos: 1, ayuda: 'Solo niveles activos.' })],
    filas: [['Pagos', 'PROVEEDOR', 'Proveedor', 'ESTANDAR'], ['Pagos', 'BENEFICIARIO', 'Beneficiario de pago', 'BASICO'], ['Facturación', 'CLIENTE', 'Cliente de facturación', 'BASICO'], ['Negocios fiduciarios', 'FIDEICOMITENTE', 'Fideicomitente', 'EXIGENTE'], ['Negocios fiduciarios', 'BENEF_FID', 'Beneficiario fiduciario', 'EXIGENTE'], ['Fondos de inversión colectiva', 'INVERSIONISTA', 'Inversionista', 'EXIGENTE'], ['Proyectos inmobiliarios', 'COMPRADOR', 'Comprador', 'ESTANDAR']]
  },
  'rol-atributos': {
    nombre: 'Atributos del rol', estado: 1, nuevo: 'Asignar atributo', padre: ['roles-vinculados', 'codigo'], orden: ['orden', 'asc'],
    campos: [cfgCampo('orden', 'Orden', 'numero', { req: 1, min: 1, max: 99, inicial: 1 }), cfgCampo('codigo', 'Código', 'texto', { calculado: 1 }), cfgCampo('atributo', 'Atributo', 'lista', { req: 1, unico: 1, principal: 1, ref: ['atributos', 'nombre', ['codigo', 'nombre']], activos: 1, ayuda: 'Solo atributos activos.' }), cfgCampo('obligatorio', 'Obligatorio', 'si', { inicial: true })],
    filas: [['PROVEEDOR', 1, 'PAGINA_WEB', 'Página web', false], ['PROVEEDOR', 2, 'FACTURA_ELECTRONICA', 'Recibe factura electrónica', true], ['FIDEICOMITENTE', 1, 'EMPLEADOS', 'Cantidad de empleados', true], ['FIDEICOMITENTE', 2, 'INICIO_RELACION', 'Inicio de la relación', true]]
  },
  terceros: {
    nombre: 'Terceros', nuevo: 'Crear tercero', irA: ['vincular', 'Vincular tercero', 'Los terceros se crean desde Vincular tercero.'], estado: 1, hijos: ['tercero-roles'], filtros: ['persona', 'pais', 'nivel'], sinEliminar: 'Los terceros no se eliminan. Puede deshabilitarlos.',
    campos: [cfgPais({ t: 'País del documento', col: false, fijo: 1, inicial: 'Colombia', seccion: 'Identificación' }), cfgCampo('persona', 'Tipo de persona', 'lista', { req: 1, col: false, fijo: 1, ops: ['Natural', 'Jurídica'] }), cfgCampo('tipoDoc', 'Tipo de documento', 'lista', { req: 1, col: false, fijo: 1, ref: ['identificacion', 'codigo', ['codigo', 'nombre']], filtroPersona: 1, activos: 1 }), cfgCampo('documento', 'Documento', 'texto', { req: 1, fijo: 1, unico: 'tipoDoc', documento: 1, ayuda: 'Puede escribirlo con puntos o guiones.' }), cfgCampo('nombre', 'Nombre o razón social', 'texto', { form: false, calc: 'nombreTercero', principal: 1 }), cfgCampo('verPersona', 'Tipo de persona', 'texto', { form: false, calc: 'persona' }), cfgCampo('verPais', 'País', 'texto', { form: false, calc: 'pais' }), cfgCampo('nivel', 'Nivel de exigencia', 'lista', { req: 1, ref: ['niveles', 'codigo', ['codigo', 'descripcion']], activos: 1 }),
      ...[['nombre1', 'Primer nombre', 'texto', { req: 1, seccion: 'Datos de la persona' }], ['nombre2', 'Segundo nombre'], ['apellido1', 'Primer apellido', 'texto', { req: 1 }], ['apellido2', 'Segundo apellido'], ['nacimiento', 'Fecha de nacimiento', 'fecha', { req: 1, pasada: 1, ayuda: 'No puede ser futura ni de hace más de 120 años.' }], ['paisNac', 'País de nacimiento', 'lista', { req: 1, ref: ['paises', 'nombre', ['iso3', 'nombre']] }], ['fExpedicion', 'Fecha de expedición', 'fecha', { exigeSi: 'expedicion', pasada: 1 }], ['fVencimiento', 'Fecha de vencimiento', 'fecha', { exigeSi: 'vencimiento' }], ['depExp', 'Departamento de expedición', 'lista', { ref: ['departamentos', 'nombre', ['codigo', 'nombre']], dep: ['pais', 'pais'] }], ['ciuExp', 'Ciudad de expedición', 'lista', { ref: ['ciudades', 'nombre', ['codigo', 'nombre']], dep: ['depExp', 'departamento'], exigeCon: 'depExp' }], ['genero', 'Género', 'lista', { req: 1, ref: ['lista-valores', 'nombre', ['nombre']], lista: 'Género' }], ['civil', 'Estado civil', 'lista', { req: 1, ref: ['lista-valores', 'nombre', ['nombre']], lista: 'Estado civil' }], ['ocupacion', 'Ocupación', 'lista', { req: 1, ref: ['lista-valores', 'nombre', ['nombre']], lista: 'Ocupación' }], ['profesion', 'Profesión', 'lista', { req: 1, ref: ['profesiones', 'descripcion', ['descripcion']], dep: ['pais', 'pais'] }], ['pep', 'Persona expuesta políticamente (PEP)', 'si', { pend: 'Falta definir el detalle del cargo y los vínculos.' }]].map(([k, t, tipo, x]) => cfgCampo(k, t, tipo, { col: false, si: ['persona', ['Natural']], ...x })),
      ...[['razon', 'Razón social', 'texto', { req: 1, max: 500, seccion: 'Datos de la empresa' }], ['siglas', 'Siglas'], ['sociedad', 'Tipo de sociedad', 'lista', { req: 1, ref: ['lista-valores', 'nombre', ['nombre']], lista: 'Tipo de sociedad' }], ['constitucion', 'Fecha de constitución', 'fecha', { req: 1, pasada: 1 }], ['paisCons', 'País de constitución', 'lista', { req: 1, ref: ['paises', 'nombre', ['iso3', 'nombre']] }]].map(([k, t, tipo, x]) => cfgCampo(k, t, tipo, { col: false, si: ['persona', ['Jurídica']], ...x }))],
    filas: [['900456789-1', 'Constructora Andina S.A.S.', 'ESTANDAR'], ['901234567-2', 'Pardo y Asociados S.A.S.', 'ESTANDAR'], ['800321654-7', 'Seguridad Integral del Caribe Ltda.', 'ESTANDAR'], ['900771302-5', 'Suministros Eléctricos del Valle S.A.S.', 'BASICO'], ['830115908-3', 'Inmobiliaria Puerta Norte S.A.', 'EXIGENTE'], ['901118406-8', 'Importadora Nórdica S.A.S.', 'ESTANDAR']].map(([d, r, n]) => ({ pais: 'Colombia', persona: 'Jurídica', tipoDoc: 'NIT', documento: d, nivel: n, razon: r, siglas: '', sociedad: /Ltda/.test(r) ? 'Ltda.' : /S\.A\.$/.test(r) ? 'S.A.' : 'S.A.S.', constitucion: '2012-03-15', paisCons: 'Colombia' }))
      .concat([['79845210', 'Juan', 'Camilo', 'Restrepo', 'Díaz', 'ESTANDAR', 'Ingeniería civil'], ['52410877', 'Lucía', '', 'Herrera', 'Gómez', 'BASICO', 'Derecho']].map(([d, a, b, c, e, n, p]) => ({ pais: 'Colombia', persona: 'Natural', tipoDoc: 'CC', documento: d, nivel: n, nombre1: a, nombre2: b, apellido1: c, apellido2: e, nacimiento: '1984-05-09', paisNac: 'Colombia', fExpedicion: '2002-06-12', depExp: 'Bogotá D. C.', ciuExp: 'Bogotá', genero: 'Prefiere no informar', civil: 'Otro', ocupacion: 'Independiente', profesion: p, pep: false })))
  },
  'tercero-roles': {
    nombre: 'Roles del tercero', padre: ['terceros', 'documento'], flujo: 'Rol por tercero', sinNuevo: 'Los roles se asignan desde Vincular tercero.', sinEditar: 'Los datos del rol se completan desde Vincular tercero.', sinEliminar: 'Los roles no se eliminan. Según su estado, puede bloquearlos o inactivarlos.', filtros: ['linea'],
    campos: [cfgCampo('rol', 'Rol', 'texto', { principal: 1 }), cfgCampo('linea', 'Línea de negocio'), cfgCampo('estado', 'Estado', 'estado', { ops: ['Incompleto', 'Pendiente de aprobación', 'Activo', 'Bloqueado', 'Inactivo'] }), cfgCampo('completos', 'Datos completos', 'si'), cfgCampo('vinculacion', 'Vinculación', 'fecha'), cfgCampo('actualizado', 'Última actualización', 'fecha'), cfgCampo('proxima', 'Próxima actualización', 'fecha'), cfgCampo('cierre', 'Cierre', 'fecha'), cfgCampo('capturado', 'Datos capturados', 'texto', { col: false })],
    filas: [['900456789-1', 'Proveedor', 'Pagos', 'Activo', true, '2026-02-10', '2026-02-10', '2027-02-10', '', ''], ['901234567-2', 'Proveedor', 'Pagos', 'Activo', true, '2026-04-22', '2026-04-22', '2027-04-22', '', ''], ['79845210', 'Proveedor', 'Pagos', 'Incompleto', false, '2026-12-01', '2026-12-01', '', '', ''], ['830115908-3', 'Fideicomitente', 'Negocios fiduciarios', 'Pendiente de aprobación', true, '2026-12-09', '2026-12-09', '2027-06-09', '', '']]
  }
};

/* ---- Parámetros generales: un acordeón por grupo ---- */
const CFG_PARAMETROS = [
  ['Datos de la instalación', 'Seguridad y general', [
    { id: 'zona', nombre: 'Zona horaria del negocio', tipo: 'lista', ops: CFG_ZONAS, valor: 'America/Bogota', detalle: 'Con ella se evalúan las vigencias y el horario de acceso.' },
    { id: 'pais', nombre: 'País local', tipo: 'lista', valor: 'Colombia', detalle: 'Determina la moneda local y los festivos. Solo se ofrecen países activos.' },
    { id: 'monedaLocal', nombre: 'Moneda local', tipo: 'texto', valor: '', fijo: 'Sale del país local: no se modifica aquí.', detalle: 'Moneda oficial del país local.' }]],
  ['Configuración del inicio', 'General', [
    { id: 'favoritos', nombre: 'Máximo de favoritos por usuario', tipo: 'numero', valor: 10, detalle: 'Bajarlo no borra favoritos; impide agregar más.' },
    { id: 'recientes', nombre: 'Máximo de recientes por usuario', tipo: 'numero', valor: 5, detalle: 'Al bajarlo, los más antiguos se quitan en la siguiente visita.' }]],
  ['Horario de acceso', 'Seguridad', [
    { id: 'controlHorario', nombre: 'Control de horario de acceso', tipo: 'si', valor: false, detalle: 'Limita el inicio de sesión a las franjas de Horario de acceso. Quien tenga el permiso de excepción queda exento.' },
    { id: 'accesoFestivos', nombre: 'Acceso en festivos', tipo: 'si', valor: false, depende: 'controlHorario', detalle: 'Permite entrar en los festivos del país local, en el horario de ese día.' }]],
  ['Direcciones', 'General', [
    { id: 'asistenteDir', nombre: 'Asistente de direcciones', tipo: 'si', valor: true, detalle: 'Activo: captura guiada según las reglas del país. Inactivo: líneas libres.' }]],
  ['Módulo general', 'General', [
    { id: 'ocurrencias', nombre: 'Días que se conservan las ocurrencias de errores', tipo: 'numero', valor: 30, detalle: 'Una tarea diaria borra lo que supere el plazo.', malo: 'Los días de conservación deben ser un número entero mayor que cero.' }]]
].map(([grupo, modulo, l]) => ({ grupo, modulo, lista: l }));

/* ---- Pruebas: formularios que calculan sin guardar ---- */
const CFG_PRUEBAS = {
  'probar-identificacion': {
    titulo: 'Probar regla', boton: 'Probar', nota: 'Se prueba con la regla guardada. No se guarda nada.',
    campos: [cfgCampo('persona', 'Tipo de persona', 'lista', { req: 1, ops: ['Natural', 'Jurídica'] }), cfgCampo('numero', 'Número', 'texto', { req: 1 }), cfgCampo('digito', 'Dígito de verificación', 'texto', { max: 1 }), cfgCampo('expedicion', 'Fecha de expedición', 'fecha'), cfgCampo('vencimiento', 'Fecha de vencimiento', 'fecha')]
  },
  'vista-direccion': {
    titulo: 'Vista previa de la dirección', boton: 'Ver vista previa', nota: 'Muestra cómo se verá la dirección y su clave de comparación. No se guarda nada.',
    campos: [cfgCampo('ciudad', 'Ciudad', 'lista', { req: 1, ref: ['ciudades', 'nombre', ['codigo', 'nombre']] }), cfgCampo('postal', 'Código postal', 'texto', { max: 10 }), cfgCampo('linea1', 'Línea 1', 'texto', { req: 1, ej: 'Calle 100 # 8A-55', asistente: 1 }), cfgCampo('linea2', 'Línea 2', 'texto', { ej: 'Oficina 301' })]
  },
  'probar-canal': {
    titulo: 'Probar operación', boton: 'Evaluar', nota: 'Revisa el horario, las excepciones y los límites del canal. No se guarda nada.', pend: 'Falta confirmar cómo muestra el resultado el sistema actual.',
    campos: [cfgCampo('clase', 'Clase de operación', 'lista', { req: 1, ops: cfgValoresLista('Clase de operación') }), cfgCampo('moneda', 'Moneda', 'lista', { req: 1, inicial: 'COP', ref: ['monedas', 'codigo', ['codigo', 'nombre']] }), cfgMonto('monto', 'Monto', { req: 1 }), cfgMonto('local', 'Equivalente en moneda local', { req: 1 }), cfgCampo('fecha', 'Fecha', 'fecha', { ayuda: 'Vacía significa hoy.' }), cfgCampo('hora', 'Hora', 'hora', { ayuda: 'Vacía significa ahora.' }), cfgMonto('acumDia', 'Acumulado del día'), cfgCampo('opsDia', 'Operaciones del día', 'numero', { min: 0 }), cfgMonto('acumMes', 'Acumulado del mes'), cfgCampo('opsMes', 'Operaciones del mes', 'numero', { min: 0 })]
  }
};

export { cfgCampo, CFG_TIPOS, CFG_PROPUESTA, CFG_ROLES, CFG_NOMBRES_ROL, CFG_URGENCIAS, CFG_FLUJO_PAGO, CFG_FLUJO_COMPROBANTE, CFG_FLUJOS_ETAPA, CFG_COMPLEMENTO, CFG_DATOS_SECCION, cfgDatosDeTipo, CFG_GRUPOS, CFG_PANTALLAS, CFG_PERSONA, cfgPais, cfgCodigoPais, cfgCodigoGuion, cfgPersona, CFG_APLICACION, CFG_ZONAS, CFG_CLASIFICACIONES, CFG_NATURALEZAS, CFG_CATEGORIAS, cfgCodigoTres, cfgNivelesDe, cfgDescripcion, cfgMonto, CFG_DIAS, CFG_NO_BORRA, CFG_EXIGENCIAS, CFG_ESTADOS, cfgSimple, CFG_FLUJOS, CFG_NOMBRES_FLUJO, CFG_LISTAS, cfgSiEnLinea, cfgValoresLista, cfgClave, CFG_TABLAS, CFG_PARAMETROS, CFG_PRUEBAS };
