/* ==========================================================================
   ORION · Configuración
   Una sola entrada en el menú y tres tipos: General, Flujos y automatizaciones, y Terceros.
   Las pantallas, sus tablas y sus campos están en configuracion-datos.js. Aquí
   van la vista principal, el buscador, los favoritos y Tiempos y alertas.
   ========================================================================== */
'use strict';

/* ---- Límites, favoritos y recientes: se recuerdan en este navegador ---- */
const maxFavoritos = () => cfgParametro('favoritos').valor, maxRecientes = () => cfgParametro('recientes').valor;
const leerLista = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardarLista = (k, l) => { try { localStorage.setItem(k, JSON.stringify(l)); } catch { /* sin almacenamiento, dura lo que dure la página */ } };
/** Lo guardado con la agrupación anterior: "inicio" hoy es parte de Parámetros. */
const vigentes = l => [...new Set(l.map(id => id === 'inicio' ? 'parametros' : id === 'ubicacion' ? 'ciudades' : id))].filter(cfgPantalla);
let favoritos = vigentes(leerLista('orion-favoritos') || ['tipologias', 'tiempos', 'parametros', 'monedas']);
let recientes = vigentes(leerLista('orion-recientes') || ['festivos', 'mensajes', 'terceros']);
const catalogosFavoritos = () => CFG_PANTALLAS.filter(c => favoritos.includes(c.id));
const catalogosRecientes = () => recientes.slice(0, maxRecientes()).map(cfgPantalla).filter(Boolean);
function alternarFavorito(id) {
  if (!favoritos.includes(id) && favoritos.length >= maxFavoritos()) {
    return aviso('advertencia', 'Llegó al máximo de favoritos', `Puede marcar hasta ${maxFavoritos()}. Quite uno o cambie el límite en Parámetros generales.`);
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

/* ---- Vista principal ---- */
const filaCatalogo = c => `<li><button type="button" class="configuracion__ir" data-act="catalogo" data-id="${c.id}"><strong>${c.titulo}</strong>${c.pend ? pendiente : ''}<small>${c.detalle}</small></button>${estrella(c)}</li>`;
const accesoCatalogo = c => `<li><button type="button" class="configuracion__ir" data-act="catalogo" data-id="${c.id}"><strong>${c.titulo}</strong></button>${estrella(c)}</li>`;
const gruposDe = (tipo, q = '') => CFG_GRUPOS.filter(([t]) => t === tipo).map(([, titulo]) => ({ titulo, l: CFG_PANTALLAS.filter(p => p.tipo === tipo && p.grupo === titulo && cfgTocan(q, `${p.titulo} ${p.detalle} ${titulo}`)) })).filter(g => g.l.length);
const panelesDe = grupos => grupos.map(g => `<section class="panel"><h2>${g.titulo}</h2><ul class="configuracion__lista">${g.l.map(filaCatalogo).join('')}</ul></section>`).join('');
function listaConfiguracion() {
  const q = S.config.q.trim();
  if (q) { // Con búsqueda se ven los tres tipos a la vez
    const l = CFG_TIPOS.map(t => ({ ...t, grupos: gruposDe(t.id, q) })).filter(t => t.grupos.length);
    return l.length ? l.map(t => `<h2 class="configuracion__tipo">${t.nombre}</h2>${panelesDe(t.grupos)}`).join('') : `<section class="panel configuracion__favoritos">${vacio('Ninguna configuración con ese nombre', 'Revise las sugerencias del buscador: también incluyen parámetros y registros.')}</section>`;
  }
  const marcados = catalogosFavoritos(), ultimos = catalogosRecientes(), tipo = CFG_TIPOS.find(t => t.id === S.config.tipo);
  return `<section class="panel configuracion__favoritos configuracion__atajos">
      <div><h2>Favoritos <small>${marcados.length} de ${maxFavoritos()}</small></h2>${marcados.length ? `<ul class="configuracion__accesos">${marcados.map(accesoCatalogo).join('')}</ul>` : '<p class="texto-suave">Marque una configuración con la estrella para tenerla aquí.</p>'}</div>
      ${ultimos.length ? `<div class="configuracion__recientes"><h2>Recientes <small>Últimas ${maxRecientes()} que abrió</small></h2><ul class="configuracion__accesos">${ultimos.map(accesoCatalogo).join('')}</ul></div>` : ''}</section>
    <section class="panel configuracion__favoritos configuracion__tipos">${pestanasCfg('cfg-tipo', CFG_TIPOS.map(t => [t.id, t.nombre, String(CFG_PANTALLAS.filter(p => p.tipo === t.id).length)]), tipo.id)}<p class="texto-suave">${tipo.detalle}</p></section>${panelesDe(gruposDe(tipo.id))}`;
}
const buscadorGlobal = () => `<div class="configuracion__buscar">${autocompletar('c-q', 'global', 'Buscar configuración, parámetro o registro', 'Buscar en toda la configuración', S.vista === 'configuracion' ? S.config.q : '')}</div>`;
const vistaConfiguracion = () => portada('Configuración', 'Busque lo que necesita o elija un tipo. Con la estrella queda en el menú lateral', buscadorGlobal(), 'portada--corta')
  + `<div class="configuracion configuracion--sube" id="lista-configuracion">${listaConfiguracion()}</div>`;

/* ---- Una pantalla de configuración ---- */
function cuerpoCatalogo(c) {
  const { tabla } = S.config;
  if (c.id === 'tiempos') return formularioTiempos();
  if (c.id === 'tipologias') return formularioTipologias();
  if (tabla === 'parametros') return vistaParametros();
  if (tabla === 'festivos') return vistaFestivos();
  if (c.id === 'vincular') return vistaVincular();
  return tablaCfg(tabla);
}
function vistaCatalogo() {
  const c = cfgPantalla(S.config.id), { padre } = S.config, nombreTabla = id => id === 'parametros' ? 'Parámetros' : CFG_TABLAS[id].nombre;
  const volver = padre ? boton(c.titulo, 'cfg-volver', '', 'texto', 'atras') : boton('Configuración', 'ir', 'configuracion', 'texto', 'atras');
  return portada(c.titulo, c.detalle, buscadorGlobal(), 'portada--corta') + `<section class="panel panel--sube"><header class="panel__cabeza"><div class="migas">${volver}<span>${CFG_TIPOS.find(t => t.id === c.tipo).nombre} · ${c.grupo}</span></div>${estrella(c)}</header>
    ${padre ? detalleCfg() : `${avisoPendiente(c.pend)}${c.aviso ? `<div class="mensaje mensaje--info">${ico('info')}<p>${c.aviso}</p></div>` : ''}${c.tablas.length > 1 ? pestanasCfg('cfg-tabla', c.tablas.map(t => [t, nombreTabla(t)]), S.config.tabla) : ''}<div class="pestana-cfg" ${c.tablas.length > 1 ? 'role="tabpanel"' : ''}>${cuerpoCatalogo(c)}</div>`}</section>`;
}
function abrirPantalla(id, tabla) {
  const c = cfgPantalla(id);
  anotarReciente(id); Object.assign(S.config, { id, tabla: tabla || c.tablas[0] || id, padre: null, hija: '', borrador: null, tipos: null, tipo: c.tipo, q: '' });
  if (id === 'vincular' && S.config.vin?.hecho) S.config.vin = null;
  if (dlg.open) dlg.close();
  ir('catalogo');
}
/** Abre lo que se eligió en el buscador: la pantalla, el parámetro o el registro. */
function abrirResultado([id, tabla, n, hija, texto]) {
  abrirPantalla(id, tabla);
  if (tabla === 'parametros') { S.config.par.q = cfgParametro(n).nombre; return pintarTodo(); }
  if (n) hija ? abrirDetalle(tabla, n, hija, texto) : verCfg(`${tabla}:${n}`);
}

/* ---- Tiempos y alertas ---- */
const minutosDe = (f, k) => +f.get(k);
function formularioTiempos() {
  const t = S.config.borrador ||= clonar(S.tiempos);
  const campoTiempo = (k, v, et, ayuda) => `<div class="campo"><label for="t-${k}">${et}</label><span class="con-unidad"><input id="t-${k}" name="${k}" type="number" min="5" max="1440" step="5" required value="${v}" aria-describedby="t-${k}-a"><span aria-hidden="true">min</span></span><p class="campo__ayuda" id="t-${k}-a">${ayuda}</p></div>`;
  return `<form id="form-tiempos" novalidate>
    <h2>Plazo de cada etapa</h2><div class="tiempos__campos">${ETAPAS_ABIERTAS.map(e => campoTiempo(e, t.plazos[e], nombreEtapa(e), `Equivale a ${duracion(t.plazos[e])}`)).join('')}</div>
    <h2>Cuándo avisar</h2><div class="tiempos__campos">${campoTiempo('informativa', t.informativa, 'Alerta informativa', 'Antes de vencer')}${campoTiempo('advertencia', t.advertencia, 'Alerta de advertencia', 'Antes de vencer, con recordatorio')}${campoTiempo('recordatorioCada', t.recordatorioCada, 'Repetir recordatorio', 'Mientras falte una firma')}
      <div class="campo"><label for="t-cierreBanco">Cierre bancario</label><select id="t-cierreBanco" name="cierreBanco" aria-describedby="t-cierre-a">${[14, 14.5, 15, 15.5, 16, 16.5, 17].map(h => `<option value="${h * 60}" ${h * 60 === t.cierreBanco ? 'selected' : ''}>${hora(h * 60)}</option>`).join('')}</select><p class="campo__ayuda" id="t-cierre-a">Último momento para pagar</p></div>${campoTiempo('avisoCierre', t.avisoCierre, 'Aviso de cierre', 'Antes del cierre bancario')}</div>
    <p class="tiempos__ejemplo" id="tiempos-ejemplo">${ejemploTiempos(t)}</p><p class="campo__error" id="tiempos-error" role="alert" hidden></p>
    <div class="tiempos__acciones">${boton('Volver a los valores iniciales', 'tiempos-iniciales')}<button type="submit" class="boton boton--primario">Guardar tiempos</button></div></form>`;
}
function ejemploTiempos(t) {
  const llega = 9 * 60, vence = llega + t.plazos.autorizacion;
  return `Ejemplo: una autorización que llega a las ${hora(llega)} avisa a las <strong>${hora(vence - t.informativa)}</strong>, pasa a advertencia a las <strong>${hora(vence - t.advertencia)}</strong> y al vencer avisa a jefatura para reasignar, a las <strong>${hora(vence)}</strong>`;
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
  catalogo: id => abrirPantalla(id),
  'cfg-tipo': k => { S.config.tipo = k; pintarTodo(); $(`[data-act="cfg-tipo"][data-id="${k}"]`)?.focus(); },
  'cfg-tabla': k => { S.config.tabla = k; pintarTodo(); $(`[data-act="cfg-tabla"][data-id="${k}"]`)?.focus(); },
  'cfg-volver': () => { S.config.padre = null; pintarTodo(); entrar(); },
  favoritos: () => { S.favoritosCerrados = !S.favoritosCerrados; pintarMarco(); },
  'tiempos-iniciales': () => { S.config.borrador = clonar(TIEMPOS_INICIALES); pintarTodo(); }
};
