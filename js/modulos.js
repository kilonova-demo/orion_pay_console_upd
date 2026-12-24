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
const etapaTexto = o => o.modulo ? MOD_ETAPAS[o.modulo][o.etapa] : nombreEtapa(o.etapa);
const asuntoDe = o => o.modulo ? o.titulo : o.lineas[0].desc;
const moduloDe = o => o.modulo || 'pagos';
const responsableDe = o => o.modulo ? nombre(o.asig) : responsable(o);
function nivelTarea(t) { const p = modPlazo(t, S.ahora, S.tiempos, duracion); return { n: p.nivel, txt: p.texto, pct: p.porcentaje, fin: p.cerrada }; }

/* ---- Pestañas: mías, de mi grupo y finalizadas ---- */
const PESTANAS_TAREAS = [['mias', 'Mis tareas'], ['grupo', 'De mi grupo'], ['hechas', 'Finalizadas']];
const misTareas = u => [...tareas(u), ...S.tareas.filter(t => t.asig === u && !t.cerrada)];
const TAREAS_DE = {
  mias: misTareas,
  // Jefatura ve lo de todo el equipo; los demás, lo de quienes tienen su mismo perfil
  grupo: u => {
    const mias = misTareas(u), mio = x => x && x !== u && (esJefe() || USUARIOS[x].grupo === USUARIOS[u].grupo);
    return [...S.ops, ...S.tareas].filter(o => abierta(o) && !mias.includes(o) && (o.asig ? mio(o.asig) : faltan(o).some(mio)));
  },
  hechas: u => [...S.ops.filter(o => !tareas(u).includes(o) && (o.quien.registro === u || o.quien.complemento === u || o.firmas.some(f => f.u === u && f.h) || o.etapa === 'pagada' && o.asig === u)), ...S.tareas.filter(t => t.cerrada?.u === u)]
};
const tareasEnPestana = () => TAREAS_DE[S.mt.pest](S.usuario);
const tareasEnTipo = () => tareasEnPestana().filter(o => !S.mt.modulo || moduloDe(o) === S.mt.modulo);

function vistaBandeja() {
  const u = S.usuario, l = tareasEnPestana(), nom = nombre(u).split(' ')[0];
  const saludo = S.ahora < 720 ? 'Buenos días' : S.ahora < 1140 ? 'Buenas tardes' : 'Buenas noches';
  const tipos = [{ id: '', nombre: 'Todos' }, ...MOD_MODULOS];
  return portada('Mis tareas', `${saludo}, ${nom}. ${textoCierre()}`, puede('registrar') ? boton('Nueva operación', 'nueva', '', 'claro', 'mas') : '', 'portada--corta') + `
  <section class="panel panel--sube correo" aria-labelledby="t-cola">
    <nav class="correo__tipos" aria-label="Tipo de tarea"><ul>${tipos.map(m => {
      const n = l.filter(o => !m.id || moduloDe(o) === m.id).length;
      return `<li><button type="button" data-act="mt-modulo" data-id="${m.id}" aria-pressed="${S.mt.modulo === m.id}" class="correo__tipo"><i class="correo__punto correo__punto--${m.id || 'todos'}" aria-hidden="true"></i><span>${m.nombre}</span><b>${n}</b></button></li>`;
    }).join('')}</ul></nav>
    <div class="correo__lista"><h2 id="t-cola" class="solo-lector" tabindex="-1">${tipos.find(m => m.id === S.mt.modulo).nombre}</h2>
      ${pestanasCfg('mt-pest', PESTANAS_TAREAS.map(([k, t]) => [k, t, String(TAREAS_DE[k](u).length)]), S.mt.pest)}
      <div id="cola" role="tabpanel">${colaTareas()}</div></div></section>`;
}
function colaTareas() {
  const l = tareasEnTipo();
  if (l.length) return tablaBandeja(l);
  const otro = S.mt.modulo && tareasEnPestana().length;
  if (otro) return vacio('Nada de este tipo', 'Elija otro tipo a la izquierda o vea todos.');
  return { mias: vacio('No tiene tareas pendientes', 'Le avisaremos cuando le asignen una.'), grupo: vacio('Su grupo no tiene más tareas', 'Aquí ve lo que está a cargo de otras personas de su grupo.'), hechas: vacio('Todavía no ha finalizado tareas hoy', 'Aquí queda lo que usted complete.') }[S.mt.pest];
}
/** Atajos de vencimiento, con cuántas hay de cada uno. */
const atajosVence = l => `<div class="correo__atajos" role="group" aria-label="Vencimiento">${MOD_VENCE.map(([k, t, ns]) => `<button type="button" data-act="mt-vence" data-id="${k}" aria-pressed="${S.band.alerta === k}">${t} <b>${l.filter(o => !nivel(o).fin && ns.includes(nivel(o).n)).length}</b></button>`).join('')}</div>`;

/* ---- Detalle de una tarea de otro módulo ---- */
function verTarea(id) {
  const t = tareaModulo(id), v = nivel(t), mia = t.asig === S.usuario && !t.cerrada, etapas = MOD_ETAPAS[t.modulo];
  if (dlgAlertas.open) dlgAlertas.close();
  t.vista = true;
  Object.assign(dlg.dataset, { op: '', pest: '', nivel: v.fin ? 'fin' : NIVELES[v.n].clave });
  const pasos = etapas.map((e, i) => {
    const est = i < t.etapa || i === t.etapa && t.cerrada?.como === 'aprobar' ? 'hecho' : i === t.etapa ? (t.cerrada ? 'devuelto' : 'actual') : 'pendiente';
    return `<li class="cinturon__paso es-${est}" ${i === t.etapa ? 'aria-current="step"' : ''}><span class="cinturon__estrella">${est === 'hecho' ? ico('check') : est === 'devuelto' ? ico('devolver') : i + 1}</span><strong>${e}</strong><small>${i === t.etapa ? esc(nombre(t.asig)) : ''}</small><span class="solo-lector">${{ hecho: 'Completado', devuelto: 'Por corregir', actual: 'En curso', pendiente: 'Pendiente' }[est]}</span></li>`;
  }).join('');
  mostrar(dlg, cabezaDlg(esc(t.titulo), `${t.id} · ${tipoTexto(t)}`, `<p class="dialogo__valor">${dinero(t.valor)}</p>`) + `
    <div class="dialogo__estado"><span class="etapa">${ico('doc')}${etapaTexto(t)}</span>${plazo(t, false)}${recorridoDe(id)}</div>
    <form class="dialogo__form" id="form-tarea" data-id="${t.id}" novalidate><div class="dialogo__cuerpo" tabindex="0" aria-label="Detalle de la tarea">
      ${avisoPendiente(MOD_PENDIENTE)}<ol class="cinturon" aria-label="Avance de la tarea">${pasos}</ol>
      <h3>Datos</h3><dl class="datos">${dato('Tercero', esc(t.tercero))}${dato('Negocio', esc(t.negocio))}${dato('Iniciada por', esc(nombre(t.inicia)))}${dato('Responsable', esc(nombre(t.asig)))}${t.datos.map(([k, x]) => dato(k, esc(x))).join('')}</dl>
      <h3>Documentos</h3><ul class="tarea__documentos">${t.documentos.map(d => `<li>${ico('doc')}${esc(d)}</li>`).join('')}</ul>
      <h3>Historial</h3><ol class="linea-tiempo">${[...t.hist].reverse().map(h => `<li class="${h.u === 'sistema' ? 'auto' : ''}"><time>${hora(h.h)}</time><div><strong>${esc(h.a)}</strong><small>${esc(nombre(h.u))}</small>${h.d ? `<p>${esc(h.d)}</p>` : ''}</div></li>`).join('')}</ol>
      ${mia ? `<div class="campo"><label for="tarea-nota">Comentario <span class="opcional">(obligatorio para devolver)</span></label><textarea id="tarea-nota" rows="2" maxlength="500" aria-describedby="tarea-error"></textarea><p class="campo__error" id="tarea-error" role="alert" hidden></p></div>` : ''}</div>
    <footer class="dialogo__pie">${mia ? `${boton('Devolver', 'tarea-devolver', t.id, 'suave', 'devolver')}<button type="submit" class="boton boton--primario">${ico('check')}${modVerbo(t)}</button>` : boton('Cerrar', 'cerrar', '', 'suave')}</footer></form>`);
  pintarTodo();
}
function resolverTarea(id, como) {
  const t = tareaModulo(id), error = modResolver(t, como, $('#tarea-nota').value, S.usuario, S.ahora);
  if (error) { const e = $('#tarea-error'); e.hidden = false; e.textContent = error; $('#tarea-nota').setAttribute('aria-invalid', 'true'); return $('#tarea-nota').focus(); }
  cerrarDialogos(); pintarTodo();
  aviso('exito', como === 'aprobar' ? 'Tarea finalizada' : 'Tarea devuelta', `${t.id}. La encuentra en «Finalizadas».`);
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
  return portada(o.nombre, o.detalle, '', 'portada--corta') + `<section class="panel panel--sube"><header class="panel__cabeza"><div class="migas">${boton('Consultas', 'ir', 'consultas', 'texto', 'atras')}</div></header>
    <div class="filtros" role="search"><label class="filtro filtro--buscar">Buscar<span class="buscar">${ico('buscar')}<input id="con-q" type="search" data-con value="${esc(S.con.q)}" placeholder="Cualquier dato de la tabla"></span></label></div>
    <div id="consulta">${tablaConsulta()}</div></section>`;
}
/** Lo que se escribe en los buscadores de estas vistas. */
function entradaModulos(t) {
  if ('cuad' in t.dataset) { S.cuad.q = t.value; $('#cuadricula').innerHTML = gruposCuadricula(); return true; }
  if ('con' in t.dataset) { S.con.q = t.value; S.con.n = 1; $('#consulta').innerHTML = tablaConsulta(); return true; }
  return false;
}
const ACCIONES_MODULOS = {
  'mt-modulo': m => { S.mt.modulo = m; S.elegidas = []; S.band = { ...BANDEJA_VACIA }; pintarTodo(); },
  'mt-pest': p => { S.mt.pest = p; S.elegidas = []; S.band = { ...BANDEJA_VACIA }; pintarTodo(); $(`[data-act="mt-pest"][data-id="${p}"]`).focus(); },
  'mt-vence': k => { S.band.alerta = S.band.alerta === k ? '' : k; pintarTodo(); },
  'mt-filtros': () => { S.mt.filtros = !S.mt.filtros; pintarTodo(); },
  'mt-ninguna': () => { S.elegidas = []; pintarTodo(); $('[data-elegir-todas]')?.focus(); },
  'tarea-devolver': id => resolverTarea(id, 'devolver'),
  'abrir-opcion': abrirOpcion,
  'cuad-ver': k => { S.cuad.ver = k; pintarTodo(); },
  'con-orden': i => { const c = S.con; c.dir = c.col === +i && c.dir === 'asc' ? 'desc' : 'asc'; c.col = +i; pintarTodo(); },
  'con-pagina': n => { S.con.n = +n; pintarTodo(); }
};
