/* ==========================================================================
   ORION · Configuración
   Todos los catálogos en una vista: búsqueda, favoritos y grupos por tema. Para
   agregar uno basta con sumarlo a su grupo y darle contenido en TABLAS_CATALOGO.
   "Tiempos y alertas" se edita de verdad; los demás muestran datos de ejemplo.
   ========================================================================== */
'use strict';

const GRUPOS_CONFIGURACION = [
  ['Flujos y automatizaciones', [
    ['tipologias', 'Tipos de operación', 'Qué pide cada tipo y si se autoriza'],
    ['reglas', 'Reglas de autorización', 'Firmas y roles según negocio y monto'],
    ['roles-etapa', 'Roles por etapa', 'Quién atiende cada etapa y hasta qué monto'],
    ['excepciones', 'Excepciones por persona', 'Montos o negocios especiales de un usuario'],
    ['etapas', 'Etapas del flujo', 'Orden, pasos condicionales y reasignación'],
    ['horario', 'Horario de operación', 'Días y horas en que corre el reloj']]],
  ['Operación', [
    ['tiempos', 'Tiempos y alertas', 'Plazo de cada etapa y cuándo avisar'],
    ['inicio', 'Configuración de inicio', 'Favoritos, recientes y horario de acceso'],
    ['festivos', 'Días festivos', 'Fechas sin pagos bancarios'],
    ['parametros', 'Parámetros generales', 'Valores de toda la plataforma'],
    ['mensajes', 'Mensajes de error', 'Textos que ve cada persona']]],
  ['Terceros', [
    ['terceros', 'Terceros', 'Proveedores y beneficiarios'],
    ['vincular', 'Vincular tercero', 'Solicitudes en proceso'],
    ['vinculacion', 'Vinculación', 'Pasos y documentos que se piden'],
    ['cautelares', 'Listas cautelares', 'Qué listas se consultan y cuándo'],
    ['canales', 'Canales', 'Por dónde llega una solicitud']]],
  ['Datos de la persona', [
    ['identificacion', 'Tipos de identificación', 'Cédula, NIT, pasaporte y otros'],
    ['actividad', 'Actividad económica', 'Códigos CIIU por país'],
    ['profesiones', 'Profesiones', 'Ocupación de personas naturales'],
    ['recursos', 'Origen de recursos', 'De dónde proviene el dinero']]],
  ['Ubicación y listas', [
    ['ubicacion', 'Ubicación', 'Países, departamentos y municipios'],
    ['direccion', 'Reglas de dirección', 'Formato de las direcciones'],
    ['estados', 'Estados', 'Situaciones de un registro'],
    ['listas', 'Listas de valores', 'Opciones de los campos']]],
  ['Valores y monedas', [
    ['monedas', 'Monedas', 'Monedas habilitadas y decimales'],
    ['salario', 'Salario mínimo', 'Valor mensual por año']]]
].map(([titulo, l]) => ({ titulo, catalogos: l.map(([id, titulo, detalle]) => ({ id, titulo, detalle })) }));
const CATALOGOS = GRUPOS_CONFIGURACION.flatMap(g => g.catalogos);
/* Catálogos de flujo que siguen en definición con negocio (ver speech de configuración) */
const EN_DEFINICION = ['reglas', 'roles-etapa', 'excepciones', 'etapas', 'horario'];

/* Contenido de ejemplo: [columnas, filas] */
const TABLAS_CATALOGO = {
  reglas: [['Tipo de negocio', 'Monto', 'Firmas', 'Roles que firman'], [['Todos', 'Hasta $ 10.000.000', '1', 'Autorizador del negocio'], ['Todos', 'Más de $ 10.000.000', '2', 'Autorizador del negocio y jefatura de operaciones'], ['Fiducia de inversión', 'Más de $ 500.000.000', '3', 'Autorizador, jefatura y gerencia (obligatorio)'], ['Servicios públicos', 'Cualquier monto', '0', 'No requiere']]],
  'roles-etapa': [['Etapa', 'Rol', 'Monto máximo', 'Reparto'], [['Registro', 'Analista de operaciones', 'Sin tope', 'Menor carga'], ['Complemento', 'Analista de operaciones', 'Sin tope', 'Menor carga, distinto de quien registró'], ['Autorización', 'Autorizador del negocio', '$ 10.000.000', 'Todos a la vez'], ['Autorización', 'Jefatura de operaciones', '$ 500.000.000', 'Todos a la vez'], ['Pago', 'Tesorería', 'Sin tope', 'Según liquidez y prioridad']]],
  excepciones: [['Persona', 'Excepción', 'Vigencia'], [['Laura Gómez', 'Autoriza hasta $ 50.000.000 en Fideicomiso Aurora', 'Hasta el 31/01/2027'], ['Diana Peña', 'Solo registra negocios de fiducia inmobiliaria', 'Permanente'], ['Javier Ríos', 'Paga sin tope durante el cierre de año', '26/12/2026 al 02/01/2027']]],
  etapas: [['Orden', 'Etapa', 'Cuándo aplica', 'Permite reasignar'], [['1', 'Registro', 'Siempre', 'Sí'], ['2', 'Complemento', 'Siempre', 'Sí'], ['2a', 'Revisión de cumplimiento', 'Solo si hay coincidencia en listas cautelares', 'No'], ['3', 'Autorización', 'Si el tipo de operación la pide', 'No'], ['4', 'Pago', 'Siempre, en tesorería', 'Sí']]],
  horario: [['Día', 'Desde', 'Hasta', 'Corre el reloj'], [['Lunes a jueves', '7:00 a. m.', '6:00 p. m.', 'Sí'], ['Viernes', '7:00 a. m.', '4:00 p. m.', 'Sí'], ['Sábado y domingo', '—', '—', 'No'], ['Festivos', '—', '—', 'No (ver Días festivos)']]],
  inicio: [['Parámetro', 'Valor', 'Para qué sirve'], [['Máximo de favoritos por usuario', '8', 'Accesos marcados con la estrella'], ['Máximo de recientes por usuario', '5', 'Últimas configuraciones abiertas'], ['Horario de acceso al aplicativo', '6:00 a. m. a 8:00 p. m.', 'Fuera de este horario no se puede entrar']]],
  festivos: [['Fecha', 'Festivo'], Object.entries(FESTIVOS).map(([d, n]) => [fechaLarga(d), n])],
  parametros: [['Parámetro', 'Valor'], [['Firmas para autorizar un pago', 'Según el monto (Reglas de autorización)'], ['Moneda principal', 'COP'], ['Zona horaria', 'Bogotá, GMT-5'], ['Cierre de sesión por inactividad', '15 min']]],
  mensajes: [['Código', 'Mensaje', 'Dónde aparece'], [['E-014', 'Saldo insuficiente en la cuenta de origen', 'Instrucción de pago'], ['E-021', 'El código debe tener 96 caracteres', 'Registro de la factura'], ['E-030', 'La fecha no es un día hábil', 'Instrucción de pago'], ['E-042', 'La cuenta del proveedor no está validada', 'Instrucción de pago']]],
  terceros: [['Nombre', 'Identificación', 'Tipo'], Object.values(PROVEEDORES).map(p => [p.nombre, p.id, p.tipo])],
  vincular: [['Solicitud', 'Tercero', 'Paso actual'], [['VIN-0208', 'Aceros del Pacífico S.A.S.', 'Documentos'], ['VIN-0207', 'Lucía Herrera Gómez', 'Validación de identidad'], ['VIN-0205', 'Transportes La Sabana Ltda.', 'Aprobación']]],
  vinculacion: [['Paso', 'Persona natural', 'Persona jurídica'], [['Identificación', 'Documento de identidad', 'Cámara de comercio y RUT'], ['Información financiera', 'Declaración de renta', 'Estados financieros'], ['Cuenta bancaria', 'Certificación bancaria', 'Certificación bancaria']]],
  cautelares: [['Lista', 'Cuándo se consulta', 'Avisa desde', 'Estado'], [['OFAC (Estados Unidos)', 'Al registrar la factura', '60 % de parecido', 'Activa'], ['ONU, Consejo de Seguridad', 'Al registrar la factura', '60 % de parecido', 'Activa'], ['Lista interna de la entidad', 'Al vincular al tercero', '80 % de parecido', 'Inactiva']]],
  canales: [['Canal', 'Uso', 'Estado'], [['Portal de proveedores', 'Recepción de facturas', 'Activo'], ['Correo electrónico', 'Recepción y avisos', 'Activo'], ['Integración (API)', 'Recepción de facturas', 'Activo'], ['Ventanilla', 'Recepción de facturas', 'Inactivo']]],
  identificacion: [['Código', 'Tipo', 'Aplica a'], [['CC', 'Cédula de ciudadanía', 'Persona natural'], ['CE', 'Cédula de extranjería', 'Persona natural'], ['NIT', 'Número de identificación tributaria', 'Persona jurídica'], ['PA', 'Pasaporte', 'Persona natural']]],
  actividad: [['Código', 'Actividad', 'País'], [['4111', 'Construcción de edificios residenciales', 'Colombia'], ['4290', 'Construcción de otras obras de ingeniería civil', 'Colombia'], ['6910', 'Actividades jurídicas', 'Colombia'], ['8010', 'Actividades de seguridad privada', 'Colombia']]],
  profesiones: [['Profesión', 'Estado'], [['Arquitectura', 'Activo'], ['Contaduría', 'Activo'], ['Derecho', 'Activo'], ['Ingeniería civil', 'Activo']]],
  recursos: [['Origen', 'Pide soporte'], [['Actividad comercial', 'Sí'], ['Salario', 'No'], ['Venta de un inmueble', 'Sí'], ['Herencia', 'Sí']]],
  monedas: [['Código', 'Moneda', 'Decimales'], [['COP', 'Peso colombiano', '2'], ['USD', 'Dólar estadounidense', '2'], ['EUR', 'Euro', '2'], ['MXN', 'Peso mexicano', '2']]],
  salario: [['Año', 'Valor mensual'], [['2026', '$ 1.750.905']]],
  ubicacion: [['Municipio', 'Departamento', 'País'], [['Bogotá', 'Bogotá D. C.', 'Colombia'], ['Medellín', 'Antioquia', 'Colombia'], ['Cali', 'Valle del Cauca', 'Colombia'], ['Barranquilla', 'Atlántico', 'Colombia']]],
  direccion: [['Abreviatura', 'Significado'], [['CL', 'Calle'], ['KR', 'Carrera'], ['AV', 'Avenida'], ['TV', 'Transversal']]],
  estados: [['Estado', 'Se puede usar'], [['Activo', 'Sí'], ['Inactivo', 'No'], ['Pendiente de validación', 'No'], ['Bloqueado', 'No']]],
  listas: [['Lista', 'Opciones'], [['Tipo de documento', 'Factura electrónica, documento soporte, cuenta de cobro'], ['Medio de pago', 'Transferencia ACH, transferencia al mismo banco'], ['Tipo de cuenta', 'Ahorros, corriente']]]
};

/* ---- Configuración de inicio (Iniciativas parte 2): tres parámetros ----
   Máximo de favoritos, máximo de recientes y horario de acceso. Los límites se
   leen de la tabla, así que editarlos en "Configuración de inicio" se nota aquí. */
const limiteInicio = (n, porDefecto) => { const v = parseInt(registrosDe('inicio')[n]?.v[1], 10); return v > 0 ? v : porDefecto; };
const maxFavoritos = () => limiteInicio(0, 8), maxRecientes = () => limiteInicio(1, 5);

/* ---- Favoritos y recientes: se recuerdan en este navegador ---- */
const leerLista = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardarLista = (k, l) => { try { localStorage.setItem(k, JSON.stringify(l)); } catch { /* sin almacenamiento, dura lo que dure la página */ } };
let favoritos = leerLista('orion-favoritos') || ['tipologias', 'tiempos', 'reglas', 'monedas'];
let recientes = leerLista('orion-recientes') || ['inicio', 'festivos', 'parametros'];
const catalogosFavoritos = () => CATALOGOS.filter(c => favoritos.includes(c.id));
const catalogosRecientes = () => recientes.slice(0, maxRecientes()).map(id => CATALOGOS.find(c => c.id === id)).filter(Boolean);
function alternarFavorito(id) {
  if (!favoritos.includes(id) && favoritos.length >= maxFavoritos()) {
    return aviso('advertencia', 'Llegó al máximo de favoritos', `Puede marcar hasta ${maxFavoritos()}. Quite uno o cambie el límite en Configuración de inicio.`);
  }
  favoritos = favoritos.includes(id) ? favoritos.filter(f => f !== id) : [...favoritos, id];
  guardarLista('orion-favoritos', favoritos);
  pintarTodo();
}
/** Lo último que se abrió va primero; la lista se corta en el máximo configurado. */
function anotarReciente(id) {
  recientes = [id, ...recientes.filter(r => r !== id)].slice(0, maxRecientes());
  guardarLista('orion-recientes', recientes);
}
const estrella = c => { const si = favoritos.includes(c.id); return `<button type="button" class="boton-icono boton-favorito" data-act="favorito" data-id="${c.id}" aria-pressed="${si}" aria-label="${c.titulo}: favorito" title="${si ? 'Quitar de favoritos' : 'Agregar a favoritos'}">${ico('estrella')}</button>`; };

/* ---- Vistas ---- */
const filaCatalogo = c => `<li><button type="button" class="configuracion__ir" data-act="catalogo" data-id="${c.id}"><strong>${c.titulo}${EN_DEFINICION.includes(c.id) ? `<span class="en-definicion">En definición</span>` : ""}</strong><small>${c.detalle}</small></button>${estrella(c)}</li>`;
function listaConfiguracion() {
  const q = llano(S.config.q.trim()), marcados = catalogosFavoritos();
  const grupos = GRUPOS_CONFIGURACION.map(g => ({ ...g, catalogos: g.catalogos.filter(c => llano(`${c.titulo} ${c.detalle}`).includes(q)) })).filter(g => g.catalogos.length);
  if (!grupos.length) return `<section class="panel configuracion__favoritos">${vacio('Sin resultados', 'Pruebe con otra palabra, por ejemplo moneda o festivo.')}</section>`;
  const ultimos = catalogosRecientes();
  // Primero los favoritos y luego los recientes; con búsqueda solo se ven los grupos
  return (!q && marcados.length ? `<section class="panel configuracion__favoritos"><h2>Favoritos <small>${marcados.length} de ${maxFavoritos()}</small></h2><ul class="configuracion__accesos">${marcados.map(filaCatalogo).join('')}</ul></section>` : '')
    + (!q && ultimos.length ? `<section class="panel configuracion__favoritos configuracion__recientes"><h2>Recientes <small>Últimas ${maxRecientes()} que abrió</small></h2><ul class="configuracion__accesos">${ultimos.map(filaCatalogo).join('')}</ul></section>` : '')
    + grupos.map(g => `<section class="panel"><h2>${g.titulo}</h2><ul class="configuracion__lista">${g.catalogos.map(filaCatalogo).join('')}</ul></section>`).join('');
}
const vistaConfiguracion = () => portada('Configuración', 'Marque con la estrella lo que más usa: quedará en el menú lateral',
  `<span class="buscar configuracion__buscar">${ico('buscar')}<input id="c-q" type="search" data-config="q" value="${esc(S.config.q)}" placeholder="Buscar una configuración" aria-label="Buscar una configuración"></span>`, 'portada--corta')
  + `<div class="configuracion configuracion--sube" id="lista-configuracion">${listaConfiguracion()}</div>`;

/** Tabla con Ver, Editar y Eliminar (registros.js). */
const filasCatalogo = () => tablaRegistros(S.config.id);
function vistaCatalogo() {
  const c = CATALOGOS.find(x => x.id === S.config.id);
  const cuerpo = c.id === 'tiempos' ? formularioTiempos() : c.id === 'tipologias' ? formularioTipologias() : `<div class="catalogo__barra"><span class="buscar">${ico('buscar')}<input id="c-busca" type="search" data-config="busca" value="${esc(S.config.busca)}" placeholder="Buscar en la lista" aria-label="Buscar en ${c.titulo}"></span><p>${EN_DEFINICION.includes(c.id) ? 'Propuesta para validar con negocio. Depende del modelo de flujo que se está definiendo.' : 'Datos de ejemplo. Los cambios duran mientras la página esté abierta.'}</p>${boton('Nuevo registro', 'registro-nuevo', c.id, 'primario', 'mas')}</div><div id="filas-catalogo">${filasCatalogo()}</div>`;
  return portada(c.titulo, c.detalle, '', 'portada--corta') + `<section class="panel panel--sube"><header class="panel__cabeza">${boton('Configuración', 'ir', 'configuracion', 'texto', 'atras')}${estrella(c)}</header>${cuerpo}</section>`;
}

/* ---- Tiempos y alertas ---- */
const minutosDe = (f, k) => +f.get(k);
function formularioTiempos() {
  const t = S.config.borrador ||= clonar(S.tiempos);
  const campoTiempo = (k, v, et, ayuda) => `<div class="campo"><label for="t-${k}">${et}</label><span class="con-unidad"><input id="t-${k}" name="${k}" type="number" min="5" max="1440" step="5" required value="${v}" aria-describedby="t-${k}-a"><span aria-hidden="true">min</span></span><p class="campo__ayuda" id="t-${k}-a">${ayuda}</p></div>`;
  return `<form id="form-tiempos" novalidate>
    <h2>Plazo de cada etapa</h2><div class="tiempos__campos">${ETAPAS_ABIERTAS.map(e => campoTiempo(e, t.plazos[e], nombreEtapa(e), `Equivale a ${duracion(t.plazos[e])}`)).join('')}</div>
    <h2>Cuándo avisar</h2><div class="tiempos__campos">${campoTiempo('informativa', t.informativa, 'Alerta informativa', 'Antes de vencer')}${campoTiempo('advertencia', t.advertencia, 'Alerta de advertencia', 'Antes de vencer, con correo')}${campoTiempo('recordatorioCada', t.recordatorioCada, 'Repetir recordatorio', 'Mientras falte una firma')}
      <div class="campo"><label for="t-cierreBanco">Cierre bancario</label><select id="t-cierreBanco" name="cierreBanco" aria-describedby="t-cierre-a">${[14, 14.5, 15, 15.5, 16, 16.5, 17].map(h => `<option value="${h * 60}" ${h * 60 === t.cierreBanco ? 'selected' : ''}>${hora(h * 60)}</option>`).join('')}</select><p class="campo__ayuda" id="t-cierre-a">Último momento para pagar</p></div>${campoTiempo('avisoCierre', t.avisoCierre, 'Aviso de cierre', 'Antes del cierre bancario')}</div>
    <p class="tiempos__ejemplo" id="tiempos-ejemplo">${ejemploTiempos(t)}</p><p class="campo__error" id="tiempos-error" role="alert" hidden></p>
    <div class="tiempos__acciones">${boton('Volver a los valores iniciales', 'tiempos-iniciales')}<button type="submit" class="boton boton--primario">Guardar tiempos</button></div></form>`;
}
function ejemploTiempos(t) {
  const llega = 9 * 60, vence = llega + t.plazos.autorizacion;
  return `Ejemplo: una autorización que llega a las ${hora(llega)} avisa a las <strong>${hora(vence - t.informativa)}</strong>, pasa a advertencia a las <strong>${hora(vence - t.advertencia)}</strong> y se escala a jefatura a las <strong>${hora(vence)}</strong>`;
}
/** Lee el formulario sin guardarlo, para actualizar las ayudas mientras se escribe. */
function leerTiempos(form) {
  const f = new FormData(form), t = S.config.borrador = { plazos: {} };
  ETAPAS_ABIERTAS.forEach(e => { t.plazos[e] = minutosDe(f, e); $(`#t-${e}-a`).textContent = t.plazos[e] ? `Equivale a ${duracion(t.plazos[e])}` : 'Indique los minutos'; });
  ['informativa', 'advertencia', 'recordatorioCada', 'cierreBanco', 'avisoCierre'].forEach(k => { t[k] = minutosDe(f, k); });
  $('#tiempos-ejemplo').innerHTML = ejemploTiempos(t);
  return t;
}
function guardarTiempos(form) {
  const t = leerTiempos(form), falla = (id, txt) => { const e = $('#tiempos-error'); e.hidden = false; e.textContent = txt; $(id).focus(); };
  const malo = $$('input', form).find(i => !(+i.value >= 5 && +i.value <= 1440));
  if (malo) return falla('#' + malo.id, 'Cada tiempo debe estar entre 5 y 1.440 minutos.');
  if (t.advertencia >= t.informativa) return falla('#t-advertencia', 'La advertencia debe ser menor que la alerta informativa.');
  S.tiempos = clonar(t); S.config.borrador = null;
  // Si el nuevo plazo da más aire, la operación puede volver a alertar más adelante
  S.ops.filter(abierta).forEach(o => { o.nivelPrevio = Math.min(o.nivelPrevio, nivelPlazo(o)); });
  evaluar(); pintarTodo();
  aviso('exito', 'Tiempos guardados', 'Los plazos y las alertas ya usan estos valores.');
}

const ACCIONES_CONFIGURACION = {
  favorito: alternarFavorito,
  catalogo: id => { anotarReciente(id); Object.assign(S.config, { id, busca: '', borrador: null }); ir('catalogo'); },
  favoritos: () => { S.favoritosCerrados = !S.favoritosCerrados; pintarMarco(); },
  'tiempos-iniciales': () => { S.config.borrador = clonar(TIEMPOS_INICIALES); pintarTodo(); }
};
