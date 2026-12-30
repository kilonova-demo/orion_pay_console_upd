/* ==========================================================================
   ORION · Mis tareas, Transacciones y Consultas
   Pedido del 23-dic-2026.
   - Mis tareas se lee como un correo: a la izquierda, los tipos con su cuenta; al
     lado, la lista de lo asignado. El detalle se abre en una ventana.
   - Transacciones y Consultas muestran todas sus opciones por grupo, sin submenús.
   Los datos y las reglas están en modulos-datos.js, que también usa React.
   ========================================================================== */
'use strict';

/* ---- Datos comunes de una operación de pago y de una tarea de otro módulo ---- */
const tareaModulo = id => S.tareas.find(t => t.id === id);
const terceroDe = o => o.modulo ? o.tercero : PROVEEDORES[o.proveedor].nombre;
const negocioDe = o => o.modulo ? o.negocio : NEGOCIOS[o.negocio].nombre;
const tipoTexto = o => o.modulo ? MOD_MODULOS.find(m => m.id === o.modulo).nombre : tipoDe(o).nombre;
const etapaTexto = o => o.modulo ? modEtapas(o)[o.etapa] : nombreEtapa(o.etapa);
const asuntoDe = o => o.modulo ? o.titulo : o.lineas[0].desc;
const moduloDe = o => o.modulo || 'pagos';
function nivelTarea(t) { const p = modPlazo(t, S.ahora, S.tiempos, duracion); return { n: p.nivel, txt: p.texto, pct: p.porcentaje, fin: p.cerrada }; }

/* ---- Solo lo asignado a la persona y sin terminar ---- */
const misTareas = u => [...tareas(u), ...S.tareas.filter(t => t.asig === u && !t.cerrada)];
const genteRoles = () => Object.entries(USUARIOS).map(([id, u]) => ({ id, grupo: u.grupo }));
const contextoTareas = () => ({ gente: genteRoles(), carga: u => misTareas(u).length, nombre });
/** Vencidas de otras personas: jefatura ve todas; los demás, las de su mismo rol. */
function vencidasEquipo(u = S.usuario) {
  const mias = misTareas(u), grupo = USUARIOS[u].grupo, visible = o => !mias.includes(o) && (esJefe() || USUARIOS[o.asig]?.grupo === grupo);
  return [...S.ops.filter(o => abierta(o) && nivelPlazo(o) === 3), ...S.tareas.filter(t => !t.cerrada && nivelTarea(t).n === 3)].filter(visible);
}
/** Por qué no puede tomarla; vacío si puede. */
function impideTomar(o) {
  if (o.modulo) return modRelevos(o, genteRoles()).includes(S.usuario) ? '' : 'Ya intervino en este trámite o su rol no atiende esta etapa.';
  if (o.etapa === 'autorizacion') return 'La firma no se puede tomar: la da la persona asignada.';
  return pasoDe(o) === 'complemento' && o.quien.registro === S.usuario && cfgExige('registrar-complementar') ? 'Usted la registró: otra persona debe completarla.' : '';
}
function tomarTarea(id) {
  const o = tareaModulo(id) || op(id), no = impideTomar(o);
  if (no) return aviso('info', 'No puede tomar esta tarea', no);
  if (o.modulo) modReasignar(o, S.usuario, S.usuario, S.ahora, nombre);
  else { anotar(o, S.usuario, 'Tomó la operación', `Estaba a cargo de ${nombre(o.asig)}`); alertar(o, 1, `${nombre(S.usuario)} tomó la operación`, [o.asig], `Aviso a ${nombre(o.asig)}`); o.asig = S.usuario; }
  S.mt.modulo = ''; cerrarDialogos(); pintarTodo();
  aviso('exito', 'La tarea quedó a su cargo', `${o.id} ya está en Mis tareas. El plazo no se reinicia.`);
}
function reasignarTarea(id) {
  const t = tareaModulo(id), a = $('#tarea-destino').value;
  modReasignar(t, a, S.usuario, S.ahora, nombre); cerrarDialogos(); pintarTodo();
  aviso('exito', 'Tarea reasignada', `Ahora a cargo de ${nombre(a)}. El plazo no se reinicia.`);
}
/* ---- Urgencia a criterio de la persona ---- */
const chipUrgencia = o => `<span class="urgencia urgencia--${modUrgencia(o)}">${ico('bandera')}${modNombreUrgencia(modUrgencia(o))}</span>`;
const opcionesUrgencia = v => CFG_URGENCIAS.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('');
const campoUrgencia = (o, si) => si ? `<label class="urgencia-campo">${ico('bandera')}Urgencia <select data-urgencia="${o.id}">${opcionesUrgencia(modUrgencia(o))}</select></label>` : chipUrgencia(o);
function cambiarUrgencia(id, v) {
  const o = tareaModulo(id) || op(id), antes = modNombreUrgencia(modUrgencia(o));
  o.urgencia = v; anotar(o, S.usuario, 'Cambió la urgencia', `De ${antes} a ${modNombreUrgencia(v)}`);
  pintarTodo(); aviso('exito', 'Urgencia actualizada', `${o.id}: ${modNombreUrgencia(v)}.`);
}
/* ---- Presencia: quién tiene abierto el detalle ---- */
const abiertaPor = id => modAbiertaPor(S.presencia, id, S.usuario, S.ahora);
function ocupar(id) { soltar(); if (!abiertaPor(id)) S.presencia[id] = { u: S.usuario, h: S.ahora }; }
function soltar() { Object.keys(S.presencia).forEach(id => { if (S.presencia[id].u === S.usuario) delete S.presencia[id]; }); }
const chipPresencia = id => { const p = abiertaPor(id); return p ? `<span class="presencia-chip"><i class="usuario__cara" aria-hidden="true">${USUARIOS[p.u].ini}</i>${nombre(p.u)} la tiene abierta</span>` : ''; };
const bloquePresencia = id => { const p = abiertaPor(id); return p ? `<p class="presencia" role="status"><span class="usuario__cara" aria-hidden="true">${USUARIOS[p.u].ini}</span><span><strong>${nombre(p.u)} la tiene abierta desde la ${hora(p.h)}</strong> Puede consultarla. Antes de cambiarla, confirme que no la estén editando.</span></p>` : ''; };

const tareasEnTipo = () => S.mt.modulo === 'equipo' ? vencidasEquipo() : misTareas(S.usuario).filter(o => !S.mt.modulo || moduloDe(o) === S.mt.modulo);

function vistaBandeja() {
  const u = S.usuario, l = misTareas(u), nom = nombre(u).split(' ')[0];
  const saludo = S.ahora < 720 ? 'Buenos días' : S.ahora < 1140 ? 'Buenas tardes' : 'Buenas noches';
  const tipos = [{ id: '', nombre: 'Todos' }, ...MOD_MODULOS, { id: 'equipo', nombre: 'Vencidas del equipo' }];
  return portada('Mis tareas', `${saludo}, ${nom}. ${textoCierre()}`, puede('registrar') ? boton('Nueva operación', 'nueva', '', 'claro', 'mas') : '', 'portada--corta') + `
  <section class="panel panel--sube correo" aria-labelledby="t-cola">
    <nav class="correo__tipos" aria-label="Tipo de tarea"><ul>${tipos.map(m => {
      const n = m.id === 'equipo' ? vencidasEquipo().length : l.filter(o => !m.id || moduloDe(o) === m.id).length;
      return `<li ${m.id === 'equipo' ? 'class="correo__equipo"' : ''}><button type="button" data-act="mt-modulo" data-id="${m.id}" aria-pressed="${S.mt.modulo === m.id}" class="correo__tipo"><i class="correo__punto correo__punto--${m.id || 'todos'}" aria-hidden="true"></i><span>${m.nombre}</span><b>${n}</b></button></li>`;
    }).join('')}</ul></nav>
    <div class="correo__lista"><h2 id="t-cola" class="solo-lector" tabindex="-1">${tipos.find(m => m.id === S.mt.modulo).nombre}</h2>
      <div id="cola">${colaTareas()}</div></div></section>`;
}
function colaTareas() {
  const l = tareasEnTipo();
  if (l.length) return (S.mt.modulo === 'equipo' ? `<p class="correo__nota">${esJefe() ? 'Se vencieron a cargo de otra persona. Reasígnelas o envíe un recordatorio.' : 'Se vencieron a cargo de alguien de su equipo. Puede tomarlas.'}</p>` : '') + tablaBandeja(l);
  if (S.mt.modulo === 'equipo') return vacio('Su equipo está al día', 'Aquí aparece lo que se vence a cargo de otra persona.');
  return S.mt.modulo && misTareas(S.usuario).length ? vacio('Nada de este tipo', 'Elija otro tipo a la izquierda o vea todos.') : vacio('No tiene tareas pendientes', 'Le avisaremos cuando le asignen una.');
}
/** Atajos de vencimiento, con cuántas hay de cada uno. */
const atajosVence = l => `<div class="correo__atajos" role="group" aria-label="Vencimiento">${MOD_VENCE.map(([k, t, ns]) => `<button type="button" data-act="mt-vence" data-id="${k}" aria-pressed="${S.band.alerta === k}">${t} <b>${l.filter(o => !nivel(o).fin && ns.includes(nivel(o).n)).length}</b></button>`).join('')}</div>`;

/* ---- Detalle de una tarea de otro módulo ---- */
function verTarea(id) {
  const t = tareaModulo(id), v = nivel(t), mia = t.asig === S.usuario && !t.cerrada, etapas = modEtapas(t), cb = t.modulo === 'comprobantes', abiertaYo = !t.cerrada;
  const relevos = abiertaYo && !mia ? modRelevos(t, genteRoles()) : [], acciones = mia ? modAcciones(t) : [];
  if (dlgAlertas.open) dlgAlertas.close();
  if (mia) t.vista = true;
  ocupar(id);
  Object.assign(dlg.dataset, { op: '', pest: '', nivel: v.fin ? 'fin' : NIVELES[v.n].clave });
  const pasos = etapas.map((e, i) => {
    const est = i < t.etapa || i === t.etapa && ['aprobar', 'contabilizar'].includes(t.cerrada?.como) ? 'hecho' : i === t.etapa ? (t.cerrada || t.motivo ? 'devuelto' : 'actual') : 'pendiente';
    return `<li class="cinturon__paso es-${est}" ${i === t.etapa ? 'aria-current="step"' : ''}><span class="cinturon__estrella">${est === 'hecho' ? ico('check') : est === 'devuelto' ? ico('devolver') : i + 1}</span><strong>${e}</strong><small>${i === t.etapa && !(cb && t.cerrada) ? esc(nombre(t.asig)) : ''}</small><span class="solo-lector">${{ hecho: 'Completado', devuelto: 'Por corregir', actual: 'En curso', pendiente: 'Pendiente' }[est]}</span></li>`;
  }).join('');
  mostrar(dlg, cabezaDlg(esc(t.titulo), `${t.id} · ${tipoTexto(t)}`, `<p class="dialogo__valor">${dinero(t.valor)}</p>`) + `
    <div class="dialogo__estado"><span class="etapa">${ico('doc')}${etapaTexto(t)}</span>${plazo(t, false)}${campoUrgencia(t, abiertaYo && (mia || esJefe()))}${recorridoDe(id)}</div>
    <form class="dialogo__form" id="form-tarea" data-id="${t.id}" novalidate><div class="dialogo__cuerpo" tabindex="0" aria-label="Detalle de la tarea">
      ${bloquePresencia(id)}${cb ? '' : avisoPendiente(MOD_PENDIENTE)}${t.motivo ? `<div class="mensaje mensaje--devuelta">${ico('devolver')}<div><strong>Corrección solicitada</strong><p>${esc(t.motivo)}</p></div></div>` : ''}<ol class="cinturon cinturon--tarea" aria-label="Avance de la tarea">${pasos}</ol>
      <h3>Datos</h3><dl class="datos">${cb ? dato('Tipo de comprobante', `${esc(cbNombreTipo(t))}<small>${esc(cfgTexto('tipos-comprobante', { k: 'nivel', calc: 'nivelesControl' }, { v: cbTipo(t) }))}</small>`) : ''}${dato('Tercero', esc(t.tercero))}${dato('Negocio', esc(t.negocio))}${dato('Iniciada por', esc(nombre(t.inicia)))}${dato('Responsable', esc(nombre(t.asig)))}${t.datos.map(([k, x]) => dato(k, esc(x))).join('')}</dl>
      <h3>Documentos</h3><ul class="tarea__documentos">${t.documentos.map(d => `<li>${ico('doc')}${esc(d)}</li>`).join('')}</ul>
      <h3>Historial</h3><ol class="linea-tiempo">${[...t.hist].reverse().map(h => `<li class="${h.u === 'sistema' ? 'auto' : ''}"><time>${hora(h.h)}</time><div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))}</small>${h.d ? `<p>${esc(h.d)}</p>` : ''}</div></li>`).join('')}</ol>
      ${mia ? `<div class="campo"><label for="tarea-nota">Comentario <span class="opcional">${acciones.length ? acciones.length > 1 ? '(obligatorio para devolver o rechazar)' : '(obligatorio para devolver)' : '(opcional)'}</span></label><textarea id="tarea-nota" rows="2" maxlength="500" aria-describedby="tarea-error"></textarea><p class="campo__error" id="tarea-error" role="alert" hidden></p></div>` : ''}
      ${esJefe() && relevos.length ? `<div class="campo"><label for="tarea-destino">Pasar a otra persona</label><select id="tarea-destino">${relevos.map(u => `<option value="${u}">${nombre(u)} (${plural(misTareas(u).length, 'tarea', 'tareas')})</option>`).join('')}</select></div>` : ''}</div>
    <footer class="dialogo__pie">${mia ? `${acciones.includes('rechazar') ? boton('Rechazar', 'tarea-rechazar', t.id, 'peligro') : ''}${acciones.includes('devolver') ? boton('Devolver', 'tarea-devolver', t.id, 'suave', 'devolver') : ''}<button type="submit" class="boton boton--primario">${ico('check')}${modVerbo(t)}</button>` : boton('Cerrar', 'cerrar', '', 'suave') + (esJefe() && relevos.length ? boton('Reasignar', 'tarea-reasignar', t.id, 'primario', 'repartir') : v.n === 3 && relevos.includes(S.usuario) ? boton('Tomar la tarea', 'tomar', t.id, 'primario', 'persona') : '')}</footer></form>`);
  pintarTodo();
}
function resolverTarea(id, como) {
  const t = tareaModulo(id), error = modResolver(t, como, $('#tarea-nota').value, S.usuario, S.ahora, contextoTareas());
  if (error) { const e = $('#tarea-error'); e.hidden = false; e.textContent = error; $('#tarea-nota').setAttribute('aria-invalid', 'true'); return $('#tarea-nota').focus(); }
  cerrarDialogos(); pintarTodo();
  aviso('exito', ...modResultado(t, como, nombre));
}

/* ---- Transacciones y Consultas: cuadrícula de opciones por grupo ---- */
const VISTAS_CUADRICULA = {
  transacciones: { titulo: 'Transacciones', sub: 'Todo lo que puede registrar, agrupado por área', buscar: 'Buscar una transacción', grupos: () => modTransacciones(S.tipologias) },
  consultas: { titulo: 'Consultas', sub: 'Todo lo que puede revisar, sin cambiar nada', buscar: 'Buscar una consulta', grupos: () => MOD_CONSULTAS }
};
function opcionCuadricula(o) {
  const texto = `<strong>${o.nombre}</strong>`, detalle = `<small>${o.detalle}</small>`;
  if (!o.ir) return `<li><div class="cuadricula__fija">${texto}${pendiente}${detalle}</div></li>`;
  if (o.permiso && !puede(o.permiso)) return `<li><div class="cuadricula__fija">${texto}${detalle}<small class="cuadricula__sin">${ico('candado')}${o.sin}</small></div></li>`;
  return `<li><button type="button" class="configuracion__ir" data-act="abrir-opcion" data-id="${o.ir.join(':')}">${texto}${detalle}</button>${ico('flecha', 'cuadricula__flecha')}</li>`;
}
function gruposCuadricula() {
  const v = VISTAS_CUADRICULA[S.vista], { q, ver } = S.cuad, grupos = modFiltrar(v.grupos(), q, ver, llano);
  return grupos.length ? grupos.map(g => `<section class="panel"><h2 class="cuadricula__titulo"><span class="ficha">${ico(g.icono)}</span>${g.nombre}<small>${g.opciones.length}</small></h2><ul class="configuracion__lista">${g.opciones.map(opcionCuadricula).join('')}</ul></section>`).join('')
    : `<section class="panel configuracion__favoritos">${vacio('Ninguna opción coincide', 'Busque con otra palabra o vea todas.')}</section>`;
}
function vistaCuadricula() {
  const v = VISTAS_CUADRICULA[S.vista];
  return portada(v.titulo, v.sub, `<label class="cuadricula__buscar"><span class="solo-lector">${v.buscar}</span><span class="buscar">${ico('buscar')}<input id="cuad-q" type="search" data-cuad value="${esc(S.cuad.q)}" placeholder="${v.buscar}"></span></label>`, 'portada--corta') + `
  <div class="panel panel--sube cuadricula__barra"><p class="texto-suave">Lo marcado como «Pendiente de definición» muestra el alcance propuesto: todavía no se puede abrir.</p>
    <div class="selector" role="group" aria-label="Mostrar">${[['todas', 'Todas'], ['listas', 'Disponibles'], ['definir', 'Por definir']].map(([k, t]) => `<button type="button" data-act="cuad-ver" data-id="${k}" aria-pressed="${S.cuad.ver === k}">${t}</button>`).join('')}</div></div>
  <div class="configuracion cuadricula" id="cuadricula">${gruposCuadricula()}</div>`;
}
function abrirOpcion(id) {
  const [clase, destino] = id.split(':');
  if (clase === 'nueva') nueva(destino);
  else if (clase === 'config') abrirPantalla(destino);
  else if (clase === 'vista') ir(destino);
  else { S.con = { id: destino, q: '', col: -1, dir: 'asc', n: 1 }; ir('consulta'); }
}

/* ---- Una consulta: tabla con búsqueda y flechas de orden ---- */
function datosConsulta() {
  return {
    ops: [...S.ops, ...S.archivo].map(o => { const r = liquidar(o); return { id: o.id, proveedor: PROVEEDORES[o.proveedor].nombre, negocio: NEGOCIOS[o.negocio].nombre, etapa: o.etapa, etapaNombre: nombreEtapa(o.etapa), responsable: abierta(o) ? responsable(o) : o.etapa === 'pagada' ? nombre(o.asig) : 'Cerrada', valor: r.neto, egreso: o.pago?.egreso || '', ref: o.pago?.ref || '', base: r.base, rf: r.rf, riva: r.riva, rica: r.rica }; }),
    cuentas: Object.values(NEGOCIOS).flatMap(n => n.cuentas.map(c => ({ negocio: n.nombre, banco: c.banco, cuenta: `${c.tipo} ${c.num}`, saldo: c.saldo, comprometido: c.saldo - disponible(c.id) }))),
    tareas: S.tareas.map(t => ({ ...t, responsable: nombre(t.asig) }))
  };
}
function tablaConsulta() {
  const c = S.con, cols = modColumnas(c.id), q = llano(c.q.trim());
  let filas = modFilas(c.id, datosConsulta()).filter(f => !q || f.some(x => llano(String(x)).includes(q)));
  if (c.col >= 0) filas = [...filas].sort((a, b) => (c.dir === 'desc' ? -1 : 1) * (typeof a[c.col] === 'number' ? a[c.col] - b[c.col] : String(a[c.col]).localeCompare(String(b[c.col]), 'es')));
  if (!filas.length) return vacio('Sin resultados', 'Busque con otro dato.');
  c.n = Math.max(1, Math.min(c.n, Math.ceil(filas.length / 10)));
  const celda = (x, tipo) => tipo === 'folio' ? `<button type="button" class="enlace" data-act="ver" data-id="${x}">${x}</button>` : tipo === 'valor' ? `<span class="cifra">${dinero(x)}</span>` : esc(x);
  const der = t => t === 'valor' || t === 'numero' ? 'der' : '', iFolio = cols.findIndex(k => k[1] === 'folio');
  S.recorrido = iFolio >= 0 ? filas.map(f => f[iFolio]) : [];
  return `<p class="texto-suave" role="status">${plural(filas.length, 'registro', 'registros')}</p><div class="tabla-marco"><table class="tabla" role="table"><caption class="solo-lector">${modConsulta(c.id).nombre}. Use las flechas de los encabezados para ordenar.</caption>
    <thead role="rowgroup"><tr role="row">${cols.map(([t, tipo], i) => `<th role="columnheader" scope="col" class="${der(tipo)}" aria-sort="${c.col === i ? (c.dir === 'asc' ? 'ascending' : 'descending') : 'none'}"><button type="button" class="orden ${c.col === i ? `orden--${c.dir}` : ''}" data-act="con-orden" data-id="${i}" title="Ordenar por ${t.toLowerCase()}">${t}<span class="orden__flechas" aria-hidden="true"><i></i><i></i></span></button></th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${filas.slice((c.n - 1) * 10, c.n * 10).map(f => `<tr role="row">${f.map((x, i) => `<td role="cell" data-col="${cols[i][0]}" class="${der(cols[i][1])}">${celda(x, cols[i][1])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${filas.length > 10 ? paginado(filas.length, { n: c.n, por: 10 }, 'con-pagina', false, 'registros') : ''}`;
}
function vistaConsulta() {
  const o = modConsulta(S.con.id);
  if (o.id === 'saldos-contables') return vistaSaldosContables(o);
  return portada(o.nombre, o.detalle, '', 'portada--corta') + `<section class="panel panel--sube"><header class="panel__cabeza"><div class="migas">${boton('Consultas', 'ir', 'consultas', 'texto', 'atras')}</div></header>
    <div class="filtros" role="search"><label class="filtro filtro--buscar">Buscar<span class="buscar">${ico('buscar')}<input id="con-q" type="search" data-con value="${esc(S.con.q)}" placeholder="Cualquier dato de la tabla"></span></label></div>
    <div id="consulta">${tablaConsulta()}</div></section>`;
}
/* ---- Saldos contables: propios y consolidados (HU-033) ---- */
function vistaSaldosContables(o) {
  return portada(o.nombre, o.detalle, '', 'portada--corta') + `<section class="panel panel--sube"><header class="panel__cabeza"><div class="migas">${boton('Consultas', 'ir', 'consultas', 'texto', 'atras')}</div></header><div id="saldos-contables">${cuerpoSaldosContables()}</div></section>`;
}
function cuerpoSaldosContables() {
  const f = S.sc, c = scControles(f), r = scSaldos(f);
  const lista = (k, titulo, ops, vacia) => `<label class="filtro">${titulo}<select id="sc-${k}" data-sc="${k}">${vacia ? `<option value="">${vacia}</option>` : ''}${ops.map(([v, t]) => `<option value="${v}" ${f[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const ver = c.conVer ? `<div class="saldos__ver"><span id="sc-ver">Ver saldos</span><div class="selector" role="group" aria-labelledby="sc-ver">${[['propios', 'Propios'], ['consolidados', 'Consolidados']].map(([k, t]) => `<button type="button" data-act="sc-ver" data-id="${k}" aria-pressed="${f.ver === k}" ${k === 'propios' && c.sinPropios ? 'disabled' : ''}>${t}</button>`).join('')}</div>${c.sinPropios ? '<small class="texto-suave">Un consolidador no tiene saldos propios.</small>' : ''}</div>` : '';
  const filtros = `<div class="filtros filtros--saldos" role="search">${lista('negocio', 'Negocio', Object.entries(SC_NEGOCIOS).map(([id, n]) => [id, `${id} · ${n.nombre}`]), 'Seleccione')}${c.porFecha ? `<label class="filtro">Fecha<input id="sc-fecha" type="date" data-sc="fecha" value="${f.fecha}" min="2026-10-01" max="2026-12-31"></label>` : lista('periodo', 'Período', Object.entries(SC_PERIODOS))}${lista('vista', 'Vista', Object.entries(c.vistas))}${c.conCuenta ? lista('cuenta', 'Cuenta', scCuentas(), 'Todas') : ''}</div>`;
  if (r.error) return filtros + ver + vacio(...r.error);
  const notas = `<p class="saldos__moneda" role="status">Moneda: <strong>${r.moneda}</strong></p>${r.suma.length ? `<p class="texto-suave">Suma los saldos de ${r.suma.join(', ')}.</p>` : ''}${r.fuera.map(t => `<div class="mensaje mensaje--info saldos__fuera">${ico('info')}<div><strong>${t}</strong><p>Consúltelo por separado, en su propia moneda.</p></div></div>`).join('')}`;
  const tabla = r.filas.length ? `<div class="tabla-marco" tabindex="0" role="region" aria-label="Saldos contables"><table class="tabla tabla--saldos" role="table"><caption class="solo-lector">Saldos contables. Débito positivo y crédito negativo.</caption>
    <thead role="rowgroup"><tr role="row">${r.textos.map(t => `<th role="columnheader" scope="col">${t}</th>`).join('')}${r.valores.map(t => `<th role="columnheader" scope="col" class="der">${t}</th>`).join('')}</tr></thead>
    <tbody role="rowgroup">${r.filas.map(x => `<tr role="row">${x.textos.map((t, i) => `<td role="cell" data-col="${r.textos[i]}"><span class="${i === x.textos.length - 1 ? `saldos__nivel saldos__nivel--${x.nivel}` : ''}">${esc(t)}</span></td>`).join('')}${x.valores.map((t, i) => `<td role="cell" data-col="${r.valores[i]}" class="der"><span class="cifra">${t}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="texto-suave saldos__pie">Débito positivo y crédito negativo. Solo incluye comprobantes contabilizados.</p>` : vacio('No se encuentran coincidencias', 'Cambie los filtros.');
  return filtros + ver + notas + tabla;
}
function cambiarSaldos(f, foco) { S.sc = f; $('#saldos-contables').innerHTML = cuerpoSaldosContables(); $(foco)?.focus(); }
/** Lo que se escribe en los buscadores de estas vistas. */
function entradaModulos(t) {
  if ('cuad' in t.dataset) { S.cuad.q = t.value; $('#cuadricula').innerHTML = gruposCuadricula(); return true; }
  if ('sc' in t.dataset) { const k = t.dataset.sc; cambiarSaldos(k === 'negocio' ? scElegir(S.sc, t.value) : { ...S.sc, [k]: t.value }, `#${t.id}`); return true; }
  if ('con' in t.dataset) { S.con.q = t.value; S.con.n = 1; $('#consulta').innerHTML = tablaConsulta(); return true; }
  return false;
}
const ACCIONES_MODULOS = {
  'mt-modulo': m => { S.mt.modulo = m; S.elegidas = []; S.band = { ...BANDEJA_VACIA }; pintarTodo(); },
  'mt-vence': k => { S.band.alerta = S.band.alerta === k ? '' : k; pintarTodo(); },
  'mt-filtros': () => { S.mt.filtros = !S.mt.filtros; pintarTodo(); },
  'mt-ninguna': () => { S.elegidas = []; pintarTodo(); $('[data-elegir-todas]')?.focus(); },
  'tarea-devolver': id => resolverTarea(id, 'devolver'), 'tarea-rechazar': id => resolverTarea(id, 'rechazar'), 'tarea-reasignar': reasignarTarea, tomar: tomarTarea,
  'abrir-opcion': abrirOpcion,
  'cuad-ver': k => { S.cuad.ver = k; pintarTodo(); },
  'con-orden': i => { const c = S.con; c.dir = c.col === +i && c.dir === 'asc' ? 'desc' : 'asc'; c.col = +i; pintarTodo(); },
  'sc-ver': k => cambiarSaldos(scCambiarVer(S.sc, k), `[data-act="sc-ver"][data-id="${k}"]`),
  'con-pagina': n => { S.con.n = +n; pintarTodo(); }
};
