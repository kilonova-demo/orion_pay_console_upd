/* ==========================================================================
   ORION · Asistente flotante
   Se arrastra y se pega a la esquina más cercana; con el teclado se mueve con
   las flechas. Acepta consultas escritas. En esta maqueta las respuestas son
   simuladas: salen de reglas y de los datos de ejemplo, no de un modelo de IA.
   ========================================================================== */
'use strict';
(() => {
  const orion = document.getElementById('orion'), bola = document.getElementById('orion-boton'), panel = document.getElementById('orion-panel');
  // Primera letra: s = superior, i = inferior. Segunda: i = izquierda, d = derecha.
  const ESQUINAS = { si: 'Arriba a la izquierda', sd: 'Arriba a la derecha', ii: 'Abajo a la izquierda', id: 'Abajo a la derecha' };
  const leer = () => { try { return localStorage.getItem('orion-esquina'); } catch { return null; } };
  const guardar = v => { try { localStorage.setItem('orion-esquina', v); } catch { /* sin almacenamiento, dura lo que dure la página */ } };

  /* ---- Posición ---- */
  function fijar(esquina) {
    const antes = bola.getBoundingClientRect();
    orion.style.transition = 'none'; orion.style.translate = '0 0';
    orion.dataset.esquina = document.body.dataset.orion = esquina;
    const ahora = bola.getBoundingClientRect();
    orion.style.translate = `${antes.left - ahora.left}px ${antes.top - ahora.top}px`;
    void orion.offsetWidth; // aplica el punto de partida antes de animar hacia la esquina
    orion.style.transition = ''; orion.style.translate = '0 0';
    guardar(esquina);
  }
  const masCercana = r => (r.top + r.height / 2 < innerHeight / 2 ? 's' : 'i') + (r.left + r.width / 2 < innerWidth / 2 ? 'i' : 'd');

  let inicio = null, arrastro = false;
  bola.addEventListener('pointerdown', e => { if (e.button) return; inicio = { x: e.clientX, y: e.clientY }; arrastro = false; bola.setPointerCapture(e.pointerId); });
  bola.addEventListener('pointermove', e => {
    if (!inicio) return;
    const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    if (!arrastro && Math.hypot(dx, dy) < 8) return;
    if (!arrastro) { arrastro = true; cerrar(); orion.classList.add('arrastrando'); }
    orion.style.transition = 'none'; orion.style.translate = `${dx}px ${dy}px`;
    const destino = masCercana(bola.getBoundingClientRect());
    document.querySelectorAll('.orion-destino').forEach(d => d.classList.toggle('cerca', d.dataset.destino === destino));
  });
  function soltar() {
    if (!inicio) return;
    inicio = null;
    if (!arrastro) return;
    orion.classList.remove('arrastrando');
    fijar(masCercana(bola.getBoundingClientRect()));
    setTimeout(() => { arrastro = false; }); // el clic que sigue al arrastre no abre el panel
  }
  bola.addEventListener('pointerup', soltar); bola.addEventListener('pointercancel', soltar);
  bola.addEventListener('keydown', e => {
    const [v, h] = orion.dataset.esquina, n = { ArrowUp: 's' + h, ArrowDown: 'i' + h, ArrowLeft: v + 'i', ArrowRight: v + 'd' }[e.key];
    if (n) { e.preventDefault(); fijar(n); $('#voz-suave').textContent = `Orión: ${ESQUINAS[n].toLowerCase()}`; }
  });

  /* ---- Consultas ----
     En producción respondería el asistente de IA. Aquí se reconoce la intención por
     palabras clave y la respuesta se arma con los datos que hay en ese momento. */
  const todas = () => [...S.ops, ...S.archivo];
  const abiertas = () => (esJefe() || esGerencia() ? S.ops.filter(abierta) : tareas(S.usuario)).sort(porUrgencia);
  const suma = l => dinero(l.reduce((s, o) => s + valor(o), 0));
  const ver = o => boton('Ver ' + o.id, 'ver', o.id, 'primario boton--chico');
  const renglones = l => `<ul class="orion__ops">${l.slice(0, 4).map(o => `<li><button type="button" class="enlace" data-act="ver" data-id="${o.id}">${o.id}</button><span>${esc(PROVEEDORES[o.proveedor].nombre)}<small>${dinero(valor(o))} · ${nivel(o).txt}</small></span></li>`).join('')}</ul>${l.length > 4 ? `<p>Y ${l.length - 4} más.</p>` : ''}`;
  const listado = (l, uno, varios, nada) => l.length ? `<p>${plural(l.length, uno, varios)}, por ${suma(l)}:</p>${renglones(l)}` : `<p>${nada}</p>`;
  /** Palabras de 5 letras o más del nombre, sin las que comparten varios proveedores. */
  const nombrado = (t, nom) => llano(nom).split(/[^a-zñ]+/).some(p => p.length > 4 && t.split(/[^a-zñ]+/).includes(p));

  function responder(texto) {
    const t = llano(texto), hay = (...r) => r.some(x => t.includes(x)), num3 = t.match(/(?:pag[\s-]*)?0*(\d{2,3})\b/);
    // 1. Una operación por su número
    const o = num3 && todas().find(x => +x.id.slice(4) === +num3[1]);
    if (o && (t.includes('pag') || /^\D*\d{2,3}\D*$/.test(t)) && !hay('minuto', 'hora')) {
      return `<p><strong>${o.id}</strong>, ${esc(PROVEEDORES[o.proveedor].nombre)}, por ${dinero(valor(o))}. ${abierta(o) ? `Está en <strong>${nombreEtapa(o.etapa)}</strong>: ${nivel(o).txt.toLowerCase()}.` : o.etapa === 'pagada' ? `<strong>Pagada</strong> el ${fecha(o.dia || HOY)}.` : 'Fue rechazada y quedó cerrada.'}${abierta(o) ? ` ${o.etapa === 'autorizacion' ? responsable(o) : 'La tiene ' + responsable(o)}.` : ''}</p>${ver(o)}`;
    }
    // Gerencia pregunta por el mes; lo demás sigue igual para todos
    const mensual = esGerencia() && responderGerencia(t);
    if (mensual) return `<p>${mensual.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')}</p>`;
    // 2. Una persona del equipo
    const u = Object.keys(USUARIOS).find(k => llano(nombre(k)).split(' ').some(p => t.split(/[^a-zñ]+/).includes(p)));
    if (u) { const l = tareas(u).sort(porUrgencia); return listado(l, `operación a cargo de ${nombre(u)}`, `operaciones a cargo de ${nombre(u)}`, `${nombre(u)} no tiene operaciones abiertas.`); }
    // 3. Un proveedor
    const p = Object.keys(PROVEEDORES).find(k => nombrado(t, PROVEEDORES[k].nombre));
    if (p) { const l = S.ops.filter(x => x.proveedor === p && abierta(x)).sort(porUrgencia); return listado(l, `operación abierta de ${PROVEEDORES[p].nombre}`, `operaciones abiertas de ${PROVEEDORES[p].nombre}`, `${PROVEEDORES[p].nombre} no tiene operaciones abiertas.`); }
    // 4. Temas
    if (hay('cierr', 'cierre', 'banco cierra', 'falta para', 'que hora')) return `<p>${textoCierre()}, que es a las ${hora(S.tiempos.cierreBanco)} Ahora son las ${hora(S.ahora)}</p>`;
    if (hay('color', 'significa', 'semaforo')) return `<ul class="orion__lista">${[[3, 'Venció el plazo de la etapa. Se avisa a jefatura.'], [2, `Quedan ${S.tiempos.advertencia} minutos o menos. Se envía un recordatorio.`], [1, `Quedan ${S.tiempos.informativa} minutos o menos.`]].map(([n, d]) => `<li class="plazo--${NIVELES[n].clave}">${ico(NIVELES[n].icono)}<span><strong>${NIVELES[n].nombre}.</strong> ${d}</span></li>`).join('')}</ul>`;
    if (hay('carga', 'repart', 'quien tiene', 'ocupad', 'equipo')) {
      const g = Object.keys(USUARIOS).filter(k => ['analista', 'tesoreria'].includes(USUARIOS[k].grupo)).sort((a, b) => tareas(b).length - tareas(a).length), mas = g[0], menos = menosCarga(USUARIOS[mas].grupo, mas);
      return `<p>Quien más tiene es <strong>${nombre(mas)}</strong>, con ${plural(tareas(mas).length, 'abierta', 'abiertas')}. ${nombre(menos)} tiene ${tareas(menos).length}.</p>${esJefe() && tareas(mas).length > 1 ? boton('Repartir carga', 'repartir', mas, 'primario boton--chico') : ''}`;
    }
    if (hay('cautelar', 'restrictiv', 'sarlaft', 'coincid', 'homonim', 'ofac')) return listado(S.ops.filter(x => x.listas.resultado === 'posible' && abierta(x)), 'operación con posible coincidencia en listas cautelares', 'operaciones con posible coincidencia en listas cautelares', 'No hay coincidencias por resolver en listas cautelares.');
    if (hay('critic', 'vencid', 'atrasad')) return listado(abiertas().filter(x => nivel(x).n === 3), 'operación crítica', 'operaciones críticas', 'No hay operaciones críticas.');
    if (hay('advertencia', 'por vencer', 'pronto')) return listado(abiertas().filter(x => nivel(x).n === 2), 'operación en advertencia', 'operaciones en advertencia', 'No hay operaciones en advertencia.');
    if (hay('primero', 'urgent', 'atender', 'prioridad', 'pendiente', 'que hago')) {
      const x = abiertas()[0];
      return x ? `<p>Empiece por <strong>${esc(PROVEEDORES[x.proveedor].nombre)}</strong>, ${dinero(valor(x))}: ${nivel(x).txt.toLowerCase()}.</p>${ver(x)}` : '<p>Nada por ahora: no tiene tareas pendientes.</p>';
    }
    if (hay('devuel', 'correc', 'corregir')) return listado(S.ops.filter(x => x.etapa === 'devuelta').sort(porUrgencia), 'operación devuelta', 'operaciones devueltas', 'No hay operaciones devueltas.');
    if (hay('firma', 'autoriz', 'aprob')) return listado(S.ops.filter(x => x.etapa === 'autorizacion').sort(porUrgencia), 'operación espera firma', 'operaciones esperan firma', 'No hay operaciones esperando firma.');
    if (hay('registrar', 'nueva', 'crear', 'factura')) return puede('registrar') ? `<p>Elija fideicomiso y proveedor, y cargue el XML: completa número, fechas y valor.</p>${boton('Nueva operación', 'nueva', '', 'primario boton--chico', 'mas')}` : '<p>Las facturas las registra el equipo de analistas desde <strong>Nueva operación</strong>. Otra persona completa la instrucción de pago.</p>';
    if (hay('pagad', 'pagamos', 'pago', 'total', 'cuanto', 'monto')) { const l = S.ops.filter(x => x.etapa === 'pagada'), v = S.ops.filter(abierta); return `<p>Hoy van <strong>${plural(l.length, 'operación pagada', 'operaciones pagadas')}</strong>, por ${suma(l)}. Siguen abiertas ${v.length}, por ${suma(v)}.</p>`; }
    if (hay('alerta', 'linea', 'tiempo real', 'correo', 'notific')) return `<p>Mientras vea <strong>En línea</strong>, las alertas llegan solas. Tiene ${misAlertas().filter(a => !a.leida).length} sin leer.</p>${boton('Abrir alertas', 'alertas', '', 'primario boton--chico', 'campana')}`;
    if (hay('gracias')) return '<p>Con gusto. Aquí sigo si necesita algo más.</p>';
    if (hay('hola', 'buenas', 'buenos')) return '<p>Hola. Pregúnteme por una operación, un proveedor o una persona del equipo.</p>';
    return '<p>No encontré esa información. Pruebe con un número como <strong>PAG-000131</strong>, el nombre de un proveedor o una persona, o elija una de estas preguntas.</p>' + sugerencias();
  }
  const sugerencias = () => `<div class="orion__sugerencias">${(esGerencia() ? ['¿Cómo va el mes?', '¿Por qué se incumple?', '¿Qué día hay más carga?', '¿Qué se puede mejorar?'] : ['¿Qué atiendo primero?', esJefe() ? '¿Quién tiene más carga?' : '¿Qué está por vencer?', '¿Cuánto se ha pagado hoy?', '¿Cuánto falta para el cierre?']).map(q => `<button type="button" data-pregunta>${q}</button>`).join('')}</div>`;

  function pintarPanel() {
    if (panel.dataset.usuario === S.usuario) return; // conserva la conversación al cerrar y abrir
    panel.dataset.usuario = S.usuario;
    panel.innerHTML = `<header class="orion__cabeza"><div><h2 id="orion-titulo">Orión</h2><p>Asistente de pagos, demostración</p></div><button type="button" class="boton-icono" data-cerrar aria-label="Cerrar asistente">${ico('x')}</button></header>
      <div class="orion__charla" id="orion-charla" role="log" aria-label="Conversación" tabindex="0"><div class="orion__dice"><p>Hola, ${nombre(S.usuario).split(' ')[0]}. ¿Qué quiere consultar?</p>${sugerencias()}</div></div>
      <form class="orion__escribir" id="orion-form"><label class="solo-lector" for="orion-texto">Su consulta</label><input id="orion-texto" type="text" maxlength="200" autocomplete="off" placeholder="Escriba su consulta"><button type="submit" class="orion__enviar" aria-label="Enviar consulta">${ico('flecha')}</button></form>`;
  }
  function decir(clase, html) {
    const c = $('#orion-charla'), el = document.createElement('div');
    el.className = clase; el.innerHTML = html; c.append(el); c.scrollTop = c.scrollHeight;
    return el;
  }
  function preguntar(texto) {
    texto = texto.trim(); if (!texto) return $('#orion-texto').focus();
    decir('orion__pregunta', `<p>${esc(texto)}</p>`);
    const espera = decir('orion__dice orion__espera', '<i></i><i></i><i></i><span class="solo-lector">Consultando</span>'), de = S.usuario;
    setTimeout(() => { if (panel.dataset.usuario !== de || S.usuario !== de) return; espera.remove(); const r = decir('orion__dice', responder(texto)), c = $('#orion-charla'); c.scrollTop = Math.min(c.scrollTop, r.offsetTop - c.offsetTop - 60); }, 700);
  }
  function abrir() { pintarPanel(); panel.hidden = false; bola.setAttribute('aria-expanded', 'true'); $('#orion-texto').focus({ preventScroll: true }); }
  function cerrar(devolver = false) { if (panel.hidden) return; panel.hidden = true; bola.setAttribute('aria-expanded', 'false'); if (devolver) bola.focus(); }

  bola.addEventListener('click', () => { if (arrastro) return; if (panel.hidden) abrir(); else cerrar(true); });
  panel.addEventListener('submit', e => { const i = $('#orion-texto'), v = i.value; e.preventDefault(); i.value = ''; preguntar(v); });
  // La acción de los botones con data-act la atiende app.js; aquí solo se cierra el panel después
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('pregunta' in b.dataset) { preguntar(b.textContent); $('#orion-texto').focus(); }
    else if ('cerrar' in b.dataset) cerrar(true);
    else if (b.dataset.act) setTimeout(() => cerrar());
  });
  orion.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(true); });
  document.addEventListener('pointerdown', e => { if (!orion.contains(e.target)) cerrar(); });

  const guardada = leer();
  orion.dataset.esquina = document.body.dataset.orion = ESQUINAS[guardada] ? guardada : 'id';
})();
