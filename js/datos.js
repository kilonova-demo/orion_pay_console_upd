/* ==========================================================================
   ORION · Pago a proveedores — Datos de demostración
   Todo es ficticio. Las tarifas de impuestos son ejemplos parametrizables.
   ========================================================================== */

const HOY = '2026-12-15';
const HORA_INICIO = 13 * 60 + 20; // La demo arranca a la 1:20 p. m.
/* Festivos de Colombia, en orden */
const FESTIVOS = {
  '2026-07-20': 'Día de la Independencia', '2026-08-07': 'Batalla de Boyacá', '2026-08-17': 'Asunción de la Virgen', '2026-10-12': 'Día de la Raza',
  '2026-11-02': 'Todos los Santos', '2026-11-16': 'Independencia de Cartagena', '2026-12-08': 'Inmaculada Concepción', '2026-12-25': 'Navidad',
  '2027-01-01': 'Año Nuevo', '2027-01-11': 'Día de los Reyes Magos'
};
/* Cliente donde se instala ORION. Para otro cliente, cambie estos datos y el símbolo */
const CLIENTE = { nombre: 'Fiduciaria', lema: 'Gestión patrimonial', razonSocial: 'Fiduciaria Demo S.A.', nit: 'NIT 860.000.001-1', simbolo: 'img/cliente_simbolo.svg' };
const META_CUMPLIMIENTO = 95; // porcentaje de operaciones a tiempo
const GMF_POR_MIL = 4; // gravamen a los movimientos financieros
const RETEIVA_PCT = 15;
const ALTO_VALOR = 50000000;
const CARGA_ALTA = 4; // a partir de aquí se sugiere repartir

/* Tiempos de servicio iniciales, en minutos. Jefatura los cambia en Configuración */
const TIEMPOS_INICIALES = {
  plazos: { registro: 120, complemento: 120, autorizacion: 120, devuelta: 120, pagar: 120 },
  informativa: 30,      // faltan 30 min: aviso dentro de la plataforma
  advertencia: 20,      // faltan 20 min: primer correo, recordatorio
  recordatorioCada: 20, // recordatorio periódico de aprobación después del primero
  cierreBanco: 15 * 60, // 3:00 p. m.
  avisoCierre: 30       // media hora antes del cierre, todo lo abierto es advertencia
};

const USUARIOS = {
  psalazar: { nombre: 'Patricia Salazar', ini: 'PS', rol: 'Gerencia de operaciones', grupo: 'gerencia', permisos: ['analizar'] },
  emoreno: { nombre: 'Edgar Moreno',   ini: 'EM', rol: 'Jefe de operaciones',       grupo: 'jefe',       permisos: ['supervisar', 'autorizar', 'configurar'] },
  lgomez:  { nombre: 'Laura Gómez',    ini: 'LG', rol: 'Autorizadora de pagos',     grupo: 'autoriza',   permisos: ['autorizar'] },
  mcastro: { nombre: 'Marcela Castro', ini: 'MC', rol: 'Analista de cuentas por pagar', grupo: 'analista', permisos: ['registrar', 'complementar'] },
  mruiz:   { nombre: 'Mariana Ruiz',   ini: 'MR', rol: 'Analista de cuentas por pagar', grupo: 'analista', permisos: ['registrar', 'complementar'] },
  dpena:   { nombre: 'Deisy Peña',     ini: 'DP', rol: 'Analista de cuentas por pagar', grupo: 'analista', permisos: ['registrar', 'complementar'] },
  cortiz:  { nombre: 'Carlos Ortiz',   ini: 'CO', rol: 'Analista de cuentas por pagar', grupo: 'analista', permisos: ['registrar', 'complementar'] },
  snino:   { nombre: 'Sofía Niño',     ini: 'SN', rol: 'Analista de cuentas por pagar', grupo: 'analista', permisos: ['registrar', 'complementar'] },
  avelez:  { nombre: 'Andrés Vélez',   ini: 'AV', rol: 'Analista de cuentas por pagar', grupo: 'analista', permisos: ['registrar', 'complementar'] },
  jrios:   { nombre: 'Julián Ríos',    ini: 'JR', rol: 'Tesorero',                  grupo: 'tesoreria',  permisos: ['pagar'] },
  nsoto:   { nombre: 'Natalia Soto',   ini: 'NS', rol: 'Tesorera',                  grupo: 'tesoreria',  permisos: ['pagar'] }
};
const ULTIMA_SESION = { psalazar: 'Ayer, 6:10 p. m.', emoreno: 'Hoy, 10:53 a. m.', lgomez: 'Hoy, 8:12 a. m.', mcastro: 'Hoy, 7:58 a. m.', mruiz: 'Hoy, 8:05 a. m.', dpena: 'Ayer, 5:41 p. m.', cortiz: 'Hoy, 8:20 a. m.', snino: 'Ayer, 4:36 p. m.', avelez: 'Hoy, 7:49 a. m.', jrios: 'Hoy, 11:30 a. m.', nsoto: 'Ayer, 3:22 p. m.' };
const AUTORIZADORES = ['emoreno', 'lgomez'];

/* Etapas del proceso. El color de etapa nunca es rojo ni ámbar:
   esos dos colores están reservados para la urgencia. */
const ETAPAS = {
  registro:     { nombre: 'Registro',      icono: 'doc',      ayuda: 'Por registrar' },
  complemento:  { nombre: 'Complemento',   icono: 'banco',    ayuda: 'Falta instrucción de pago' },
  autorizacion: { nombre: 'Autorización',  icono: 'escudo',   ayuda: 'Esperan dos firmas' },
  devuelta:     { nombre: 'Devueltas',     icono: 'devolver', ayuda: 'Requieren corrección' },
  pagar:        { nombre: 'Por pagar',     icono: 'billete',  ayuda: 'Autorizadas, en tesorería' },
  pagada:       { nombre: 'Pagadas',       icono: 'check',    ayuda: 'Finalizadas hoy' },
  rechazada:    { nombre: 'Rechazada',     icono: 'x',        ayuda: 'Cerrada sin pago' }
};
const ETAPAS_TABLERO = ['registro', 'complemento', 'autorizacion', 'devuelta', 'pagar', 'pagada'];
const ETAPAS_ABIERTAS = ['registro', 'complemento', 'autorizacion', 'devuelta', 'pagar'];
const nombreEtapa = e => ({ devuelta: 'Devuelta', pagada: 'Pagada' }[e] || ETAPAS[e].nombre);

const NIVELES = {
  3: { clave: 'critica',     nombre: 'Crítica',     icono: 'critica' },
  2: { clave: 'advertencia', nombre: 'Advertencia', icono: 'advertencia' },
  1: { clave: 'informativa', nombre: 'Informativa', icono: 'info' },
  0: { clave: 'atiempo',     nombre: 'A tiempo',    icono: 'reloj' }
};

const NEGOCIOS = {
  'FA-1021': { nombre: 'Fideicomiso Torre Prado', nit: 'NIT 830.000.021-4', exigeContrato: false,
    cuentas: [{ id: 'C1', banco: 'Bancolombia', tipo: 'Corriente', num: '****4521', saldo: 850000000 }, { id: 'C2', banco: 'Davivienda', tipo: 'Ahorros', num: '****7781', saldo: 120000000 }],
    cc: ['100 Administración', '200 Obra Torre A', '210 Obra Torre B'] },
  'FI-2045': { nombre: 'P.A. Parque Solar La Mesa', nit: 'NIT 830.000.045-9', exigeContrato: true,
    cuentas: [{ id: 'C3', banco: 'BBVA', tipo: 'Corriente', num: '****3390', saldo: 18000000 }],
    cc: ['300 Operación planta', '310 Mantenimiento'] },
  'FG-3310': { nombre: 'P.A. Vía del Norte', nit: 'NIT 830.000.310-2', exigeContrato: true,
    cuentas: [{ id: 'C4', banco: 'Banco de Bogotá', tipo: 'Corriente', num: '****2204', saldo: 410000000 }],
    cc: ['400 Interventoría', '410 Obra vial'] },
  'FP-4102': { nombre: 'Fondo Vivienda Alameda', nit: 'NIT 830.000.102-6', exigeContrato: false,
    cuentas: [{ id: 'C5', banco: 'Davivienda', tipo: 'Corriente', num: '****9918', saldo: 265000000 }],
    cc: ['500 Administración', '510 Urbanismo'] }
};

const PROVEEDORES = {
  P1: { nombre: 'Constructora Andina S.A.S.', id: 'NIT 900.456.789-1', tipo: 'Obra civil', respIVA: true, autoret: false, granC: false, plazo: 30,
    cuentas: [{ id: 'B1', banco: 'Bancolombia', tipo: 'Ahorros', num: '****1188', estado: 'Validada' }] },
  P2: { nombre: 'Pardo y Asociados S.A.S.', id: 'NIT 901.234.567-2', tipo: 'Servicios profesionales', respIVA: true, autoret: false, granC: false, plazo: 15,
    cuentas: [{ id: 'B2', banco: 'Davivienda', tipo: 'Corriente', num: '****9034', estado: 'Validada' }] },
  P3: { nombre: 'Juan Camilo Restrepo Díaz', id: 'CC 79.845.210', tipo: 'Persona natural', respIVA: false, autoret: false, granC: false, plazo: 15,
    cuentas: [{ id: 'B3', banco: 'Banco de Bogotá', tipo: 'Ahorros', num: '****5520', estado: 'Validada' }, { id: 'B4', banco: 'Banco Caja Social', tipo: 'Ahorros', num: '****0071', estado: 'Pendiente de validación' }] },
  P4: { nombre: 'Seguridad Integral del Caribe Ltda.', id: 'NIT 800.321.654-7', tipo: 'Vigilancia', respIVA: true, autoret: true, granC: true, plazo: 30,
    cuentas: [{ id: 'B5', banco: 'Davivienda', tipo: 'Corriente', num: '****6612', estado: 'Validada' }] },
  P5: { nombre: 'Suministros Eléctricos del Valle S.A.S.', id: 'NIT 900.771.302-5', tipo: 'Suministros', respIVA: true, autoret: false, granC: false, plazo: 30,
    cuentas: [{ id: 'B6', banco: 'BBVA', tipo: 'Corriente', num: '****4470', estado: 'Validada' }] },
  P6: { nombre: 'Inmobiliaria Puerta Norte S.A.', id: 'NIT 830.115.908-3', tipo: 'Arrendamientos', respIVA: true, autoret: false, granC: false, plazo: 10,
    cuentas: [{ id: 'B7', banco: 'Bancolombia', tipo: 'Corriente', num: '****3056', estado: 'Validada' }] },
  P7: { nombre: 'Importadora Nórdica S.A.S.', id: 'NIT 901.118.406-8', tipo: 'Suministros', respIVA: true, autoret: false, granC: false, plazo: 30,
    cuentas: [{ id: 'B8', banco: 'Davivienda', tipo: 'Corriente', num: '****2847', estado: 'Validada' }] }
};

const CONCEPTOS = {
  SERV: { nombre: 'Servicios generales',        rf: 4,   baseMin: 199000,  ica: 9.66 },
  HON:  { nombre: 'Honorarios y consultoría',   rf: 11,  baseMin: 0,       ica: 9.66 },
  OBRA: { nombre: 'Obra civil y construcción',  rf: 2,   baseMin: 199000,  ica: 6.9 },
  VIG:  { nombre: 'Vigilancia y seguridad',     rf: 2,   baseMin: 199000,  ica: 9.66 },
  COMP: { nombre: 'Compra de bienes',           rf: 2.5, baseMin: 1271000, ica: 11.04 },
  ARR:  { nombre: 'Arrendamiento de inmuebles', rf: 3.5, baseMin: 1271000, ica: 9.66 }
};
const CONCEPTO_USUAL = { P1: 'OBRA', P2: 'HON', P3: 'SERV', P4: 'VIG', P5: 'COMP', P6: 'ARR', P7: 'COMP' };

const TIPOS_DOC = { FE: 'Factura electrónica', DS: 'Documento soporte', CC: 'Cuenta de cobro' };
const MEDIOS = { ACH: 'Transferencia electrónica (ACH)', MB: 'Transferencia al mismo banco' };
const MOTIVOS_BANCO = ['Cuenta inexistente', 'Cuenta cerrada o embargada', 'La identificación del titular no coincide', 'Fondos insuficientes en la cuenta origen', 'Otro'];

/* --------------------------------------------------------------------------
   Operaciones iniciales
   [negocio, proveedor, descripción, base, etapa, responsable, minutos en la etapa, extras]
   -------------------------------------------------------------------------- */
const SEMILLAS = [
  ['FA-1021', 'P1', 'Acta de obra 9, Torre A',        84000000, 'autorizacion', null, 128, { firmas: ['lgomez'], reg: 'mcastro', com: 'dpena' }],
  ['FP-4102', 'P6', 'Arriendo sala de ventas',        18200000, 'autorizacion', null, 112, { reg: 'cortiz', com: 'snino' }],
  ['FA-1021', 'P2', 'Asesoría jurídica de noviembre', 12500000, 'autorizacion', null, 97,  { reg: 'mcastro', com: 'mruiz', urgencia: 'urgente' }],
  ['FG-3310', 'P5', 'Luminarias tramo 2',             46000000, 'autorizacion', null, 40,  { firmas: ['emoreno'], reg: 'cortiz', com: 'dpena' }],
  ['FA-1021', 'P4', 'Vigilancia, 1.ª quincena',        9800000, 'complemento', 'mruiz', 134, { reg: 'mcastro' }],
  ['FG-3310', 'P1', 'Carpeta asfáltica km 4',         61000000, 'complemento', 'mruiz', 104, { reg: 'cortiz' }],
  ['FP-4102', 'P5', 'Cableado de urbanismo',           7400000, 'complemento', 'mruiz', 52,  { reg: 'mcastro' }],
  ['FA-1021', 'P3', 'Reparación de cubiertas',         3200000, 'devuelta', 'mruiz', 75,  { reg: 'dpena', paso: 'complemento', por: 'lgomez', motivo: 'La referencia para el beneficiario no identifica la cuenta de cobro.' }],
  ['FG-3310', 'P2', 'Concepto predial',                8000000, 'registro', 'mruiz', 30,  {}],
  ['FP-4102', 'P1', 'Vías internas, etapa 1',         38000000, 'complemento', 'dpena', 45, { reg: 'cortiz' }],
  ['FA-1021', 'P6', 'Arriendo bodega de obra',        11500000, 'registro', 'cortiz', 20, {}],
  ['FI-2045', 'P3', 'Mantenimiento de paneles',        3200000, 'registro', 'mcastro', 94, { urgencia: 'urgente' }],
  ['FG-3310', 'P4', 'Vigilancia de campamento',       14600000, 'devuelta', 'mcastro', 106, { reg: 'mcastro', com: 'dpena', paso: 'registro', por: 'emoreno', motivo: 'El número de contrato no corresponde al soporte adjunto.' }],
  ['FP-4102', 'P2', 'Estudio de títulos',              5600000, 'registro', 'cortiz', 15, {}],
  ['FA-1021', 'P7', 'Tablero eléctrico Torre B',      22300000, 'complemento', 'mcastro', 66, { reg: 'cortiz' }],
  ['FI-2045', 'P5', 'Inversor de repuesto',            4100000, 'complemento', 'snino', 25, { reg: 'mcastro' }],
  // Lote del portal de proveedores: llega con la instrucción de pago precargada y se cierra en bloque
  ['FA-1021', 'P4', 'Vigilancia, 2.ª quincena',         9800000, 'complemento', 'mcastro', 38, { reg: 'cortiz', precargada: true, urgencia: 'urgente' }],
  ['FG-3310', 'P4', 'Vigilancia de campamento, dic.',   14600000, 'complemento', 'mcastro', 36, { reg: 'dpena', precargada: true }],
  ['FP-4102', 'P4', 'Vigilancia de sala de ventas, dic.', 6900000, 'complemento', 'mcastro', 34, { reg: 'cortiz', precargada: true }],
  ['FP-4102', 'P6', 'Arriendo sala de ventas, enero',  18200000, 'complemento', 'mcastro', 31, { reg: 'snino', precargada: true }],
  ['FA-1021', 'P6', 'Arriendo bodega de obra, enero',  11500000, 'complemento', 'mcastro', 29, { reg: 'cortiz', precargada: true }],
  ['FP-4102', 'P6', 'Arriendo oficina principal, enero', 13800000, 'complemento', 'mcastro', 27, { reg: 'dpena', precargada: true }],
  ['FI-2045', 'P3', 'Limpieza de paneles, diciembre',   2400000, 'complemento', 'mcastro', 24, { reg: 'snino', precargada: true }],
  ['FG-3310', 'P5', 'Señalización vial, tramo 3',       8700000, 'complemento', 'mcastro', 21, { reg: 'cortiz', precargada: true }],
  ['FA-1021', 'P2', 'Asesoría jurídica de diciembre',  12500000, 'complemento', 'mcastro', 18, { reg: 'dpena', precargada: true, urgencia: 'baja' }],
  ['FP-4102', 'P4', 'Vigilancia de sala de ventas',    6900000, 'pagar', 'jrios', 58,  { reg: 'cortiz', com: 'dpena', urgencia: 'urgente' }],
  ['FA-1021', 'P1', 'Cimentación Torre B',            52000000, 'pagar', 'jrios', 101, { reg: 'mcastro', com: 'snino' }],
  ['FA-1021', 'P1', 'Acta de obra 8, Torre A',        61000000, 'pagada', 'jrios', 150, { reg: 'mcastro', com: 'dpena' }],
  ['FG-3310', 'P2', 'Interventoría jurídica',         16400000, 'pagada', 'nsoto', 135, { reg: 'cortiz', com: 'mruiz' }],
  ['FP-4102', 'P6', 'Arriendo oficina principal',     13800000, 'pagada', 'nsoto', 118, { reg: 'dpena', com: 'snino' }],
  ['FA-1021', 'P5', 'Ascensor, anticipo de equipos',  33500000, 'pagada', 'jrios', 96,  { reg: 'avelez', com: 'dpena', tipo: 'ANT', contrato: 'CTO-0188', pctAnticipo: '30', legalizarAntes: '2027-01-29' }],
  ['FI-2045', 'P3', 'Limpieza de paneles',             2400000, 'pagada', 'jrios', 80,  { reg: 'mcastro', com: 'avelez' }],
  ['FG-3310', 'P5', 'Señalización vial',              19700000, 'pagada', 'nsoto', 42,  { reg: 'cortiz', com: 'avelez' }],
  ['FA-1021', 'P2', 'Asesoría jurídica de octubre',   12500000, 'rechazada', null, 170, { reg: 'mcastro', com: 'dpena', por: 'emoreno', motivo: 'Factura duplicada. El proveedor emitirá una nota crédito.' }]
];
